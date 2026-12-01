/**
 * Gộp nhánh của TSK vào nhánh chính (`git.mergeTask` của API-02; mục 5.5 của DDD-05; TSK-129 bước 2;
 * BR-S5-05: chỉ lõi gộp vào nhánh chính).
 *
 * Trình tự, khi đang giữ khóa ghi `.git/sdlc.lock`:
 * 1. `git merge-tree --write-tree` tính cây kết quả của đầu nhánh chính và đầu nhánh TSK mà không đụng
 *    cây làm việc. Xung đột thì trả danh sách tệp xung đột, nhánh chính và cây làm việc không đổi.
 * 2. `git commit-tree` tạo commit gộp hai cha (nhánh chính, nhánh TSK) với tác giả là người nhận,
 *    người commit là "SDLC Studio".
 * 3. `git merge --ff-only` đưa nhánh chính đang checkout tới commit đó: không chuyển nhánh của cây làm
 *    việc chính. Cây làm việc có thay đổi chưa commit chạm tệp bị gộp thì lệnh từ chối: ERR-DOC-02.
 */
import { err, ok, type Result } from '../kernel/index.js';
import {
  formatCommitMessage,
  COMMITTER_EMAIL,
  COMMITTER_NAME,
  type CommitAuthor,
} from './commit.js';
import { gitRaw, gitText } from './exec.js';
import { acquireLock, type LockOptions } from './lock.js';
import { rememberOwnCommit } from './own-commits.js';
import { headCommit, type Repo } from './repo.js';

export interface MergeInput {
  readonly branch: string;
  readonly message: string;
  readonly trailers?: Readonly<Record<string, string>>;
  readonly author: CommitAuthor;
}

export type MergeOutcome =
  | { readonly merged: true; readonly commit: string }
  | { readonly merged: false; readonly conflicts: readonly string[] };

/** Gộp `branch` vào nhánh chính đang checkout ở `repo.root`. Xem trình tự ở đầu tệp. */
export async function mergeTask(
  repo: Repo,
  input: MergeInput,
  options: { readonly lock?: LockOptions } = {},
): Promise<Result<MergeOutcome>> {
  const message = formatCommitMessage(input.message, input.trailers);
  const lock = await acquireLock(repo, options.lock);
  if (!lock.ok) return lock;
  try {
    const head = await headCommit(repo);
    if (!head.ok) return head;
    const tip = await gitText(repo.root, [
      'rev-parse',
      '--verify',
      '-q',
      `refs/heads/${input.branch}`,
    ]);
    if (!tip.ok) return err('SYS-03', { branch: input.branch });
    const tree = await gitRaw(repo.root, [
      'merge-tree',
      '--write-tree',
      '--name-only',
      '--no-messages',
      head.value,
      tip.value.trim(),
    ]);
    if (!tree.ok) return err('SYS-07', { tool: 'git' }, tree.error.cause);
    const lines = tree.value.stdout
      .toString('utf8')
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l !== '');
    if (tree.value.code === 1)
      return ok({ merged: false, conflicts: [...new Set(lines.slice(1))].sort() });
    if (tree.value.code !== 0 || lines[0] === undefined)
      return err('SYS-01', { reason: 'merge-tree', stderr: tree.value.stderr.slice(0, 500) });
    const clean = (s: string) => s.replace(/[<>\r\n]/g, '').trim();
    const created = await gitText(
      repo.root,
      ['commit-tree', lines[0], '-p', head.value, '-p', tip.value.trim(), '-F', '-'],
      {
        input: message,
        config: {
          'author.name': clean(input.author.name) || 'unknown',
          'author.email': clean(input.author.email),
          'committer.name': COMMITTER_NAME,
          'committer.email': COMMITTER_EMAIL,
        },
      },
    );
    if (!created.ok) return created;
    const sha = created.value.trim();
    const moved = await gitRaw(repo.root, ['merge', '--ff-only', '-q', sha]);
    if (!moved.ok) return err('SYS-07', { tool: 'git' }, moved.error.cause);
    if (moved.value.code !== 0)
      return err('ERR-DOC-02', { reason: moved.value.stderr.slice(0, 500) });
    rememberOwnCommit(sha);
    return ok({ merged: true, commit: sha });
  } finally {
    await lock.value.release();
  }
}
