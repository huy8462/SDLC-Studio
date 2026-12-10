/**
 * Máy chủ web CMP-15 (mục 5.15 của DDD-00; mục 7 của DDD tổng quan; ADR-009, ADR-020).
 *
 * Fastify với ba phần cắm: kiểm lược đồ từ `openapi.yaml` (`fastify-openapi-glue`), cookie phiên,
 * phục vụ tệp tĩnh. Mỗi `operationId` ánh xạ tới đúng một hàm của lõi; máy chủ không chứa quy tắc
 * nghiệp vụ. Trình tự xử lý một yêu cầu:
 *
 * 1. Kiểm `Host` và `Origin` (403 SYS-05).
 * 2. Kiểm phiên, trừ `exchangeToken` (401 SYS-04).
 * 3. Kiểm lược đồ đầu vào (400 SYS-02 kèm danh sách trường sai).
 * 4. Gọi hàm của điểm cuối; hàm nạp `Actor` từ `users.yaml` của dự án khi cần.
 * 5. `Result` lỗi thì ánh xạ mã sang HTTP và điền thông báo theo ngôn ngữ giao diện.
 * 6. Ghi thời gian xử lý vào nhật ký vận hành.
 *
 * Chỉ các điểm cuối đã làm được nạp vào Fastify; điểm cuối của pha sau trả 404 SYS-03 cho tới khi
 * được làm (danh sách ở `contract.test.ts`).
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import type { ServerResponse } from 'node:http';

import fastifyCookie from '@fastify/cookie';
import { closeOrphanRuns, RunManager, type AgentRegistry } from '@sdlc-studio/core/agent';
import { AuditBuffer } from '@sdlc-studio/core/audit';
import type { ConnectionDeps } from '@sdlc-studio/core/claude';
import { openRepo } from '@sdlc-studio/core/git';
import type { Language } from '@sdlc-studio/core/i18n';
import {
  readInstallConfig,
  type DoctorDeps,
  type InstallConfig,
  type InstallPaths,
} from '@sdlc-studio/core/install';
import {
  appError,
  findUp,
  isAppError,
  parseYamlValue,
  serverTimingHeader,
  systemClock,
  withTimings,
  type AppError,
  type Clock,
  type Result,
} from '@sdlc-studio/core/kernel';
import { createCrEvents, type CrEvents } from '@sdlc-studio/core/change';
import { userEmail, type ProjectContext } from '@sdlc-studio/core/project';
import type { CreateExportOptions } from '@sdlc-studio/core/publish';
import { registerS5Events } from '@sdlc-studio/stage-s5';
import type { PerfDeps, ScanDeps, SecretScanDeps } from '@sdlc-studio/stage-s7';
import type { CaptureDeps } from '@sdlc-studio/stage-s8';
import Fastify, {
  type FastifyError,
  type FastifyInstance,
  type FastifyReply,
  type FastifyRequest,
  type RouteOptions,
} from 'fastify';
import openapiGlue from 'fastify-openapi-glue';
import type { Logger } from 'pino';

import { agentRegistry } from './agents.js';
import { AppErrorResponse, errorBody, httpStatusOf } from './errors.js';
import { registerMultipart } from './multipart.js';
import { registerPrototype } from './prototype.js';
import { registerScreenshotFiles } from './routes/s4-files.js';
import { checkRequestOrigin, securityHeadersFor } from './security.js';
import { SESSION_COOKIE, SessionStore } from './session.js';
import { warmProjects } from './warm.js';
import { registerStatic } from './static.js';

/** Đường dẫn gốc của API. */
export const API_PREFIX = '/api/v1';

/** Đặc tả của giao diện giữa trình duyệt và máy chủ, sinh từ docs/DDD/_data. */
export const OPENAPI_PATH =
  findUp(import.meta.url, 'docs/DDD/api/openapi.yaml') ??
  fileURLToPath(new URL('../../../docs/DDD/api/openapi.yaml', import.meta.url));

/** Điểm cuối không cần phiên: chính bước đổi mã khởi động lấy phiên. */
export const PUBLIC_OPERATIONS: readonly string[] = ['exchangeToken'];

/** Tiêu đề phản hồi mang phiên bản bản build (`ServerDeps.version`). */
export const VERSION_HEADER = 'X-Sdlc-Version';

/** Chu kỳ kiểm hàng chờ lưu vết của thao tác bị từ chối (mục 5.14 của DDD-00). */
export const AUDIT_FLUSH_POLL_MS = 10_000;

