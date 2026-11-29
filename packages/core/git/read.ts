/**
 * Các thao tác đọc của cổng git (mục 5.2 của DDD-00): đọc tệp tại một commit, liệt kê tệp, lịch
 * sử, tệp đổi giữa hai commit, mã băm blob. Mọi hàm đọc từ kho đối tượng của git chứ không đọc
 * cây làm việc, nên kết quả chỉ phụ thuộc mã commit (NFR-11).
 */
import { err, ok, type Result } from '../kernel/index.js';
import { git, gitRaw, gitText } from './exec.js';
import { repoPath, type Repo } from './repo.js';

export interface FileAtCommit {
  /** Nội dung giải mã UTF-8 (ký tự sai được thay bằng U+FFFD). */
  readonly content: string;
  /** Nội dung nguyên byte, dùng cho bộ đọc tệp nguồn. */
  readonly bytes: Uint8Array;
  readonly blobHash: string;
}

export interface TreeEntry {
  readonly path: string;
  readonly blobHash: string;
}

export interface LogEntry {
  readonly commit: string;
  readonly authorName: string;
  readonly authorEmail: string;
  /** Thời điểm của tác giả, RFC 3339 giờ UTC tới giây. */
  readonly at: string;
  readonly subject: string;
}

export interface ChangedFile {
  /** Trạng thái theo git: A thêm, M sửa, D xóa, R đổi tên, C chép, T đổi kiểu. */
  readonly status: string;
  readonly path: string;
  /** Đường dẫn cũ khi đổi tên hoặc chép. */
  readonly oldPath?: string;
}

