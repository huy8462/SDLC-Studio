/**
 * `testConnection` của API-01 (mục 5.7 của DDD-00; FR-AIC-02): một phiên một lượt với câu lệnh cố
 * định, không công cụ, thời gian chờ 30 giây, không gọi lại. Không dùng `claude auth status` thay
 * cho phiên thật (phép thử TSK-003, mục 4.3).
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { readInstallConfig, updateInstallConfig, type InstallPaths } from '../install/index.js';
import { err, ok, timestamp, type AppError, type Result } from '../kernel/index.js';
import { NO_PROJECT } from './guard.js';
import {
  validateConnection,
  type ClaudeConnection,
  type ConnectionTestResult,
  type TestOutcome,
} from './model.js';
import { runSession, type SessionDeps } from './session.js';

export const TEST_PROMPT = 'Reply with exactly one word: OK';
export const TEST_TIMEOUT_MS = 30_000;

/** Phụ thuộc của các thao tác kết nối. */
export interface ConnectionDeps extends Omit<
  SessionDeps,
  'modelCallLog' | 'apiKey' | 'claudePath'
> {
  readonly paths: InstallPaths;
  /** Thư mục tạm cho phiên kiểm tra; mặc định thư mục tạm của hệ điều hành. */
  readonly tmpDir?: string;
}

/** Kết quả một lần kiểm tra, chưa ghi vào cấu hình. */
export interface ConnectionCheck {
  readonly result: ConnectionTestResult;
  readonly claudeCodeVersion?: string;
  /** Lỗi tương ứng khi `outcome` khác `ok`. */
  readonly error?: AppError;
}

function outcomeOf(code: string | undefined): TestOutcome {
  switch (code) {
    case undefined:
      return 'ok';
    case 'ERR-AIC-01':
      return 'claude_code_missing';
    case 'ERR-AIC-02':
      return 'auth_failed';
    case 'ERR-AIC-03':
      return 'quota_exceeded';
    default:
      return 'unreachable';
  }
}

/**
 * Kiểm tra một kết nối (đã lưu hoặc đang định lưu) mà không ghi cấu hình. `apiKey` là khóa chưa lưu
 * vào kho bí mật. Mô hình kiểm tra là mô hình đầu tiên của danh sách; Claude Code báo không có mô
 * hình đó thì trả ERR-AIC-04.
 */
export async function checkConnection(
  connection: ClaudeConnection,
  deps: ConnectionDeps,
  options: { readonly apiKey?: string; readonly claudePath?: string } = {},
): Promise<Result<ConnectionCheck>> {
  const model = connection.models[0];
  if (model === undefined) return err('SYS-02', { field: 'models' });
  let cwd: string;
  try {
    cwd = await mkdtemp(join(deps.tmpDir ?? tmpdir(), 'sdlc-claude-test-'));
  } catch (e) {
    return err('SYS-01', { reason: 'mkdtemp' }, e);
  }
  try {
    const run = await runSession(
      connection,
      {
        model,
        allowedTools: [],
        prompt: TEST_PROMPT,
        cwd,
        projectCode: NO_PROJECT,
        stage: 0,
        timeoutMs: TEST_TIMEOUT_MS,
        retry: false,
      },
      {
        ...deps,
        modelCallLog: deps.paths.modelCallLog,
        ...(options.apiKey !== undefined ? { apiKey: options.apiKey } : {}),
        ...(options.claudePath !== undefined ? { claudePath: options.claudePath } : {}),
      },
    );
    if (!run.ok) {
      if (run.error.code === 'ERR-AIC-01') {
        return ok({
          result: { at: timestamp(deps.clock), outcome: 'auth_failed' },
          error: run.error,
        });
      }
      return run;
    }
    if (run.value.errorCode === 'ERR-AIC-04') return err('ERR-AIC-04', { model });
    const outcome = outcomeOf(run.value.errorCode);
    return ok({
      result: { at: timestamp(deps.clock), outcome },
      ...(run.value.claudeCodeVersion !== undefined
        ? { claudeCodeVersion: run.value.claudeCodeVersion }
        : {}),
      ...(run.value.error !== undefined && outcome !== 'ok' ? { error: run.value.error } : {}),
    });
  } finally {
    await rm(cwd, { recursive: true, force: true }).catch(() => undefined);
  }
}

/**
 * Kiểm tra kết nối đã lưu (nút "Kiểm tra" ở SCR-20) và ghi `lastTest`, `claudeCodeVersion` vào
 * `config.yaml`. Chưa cấu hình: ERR-AIC-01.
 */
export async function testConnection(deps: ConnectionDeps): Promise<Result<ConnectionTestResult>> {
  const config = await readInstallConfig(deps.paths);
  if (!config.ok) return config;
  const raw = config.value.connection;
  if (raw === undefined) return err('ERR-AIC-01', {});
  const current = validateConnection(raw, { code: 'SYS-01', file: deps.paths.config });
  if (!current.ok) return current;
  const checked = await checkConnection(current.value, deps, {
    ...(config.value.claudePath !== undefined ? { claudePath: config.value.claudePath } : {}),
  });
  if (!checked.ok) return checked;
  const { result, claudeCodeVersion } = checked.value;
  const saved = await updateInstallConfig(deps.paths, (c) => {
    if (c.connection === undefined) return err('ERR-AIC-01', {});
    return ok({
      ...c,
      connection: {
        ...c.connection,
        lastTest: result,
        ...(claudeCodeVersion !== undefined ? { claudeCodeVersion } : {}),
      },
    });
  });
  if (!saved.ok) return saved;
  return ok(result);
}
