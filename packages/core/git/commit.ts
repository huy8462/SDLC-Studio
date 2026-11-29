/**
 * Ghi vào repo (mục 4.5 của DDD tổng quan, thao tác `git.commitFiles` của API-02, FR-DOC-03).
 *
 * Mọi thao tác ghi của SDLC Studio đi qua `commit`. Trình tự:
 * 1. Lấy khóa ghi `.git/sdlc.lock` (chờ tối đa 30 giây, quá thì SYS-06).
 * 2. Kiểm cây làm việc: tệp sắp ghi có thay đổi chưa commit do bên ngoài tạo, hoặc mã băm blob
 *    ở đầu nhánh lệch `baseBlobHash`, thì trả ERR-DOC-02.
 * 3. Ghi từng tệp ra tệp tạm cùng thư mục rồi đổi tên đè. Gặp EPERM, EBUSY, EACCES thì thử lại mỗi
 *    50 ms, tối đa 5 giây (yêu cầu thay đổi số 6).
 * 4. `git add` đúng các tệp đó và `git commit` với tác giả là người thực hiện, người commit là
 *    "SDLC Studio".
 * 5. Bước 3 hoặc 4 lỗi: trả cây làm việc về commit đầu nhánh; trả ERR-PRJ-04.
 * 6. Nhả khóa.
 *
 * Một lời gọi tạo đúng một commit (NFR-12). Hàm không gọi push, rebase, amend, reset.
 */
import { mkdir, open, rename, rm } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';

import { err, ok, type Result } from '../kernel/index.js';
import { git, gitRaw, gitText } from './exec.js';
import { acquireLock, type LockOptions } from './lock.js';
import { headCommit, repoPath, type Repo } from './repo.js';

export const COMMITTER_NAME = 'SDLC Studio';
export const COMMITTER_EMAIL = 'sdlc-studio@localhost';

export const RENAME_RETRY_MS = 50;
export const RENAME_MAX_MS = 5_000;

/** Thứ tự cố định của các dòng cuối thông điệp; dòng khác xếp sau theo bảng chữ cái. */
export const TRAILER_ORDER: readonly string[] = [
  'Sdlc-Action',
  'Sdlc-Run',
  'Sdlc-Cr',
  'Sdlc-Task',
  'Sdlc-Gate',
];

export interface CommitFile {
  readonly path: string;
  readonly content: string | Uint8Array;
  /** Mã băm blob của tệp lúc người dùng mở để sửa. Lệch với đầu nhánh thì ERR-DOC-02. */
  readonly baseBlobHash?: string;
}

export interface CommitAuthor {
  readonly name: string;
  readonly email: string;
}

export interface CommitInput {
  readonly files: readonly CommitFile[];
  readonly deletes?: readonly string[];
  readonly message: string;
  readonly trailers?: Readonly<Record<string, string>>;
  readonly author: CommitAuthor;
}

export interface CommitOptions {
  readonly lock?: LockOptions;
  /** Thay hàm đổi tên trong kiểm thử để giả lập tệp đang bị chương trình khác mở. */
  readonly rename?: (from: string, to: string) => Promise<void>;
  readonly renameRetryMs?: number;
  readonly renameMaxMs?: number;
}

export interface CommitOutput {
  /** Commit đầu nhánh sau lời gọi. */
  readonly commit: string;
  /** `false` khi nội dung gửi vào trùng với đầu nhánh nên không có gì để commit. */
  readonly created: boolean;
}

const RETRYABLE = new Set(['EPERM', 'EBUSY', 'EACCES']);
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
let tmpSeq = 0;

/**
 * Ghi nguyên tử: ghi tệp tạm cùng thư mục, đẩy xuống đĩa, rồi đổi tên đè. Thất bại thì xóa tệp
 * tạm và ném lỗi; tệp đích hoặc còn nguyên bản cũ hoặc đã là bản mới, không có bản dở.
 */
export async function writeFileAtomic(
  file: string,
  content: string | Uint8Array,
  options: Pick<CommitOptions, 'rename' | 'renameRetryMs' | 'renameMaxMs'> = {},
): Promise<void> {
  const doRename = options.rename ?? rename;
  const retryMs = options.renameRetryMs ?? RENAME_RETRY_MS;
  const maxMs = options.renameMaxMs ?? RENAME_MAX_MS;
  const dir = dirname(file);
  await mkdir(dir, { recursive: true });
  tmpSeq += 1;
  const tmp = join(dir, `.${basename(file)}.sdlc-tmp-${process.pid}-${tmpSeq}`);
  try {
    const handle = await open(tmp, 'wx');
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

/** Dựng thông điệp commit: nội dung, một dòng trống, rồi các dòng cuối theo thứ tự cố định. */
export function formatCommitMessage(
  message: string,
  trailers: Readonly<Record<string, string>> = {},
): string {
  const rank = (key: string): number => {
    const i = TRAILER_ORDER.indexOf(key);
    return i === -1 ? TRAILER_ORDER.length : i;
  };
  const lines = Object.entries(trailers)
    .filter(([, value]) => value !== '')
    .sort(([a], [b]) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, value]) => {
      if (!/^[A-Za-z][A-Za-z0-9-]*$/.test(key) || /[\r\n]/.test(value)) {
        throw new TypeError(`Dòng cuối thông điệp commit không hợp lệ: ${key}`);
      }
      return `${key}: ${value}`;
    });
  const body = message.replace(/\r\n?/g, '\n').trim();
  if (body === '') throw new TypeError('Thông điệp commit trống');
  return lines.length === 0 ? `${body}\n` : `${body}\n\n${lines.join('\n')}\n`;
}

