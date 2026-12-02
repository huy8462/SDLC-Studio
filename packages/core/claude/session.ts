/**
 * `runSession` của API-01 (mục 5.7 của DDD-00): chạy một phiên `claude` với biến môi trường theo
 * danh sách cho phép, chuẩn hóa luồng thành `StepEvent`, ánh xạ lỗi và gọi lại.
 *
 * Pha 0 dùng hàm này cho kiểm tra kết nối; điều phối tác tử (CMP-06) thuộc Pha 1.
 */
import { realpathSync } from 'node:fs';

import type { SecretStore } from '../install/index.js';
import { err, ok, type AppError, type Result } from '../kernel/index.js';
import { buildArgs, type SessionFlags } from './cli-flags.js';
import { classify, RETRY_DELAYS_MS } from './errors.js';
import { launchClaude, type GuardDeps } from './guard.js';
import {
  API_KEY_SECRET,
  type ClaudeConnection,
  type RunStatus,
  type StepEvent,
  type Usage,
} from './model.js';
import { StreamNormalizer } from './normalize.js';

/** Biến môi trường được truyền cho tiến trình con (mục 5.7 của DDD-00, yêu cầu thay đổi số 12). */
export const ENV_ALLOWLIST: readonly string[] = [
  'PATH',
  'HOME',
  'USERPROFILE',
  'APPDATA',
  'LANG',
  'TMP',
  'TEMP',
  // Biến proxy, kể cả chứng chỉ gốc của proxy.
  'HTTP_PROXY',
  'HTTPS_PROXY',
  'NO_PROXY',
  'NODE_EXTRA_CA_CERTS',
  'SSL_CERT_FILE',
  // Thư mục cấu hình riêng của Claude Code, nơi Claude Code tự giữ phiên đăng nhập thuê bao.
  'CLAUDE_CONFIG_DIR',
];

/** Biến báo Claude Code đọc khóa API từ ống số 3 (phép thử TSK-112). */
export const API_KEY_FD_VAR = 'CLAUDE_CODE_API_KEY_FILE_DESCRIPTOR';
export const API_KEY_FD = '3';

/**
 * Biến môi trường của tiến trình con: chỉ các biến trong danh sách cho phép (biến proxy nhận cả
 * chữ thường). Khi dùng khóa API, khóa không nằm trong biến môi trường mà đi qua ống số 3
 * (`ClaudeCommand.secret`); môi trường chỉ có `CLAUDE_CODE_API_KEY_FILE_DESCRIPTOR=3`. Claude Code
 * đọc ống một lần và không truyền biến này cho lệnh con, nên lệnh do tác tử chạy không thấy khóa
 * (TSK-112, cờ bảo mật 1 của review cổng 3). Trên Windows tên biến không phân biệt hoa thường.
 */
export function childEnv(
  source: NodeJS.ProcessEnv,
  apiKey: string | undefined,
  platform: NodeJS.Platform = process.platform,
): Record<string, string> {
  const out: Record<string, string> = {};
  const keys = Object.keys(source);
  const wanted = new Set(ENV_ALLOWLIST.map((n) => n.toLowerCase()));
  for (const key of keys) {
    const value = source[key];
    if (value === undefined) continue;
    const lower = key.toLowerCase();
    const proxy = lower === 'http_proxy' || lower === 'https_proxy' || lower === 'no_proxy';
    const allowed = platform === 'win32' || proxy ? wanted.has(lower) : ENV_ALLOWLIST.includes(key);
    if (allowed) out[key] = value;
  }
  if (apiKey !== undefined) out[API_KEY_FD_VAR] = API_KEY_FD;
  return out;
}

/** Biến tác giả của git cho commit do tác tử tạo. */
export function gitAuthorEnv(author: {
  readonly name: string;
  readonly email: string;
}): Record<string, string> {
  return {
    GIT_AUTHOR_NAME: author.name,
    GIT_AUTHOR_EMAIL: author.email,
    GIT_COMMITTER_NAME: author.name,
    GIT_COMMITTER_EMAIL: author.email,
  };
}

