/**
 * Các thao tác đọc của cổng git (mục 5.2 của DDD-00): đọc tệp tại một commit, liệt kê tệp, lịch
 * sử, tệp đổi giữa hai commit, mã băm blob. Mọi hàm đọc từ kho đối tượng của git chứ không đọc
 * cây làm việc, nên kết quả chỉ phụ thuộc mã commit (NFR-11).
 */
import { err, ok, type Result } from '../kernel/index.js';
import { git, gitRaw, gitText } from './exec.js';
import { headCommit, repoPath, type Repo } from './repo.js';

const FULL_HASH = /^[0-9a-f]{40}([0-9a-f]{24})?$/;

/**
 * Bộ nhớ có giới hạn theo thứ tự dùng gần nhất. Mọi khóa ở đây gắn với mã commit hoặc mã băm blob
 * đầy đủ nên giá trị không bao giờ cũ (nội dung kho đối tượng của git không đổi; NFR-11).
 */
class Lru<V> {
  private readonly map = new Map<string, { v: V; w: number }>();
  private weight = 0;
  constructor(
    private readonly maxWeight: number,
    private readonly weigh: (v: V) => number = () => 1,
  ) {}
  get(key: string): V | undefined {
    const hit = this.map.get(key);
    if (hit === undefined) return undefined;
    this.map.delete(key);
    this.map.set(key, hit);
    return hit.v;
  }
  has(key: string): boolean {
    return this.map.has(key);
  }
  set(key: string, v: V): void {
    const w = this.weigh(v);
    if (w > this.maxWeight) return;
    const old = this.map.get(key);
    if (old !== undefined) {
      this.weight -= old.w;
      this.map.delete(key);
    }
    this.map.set(key, { v, w });
    this.weight += w;
    while (this.weight > this.maxWeight) {
      const first = this.map.entries().next().value as [string, { w: number }] | undefined;
      if (first === undefined) break;
      this.map.delete(first[0]);
      this.weight -= first[1].w;
    }
  }
}

/**
 * Mã commit đầy đủ của `commit` khi có thể biết mà không chạy git: chính nó nếu đã là mã đầy đủ,
 * HEAD đọc từ tệp ref. Tên khác trả `undefined`.
 */
async function knownCommit(repo: Repo, commit: string): Promise<string | undefined> {
  if (FULL_HASH.test(commit)) return commit;
  if (commit !== 'HEAD') return undefined;
  const head = await headCommit(repo);
  return head.ok ? head.value : undefined;
}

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

/** Mã băm blob theo (kho, commit đầy đủ, đường dẫn); chuỗi rỗng là tệp không có ở commit đó. */
const BLOB_HASHES = new Lru<string>(20_000);

/** Mã băm blob của một tệp tại một commit. Không có tệp thì SYS-03. */
export async function blobHash(repo: Repo, path: string, commit = 'HEAD'): Promise<Result<string>> {
  const p = repoPath(path);
  const full = await knownCommit(repo, commit);
  const key = full === undefined ? '' : `${repo.gitDir}\0${full}\0${p}`;
  const hit = key === '' ? undefined : BLOB_HASHES.get(key);
  if (hit !== undefined) return hit === '' ? err('SYS-03', { path: p, commit }) : ok(hit);
  const out = await gitRaw(repo.root, [
    'rev-parse',
    '--verify',
    '--quiet',
    `${full ?? commit}:${p}`,
  ]);
  if (!out.ok) return err('SYS-01', { command: 'git rev-parse' }, out.error.cause);
  if (out.value.code !== 0) {
    // Chỉ nhớ "không có tệp" khi commit chắc chắn tồn tại (đã đọc được từ HEAD hoặc lệnh khác).
    if (key !== '' && full !== commit) BLOB_HASHES.set(key, '');
    return err('SYS-03', { path: p, commit });
  }
  const hash = out.value.stdout.toString('utf8').trim();
  if (key !== '') BLOB_HASHES.set(key, hash);
  return ok(hash);
}

/**
 * Blob đã đọc, theo kho và mã băm (nội dung của một mã băm không bao giờ đổi), tối đa 64 MB trong
 * tiến trình. Trả bản sao để nơi gọi sửa mảng byte không làm hỏng bộ nhớ.
 */
const BLOBS = new Lru<Uint8Array>(64 * 1024 * 1024, (b) => b.length + 64);

/** Đọc nội dung một blob theo mã băm. */
export async function readBlob(repo: Repo, hash: string): Promise<Result<Uint8Array>> {
  const out = await readBlobs(repo, [hash]);
  if (!out.ok) return out;
  const bytes = out.value[0];
  return bytes === undefined ? err('SYS-03', { blob: hash }) : ok(bytes);
}

