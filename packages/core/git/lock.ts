/**
 * Khóa ghi của repo (bước 1 và 6 ở mục 4.5 của DDD tổng quan).
 *
 * Khóa là tệp `<thư mục .git>/sdlc.lock` tạo bằng cờ độc quyền, ghi mã tiến trình và thời điểm.
 * Khóa cũ hơn 60 giây mà tiến trình giữ nó không còn thì bị gỡ. Chờ tối đa 30 giây rồi trả SYS-06.
 * Phép thử TSK-004 đã xác nhận cách này đủ tin cậy giữa các tiến trình trên Windows.
 */
import { join } from 'node:path';

import {
  acquireFileLock,
  FILE_LOCK_POLL_MS,
  FILE_LOCK_STALE_MS,
  FILE_LOCK_WAIT_MS,
  type FileLock,
  type FileLockOptions,
  type Result,
} from '../kernel/index.js';
import type { Repo } from './repo.js';

export const LOCK_FILE = 'sdlc.lock';
export const LOCK_WAIT_MS = FILE_LOCK_WAIT_MS;
export const LOCK_STALE_MS = FILE_LOCK_STALE_MS;
export const LOCK_POLL_MS = FILE_LOCK_POLL_MS;

export type LockOptions = Omit<FileLockOptions, 'timeoutCode'>;
export type RepoLock = FileLock;

/** Lấy khóa ghi của repo. Hết thời gian chờ thì trả SYS-06. */
export function acquireLock(repo: Repo, options: LockOptions = {}): Promise<Result<RepoLock>> {
  return acquireFileLock(join(repo.gitDir, LOCK_FILE), { ...options, timeoutCode: 'SYS-06' });
}