export interface ServerDeps {
  readonly paths: InstallPaths;
  /** Cổng đang nghe; dùng để kiểm `Host` và `Origin`. */
  readonly port: number;
  readonly version: string;
  readonly doctorDeps: () => Promise<DoctorDeps>;
  readonly clock?: Clock;
  readonly sessions?: SessionStore;
  readonly buffer?: AuditBuffer;
  readonly logger?: Logger;
  /** Thư mục tệp tĩnh của giao diện web; không có thì dùng trang tạm của máy chủ. */
  readonly staticDir?: string;
  readonly specPath?: string;
  /** Phần bối cảnh của CMP-05 mà kiểm thử ghi đè (hệ điều hành, thời gian chờ khóa). */
  readonly projectContext?: Partial<ProjectContext>;
  /** Tắt bộ ghi hàng chờ lưu vết theo chu kỳ (kiểm thử gọi `flushAudit` trực tiếp). */
  readonly auditFlushTimer?: boolean;
  /** Phần phụ thuộc của bộ nối Claude mà kiểm thử ghi đè (tiến trình giả, biến môi trường). */
  readonly claude?: ClaudeOverrides;
  /** Bộ điều phối tác tử (CMP-06): sổ định nghĩa tác tử, các lần chạy đang chạy. */
  readonly agents?: Partial<AgentsDeps>;
  /** Vẽ sơ đồ khi xuất bản (CMP-19); kiểm thử thay bằng bản giả. */
  readonly renderDiagrams?: CreateExportOptions['render'];
  /**
   * Làm nóng bộ đệm phân tích tài liệu của các dự án khi khởi động và khi tạo dự án (TSK-114);
   * `sdlc serve` bật, kiểm thử để tắt.
   */
  readonly warmCache?: boolean;
  /** Phụ thuộc của gói giai đoạn 7 mà kiểm thử thay (công cụ tải giả; TSK-161). */
  readonly s7?: PerfDeps & SecretScanDeps & ScanDeps;
  /** Phụ thuộc của gói giai đoạn 8 mà kiểm thử thay (trình duyệt, phiên bản đang chạy giả; TSK-172). */
  readonly s8?: CaptureDeps;
}

export interface AgentsDeps {
  readonly registry: AgentRegistry;
  readonly manager: RunManager;
}

/** Phần của `ConnectionDeps` mà kiểm thử ghi đè. */
export type ClaudeOverrides = Partial<
  Pick<ConnectionDeps, 'spawn' | 'env' | 'sleep' | 'tmpDir' | 'platform' | 'secretStore'>
>;

/** Kết quả thành công của một điểm cuối. */
export interface Outcome {
  readonly status?: number;
  readonly body?: unknown;
  /** Mã phiên mới, đặt vào cookie `sdlc_session`. */
  readonly session?: string;
  /**
   * Luồng sự kiện (SSE, `text/event-stream`): máy chủ ghi tiêu đề rồi giao luồng cho hàm này; hàm
   * tự đóng luồng hoặc để trình duyệt đóng.
   */
  readonly sse?: (raw: ServerResponse, request: FastifyRequest) => void;
  /**
   * Thân JSON đã tuần tự hóa sẵn, gửi nguyên văn (không qua bộ tuần tự hóa theo lược đồ), để phản
   * hồi giống từng byte với đầu ra `--format json` của dòng lệnh (mục 5.17 của DDD-00).
   */
  readonly json?: string;
  /** Tệp để tải (`downloadExport`): gửi nguyên byte kèm `Content-Disposition: attachment`. */
  readonly file?: {
    readonly data: Uint8Array;
    readonly contentType: string;
    readonly fileName: string;
  };
}

