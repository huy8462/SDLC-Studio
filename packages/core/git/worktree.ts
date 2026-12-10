/**
 * Cây làm việc phụ của một lần chạy tác tử (CMP-02; FR-AIC-05; TSK-053): tác tử chỉ ghi vào cây
 * phụ trên nhánh `sdlc/run/<runId>`, bộ điều phối kiểm từng đơn vị rồi mới chép sang cây chính.
 *
 * Đường dẫn có dấu cách và tiếng Việt được truyền nguyên vẹn cho git (không qua shell); cây phụ ghi
 * `core.longpaths=true` để chạy được trên Windows với đường dẫn dài.
 */
import { existsSync, rmSync } from 'node:fs';

import { err, ok, type Result } from '../kernel/index.js';
import { git } from './exec.js';
import type { Repo } from './repo.js';
import { shareDeps, unshareDeps } from './shared-deps.js';

export const RUN_BRANCH_PREFIX = 'sdlc/run/';

export const runBranch = (runId: string): string => `${RUN_BRANCH_PREFIX}${runId}`;

export interface Worktree {
  readonly dir: string;
  readonly branch: string;
}

/** Tạo cây phụ ở `dir` trên nhánh mới `branch`, tách từ `start` (mặc định đầu nhánh chính). */
export async function worktreeAdd(
  repo: Repo,
  dir: string,
  branch: string,
  start = 'HEAD',
): Promise<Result<Worktree>> {
  if (existsSync(dir)) return err('SYS-01', { reason: 'worktree_exists', dir });
  const added = await git(repo.root, ['worktree', 'add', '-q', '-b', branch, dir, start]);
  if (!added.ok) return added;
  const cfg = await git(dir, ['config', 'core.longpaths', 'true']);
  if (!cfg.ok) return cfg;
  return ok({ dir, branch });
}

/** Nhánh riêng của một TSK (mục 5.3 của DDD-05): `tsk/<mã TSK>`. */
export const taskBranch = (task: string): string => `tsk/${task}`;

/**
 * Cây phụ ở `dir` cho nhánh `branch` có thể đã có (TSK-127; tác tử `code` làm trên nhánh riêng của
 * TSK, ADR-007): cây đã có cho đúng nhánh thì dùng lại sau khi bỏ thay đổi chưa commit của lần chạy
 * trước; nhánh đã có thì gắn cây mới vào nhánh; chưa có thì tạo nhánh từ `start`. Thư mục `dir` đang
 * là cây của nhánh khác: SYS-01. Cây phụ dùng chung `node_modules` của cây chính (`shareDeps`).
 */
export async function worktreeAttach(
  repo: Repo,
  dir: string,
  branch: string,
  start = 'HEAD',
): Promise<Result<Worktree>> {
  if (existsSync(dir)) {
    const current = await git(dir, ['symbolic-ref', '-q', 'HEAD']);
    if (!current.ok || current.value.toString('utf8').trim() !== `refs/heads/${branch}`) {
      return err('SYS-01', { reason: 'worktree_exists', dir });
    }
    const clean = await discardChanges(dir);
    if (!clean.ok) return clean;
    share(repo, dir);
    return ok({ dir, branch });
  }
  await git(repo.root, ['worktree', 'prune']);
  const exists = await git(repo.root, ['rev-parse', '--verify', '-q', `refs/heads/${branch}`]);
  const added = await git(
    repo.root,
    exists.ok
      ? ['worktree', 'add', '-q', dir, branch]
      : ['worktree', 'add', '-q', '-b', branch, dir, start],
  );
  if (!added.ok) return added;
  const cfg = await git(dir, ['config', 'core.longpaths', 'true']);
  if (!cfg.ok) return cfg;
  share(repo, dir);
  return ok({ dir, branch });
}

/** Phụ thuộc của cây chính dùng chung trong cây phụ (TSK-150); lỗi khi dựng thì để kiểm tra tự cài. */
function share(repo: Repo, dir: string): void {
  try {
    shareDeps(repo.root, dir);
  } catch {
    unshareDeps(dir);
  }
}

export type ChangeKind = 'added' | 'modified' | 'deleted';

export interface WorktreeChange {
  /** Đường dẫn tương đối, dấu `/`. */
  readonly path: string;
  readonly kind: ChangeKind;
}

/**
 * Tệp đã đổi trong cây làm việc `dir` so với commit đầu của nó: tệp mới (kể cả chưa theo dõi),
 * tệp sửa, tệp xóa. Sắp theo đường dẫn.
 */
export async function worktreeChanges(dir: string): Promise<Result<WorktreeChange[]>> {
  const out = await git(dir, [
    'status',
    '--porcelain=v1',
    '-z',
    '--untracked-files=all',
    '--no-renames',
  ]);
  if (!out.ok) return out;
  const files: WorktreeChange[] = [];
  for (const entry of out.value.toString('utf8').split('\0')) {
    if (entry.length < 4) continue;
    const code = entry.slice(0, 2);
    const path = entry.slice(3);
    const kind: ChangeKind =
      code === '??' || code.includes('A') ? 'added' : code.includes('D') ? 'deleted' : 'modified';
    files.push({ path, kind });
  }
  files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  return ok(files);
}

/** Bỏ mọi thay đổi chưa commit trong cây `dir` (`git checkout -- .` và `git clean -fd`). */
export async function discardChanges(
  dir: string,
  keep: readonly string[] = [],
): Promise<Result<void>> {
  const reset = await git(dir, ['reset', '-q', '--hard']);
  if (!reset.ok) return reset;
  // `keep`: tệp chưa theo dõi được giữ lại (tệp kết quả như `review.json`).
  const clean = await git(dir, ['clean', '-q', '-fd', ...keep.flatMap((k) => ['-e', `/${k}`])]);
  return clean.ok ? ok(undefined) : clean;
}

/** Gỡ cây phụ và xóa nhánh của nó; gọi lại khi đã gỡ rồi vẫn thành công. */
export async function worktreeRemove(repo: Repo, wt: Worktree): Promise<Result<void>> {
  if (existsSync(wt.dir)) {
    // Gỡ liên kết tới phụ thuộc của cây chính trước, để việc xóa không đi theo liên kết.
    unshareDeps(wt.dir);
    const removed = await git(repo.root, ['worktree', 'remove', '--force', '--force', wt.dir]);
    if (!removed.ok && existsSync(wt.dir)) {
      rmSync(wt.dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    }
  }
  const pruned = await git(repo.root, ['worktree', 'prune']);
  if (!pruned.ok) return pruned;
  const exists = await git(repo.root, ['rev-parse', '--verify', '-q', `refs/heads/${wt.branch}`]);
  if (exists.ok) {
    const deleted = await git(repo.root, ['branch', '-q', '-D', wt.branch]);
    if (!deleted.ok) return deleted;
  }
  return ok(undefined);
}
