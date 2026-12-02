/**
 * Nơi duy nhất tạo tiến trình `claude` cho một phiên (mục 5.7 của DDD-00; FR-AIC-10, NFR-01).
 *
 * Trước khi tạo tiến trình: mô hình phải thuộc `ClaudeConnection.models`, nếu không trả ERR-AIC-04
 * và không tạo tiến trình nào. Mỗi lần tạo tiến trình ghi đúng một dòng `ModelCallLog`. Một kiểm
 * thử tĩnh (`guard.test.ts`) xác nhận không tệp nguồn nào khác của lõi tạo tiến trình `claude`.
 *
 * Dừng tiến trình: trên Windows `claude` cài bằng npm là lớp vỏ `claude.cmd`, nên phải dừng cả cây
 * bằng `taskkill /T /F`; trên macOS và Linux tín hiệu thường là đủ (phép thử TSK-003, mục 4.2).
 */
import { createInterface } from 'node:readline';

import { execa } from 'execa';

import { logModelCall } from '../audit/index.js';
import { err, ok, type Clock, type Result } from '../kernel/index.js';
import type { ClaudeConnection } from './model.js';

/** Lệnh tạo tiến trình. */
export interface ClaudeCommand {
  readonly file: string;
  readonly args: readonly string[];
  readonly cwd: string;
  /** Toàn bộ biến môi trường của tiến trình con; không kế thừa biến của máy chủ. */
  readonly env: Readonly<Record<string, string>>;
  /** Chỉ dẫn của lần chạy, đưa qua đầu vào chuẩn. */
  readonly input: string;
  /**
   * Khóa API, đưa qua ống số 3 (`CLAUDE_CODE_API_KEY_FILE_DESCRIPTOR=3`), không qua biến môi
   * trường, để lệnh con do tác tử chạy không đọc được (TSK-112, cờ bảo mật 1 của review cổng 3).
   */
  readonly secret?: string;
}

/** Kết cục tiến trình (không kể luồng). */
export interface SpawnExit {
  readonly exitCode?: number;
  readonly spawnErrorCode?: string;
  readonly stderr: string;
}

/** Tiến trình đang chạy. */
export interface ClaudeProcess {
  /** Từng dòng đầu ra chuẩn. */
  readonly lines: AsyncIterable<string>;
  readonly exit: Promise<SpawnExit>;
  /** Dừng cả cây tiến trình. */
  kill(): void;
}

export type SpawnClaude = (command: ClaudeCommand) => ClaudeProcess;

/** Độ dài tối đa giữ lại của đầu ra lỗi chuẩn. */
const STDERR_TAIL = 4_096;

/** Bản thực hiện bằng execa. */
const execaSpawn: SpawnClaude = (command) => {
  const common = {
    cwd: command.cwd,
    env: { ...command.env },
    extendEnv: false,
    input: command.input,
    reject: false,
    buffer: false,
    windowsHide: true,
  } as const;
  const sub =
    command.secret === undefined
      ? execa(command.file, [...command.args], { ...common, stdout: 'pipe', stderr: 'pipe' })
      : execa(command.file, [...command.args], {
          ...common,
          stdio: ['pipe', 'pipe', 'pipe', new TextEncoder().encode(command.secret)],
        });
  let stderr = '';
  sub.stderr?.setEncoding('utf8');
  sub.stderr?.on('data', (d: string) => {
    stderr = (stderr + d).slice(-STDERR_TAIL);
  });
  const lines = sub.stdout
    ? createInterface({ input: sub.stdout, crlfDelay: Infinity })
    : (async function* () {})();
  const exit = sub.then((r) => {
    const failedToStart = r.exitCode === undefined && r.signal === undefined;
    const code = (r as { code?: unknown }).code;
    return {
      ...(r.exitCode !== undefined ? { exitCode: r.exitCode } : {}),
      ...(failedToStart && typeof code === 'string' ? { spawnErrorCode: code } : {}),
      stderr,
    };
  });
  return {
    lines,
    exit,
    kill() {
      if (sub.pid === undefined) return;
      if (process.platform === 'win32') {
        void execa('taskkill', ['/PID', String(sub.pid), '/T', '/F'], {
          reject: false,
          windowsHide: true,
          stdio: 'ignore',
        });
      } else {
        sub.kill('SIGTERM');
      }
    },
  };
};

/** Một lần tạo tiến trình cho mô hình `model`. */
export interface LaunchRequest {
  readonly connection: ClaudeConnection;
  readonly model: string;
  /** Dự án; kiểm tra kết nối dùng `NO_PROJECT`. */
  readonly projectCode: string;
  /** 0..8; 0 là kiểm tra kết nối. */
  readonly stage: number;
  readonly runId?: string;
  readonly command: Omit<ClaudeCommand, 'file'>;
}

export interface GuardDeps {
  /** `<thư mục dữ liệu>/logs/model-calls.jsonl`. */
  readonly modelCallLog: string;
  readonly clock: Clock;
  /** `InstallConfig.claudePath`; mặc định tìm `claude` trong PATH. */
  readonly claudePath?: string;
  /** Kiểm thử thay bằng bản giả (`fake.ts`). */
  readonly spawn?: SpawnClaude;
}

/** Mã dự án ghi vào `ModelCallLog` cho lần kiểm tra kết nối (không thuộc dự án nào). */
export const NO_PROJECT = '-';

/** Kiểm mô hình, ghi nhật ký gọi mô hình, rồi tạo tiến trình. */
export async function launchClaude(
  request: LaunchRequest,
  deps: GuardDeps,
): Promise<Result<ClaudeProcess>> {
  if (!request.connection.models.includes(request.model)) {
    return err('ERR-AIC-04', { model: request.model });
  }
  const logged = await logModelCall(
    deps.modelCallLog,
    {
      model: request.model,
      projectCode: request.projectCode,
      stage: request.stage,
      ...(request.runId !== undefined ? { runId: request.runId } : {}),
      mode: request.connection.mode,
    },
    deps.clock,
  );
  if (!logged.ok) return logged;
  const spawn = deps.spawn ?? execaSpawn;
  return ok(spawn({ file: deps.claudePath ?? 'claude', ...request.command }));
}
