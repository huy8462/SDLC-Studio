/**
 * Phục vụ prototype của giai đoạn 4 tại `/prototype/{projectId}/` (mục 5.3 của DDD-04; dòng "Tệp
 * tĩnh" ở mục 7 của DDD tổng quan; TSK-099).
 *
 * Tệp đọc từ git tại commit nội dung của cổng 4 (commit gần nhất chạm `docs/UIUX`), chỉ đọc. Chỉ tệp
 * nằm dưới `docs/UIUX/prototype/` được trả; tệp ngoài thư mục đó và đường dẫn có `..` trả 404. Phản
 * hồi mang CSP của `PROTOTYPE_HEADERS` (`sandbox allow-scripts`, không có `allow-same-origin`) và không
 * đặt cookie. Kiểm `Host` của `app.ts` vẫn áp dụng.
 *
 * Mã truy cập trong đường dẫn: khung `iframe` có `sandbox` của SCR-50 có nguồn gốc ẩn, nên yêu cầu tệp
 * con của trang (script, CSS, ảnh) không mang cookie phiên. Để trang khác không nhúng được tệp của
 * prototype bằng `<script src>` (đọc chéo nguồn gốc), đường dẫn không có mã chỉ được trả khi yêu cầu có
 * phiên hợp lệ và người dùng có `project.read`: máy chủ chuyển hướng tới cùng tệp dưới
 * `/prototype/{projectId}/~<hạn>.<mã>/`, mã là HMAC của dự án và hạn với khóa ngẫu nhiên của tiến trình.
 * Đường dẫn tương đối trong trang giữ mã đó, nên tệp con được trả không cần cookie. Mã sai, hết hạn hay
 * của dự án khác: 404.
 */
import { Buffer } from 'node:buffer';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

import { contentCommitOf } from '@sdlc-studio/core/gate';
import { readInstallConfig, type InstallPaths } from '@sdlc-studio/core/install';
import { appError, systemClock, type AppError, type Clock } from '@sdlc-studio/core/kernel';
import { authorize, openProject, type ProjectContext } from '@sdlc-studio/core/project';
import {
  PROTOTYPE_HEADERS,
  PROTOTYPE_ROUTE_PREFIX,
  prototypeRest,
  readPrototypeFile,
  resolvePrototypePath,
} from '@sdlc-studio/stage-s4';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

import { projectAndActor } from './actor.js';
import { errorBody, httpStatusOf } from './errors.js';
import { SESSION_COOKIE, SESSION_IDLE_MS, type SessionStore } from './session.js';

/** Cổng có tệp prototype. */
export const PROTOTYPE_GATE = 4;

/** Thời hạn của một mã truy cập prototype (bằng thời gian phiên không hoạt động). */
export const PROTOTYPE_TOKEN_TTL_MS = SESSION_IDLE_MS;

const TOKEN_SEGMENT = /^~([0-9a-z]{1,12})\.([0-9a-f]{32})(?:\/|$)/;

/** Bộ cấp và kiểm mã truy cập prototype với một khóa bí mật. */
export interface PrototypeTokens {
  /** Đoạn đường dẫn `~<hạn>.<mã>` cho dự án. */
  issue(projectId: string): string;
  /** Phần đường dẫn sau mã khi `rest` bắt đầu bằng mã hợp lệ của dự án; không thì `undefined`. */
  strip(projectId: string, rest: string): string | undefined;
  /** `rest` có bắt đầu bằng một đoạn mang dạng mã (dù hợp lệ hay không). */
  hasToken(rest: string): boolean;
}

/** Bộ mã truy cập với `secret` (mặc định 32 byte ngẫu nhiên của tiến trình). */
export function prototypeTokens(
  clock: Clock = systemClock,
  secret: Buffer = randomBytes(32),
): PrototypeTokens {
  const mac = (projectId: string, exp: string) =>
    createHmac('sha256', secret).update(`${projectId}\n${exp}`).digest('hex').slice(0, 32);
  return {
    issue: (projectId) => {
      const exp = Math.floor((clock.now().getTime() + PROTOTYPE_TOKEN_TTL_MS) / 1000).toString(36);
      return `~${exp}.${mac(projectId, exp)}`;
    },
    strip: (projectId, rest) => {
      const m = TOKEN_SEGMENT.exec(rest);
      if (!m?.[1] || !m[2]) return undefined;
      if (parseInt(m[1], 36) * 1000 <= clock.now().getTime()) return undefined;
      const want = Buffer.from(mac(projectId, m[1]), 'hex');
      const given = Buffer.from(m[2], 'hex');
      if (want.length !== given.length || !timingSafeEqual(want, given)) return undefined;
      return rest.slice(m[0].length);
    },
    hasToken: (rest) => rest.startsWith('~'),
  };
}