/** Yêu cầu một phiên. */
export interface SessionRequest extends Omit<SessionFlags, 'addDirs' | 'systemPromptFile'> {
  /** Chỉ dẫn của lần chạy (đầu vào chuẩn). */
  readonly prompt: string;
  readonly cwd: string;
  readonly addDirs?: readonly string[];
  readonly systemPromptFile?: string;
  readonly projectCode: string;
  readonly stage: number;
  readonly runId?: string;
  /** Thời gian chờ của mỗi lần tạo tiến trình. */
  readonly timeoutMs?: number;
  /** `false`: không gọi lại (kiểm tra kết nối). */
  readonly retry?: boolean;
  readonly onEvent?: (event: StepEvent) => void;
  /**
   * Tác giả của commit do tác tử tự tạo (tác tử `code`, TSK-127): đặt `GIT_AUTHOR_*` và
   * `GIT_COMMITTER_*` cho tiến trình con, để commit trên nhánh TSK mang tên người giao việc.
   */
  readonly gitAuthor?: { readonly name: string; readonly email: string };
  /** Nút Dừng. */
  readonly signal?: AbortSignal;
}

export interface SessionDeps extends GuardDeps {
  readonly secretStore: SecretStore;
  /** Biến môi trường của máy chủ; mặc định `process.env`. */
  readonly env?: NodeJS.ProcessEnv;
  readonly platform?: NodeJS.Platform;
  /** Khóa API chưa lưu (kiểm tra khi lưu kết nối); có thì không đọc kho bí mật. */
  readonly apiKey?: string;
  readonly sleep?: (ms: number) => Promise<void>;
  /** Chuẩn hóa đường dẫn về dạng dài; mặc định `fs.realpathSync.native`. */
  readonly realpath?: (path: string) => string;
}

/** Kết quả của `runSession` (đầu ra của `claude.runSession`). */
export interface SessionResult {
  readonly status: RunStatus;
  readonly filesWritten: readonly string[];
  readonly events: readonly StepEvent[];
  readonly usage: Usage;
  readonly errorCode?: string;
  readonly error?: AppError;
  readonly claudeCodeVersion?: string;
  /** Số lần tạo tiến trình. */
  readonly attempts: number;
}

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

async function apiKeyFor(
  connection: ClaudeConnection,
  deps: SessionDeps,
): Promise<Result<string | undefined>> {
  if (connection.mode !== 'api_key') return ok(undefined);
  if (deps.apiKey !== undefined) return ok(deps.apiKey);
  const stored = await deps.secretStore.get(connection.secretRef ?? API_KEY_SECRET);
  if (!stored.ok) return stored;
  if (stored.value === undefined || stored.value === '') {
    return err('ERR-AIC-01', { reason: 'api_key_missing' });
  }
  return ok(stored.value);
}

function longPaths(
  request: SessionRequest,
  realpath: (p: string) => string,
): Result<{ cwd: string; addDirs: string[]; systemPromptFile?: string }> {
  const one = (p: string): string => realpath(p);
  try {
    return ok({
      cwd: one(request.cwd),
      addDirs: (request.addDirs ?? []).map(one),
      ...(request.systemPromptFile !== undefined
        ? { systemPromptFile: one(request.systemPromptFile) }
        : {}),
    });
  } catch (e) {
    return err('SYS-01', { reason: 'realpath' }, e);
  }
}

/**
 * Chạy một phiên. Lỗi trước khi tạo tiến trình (ERR-AIC-01 thiếu khóa, ERR-AIC-04 mô hình ngoài
 * danh sách, kho bí mật hỏng) trả `err`; lỗi của phiên trả `ok` với `status: error` và `errorCode`,
 * như đầu ra của API-01. Lỗi tạm thời được gọi lại tối đa 3 lần (5, 15, 45 giây) khi phiên chưa ghi
 * tệp nào.
 */
