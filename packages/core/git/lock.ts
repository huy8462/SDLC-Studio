/**
 * Khóa ghi của repo (bước 1 và 6 ở mục 4.5 của DDD tổng quan).
 *
 * Khóa là tệp `<thư mục .git>/sdlc.lock` tạo bằng cờ độc quyền, ghi mã tiến trình và thời điểm.
 * Khóa cũ hơn 60 giây mà tiến trình giữ nó không còn thì bị gỡ. Chờ tối đa 30 giây rồi trả SYS-06.
 * Phép thử TSK-004 đã xác nhận cách này đủ tin cậy giữa các tiến trình trên Windows.
 */
import { readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { err, ok, systemClock, toTimestamp, type Clock, type Result } from '../kernel/index.js';
import type { Repo } from './repo.js';

export const LOCK_FILE = 'sdlc.lock';
export const LOCK_WAIT_MS = 30_000;
export const LOCK_STALE_MS = 60_000;
export const LOCK_POLL_MS = 100;

export interface LockOptions {
  readonly clock?: Clock;
  /** Thời gian chờ tối đa trước khi trả SYS-06. */
  readonly waitMs?: number;
  /** Tuổi tối thiểu để một khóa của tiến trình đã chết bị gỡ. */
  readonly staleMs?: number;
  readonly pollMs?: number;
  /** Kiểm một tiến trình còn sống; kiểm thử thay bằng bản giả. */
  readonly isAlive?: (pid: number) => boolean;
}

export interface RepoLock {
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

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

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

/** Lấy khóa ghi của repo. Hết thời gian chờ thì trả SYS-06. */
export async function acquireLock(
  repo: Repo,
  options: LockOptions = {},
): Promise<Result<RepoLock>> {
  const clock = options.clock ?? systemClock;
  const waitMs = options.waitMs ?? LOCK_WAIT_MS;
  const staleMs = options.staleMs ?? LOCK_STALE_MS;
  const pollMs = options.pollMs ?? LOCK_POLL_MS;
  const isAlive = options.isAlive ?? processAlive;
  const path = join(repo.gitDir, LOCK_FILE);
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
    if (Date.now() - started >= waitMs) return err('SYS-06', { path });
    await sleep(pollMs);
  }
}
