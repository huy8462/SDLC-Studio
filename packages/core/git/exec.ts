/**
 * Chạy lệnh `git` của máy cài đặt (ADR-005, mục 5.2 của DDD-00, hợp đồng API-02).
 *
 * - Gọi bằng `child_process.execFile` với danh sách tham số, không qua shell.
 * - Cấu hình cố định cho mọi lệnh: `core.quotepath=false`, `core.autocrlf=false`,
 *   `core.longpaths=true` (yêu cầu thay đổi số 6); biến môi trường `GIT_TERMINAL_PROMPT=0`,
 *   `LC_ALL=C`.
 * - Thời gian chờ mỗi lệnh 30 giây.
 * - Phiên bản git tối thiểu 2.40; thiếu git hoặc thấp hơn thì SYS-07.
 */
import { execFile, execFileSync } from 'node:child_process';

import { err, ok, type Result } from '../kernel/index.js';

export const GIT_TIMEOUT_MS = 30_000;
export const GIT_MIN_VERSION: readonly [number, number] = [2, 40];

/** Cấu hình cố định đặt trước mọi lệnh git. */
export const GIT_FIXED_ARGS: readonly string[] = [
  '--no-pager',
  '-c',
  'core.quotepath=false',
  '-c',
  'core.autocrlf=false',
  '-c',
  'core.longpaths=true',
];

export interface GitOptions {
  /** Dữ liệu đưa vào đầu vào chuẩn của lệnh. */
  readonly input?: string | Uint8Array;
  readonly timeoutMs?: number;
  /** Tham số `-c khóa=giá trị` thêm cho riêng lệnh này. */
  readonly config?: Readonly<Record<string, string>>;
  /** Tên tệp lệnh; kiểm thử dùng để giả lập máy không có git. */
  readonly binary?: string;
}

export interface GitOutput {
  /** Mã thoát của lệnh. */
  readonly code: number;
  readonly stdout: Buffer;
  readonly stderr: string;
}

/** Lỗi khi không chạy nổi lệnh (không có git, quá thời gian chờ), khác với lệnh thoát mã khác 0. */
export interface GitSpawnError {
  readonly kind: 'missing' | 'timeout' | 'spawn';
  readonly cause: unknown;
}

function gitEnv(): NodeJS.ProcessEnv {
  return { ...process.env, GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C' };
}

/**
 * Chạy một lệnh git và trả mã thoát cùng đầu ra. Lệnh thoát mã khác 0 vẫn là kết quả thành công
 * của hàm này; nơi gọi tự quyết ý nghĩa của mã thoát.
 */
export function gitRaw(
  cwd: string,
  args: readonly string[],
  options: GitOptions = {},
): Promise<Result<GitOutput, GitSpawnError>> {
  const config = Object.entries(options.config ?? {}).flatMap(([k, v]) => ['-c', `${k}=${v}`]);
  return new Promise((resolve) => {
    const child = execFile(
      options.binary ?? 'git',
      [...GIT_FIXED_ARGS, ...config, ...args],
      {
        cwd,
        env: gitEnv(),
        encoding: 'buffer',
        timeout: options.timeoutMs ?? GIT_TIMEOUT_MS,
        maxBuffer: 256 * 1024 * 1024,
        windowsHide: true,
      },
      (error, stdout, stderr) => {
        const out = { stdout, stderr: stderr.toString('utf8') };
        if (!error) return resolve(ok({ code: 0, ...out }));
        const e = error as NodeJS.ErrnoException & { killed?: boolean };
        if (e.code === 'ENOENT')
          return resolve({ ok: false, error: { kind: 'missing', cause: e } });
        if (e.killed) return resolve({ ok: false, error: { kind: 'timeout', cause: e } });
        if (typeof e.code === 'number') return resolve(ok({ code: e.code, ...out }));
        resolve({ ok: false, error: { kind: 'spawn', cause: e } });
      },
    );
    // Lệnh có thể thoát trước khi đọc hết đầu vào; lỗi EPIPE khi đó không phải lỗi của nơi gọi.
    child.stdin?.on('error', () => undefined);
    child.stdin?.end(options.input ?? '');
  });
}

/**
 * Chạy đồng bộ một lệnh git phải thành công (cho mã chỉ có thể chạy đồng bộ, ví dụ hàm `run` của một
 * CHK cần đọc thêm tệp tại commit của ảnh chụp). Cùng cấu hình cố định, biến môi trường và thời gian
 * chờ như `git`. Không có git là SYS-07; mã thoát khác 0, quá thời gian chờ là SYS-01.
 */
export function gitSync(
  cwd: string,
  args: readonly string[],
  options: Pick<GitOptions, 'input' | 'timeoutMs'> = {},
): Result<Buffer> {
  try {
    return ok(
      execFileSync('git', [...GIT_FIXED_ARGS, ...args], {
        cwd,
        env: gitEnv(),
        ...(options.input === undefined ? {} : { input: options.input }),
        maxBuffer: 1024 * 1024 * 1024,
        timeout: options.timeoutMs ?? GIT_TIMEOUT_MS,
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'pipe'],
      }),
    );
  } catch (e) {
    const x = e as NodeJS.ErrnoException & { stderr?: Buffer | string };
    if (x.code === 'ENOENT') return err('SYS-07', { tool: 'git' }, e);
    const stderr = x.stderr === undefined ? '' : x.stderr.toString();
    const reason = stderr.trim().split('\n')[0] || (x.message.split('\n')[0] ?? '');
    return err('SYS-01', { command: `git ${args[0] ?? ''}`, reason }, e);
  }
}

