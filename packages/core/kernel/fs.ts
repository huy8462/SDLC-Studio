/**
 * Thao tác tệp dùng chung của lõi: ghi nguyên tử và khóa tệp giữa các tiến trình.
 *
 * Hai hàm này trước nằm ở CMP-02 (`git/commit.ts`, `git/lock.ts`); được đưa về đây để CMP-13 dùng
 * cho `config.yaml` của bản cài đặt mà không phải nhập CMP-02 (TSK-013). Hành vi giữ nguyên theo
 * mục 4.5 của DDD tổng quan và yêu cầu thay đổi số 6.
 */
import { mkdir, open, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';

import { systemClock, toTimestamp, type Clock } from './clock.js';
import { err, ok, type Result } from './result.js';

export const RENAME_RETRY_MS = 50;
export const RENAME_MAX_MS = 5_000;

export interface AtomicWriteOptions {
  /** Thay hàm đổi tên trong kiểm thử để giả lập tệp đang bị chương trình khác mở. */
  readonly rename?: (from: string, to: string) => Promise<void>;
  readonly renameRetryMs?: number;
  readonly renameMaxMs?: number;
  /** Quyền của tệp mới (ví dụ 0o600). Windows bỏ qua. */
  readonly mode?: number;
}

const RETRYABLE = new Set(['EPERM', 'EBUSY', 'EACCES']);
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
let tmpSeq = 0;

/**
 * Ghi nguyên tử: ghi tệp tạm cùng thư mục, đẩy xuống đĩa, rồi đổi tên đè. Gặp EPERM, EBUSY,
 * EACCES khi đổi tên (Windows từ chối đổi tên đè lên tệp đang mở) thì thử lại mỗi 50 ms, tối đa
 * 5 giây. Thất bại thì xóa tệp tạm và ném lỗi; tệp đích hoặc còn nguyên bản cũ hoặc đã là bản mới.
 */
export async function writeFileAtomic(
  file: string,
  content: string | Uint8Array,
  options: AtomicWriteOptions = {},
): Promise<void> {
  const doRename = options.rename ?? rename;
  const retryMs = options.renameRetryMs ?? RENAME_RETRY_MS;
  const maxMs = options.renameMaxMs ?? RENAME_MAX_MS;
  const dir = dirname(file);
  await mkdir(dir, { recursive: true });
  tmpSeq += 1;
  const tmp = join(dir, `.${basename(file)}.sdlc-tmp-${process.pid}-${tmpSeq}`);
  try {
    const handle = await open(tmp, 'wx', options.mode);
    try {
      await handle.writeFile(content);
      await handle.sync();
    } finally {
      await handle.close();
    }
    const started = Date.now();
    for (;;) {
      try {
        await doRename(tmp, file);
        return;
      } catch (e) {
        const code = (e as NodeJS.ErrnoException).code ?? '';
        if (!RETRYABLE.has(code) || Date.now() - started >= maxMs) throw e;
        await sleep(retryMs);
      }
    }
  } catch (e) {
    await rm(tmp, { force: true }).catch(() => undefined);
    throw e;
  }
}

export const FILE_LOCK_WAIT_MS = 30_000;
export const FILE_LOCK_STALE_MS = 60_000;
export const FILE_LOCK_POLL_MS = 100;

export interface FileLockOptions {
  readonly clock?: Clock;
  /** Thời gian chờ tối đa trước khi trả `timeoutCode`. */
  readonly waitMs?: number;
  /** Tuổi tối thiểu để một khóa của tiến trình đã chết bị gỡ. */
  readonly staleMs?: number;
  readonly pollMs?: number;
  /** Kiểm một tiến trình còn sống; kiểm thử thay bằng bản giả. */
  readonly isAlive?: (pid: number) => boolean;
  /** Mã lỗi khi hết thời gian chờ. Mặc định SYS-06. */
  readonly timeoutCode?: string;
}

export interface FileLock {
  readonly path: string;
  /** Nhả khóa. Gọi nhiều lần không gây lỗi; không xóa khóa của bên khác. */
  release(): Promise<void>;
}

interface LockRecord {
  readonly pid: number;
  readonly at: string;
}

function processAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    // EPERM: tiến trình có tồn tại nhưng thuộc người dùng khác.
    return (e as NodeJS.ErrnoException).code === 'EPERM';
  }
}

function parseRecord(text: string): LockRecord | undefined {
  try {
    const v = JSON.parse(text) as Partial<LockRecord>;
    if (typeof v.pid === 'number' && typeof v.at === 'string') return { pid: v.pid, at: v.at };
  } catch {
    // Tệp khóa hỏng hoặc đang được ghi dở.
  }
  return undefined;
}

/** Gỡ tệp khóa nếu nó cũ hơn `staleMs` và tiến trình ghi trong đó không còn. */
async function removeIfStale(
  path: string,
  now: number,
  staleMs: number,
  isAlive: (pid: number) => boolean,
): Promise<void> {
  let text: string;
  let mtime: number;
  try {
    text = await readFile(path, 'utf8');
    mtime = (await stat(path)).mtimeMs;
  } catch {
    return; // Bên giữ khóa vừa nhả.
  }
  const record = parseRecord(text);
  const lockedAt = record ? new Date(record.at).getTime() : mtime;
  const age = now - (Number.isNaN(lockedAt) ? mtime : lockedAt);
  if (age <= staleMs) return;
  if (record && isAlive(record.pid)) return;
  // Chỉ gỡ khi tệp vẫn là đúng khóa cũ vừa đọc, để không gỡ nhầm khóa mới của bên khác.
  const again = await readFile(path, 'utf8').catch(() => undefined);
  if (again === text) await rm(path, { force: true });
}

/**
 * Lấy khóa tệp giữa các tiến trình: tạo `path` bằng cờ độc quyền, ghi mã tiến trình và thời điểm.
 * Khóa cũ hơn `staleMs` mà tiến trình giữ nó không còn thì bị gỡ. Hết thời gian chờ thì trả
 * `timeoutCode` (mặc định SYS-06). Phép thử TSK-004 đã xác nhận cách này trên Windows.
 */
export async function acquireFileLock(
  path: string,
  options: FileLockOptions = {},
): Promise<Result<FileLock>> {
  const clock = options.clock ?? systemClock;
  const waitMs = options.waitMs ?? FILE_LOCK_WAIT_MS;
  const staleMs = options.staleMs ?? FILE_LOCK_STALE_MS;
  const pollMs = options.pollMs ?? FILE_LOCK_POLL_MS;
  const isAlive = options.isAlive ?? processAlive;
  const started = Date.now();

  for (;;) {
    const content = JSON.stringify({ pid: process.pid, at: toTimestamp(clock.now()) }) + '\n';
    try {
      await writeFile(path, content, { flag: 'wx' });
      let released = false;
      return ok({
        path,
        release: async () => {
          if (released) return;
          released = true;
          const current = await readFile(path, 'utf8').catch(() => undefined);
          if (current === content) await rm(path, { force: true });
        },
      });
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      // Trên Windows, tạo tệp trùng lúc bên kia đang xóa có thể cho EPERM thay vì EEXIST.
      if (code !== 'EEXIST' && code !== 'EPERM') return err('ERR-PRJ-04', { path }, e);
    }
    await removeIfStale(path, clock.now().getTime(), staleMs, isAlive);
    if (Date.now() - started >= waitMs) return err(options.timeoutCode ?? 'SYS-06', { path });
    // Chờ ngẫu nhiên quanh `pollMs` để nhiều bên chờ cùng lúc không thử đúng cùng nhịp.
    await sleep(pollMs / 2 + Math.random() * pollMs);
  }
}