/** Tiêu đề `Content-Disposition` cho tên tệp có ký tự ngoài ASCII (RFC 6266, RFC 5987). */
export function attachmentHeader(fileName: string): string {
  const ascii = fileName.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

/** Dữ liệu của một lời gọi điểm cuối. */
export interface Call {
  readonly request: FastifyRequest;
  readonly deps: Required<Pick<ServerDeps, 'paths' | 'version' | 'doctorDeps'>> &
    Pick<ServerDeps, 'claude' | 'renderDiagrams' | 'warmCache' | 's7' | 's8'> & {
      readonly agents: AgentsDeps;
      readonly clock: Clock;
      readonly sessions: SessionStore;
      readonly buffer: AuditBuffer;
    };
  readonly config: InstallConfig;
  readonly lang: Language;
  /** Bối cảnh cho các hàm của CMP-05. */
  readonly ctx: ProjectContext;
  readonly body: Record<string, unknown>;
  readonly params: Record<string, string>;
  readonly query: Record<string, unknown>;
}

export type RouteHandler = (call: Call) => Promise<Result<Outcome>>;
export type RouteTable = Readonly<Record<string, RouteHandler>>;

interface OpenApiSpec {
  paths: Record<string, Record<string, { operationId?: string }>>;
  components?: { schemas?: Record<string, unknown> };
  [key: string]: unknown;
}

/** Đọc openapi.yaml. */
export function loadSpec(path: string = OPENAPI_PATH): OpenApiSpec {
  const parsed = parseYamlValue(readFileSync(path, 'utf8'), path);
  if (!parsed.ok) throw new Error(`Không đọc được ${path}: ${parsed.error.code}`);
  return parsed.value as OpenApiSpec;
}

/** Mọi `operationId` trong đặc tả, theo thứ tự xuất hiện. */
export function operationIds(spec: OpenApiSpec): string[] {
  return Object.values(spec.paths).flatMap((item) =>
    Object.values(item)
      .map((op) => op.operationId)
      .filter((id): id is string => typeof id === 'string'),
  );
}

/**
 * Đối tượng không khai báo thuộc tính (`type: object` trơn) được ghi ra nguyên vẹn: bộ tuần tự
 * hóa của Fastify bỏ mọi thuộc tính không có trong lược đồ phản hồi, nên phải cho phép rõ.
 */
function openObjects(node: unknown): void {
  if (Array.isArray(node)) {
    for (const n of node) openObjects(n);
    return;
  }
  if (typeof node !== 'object' || node === null) return;
  const o = node as Record<string, unknown>;
  if (o['type'] === 'object' && o['properties'] === undefined && !('additionalProperties' in o)) {
    o['additionalProperties'] = true;
  }
  for (const v of Object.values(o)) openObjects(v);
}

/** Đặc tả chỉ còn các điểm cuối có trong `routes`. */
export function specFor(spec: OpenApiSpec, routes: RouteTable): OpenApiSpec {
  const copy = structuredClone(spec);
  const paths: OpenApiSpec['paths'] = {};
  for (const [path, item] of Object.entries(copy.paths)) {
    const kept = Object.fromEntries(
      Object.entries(item).filter(
        ([, op]) =>
          typeof op !== 'object' || op.operationId === undefined || op.operationId in routes,
      ),
    );
    if (Object.keys(kept).length > 0) paths[path] = kept;
  }
  copy.paths = paths;
  openObjects(copy);
  return copy;
}

function languageOf(config: InstallConfig | undefined): Language {
  return config?.localUser?.uiLanguage ?? 'vi';
}

function send(reply: FastifyReply, error: AppError, lang: Language): FastifyReply {
  return reply.code(httpStatusOf(error.code)).send(errorBody(error, lang));
}

/** Lỗi kiểm lược đồ của Fastify thành SYS-02 kèm danh sách trường sai. */
function validationError(error: FastifyError): AppError {
  const fields = (error.validation ?? []).map((v) => {
    const where = error.validationContext ?? 'body';
    const missing = (v.params as { missingProperty?: string } | undefined)?.missingProperty;
    const extra = (v.params as { additionalProperty?: string } | undefined)?.additionalProperty;
    const path = `${where}${v.instancePath.replace(/\//g, '.')}`;
    return missing ? `${path}.${missing}` : extra ? `${path}.${extra}` : path;
  });
  return appError('SYS-02', { fields: [...new Set(fields)].join(', ') });
}

/** Bộ phát sự kiện của CMP-10 với bộ nghe của các giai đoạn. */
export function stageEvents(): CrEvents {
  const events = createCrEvents();
  registerS5Events(events);
  return events;
}

/** Dựng máy chủ (chưa nghe cổng). */
export async function buildApp(deps: ServerDeps, routes: RouteTable): Promise<FastifyInstance> {
  const clock = deps.clock ?? systemClock;
  const sessions = deps.sessions ?? new SessionStore(clock);
  const buffer = deps.buffer ?? new AuditBuffer(clock);
  const logger = deps.logger;
  const agents: AgentsDeps = {
    registry: deps.agents?.registry ?? agentRegistry(deps.paths),
    manager: deps.agents?.manager ?? new RunManager({ clock }),
  };
  // Sự kiện `cr.approved` của CMP-10: giai đoạn 5 gắn dấu cần rà lại cho TSK (TSK-122).
  const events = deps.projectContext?.events ?? stageEvents();
  const projectContext: Partial<ProjectContext> = { ...deps.projectContext, events };
  const full = { ...deps, projectContext, clock, sessions, buffer, agents };

  const app = Fastify({
    logger: false,
    bodyLimit: 20 * 1024 * 1024,
    ajv: {
      customOptions: {
        // Thuộc tính lạ bị từ chối (SYS-02), không bị lặng lẽ bỏ đi.
        removeAdditional: false,
        allErrors: true,
        // openapi.yaml có các khóa mở rộng `x-ddd`, `x-cmp`, `x-store` trong lược đồ.
        strict: false,
      },
    },
  });
  // Thân yêu cầu nhận application/json và multipart/form-data (điểm cuối tải tệp lên).
  app.removeContentTypeParser('text/plain');
  registerMultipart(app);
  await app.register(fastifyCookie);

  app.addHook('onRequest', async (request, reply) => {
    const path = request.url.split('?')[0] ?? '/';
    for (const [k, v] of Object.entries(securityHeadersFor(path))) reply.header(k, v);
    const origin = request.headers.origin;
    if (!checkRequestOrigin(request.method, request.headers.host, origin, deps.port)) {
      return send(reply, appError('SYS-05', {}), 'vi');
    }
    if (!request.url.startsWith(`${API_PREFIX}/`)) return;
    // Phiên bản bản build trên mọi phản hồi API, kể cả 401: chụp ảnh hướng dẫn (giai đoạn 8) đối chiếu bản
    // build đang chạy của môi trường SIT là một bản cài SDLC Studio mà không cần phiên (CR-016).
    reply.header(VERSION_HEADER, deps.version);
    const op = (request.routeOptions.config as { operationId?: string } | undefined)?.operationId;
    if (op !== undefined && PUBLIC_OPERATIONS.includes(op)) return;
    if (!sessions.touch(request.cookies[SESSION_COOKIE])) {
      return send(reply, appError('SYS-04', {}), 'vi');
    }
  });

  app.addHook('onResponse', async (request, reply) => {
    logger?.info(
      {
        method: request.method,
        path: request.url.split('?')[0],
        status: reply.statusCode,
        ms: Math.round(reply.elapsedTime),
      },
      'request',
    );
  });

  app.setErrorHandler(async (error: FastifyError, request, reply) => {
    const config = await readInstallConfig(deps.paths);
    const lang = languageOf(config.ok ? config.value : undefined);
    if (error instanceof AppErrorResponse) return send(reply, error.appError, lang);
    if (error.validation) return send(reply, validationError(error), lang);
    if (error.code?.startsWith('FST_ERR_CTP_') || error.statusCode === 415) {
      return send(reply, appError('SYS-02', { fields: 'content-type' }), lang);
    }
    if (error.statusCode !== undefined && error.statusCode >= 400 && error.statusCode < 500) {
      return send(reply, appError('SYS-02', {}), lang);
    }
    logger?.error({ err: error, path: request.url.split('?')[0] }, 'unexpected error');
    return send(reply, appError('SYS-01', {}), lang);
  });

  const spec = specFor(loadSpec(deps.specPath), routes);
  await app.register(openapiGlue, {
    specification: spec,
    operationResolver: (operationId: string) => {
      const handler = routes[operationId];
      if (handler === undefined) throw new Error(`Điểm cuối chưa làm: ${operationId}`);
      const options = {
        config: { operationId },
        handler: async (request: FastifyRequest, reply: FastifyReply) => {
          const config = await readInstallConfig(deps.paths);
          if (!config.ok) throw new AppErrorResponse(config.error);
          const ctx: ProjectContext = {
            paths: deps.paths,
            clock,
            buffer,
            ...projectContext,
          };
          const call: Call = {
            request,
            deps: full,
            config: config.value,
            lang: languageOf(config.value),
            ctx,
            body: (request.body ?? {}) as Record<string, unknown>,
            params: (request.params ?? {}) as Record<string, string>,
            query: (request.query ?? {}) as Record<string, unknown>,
          };
          let result: Result<Outcome>;
          try {
            const run = await withTimings(() => handler(call));
            result = run.value;
            // Thời gian theo phần (TSK-114; NFR-09), xem trong công cụ phát triển của trình duyệt.
            if (run.timings.size > 0)
              reply.header('Server-Timing', serverTimingHeader(run.timings));
          } catch (e) {
            if (isAppError(e)) throw new AppErrorResponse(e);
            throw e;
          }
          if (!result.ok) {
            if (httpStatusOf(result.error.code) === 500) {
              logger?.error({ err: result.error.cause, error: result.error }, 'core error');
            }
            return send(reply, result.error, call.lang);
          }
          const out = result.value;
          if (out.session !== undefined) {
            reply.setCookie(SESSION_COOKIE, out.session, {
              httpOnly: true,
              sameSite: 'strict',
              path: '/',
            });
          }
          if (out.sse !== undefined) {
            reply.hijack();
            reply.raw.writeHead(200, {
              ...securityHeadersFor(request.url.split('?')[0] ?? '/'),
              'Content-Type': 'text/event-stream; charset=utf-8',
              'Cache-Control': 'no-cache',
              Connection: 'keep-alive',
              'X-Accel-Buffering': 'no',
            });
            out.sse(reply.raw, request);
            return reply;
          }
          reply.code(out.status ?? 200);
          if (out.file !== undefined) {
            return reply
              .type(out.file.contentType)
              .header('Content-Disposition', attachmentHeader(out.file.fileName))
              .send(Buffer.from(out.file.data));
          }
          if (out.json !== undefined) {
            return reply.type('application/json; charset=utf-8').send(out.json);
          }
          return out.body === undefined ? reply.send() : reply.send(out.body);
        },
      };
      // `config` là phần mở rộng của tùy chọn tuyến mà kiểu của fastify-openapi-glue không khai báo.
      return options as unknown as RouteOptions;
    },
  });

  // Prototype của giai đoạn 4 tại `/prototype/{projectId}/` (TSK-099).
  await registerPrototype(app, {
    paths: deps.paths,
    sessions,
    clock,
    projectContext,
  });
  // Tệp ảnh chụp của giai đoạn 4 dưới `/api` (TSK-102).
  await registerScreenshotFiles(app, {
    paths: deps.paths,
    clock,
    projectContext,
  });
  await registerStatic(app, deps.staticDir);

  // Lần chạy tác tử còn `running` từ lần chạy máy chủ trước là mồ côi: đóng với SYS-01 (TSK-052).
  app.addHook('onReady', async () => {
    await closeOrphans(full);
    if (deps.warmCache === true) {
      void warmProjects({ paths: deps.paths, ...projectContext });
    }
  });

  if (deps.auditFlushTimer !== false) {
    const timer = setInterval(() => {
      void flushAudit(app, full);
    }, AUDIT_FLUSH_POLL_MS);
    timer.unref();
    app.addHook('onClose', async () => {
      clearInterval(timer);
      await flushAudit(app, full, true);
    });
  }
  return app;
}

/** Đóng bản ghi lần chạy mồ côi của mọi dự án đã đăng ký; lỗi của một dự án không chặn dự án khác. */
export async function closeOrphans(
  deps: Pick<Call['deps'], 'paths' | 'clock' | 'agents'>,
): Promise<string[]> {
  const config = await readInstallConfig(deps.paths);
  if (!config.ok) return [];
  const user = config.value.localUser;
  const author = user
    ? { name: user.displayName, email: userEmail(user) }
    : { name: 'SDLC Studio', email: 'sdlc-studio@localhost' };
  const closed: string[] = [];
  for (const p of config.value.projects) {
    const repo = await openRepo(p.repoPath);
    if (!repo.ok) continue;
    const done = await closeOrphanRuns(
      repo.value,
      deps.agents.manager.activeIds(),
      author,
      deps.clock,
    );
    if (done.ok) closed.push(...done.value);
  }
  return closed;
}

/**
 * Ghi các dòng lưu vết của thao tác bị từ chối đã chờ quá 60 giây (hoặc mọi dòng khi `all`) bằng
 * một commit `audit.flush`, tác giả là người dùng cục bộ.
 */
export async function flushAudit(
  app: FastifyInstance,
  deps: Pick<Call['deps'], 'paths' | 'buffer'>,
  all = false,
): Promise<void> {
  const config = await readInstallConfig(deps.paths);
  const user = config.ok ? config.value.localUser : undefined;
  if (user === undefined) return;
  const author = { name: user.displayName, email: userEmail(user) };
  const roots = all
    ? config.ok
      ? config.value.projects.map((p) => p.repoPath)
      : []
    : deps.buffer.due();
  for (const root of roots) {
    const repo = await openRepo(root);
    if (!repo.ok || deps.buffer.pendingCount(repo.value) === 0) continue;
    const done = await deps.buffer.flush(repo.value, author);
    if (!done.ok) app.log.warn({ code: done.error.code }, 'audit flush failed');
  }
}