function authorArg(author: CommitAuthor): string {
  const clean = (s: string): string => s.replace(/[<>\r\n]/g, '').trim();
  return `${clean(author.name) || 'unknown'} <${clean(author.email)}>`;
}

/** Tập đường dẫn (trong `paths`) đang có ở commit đầu nhánh. */
async function trackedAtHead(repo: Repo, paths: readonly string[]): Promise<Result<Set<string>>> {
  const out = await gitText(repo.root, [
    'ls-tree',
    '-r',
    '-z',
    '--name-only',
    'HEAD',
    '--',
    ...paths,
  ]);
  if (!out.ok) return out;
  return ok(new Set(out.value.split('\0').filter((p) => p !== '')));
}

async function rollback(
  repo: Repo,
  paths: readonly string[],
  tracked: ReadonlySet<string>,
): Promise<void> {
  const old = paths.filter((p) => tracked.has(p));
  const fresh = paths.filter((p) => !tracked.has(p));
  if (old.length > 0) await gitRaw(repo.root, ['checkout', 'HEAD', '--', ...old]);
  if (fresh.length > 0) {
    await gitRaw(repo.root, ['rm', '--cached', '-q', '-f', '--ignore-unmatch', '--', ...fresh]);
    for (const p of fresh) await rm(join(repo.root, p), { force: true }).catch(() => undefined);
  }
}

/** Ghi các tệp và tạo đúng một commit. Xem trình tự ở đầu tệp. */
export async function commit(
  repo: Repo,
  input: CommitInput,
  options: CommitOptions = {},
): Promise<Result<CommitOutput>> {
  const files = input.files.map((f) => ({ ...f, path: repoPath(f.path) }));
  const deletes = (input.deletes ?? []).map(repoPath);
  const paths = [...new Set([...files.map((f) => f.path), ...deletes])];
  if (paths.length !== files.length + deletes.length) {
    throw new TypeError('Một đường dẫn xuất hiện hai lần trong lời gọi commit');
  }
  if (paths.length === 0) throw new TypeError('Lời gọi commit không có tệp nào');
  const message = formatCommitMessage(input.message, input.trailers);

  const lock = await acquireLock(repo, options.lock);
  if (!lock.ok) return lock;
  try {
    // Bước 2: thay đổi do bên ngoài tạo.
    const head = await headCommit(repo);
    const status = await gitText(repo.root, [
      'status',
      '--porcelain=v1',
      '-z',
      '--untracked-files=all',
      '--',
      ...paths,
    ]);
    if (!status.ok) return status;
    const dirty = status.value.split('\0').filter((r) => r !== '')[0];
    if (dirty !== undefined) return err('ERR-DOC-02', { file: dirty.slice(3) });

    let tracked: Set<string> = new Set();
    if (head.ok) {
      const t = await trackedAtHead(repo, paths);
      if (!t.ok) return t;
      tracked = t.value;
    }
    for (const f of files) {
      if (f.baseBlobHash === undefined) continue;
      const current = head.ok
        ? await gitRaw(repo.root, ['rev-parse', '--verify', '--quiet', `HEAD:${f.path}`])
        : undefined;
      const hash =
        current?.ok && current.value.code === 0 ? current.value.stdout.toString('utf8').trim() : '';
      if (hash !== f.baseBlobHash) return err('ERR-DOC-02', { file: f.path });
    }

    // Bước 3 và 4; lỗi thì bước 5.
    try {
      for (const f of files) await writeFileAtomic(join(repo.root, f.path), f.content, options);
      for (const p of deletes) await rm(join(repo.root, p), { force: true });
    } catch (e) {
      await rollback(repo, paths, tracked);
      return err('ERR-PRJ-04', { path: repo.root }, e);
    }
    const fail = async (cause: unknown): Promise<Result<never>> => {
      await rollback(repo, paths, tracked);
      return err('ERR-PRJ-04', { path: repo.root }, cause);
    };
    const added = await git(repo.root, ['add', '-A', '--', ...paths]);
    if (!added.ok) return await fail(added.error);
    const staged = await gitRaw(repo.root, ['diff', '--cached', '--quiet', '--', ...paths]);
    if (!staged.ok) return await fail(staged.error);
    if (staged.value.code === 0) {
      return head.ok ? ok({ commit: head.value, created: false }) : await fail('EMPTY_COMMIT');
    }
    const committed = await git(
      repo.root,
      ['commit', '-q', `--author=${authorArg(input.author)}`, '-F', '-', '--', ...paths],
      { input: message, config: { 'user.name': COMMITTER_NAME, 'user.email': COMMITTER_EMAIL } },
    );
    if (!committed.ok) return await fail(committed.error);
    const after = await headCommit(repo);
    if (!after.ok) return after;
    return ok({ commit: after.value, created: true });
  } finally {
    await lock.value.release();
  }
}