export interface PrototypeDeps {
  readonly paths: InstallPaths;
  readonly sessions: SessionStore;
  readonly clock?: Clock;
  /** Phần bối cảnh của CMP-05 mà kiểm thử ghi đè, như các điểm cuối khác. */
  readonly projectContext?: Partial<ProjectContext>;
  readonly tokens?: PrototypeTokens;
}

function notFound(reply: FastifyReply): FastifyReply {
  return fail(reply, appError('SYS-03', {}));
}

function fail(reply: FastifyReply, error: AppError): FastifyReply {
  return reply
    .headers(PROTOTYPE_HEADERS)
    .code(httpStatusOf(error.code))
    .type('application/json; charset=utf-8')
    .send(errorBody(error, 'vi'));
}

/** Đăng ký đường `GET /prototype/:projectId/*` (Fastify tự thêm HEAD). */
export async function registerPrototype(app: FastifyInstance, deps: PrototypeDeps): Promise<void> {
  const clock = deps.clock ?? systemClock;
  const tokens = deps.tokens ?? prototypeTokens(clock);

  /** Phiên hợp lệ và quyền `project.read`: chuyển hướng tới đường dẫn có mã. */
  const grant = async (
    request: FastifyRequest,
    reply: FastifyReply,
    projectId: string,
    rest: string,
  ) => {
    if (!deps.sessions.touch(request.cookies[SESSION_COOKIE]))
      return fail(reply, appError('SYS-04', {}));
    const config = await readInstallConfig(deps.paths);
    if (!config.ok) return fail(reply, config.error);
    const ctx: ProjectContext = { paths: deps.paths, clock, ...deps.projectContext };
    const p = await projectAndActor({ config: config.value, ctx, params: { projectId } });
    if (!p.ok) return p.error.code === 'SYS-03' ? notFound(reply) : fail(reply, p.error);
    const allowed = authorize(p.value.actor, 'project.read');
    if (!allowed.ok) return fail(reply, allowed.error);
    const query = request.url.includes('?') ? request.url.slice(request.url.indexOf('?')) : '';
    return reply
      .headers(PROTOTYPE_HEADERS)
      .header('Cache-Control', 'no-store')
      .redirect(
        `${PROTOTYPE_ROUTE_PREFIX}/${encodeURIComponent(projectId)}/${tokens.issue(projectId)}/${rest}${query}`,
        302,
      );
  };

  const handler = async (request: FastifyRequest, reply: FastifyReply) => {
    const projectId = (request.params as { projectId?: string }).projectId ?? '';
    const rest = prototypeRest(request.url, projectId);
    if (rest === undefined) return notFound(reply);
    if (!tokens.hasToken(rest)) {
      if (resolvePrototypePath(rest) === undefined) return notFound(reply);
      return grant(request, reply, projectId, rest);
    }
    const inner = tokens.strip(projectId, rest);
    const file = inner === undefined ? undefined : resolvePrototypePath(inner);
    if (file === undefined) return notFound(reply);
    const opened = await openProject({ paths: deps.paths }, projectId);
    if (!opened.ok)
      return opened.error.code === 'SYS-03' ? notFound(reply) : fail(reply, opened.error);
    const commit = await contentCommitOf(opened.value.repo, 'HEAD', PROTOTYPE_GATE);
    if (!commit.ok) return notFound(reply);
    const read = await readPrototypeFile(opened.value.repo, commit.value, file);
    if (!read.ok || read.value === undefined) return notFound(reply);
    return reply
      .headers(PROTOTYPE_HEADERS)
      .header('ETag', `"${read.value.blobHash}"`)
      .type(read.value.contentType)
      .send(Buffer.from(read.value.data));
  };
  app.get(`${PROTOTYPE_ROUTE_PREFIX}/:projectId/*`, handler);
  // Không có dấu `/` cuối: chuyển về mục lục của prototype để đường dẫn tương đối đúng.
  app.get(`${PROTOTYPE_ROUTE_PREFIX}/:projectId`, async (request, reply) => {
    const projectId = (request.params as { projectId?: string }).projectId ?? '';
    return reply
      .headers(PROTOTYPE_HEADERS)
      .redirect(`${PROTOTYPE_ROUTE_PREFIX}/${encodeURIComponent(projectId)}/`, 301);
  });
}