function spawnFailure(args: readonly string[], e: GitSpawnError): Result<never> {
  if (e.kind === 'missing') return err('SYS-07', { tool: 'git' }, e.cause);
  return err('SYS-01', { command: `git ${args[0] ?? ''}`, reason: e.kind }, e.cause);
}

/**
 * Chạy một lệnh git phải thành công. Mã thoát khác 0 trả `failCode` (mặc định SYS-01) kèm dòng
 * lỗi đầu tiên của git.
 */
export async function git(
  cwd: string,
  args: readonly string[],
  options: GitOptions & { readonly failCode?: string } = {},
): Promise<Result<Buffer>> {
  const run = await gitRaw(cwd, args, options);
  if (!run.ok) return spawnFailure(args, run.error);
  if (run.value.code !== 0) {
    return err(
      options.failCode ?? 'SYS-01',
      { command: `git ${args[0] ?? ''}`, reason: run.value.stderr.trim().split('\n')[0] ?? '' },
      run.value.stderr,
    );
  }
  return ok(run.value.stdout);
}

/** Như `git`, trả văn bản UTF-8 đã bỏ ký tự xuống dòng ở cuối. */
export async function gitText(
  cwd: string,
  args: readonly string[],
  options: GitOptions & { readonly failCode?: string } = {},
): Promise<Result<string>> {
  const out = await git(cwd, args, options);
  return out.ok ? ok(out.value.toString('utf8').replace(/\r?\n$/, '')) : out;
}

/** Đọc số phiên bản từ đầu ra của `git --version`, ví dụ "git version 2.55.0.windows.5". */
export function parseGitVersion(text: string): [number, number, number] | undefined {
  const m = /git version (\d+)\.(\d+)(?:\.(\d+))?/.exec(text);
  if (!m) return undefined;
  return [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)];
}

export function isSupportedGitVersion(version: readonly [number, number, number]): boolean {
  const [major, minor] = version;
  const [minMajor, minMinor] = GIT_MIN_VERSION;
  return major > minMajor || (major === minMajor && minor >= minMinor);
}

/** Kiểm máy có git từ bản 2.40. Không có hoặc thấp hơn thì SYS-07. */
export async function checkGitVersion(options: GitOptions = {}): Promise<Result<string>> {
  const run = await gitRaw(process.cwd(), ['--version'], options);
  if (!run.ok) return err('SYS-07', { tool: 'git' }, run.error.cause);
  const text = run.value.stdout.toString('utf8').trim();
  const version = parseGitVersion(text);
  if (run.value.code !== 0 || !version || !isSupportedGitVersion(version)) {
    return err('SYS-07', { tool: 'git', found: version?.join('.') ?? text, required: '2.40' });
  }
  return ok(version.join('.'));
}