export async function runSession(
  connection: ClaudeConnection,
  request: SessionRequest,
  deps: SessionDeps,
): Promise<Result<SessionResult>> {
  if (!connection.models.includes(request.model)) {
    return err('ERR-AIC-04', { model: request.model });
  }
  const key = await apiKeyFor(connection, deps);
  if (!key.ok) return key;
  const paths = longPaths(request, deps.realpath ?? realpathSync.native);
  if (!paths.ok) return paths;
  const args = buildArgs(
    {
      model: request.model,
      allowedTools: request.allowedTools,
      addDirs: paths.value.addDirs,
      ...(request.permissionMode !== undefined ? { permissionMode: request.permissionMode } : {}),
      ...(paths.value.systemPromptFile !== undefined
        ? { systemPromptFile: paths.value.systemPromptFile }
        : {}),
    },
    connection.claudeCodeVersion,
  );
  const env = {
    ...childEnv(deps.env ?? process.env, key.value, deps.platform),
    ...(request.gitAuthor ? gitAuthorEnv(request.gitAuthor) : {}),
  };
  const sleep = deps.sleep ?? defaultSleep;
  const events: StepEvent[] = [];
  let seq = 0;
  let attempts = 0;
  for (;;) {
    const launched = await launchClaude(
      {
        connection,
        model: request.model,
        projectCode: request.projectCode,
        stage: request.stage,
        ...(request.runId !== undefined ? { runId: request.runId } : {}),
        command: {
          args,
          cwd: paths.value.cwd,
          env,
          input: request.prompt,
          ...(key.value !== undefined ? { secret: key.value } : {}),
        },
      },
      deps,
    );
    if (!launched.ok) return launched;
    attempts += 1;
    const proc = launched.value;
    const normalizer = new StreamNormalizer(connection.mode, deps.clock, seq);
    let timedOut = false;
    let stopped = request.signal?.aborted ?? false;
    const onAbort = (): void => {
      stopped = true;
      proc.kill();
    };
    if (stopped) proc.kill();
    request.signal?.addEventListener('abort', onAbort, { once: true });
    const timer =
      request.timeoutMs !== undefined
        ? setTimeout(() => {
            timedOut = true;
            proc.kill();
          }, request.timeoutMs)
        : undefined;
    try {
      for await (const line of proc.lines) {
        for (const event of normalizer.push(line)) {
          events.push(event);
          request.onEvent?.(event);
        }
      }
    } catch {
      // Luồng bị cắt khi tiến trình bị dừng: kết luận theo những gì đã đọc.
    }
    const exit = await proc.exit;
    if (timer !== undefined) clearTimeout(timer);
    request.signal?.removeEventListener('abort', onAbort);
    seq = normalizer.seq;
    const signals = normalizer.signals;
    const verdict = classify(signals, {
      ...(exit.exitCode !== undefined ? { exitCode: exit.exitCode } : {}),
      ...(exit.spawnErrorCode !== undefined ? { spawnErrorCode: exit.spawnErrorCode } : {}),
      stderr: exit.stderr,
      timedOut,
      stopped,
    });
    const canRetry =
      verdict.retryable &&
      request.retry !== false &&
      attempts <= RETRY_DELAYS_MS.length &&
      signals.filesWritten.length === 0;
    if (canRetry) {
      await sleep(RETRY_DELAYS_MS[attempts - 1] ?? 0);
      continue;
    }
    const status: RunStatus = verdict.stopped ? 'stopped' : verdict.error ? 'error' : 'completed';
    return ok({
      status,
      filesWritten: signals.filesWritten,
      events,
      usage: signals.usage,
      ...(verdict.error ? { errorCode: verdict.error.code, error: verdict.error } : {}),
      ...(signals.claudeCodeVersion !== undefined
        ? { claudeCodeVersion: signals.claudeCodeVersion }
        : {}),
      attempts,
    });
  }
}
