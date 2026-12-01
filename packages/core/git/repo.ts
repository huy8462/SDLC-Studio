/**
 * Kiểm một thư mục có phải repo git dùng được không (thao tác `git.checkRepo` của API-02,
 * FR-PRJ-03).
 *
 * Đường dẫn gốc của repo luôn được chuẩn hóa về dạng dài bằng `fs.realpathSync.native`, để tên
 * ngắn 8.3 của Windows (`ADMINI~1`) không lọt vào các lệnh sau (yêu cầu thay đổi số 6).
 */
import { existsSync, realpathSync } from 'node:fs';
import { rm, writeFile } from 'node:fs/promises';
import { isAbsolute, join, resolve } from 'node:path';

import { err, ok, type Result } from '../kernel/index.js';
import { git, gitRaw, gitText } from './exec.js';
import { readHeadFromFiles } from './refs.js';

/** Một repo đã kiểm: `root` là thư mục gốc của cây làm việc, `gitDir` là thư mục `.git` của nó. */
export interface Repo {
  readonly root: string;
  readonly gitDir: string;
}

/** Kết quả của `git.checkRepo` (API-02). */
export interface RepoCheck {
  readonly isRepo: boolean;
  readonly writable: boolean;
  readonly branch?: string;
  readonly head?: string;
}

/** Chuẩn hóa đường dẫn về dạng dài, đã giải liên kết. Không tồn tại thì trả `undefined`. */
export function normalizePath(path: string): string | undefined {
  try {
    return realpathSync.native(resolve(path));
  } catch {
    return undefined;
  }
}

/** Mở một repo. Thư mục không tồn tại hoặc không nằm trong cây làm việc của git: ERR-PRJ-02. */
export async function openRepo(path: string): Promise<Result<Repo>> {
  const dir = normalizePath(path);
  if (dir === undefined) return err('ERR-PRJ-02', { path });
  // Một lệnh thay ba (mỗi lệnh git là một tiến trình, chậm trên Windows; NFR-09).
  const out = await gitRaw(dir, [
    'rev-parse',
    '--is-inside-work-tree',
    '--show-toplevel',
    '--absolute-git-dir',
  ]);
  if (!out.ok) {
    return out.error.kind === 'missing'
      ? err('SYS-07', { tool: 'git' }, out.error.cause)
      : err('ERR-PRJ-02', { path }, out.error.cause);
  }
  const [inside, top, gitDir] = out.value.stdout.toString('utf8').split(/\r?\n/);
  if (out.value.code !== 0 || inside !== 'true' || !top || !gitDir) {
    return err('ERR-PRJ-02', { path });
  }
  const root = normalizePath(top);
  const gitDirPath = normalizePath(gitDir);
  if (root === undefined || gitDirPath === undefined) return err('ERR-PRJ-02', { path });
  return ok({ root, gitDir: gitDirPath });
}

/** Repo đã mở theo đường dẫn đã chuẩn hóa; còn dùng được khi thư mục `.git` còn đó. */
const OPENED = new Map<string, Repo>();

/**
 * Như `openRepo`, nhưng nhớ kết quả theo đường dẫn trong tiến trình (máy chủ mở dự án ở mỗi yêu cầu;
 * NFR-09). Thư mục `.git` không còn thì mở lại.
 */
export async function openRepoCached(path: string): Promise<Result<Repo>> {
  const dir = normalizePath(path);
  const hit = dir === undefined ? undefined : OPENED.get(dir);
  if (hit !== undefined && existsSync(hit.gitDir)) return ok(hit);
  const opened = await openRepo(path);
  if (opened.ok && dir !== undefined) {
    if (OPENED.size >= 256) OPENED.clear();
    OPENED.set(dir, opened.value);
  }
  return opened;
}

export async function isRepo(path: string): Promise<boolean> {
  return (await openRepo(path)).ok;
}

/** Các thao tác tệp mà `canWrite` dùng; kiểm thử thay để giả lập thư mục chỉ đọc. */
export interface WriteProbe {
  writeFile(path: string, data: string): Promise<void>;
  rm(path: string): Promise<void>;
}