function utcSeconds(iso: string): string {
  return new Date(iso).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/** Mã băm blob của một tệp tại một commit. Không có tệp thì SYS-03. */
export async function blobHash(repo: Repo, path: string, commit = 'HEAD'): Promise<Result<string>> {
  const p = repoPath(path);
  const out = await gitRaw(repo.root, ['rev-parse', '--verify', '--quiet', `${commit}:${p}`]);
  if (!out.ok) return err('SYS-01', { command: 'git rev-parse' }, out.error.cause);
  if (out.value.code !== 0) return err('SYS-03', { path: p, commit });
  return ok(out.value.stdout.toString('utf8').trim());
}

/** Blob nhỏ đã đọc, theo kho và mã băm (nội dung của một mã băm không bao giờ đổi). */
const SMALL_BLOBS = new Map<string, Uint8Array>();
const SMALL_BLOB_MAX = 64 * 1024;
const SMALL_BLOBS_LIMIT = 256;

/** Đọc nội dung một blob theo mã băm. Blob nhỏ (tệp cấu hình) được nhớ trong tiến trình. */
export async function readBlob(repo: Repo, hash: string): Promise<Result<Uint8Array>> {
  const key = `${repo.gitDir}\0${hash}`;
  const hit = SMALL_BLOBS.get(key);
  if (hit !== undefined) return ok(hit.slice());
  const out = await git(repo.root, ['cat-file', 'blob', hash], { failCode: 'SYS-03' });
  if (out.ok && /^[0-9a-f]{40}([0-9a-f]{24})?$/.test(hash) && out.value.length <= SMALL_BLOB_MAX) {
    if (SMALL_BLOBS.size >= SMALL_BLOBS_LIMIT) SMALL_BLOBS.clear();
    SMALL_BLOBS.set(key, out.value.slice());
  }
  return out;
}

/**
 * Đọc nhiều blob trong một lần gọi `git cat-file --batch`. Trả theo đúng thứ tự của `hashes`.
 * Một mã băm không có trong kho thì SYS-03.
 */
export async function readBlobs(
  repo: Repo,
  hashes: readonly string[],
): Promise<Result<Uint8Array[]>> {
  if (hashes.length === 0) return ok([]);
  const out = await git(repo.root, ['cat-file', '--batch'], { input: hashes.join('\n') + '\n' });
  if (!out.ok) return out;
  const buf = out.value;
  const blobs: Uint8Array[] = [];
  let pos = 0;
  for (const hash of hashes) {
    const eol = buf.indexOf(0x0a, pos);
    const header = buf.subarray(pos, eol === -1 ? buf.length : eol).toString('utf8');
    const m = /^[0-9a-f]+ blob (\d+)$/.exec(header);
    if (eol === -1 || !m) return err('SYS-03', { blob: hash });
    const size = Number(m[1]);
    blobs.push(buf.subarray(eol + 1, eol + 1 + size));
    pos = eol + 1 + size + 1;
  }
  return ok(blobs);
}

/** `git.readFile` của API-02: nội dung và mã băm blob của tệp tại `commit`. */
export async function readFileAt(
  repo: Repo,
  commit: string,
  path: string,
): Promise<Result<FileAtCommit>> {
  const hash = await blobHash(repo, path, commit);
  if (!hash.ok) return hash;
  const bytes = await readBlob(repo, hash.value);
  if (!bytes.ok) return bytes;
  return ok({
    bytes: bytes.value,
    content: Buffer.from(bytes.value).toString('utf8'),
    blobHash: hash.value,
  });
}

/**
 * Liệt kê mọi tệp dưới các thư mục `dirs` tại `commit`, kèm mã băm blob, sắp theo đường dẫn.
 * Thư mục không có trong commit thì không có dòng nào. `dirs` rỗng thì liệt kê cả cây.
 */
export async function listFiles(
  repo: Repo,
  commit: string,
  dirs: readonly string[] = ['docs', '.sdlc'],
): Promise<Result<TreeEntry[]>> {
  const out = await git(repo.root, [
    'ls-tree',
    '-r',
    '-z',
    '--format=%(objecttype) %(objectname) %(path)',
    commit,
    '--',
    ...dirs.map(repoPath),
  ]);
  if (!out.ok) return out;
  const entries: TreeEntry[] = [];
  for (const record of out.value.toString('utf8').split('\0')) {
    const m = /^blob ([0-9a-f]+) (.+)$/s.exec(record);
    if (m?.[1] && m[2]) entries.push({ blobHash: m[1], path: m[2] });
  }
  entries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  return ok(entries);
}

const LOG_FORMAT = '%H%x00%an%x00%ae%x00%aI%x00%s%x1e';

function parseLog(text: string): LogEntry[] {
  return text
    .split('\x1e')
    .map((r) => r.replace(/^\n/, ''))
    .filter((r) => r !== '')
    .map((r) => {
      const [commit = '', authorName = '', authorEmail = '', at = '', subject = ''] = r.split('\0');
      return { commit, authorName, authorEmail, at: utcSeconds(at), subject };
    });
}

/** Lịch sử của một tệp, mới nhất trước, theo cả lần đổi tên. */
export async function log(repo: Repo, path: string, ref = 'HEAD'): Promise<Result<LogEntry[]>> {
  const out = await gitText(repo.root, [
    'log',
    `--format=${LOG_FORMAT}`,
    '--follow',
    ref,
    '--',
    repoPath(path),
  ]);
  return out.ok ? ok(parseLog(out.value)) : out;
}

/** `git.lastCommitTouching` của API-02. Không commit nào chạm tới thì trả `undefined`. */
export async function lastCommitTouching(
  repo: Repo,
  paths: readonly string[],
  ref = 'HEAD',
): Promise<Result<LogEntry | undefined>> {
  const out = await gitText(repo.root, [
    'log',
    '-1',
    `--format=${LOG_FORMAT}`,
    ref,
    '--',
    ...paths.map(repoPath),
  ]);
  return out.ok ? ok(parseLog(out.value)[0]) : out;
}

/** Các tệp khác nhau giữa hai commit, sắp theo đường dẫn. */
export async function changedFiles(
  repo: Repo,
  from: string,
  to: string,
  paths: readonly string[] = [],
): Promise<Result<ChangedFile[]>> {
  const out = await gitText(repo.root, [
    'diff',
    '--name-status',
    '-z',
    '--find-renames',
    from,
    to,
    '--',
    ...paths.map(repoPath),
  ]);
  if (!out.ok) return out;
  const fields = out.value.split('\0').filter((f) => f !== '');
  const files: ChangedFile[] = [];
  for (let i = 0; i < fields.length;) {
    const status = (fields[i] ?? '').charAt(0);
    if (status === 'R' || status === 'C') {
      files.push({ status, oldPath: fields[i + 1] ?? '', path: fields[i + 2] ?? '' });
      i += 3;
    } else {
      files.push({ status, path: fields[i + 1] ?? '' });
      i += 2;
    }
  }
  files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  return ok(files);
}
