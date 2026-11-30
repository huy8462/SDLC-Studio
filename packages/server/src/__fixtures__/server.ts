/** Máy chủ kiểm thử: thư mục dữ liệu tạm, đồng hồ giả, bảng kiểm công cụ giả. */
import { createTempRepo, removeDir, tempDir, type TempRepo } from '@sdlc-studio/core/testing';
import { installPaths, MemorySecretStore, type InstallPaths } from '@sdlc-studio/core/install';
import { FakeClock } from '@sdlc-studio/core/kernel';
import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormatsModule from 'ajv-formats';
import type { FastifyInstance, InjectOptions, LightMyRequestResponse } from 'fastify';

import { buildApp, loadSpec, type RouteTable, type ServerDeps } from '../app.js';
import { ROUTES } from '../routes/index.js';
import { SessionStore } from '../session.js';

export const PORT = 4680;
export const HOST = `127.0.0.1:${PORT}`;
export const ORIGIN = `http://${HOST}`;

export interface TestServer {
  readonly app: FastifyInstance;
  readonly paths: InstallPaths;
  readonly clock: FakeClock;
  readonly sessions: SessionStore;
  /** Gọi với Host, Origin đúng và cookie phiên (nếu đã đăng nhập). */
  call(options: InjectOptions): Promise<LightMyRequestResponse>;
  /** Đổi một mã khởi động mới lấy cookie phiên cho `call`. */
  login(): Promise<void>;
  dispose(): Promise<void>;
}

export async function createTestServer(
  overrides: Partial<ServerDeps> = {},
  routes: RouteTable = ROUTES,
): Promise<TestServer> {
  const dir = tempDir('sdlc máy chủ ');
  const paths = installPaths(dir);
  const clock = new FakeClock(new Date('2026-11-29T12:00:00Z'));
  const sessions = new SessionStore(clock);
  const app = await buildApp(
    {
      paths,
      port: PORT,
      version: '0.0.0-test',
      clock,
      sessions,
      auditFlushTimer: false,
      doctorDeps: async () => ({
        dataDir: dir,
        secretStore: new MemorySecretStore(),
        nodeVersion: '24.21.0',
        runCommand: async (file) =>
          file === 'git'
            ? { code: 0, stdout: 'git version 2.55.0' }
            : { code: 0, stdout: '2.1.332 (Claude Code)' },
        chromiumPath: async () => undefined,
      }),
      ...overrides,
    },
    routes,
  );
  let cookie: string | undefined;
  const call = (options: InjectOptions): Promise<LightMyRequestResponse> =>
    app.inject({
      ...options,
      headers: {
        host: HOST,
        origin: ORIGIN,
        ...(cookie ? { cookie } : {}),
        ...(options.headers ?? {}),
      },
    });
  return {
    app,
    paths,
    clock,
    sessions,
    call,
    login: async () => {
      const token = sessions.issueBootToken();
      const r = await call({
        method: 'POST',
        url: '/api/v1/session/exchange',
        payload: { token },
      });
      const set = r.cookies.find((c) => c.name === 'sdlc_session');
      if (r.statusCode !== 204 || set === undefined) throw new Error(`login ${r.statusCode}`);
      cookie = `sdlc_session=${set.value}`;
    },
    dispose: async () => {
      await app.close();
      removeDir(dir);
    },
  };
}

const addFormats = ((addFormatsModule as unknown as { default?: unknown }).default ??
  addFormatsModule) as unknown as (ajv: Ajv2020) => Ajv2020;

const spec = loadSpec() as {
  paths: Record<string, Record<string, OperationSpec>>;
  components: Record<string, unknown>;
};

interface OperationSpec {
  operationId?: string;
  responses?: Record<string, { content?: Record<string, { schema?: unknown }>; $ref?: string }>;
}

const ajv = addFormats(new Ajv2020({ strict: false, allErrors: true }));

/** Kiểm thân phản hồi theo lược đồ của `operationId` và mã HTTP trong openapi.yaml. */
export function matchesContract(
  operationId: string,
  status: number,
  body: unknown,
): { ok: boolean; errors: string } {
  const op = Object.values(spec.paths)
    .flatMap((item) => Object.values(item))
    .find((o) => o.operationId === operationId);
  if (op === undefined) return { ok: false, errors: `không có ${operationId}` };
  let response = op.responses?.[String(status)];
  if (response === undefined) return { ok: false, errors: `${operationId} không khai báo ${status}` };
  if (response.$ref) {
    const name = response.$ref.split('/').pop() ?? '';
    response = (spec.components['responses'] as Record<string, typeof response>)[name];
  }
  const schema = response?.content?.['application/json']?.schema;
  if (schema === undefined) {
    return body === undefined || body === ''
      ? { ok: true, errors: '' }
      : { ok: false, errors: 'không có lược đồ mà có thân' };
  }
  const validate = ajv.compile({ components: spec.components, ...(schema as object) });
  const ok = validate(body);
  return { ok, errors: ok ? '' : ajv.errorsText(validate.errors) };
}

/** Thiết lập lần đầu và tạo dự án `SDLC-STUDIO` trên một repo tạm chứa `files` (đã đăng nhập). */
export async function setupProject(
  server: TestServer,
  files: Readonly<Record<string, string>>,
  code = 'SDLC-STUDIO',
): Promise<TempRepo> {
  await server.login();
  const setup = await server.call({
    method: 'POST',
    url: '/api/v1/setup',
    payload: { displayName: 'Huy', email: 'huy@example.invalid', uiLanguage: 'vi' },
  });
  if (setup.statusCode !== 201 && setup.statusCode !== 409) {
    throw new Error(`setup ${setup.statusCode} ${setup.body}`);
  }
  const t = await createTempRepo();
  if (Object.keys(files).length > 0) await t.write(files);
  const r = await server.call({
    method: 'POST',
    url: '/api/v1/projects',
    payload: {
      code,
      name: 'SDLC Studio',
      repoPath: t.repo.root,
      riskLevel: 'medium',
      domainPack: 'default',
      sourceLanguage: 'vi',
    },
  });
  if (r.statusCode !== 201) throw new Error(`createProject ${r.statusCode} ${r.body}`);
  return t;
}