const realProbe: WriteProbe = {
  writeFile: (path, data) => writeFile(path, data, { flag: 'wx' }),
  rm: (path) => rm(path, { force: true }),
};

/** Thử tạo rồi xóa một tệp trong thư mục `.git` để biết tiến trình có quyền ghi vào repo. */
export async function canWrite(repo: Repo, probe: WriteProbe = realProbe): Promise<boolean> {
  const file = join(repo.gitDir, `sdlc-write-probe-${process.pid}-${Date.now()}`);
  try {
    await probe.writeFile(file, '');
    await probe.rm(file);
    return true;
  } catch {
    await realProbe.rm(file).catch(() => undefined);
    return false;
  }
}

/**
 * Mã commit đầu nhánh hiện tại. Repo chưa có commit nào thì SYS-03. Đọc thẳng tệp ref trong `.git`
 * khi được (không mở tiến trình git; NFR-09), không thì hỏi git.
 */
export async function headCommit(repo: Repo): Promise<Result<string>> {
  const fast = readHeadFromFiles(repo);
  if (fast !== undefined) return ok(fast);
  return gitText(repo.root, ['rev-parse', '--verify', '--quiet', 'HEAD^{commit}'], {
    failCode: 'SYS-03',
  });
}

/** Tên nhánh hiện tại; `undefined` khi HEAD không trỏ vào nhánh nào. */
export async function currentBranch(repo: Repo): Promise<string | undefined> {
  const out = await gitRaw(repo.root, ['symbolic-ref', '--short', '--quiet', 'HEAD']);
  if (!out.ok || out.value.code !== 0) return undefined;
  return out.value.stdout.toString('utf8').trim() || undefined;
}

/**
 * Ghi `core.longpaths=true` vào cấu hình cục bộ của repo, để lệnh git do tác tử code tự gọi cũng
 * chạy được với đường dẫn dài (ADR-005, ADR-018). Không ghi được thì ERR-PRJ-04.
 */
export async function ensureRepoConfig(repo: Repo): Promise<Result<void>> {
  const set = await git(repo.root, ['config', '--local', 'core.longpaths', 'true'], {
    failCode: 'ERR-PRJ-04',
  });
  return set.ok ? ok() : set;
}

/**
 * `git.checkRepo` của API-02. Với `configure: true` (lúc tạo dự án), repo ghi được sẽ được đặt
 * thêm cấu hình cục bộ `core.longpaths=true`.
 */
export async function checkRepo(
  path: string,
  options: { readonly configure?: boolean; readonly probe?: WriteProbe } = {},
): Promise<Result<RepoCheck & { readonly root?: string }>> {
  const repo = await openRepo(path);
  if (!repo.ok) {
    return repo.error.code === 'ERR-PRJ-02' ? ok({ isRepo: false, writable: false }) : repo;
  }
  const writable = await canWrite(repo.value, options.probe);
  if (writable && options.configure) {
    const configured = await ensureRepoConfig(repo.value);
    if (!configured.ok) return configured;
  }
  const branch = await currentBranch(repo.value);
  const head = await headCommit(repo.value);
  return ok({
    isRepo: true,
    writable,
    root: repo.value.root,
    ...(branch === undefined ? {} : { branch }),
    ...(head.ok ? { head: head.value } : {}),
  });
}

/**
 * Kiểm và chuẩn hóa một đường dẫn tương đối trong repo: dùng dấu `/`, không tuyệt đối, không có
 * `..`, không nằm trong `.git`. Sai là lỗi lập trình nên ném ngoại lệ.
 */
export function repoPath(path: string): string {
  const clean = path.replaceAll('\\', '/').replace(/^\.\//, '');
  const parts = clean.split('/');
  if (
    clean === '' ||
    isAbsolute(clean) ||
    /^[A-Za-z]:/.test(clean) ||
    parts.some((p) => p === '' || p === '.' || p === '..') ||
    parts[0]?.toLowerCase() === '.git'
  ) {
    throw new TypeError(`Đường dẫn trong repo không hợp lệ: ${path}`);
  }
  return clean;
}