/**
 * Đọc nhiều blob trong một lần gọi `git cat-file --batch`, chỉ cho các blob chưa có trong bộ nhớ.
 * Trả theo đúng thứ tự của `hashes`. Một mã băm không có trong kho thì SYS-03.
 */
export async function readBlobs(
  repo: Repo,
  hashes: readonly string[],
): Promise<Result<Uint8Array[]>> {
  if (hashes.length === 0) return ok([]);
  const keyOf = (h: string) => `${repo.gitDir}\0${h}`;
  const missing = [...new Set(hashes.filter((h) => !FULL_HASH.test(h) || !BLOBS.has(keyOf(h))))];
  const fetched = new Map<string, Uint8Array>();
  if (missing.length > 0) {
    const out = await git(repo.root, ['cat-file', '--batch'], {
      input: missing.join('\n') + '\n',
    });
    if (!out.ok) return out;
    const buf = out.value;
    let pos = 0;
    for (const hash of missing) {
      const eol = buf.indexOf(0x0a, pos);
      const header = buf.subarray(pos, eol === -1 ? buf.length : eol).toString('utf8');
      const m = /^[0-9a-f]+ blob (\d+)$/.exec(header);
      if (eol === -1 || !m) return err('SYS-03', { blob: hash });
      const size = Number(m[1]);
      const bytes = new Uint8Array(buf.subarray(eol + 1, eol + 1 + size));
      fetched.set(hash, bytes);
      if (FULL_HASH.test(hash)) BLOBS.set(keyOf(hash), bytes);
      pos = eol + 1 + size + 1;
    }
  }
  const blobs: Uint8Array[] = [];
  for (const hash of hashes) {
    const bytes = fetched.get(hash) ?? BLOBS.get(keyOf(hash));
    if (bytes === undefined) return err('SYS-03', { blob: hash });
    blobs.push(bytes.slice());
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
/** Danh sách tệp theo (kho, commit đầy đủ, thư mục). */
const TREES = new Lru<readonly TreeEntry[]>(200_000, (t) => t.length + 1);

export async function listFiles(
  repo: Repo,
  commit: string,
  dirs: readonly string[] = ['docs', '.sdlc'],
): Promise<Result<TreeEntry[]>> {
  const full = await knownCommit(repo, commit);
  const key = full === undefined ? '' : `${repo.gitDir}\0${full}\0${dirs.join('\0')}`;
  const hit = key === '' ? undefined : TREES.get(key);
  if (hit !== undefined) return ok([...hit]);
  const out = await git(repo.root, [
    'ls-tree',
    '-r',
    '-z',
    '--format=%(objecttype) %(objectname) %(path)',
    full ?? commit,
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
  if (key !== '') TREES.set(key, entries);
  return ok([...entries]);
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

/** Một commit trong lịch sử của tệp kèm đường dẫn của tệp ở commit đó (theo lần đổi tên). */
export interface PathLogEntry extends LogEntry {
  readonly path: string;
  /** Giá trị trailer `Sdlc-Action` của commit, nếu có. */
  readonly action?: string;
}

/**
 * Lịch sử của một tệp, mới nhất trước, theo cả lần đổi tên, bỏ commit xóa tệp; mỗi dòng kèm
 * đường dẫn của tệp ở commit đó (FR-DOC-08).
 */
export async function logWithPaths(
  repo: Repo,
  path: string,
  ref = 'HEAD',
): Promise<Result<PathLogEntry[]>> {
  const out = await gitText(repo.root, [
    'log',
    `--format=%x1d${LOG_FORMAT}%(trailers:key=Sdlc-Action,valueonly,separator=%x2C)%x1f`,
    '--follow',
    '--diff-filter=d',
    '--name-only',
    ref,
    '--',
    repoPath(path),
  ]);
  if (!out.ok) return out;
  const entries: PathLogEntry[] = [];
  for (const block of out.value.split('\x1d')) {
    if (block.trim() === '') continue;
    const sep = block.indexOf('\x1e');
    const end = block.indexOf('\x1f', sep);
    const [entry] = parseLog(block.slice(0, sep + 1));
    const action = block.slice(sep + 1, end).trim();
    const names = block
      .slice(end + 1)
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l !== '');
    if (entry && names[0])
      entries.push({ ...entry, path: names[0], ...(action ? { action } : {}) });
  }
  return ok(entries);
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
