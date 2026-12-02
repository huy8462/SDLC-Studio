/**
 * Ảnh chụp chỉ đọc của repo tại một commit cho bộ máy cổng (`Snapshot` ở mục 6.1 của DDD tổng
 * quan; TSK-042): tệp đã phân tích, chỉ mục, tệp `_data`, văn bản tệp nguồn của cổng, kết quả thu
 * thập trong `.sdlc/stages`.
 */
import { Buffer } from 'node:buffer';

import { DOC_TYPE_REGISTRY, loadDocumentFiles, type DocumentFile } from '../docstore/index.js';
import { gitText, listFiles, readBlobs, type Repo } from '../git/index.js';
import { ok, parseYamlValue, type Result } from '../kernel/index.js';
import { resolveCommit, traceIndexAt, type CheckOptions, type Index } from '../trace/index.js';

/** Một kết quả thu thập: commit nội dung được đo và dữ liệu. */
export interface Collected {
  readonly kind: string;
  readonly commit: string;
  readonly at: string;
  readonly result: unknown;
}

export interface GateSnapshot {
  readonly repo: Repo;
  readonly commit: string;
  /** Thời điểm commit (RFC 3339), dùng thay cho đồng hồ trong CHK. */
  readonly committedAt: string;
  readonly gate: number;
  readonly index: Index;
  /** Mọi tệp nguồn tài liệu của dự án. */
  readonly files: readonly DocumentFile[];
  /** `docs(g)`: tệp nguồn của các loại tài liệu thuộc giai đoạn `g`, cả hai ngôn ngữ. */
  readonly docs: readonly DocumentFile[];
  /**
   * Văn bản theo đường dẫn của từng tệp trong `docs`, của tài liệu đầu vào (tệp nguồn của các giai
   * đoạn mà cổng `g` cần Đã ký, `STAGE_PREREQUISITES`), ví dụ bảng BRQ cho CHK-S2-01, và của tệp đặc tả
   * máy đọc được của giai đoạn `g` (`isSpecFile`), ví dụ `docs/DDD/api/openapi.yaml` cho CHK-S3-03.
   * Tệp đặc tả không được đọc YAML ở đây: CHK tự đọc và báo lỗi định dạng (ERR-S3-03).
   */
  readonly texts: ReadonlyMap<string, string>;
  /**
   * Tệp `_data/*.yaml` của các loại tài liệu (mọi giai đoạn) và tệp cấu hình dự án `PROJECT_DATA_FILES`
   * đã đọc YAML, theo đường dẫn.
   */
  readonly data: ReadonlyMap<string, unknown>;
  /** Commit nội dung của `docs(g)` (mục 4.1 của DDD-00). */
  readonly contentCommit: string;
  /** Kết quả thu thập của giai đoạn `g`, theo loại. */
  readonly collected: ReadonlyMap<string, Collected>;
}

/** Điều kiện mở của từng giai đoạn: các cổng phải `signedOrOptional` (bảng ở mục 4.7). */
export const STAGE_PREREQUISITES: Readonly<Record<string, readonly number[]>> = {
  '1': [],
  '2': [1],
  '3': [2],
  '4': [2],
  '5': [3, 4],
  '6.design': [2],
  '6.execution': [5],
  '7': [6],
  '8': [6],
};

/** Giai đoạn có tài liệu là đầu vào của cổng `gate` (mọi phần của giai đoạn 6). */
export function inputStages(gate: number): number[] {
  const keys = Object.keys(STAGE_PREREQUISITES).filter((k) => k.split('.')[0] === String(gate));
  return [...new Set(keys.flatMap((k) => STAGE_PREREQUISITES[k] ?? []))].filter((s) => s !== gate);
}

/** Thư mục tài liệu của giai đoạn `stage`. */
export function stageDirs(stage: number): string[] {
  return DOC_TYPE_REGISTRY.filter((t) => t.stage === stage).map((t) => t.dir);
}

/**
 * Tệp đặc tả máy đọc được trong thư mục tài liệu của giai đoạn (`.yaml`, `.yml`, `.json` ngoài
 * `_data`), ví dụ `docs/DDD/api/openapi.yaml`, `docs/DDD/api/integrations.yaml` (mục 2.1 của DDD-03).
 */
export function isSpecFile(path: string, dirs: readonly string[]): boolean {
  return (
    dirs.some((d) => path.startsWith(`${d}/`)) &&
    /\.(ya?ml|json)$/.test(path) &&
    !path.split('/').includes('_data')
  );
}

/**
 * Tệp cấu hình dự án mà CHK cần đọc (ví dụ cấu hình bộ sinh DDD của CHK-S3-03; TSK-115). Chỉ liệt kê
 * từng tệp, không đọc cả `.sdlc/project` (có `users.yaml`).
 */
export const PROJECT_DATA_FILES: readonly string[] = ['.sdlc/project/generator.yaml'];

/** Tệp kết quả thu thập: `.sdlc/stages/S<n>/collected/<loại>.yaml`. */
export const collectedPath = (stage: number, kind: string) =>
  `.sdlc/stages/S${stage}/collected/${kind}.yaml`;

/**
 * Phạm vi tệp của giai đoạn không có loại tài liệu (giai đoạn 5): cây mã nguồn ngoài `docs/` và
 * `.sdlc/` (mục 1 của DDD-05, "tài liệu của cổng 5" theo nghĩa của BR-COR-04).
 */
export const SOURCE_TREE_PATHSPEC: readonly string[] = ['.', ':(exclude)docs', ':(exclude).sdlc'];

/**
 * `contentCommit(g)`: commit gần nhất chạm tệp nguồn hoặc `_data` của giai đoạn, bỏ qua `.sdlc`. Giai
 * đoạn không có loại tài liệu: commit gần nhất chạm cây mã nguồn (`SOURCE_TREE_PATHSPEC`); chưa có thì
 * commit gốc của lịch sử, để bước thu thập và ảnh chụp sau nó cùng một commit nội dung.
 */
export async function contentCommitOf(
  repo: Repo,
  commit: string,
  gate: number,
): Promise<Result<string>> {
  const dirs = stageDirs(gate);
  const spec = dirs.length === 0 ? SOURCE_TREE_PATHSPEC : dirs;
  const out = await gitText(repo.root, ['log', '-1', '--format=%H', commit, '--', ...spec]);
  if (!out.ok) return out;
  if (out.value.trim() !== '') return ok(out.value.trim());
  if (dirs.length > 0) return ok(commit);
  const root = await gitText(repo.root, ['rev-list', '--max-parents=0', commit]);
  if (!root.ok) return root;
  return ok(root.value.trim().split('\n').at(-1) ?? commit);
}

/**
 * Ảnh chụp đã dựng theo bộ đệm của dự án (`options.indexes`, máy chủ giữ một bộ cho mỗi dự án), theo
 * repo, commit và cổng (TSK-151): ảnh chụp của một commit không đổi, SCR-53 dựng lại nhiều lần mỗi lần
 * mở. Giữ vài ảnh gần nhất.
 */
const SNAPSHOTS = new WeakMap<object, Map<string, GateSnapshot>>();
const SNAPSHOT_KEEP = 6;

/** Dựng ảnh chụp của cổng `gate` tại `commit` (dùng lại ảnh đã dựng khi có bộ đệm của dự án). */
export async function buildGateSnapshot(
  repo: Repo,
  commitRef: string,
  gate: number,
  options: CheckOptions = {},
): Promise<Result<GateSnapshot>> {
  const resolved = await resolveCommit({ repo, commit: commitRef });
  if (!resolved.ok) return resolved;
  const commit = resolved.value;
  const memo = options.indexes;
  const key = `${repo.root}\0${commit}\0${gate}`;
  const kept = memo === undefined ? undefined : SNAPSHOTS.get(memo);
  const hit = kept?.get(key);
  if (hit !== undefined) return ok(hit);
  const built = await buildSnapshotAt(repo, commit, gate, options);
  if (built.ok && memo !== undefined) {
    const m = kept ?? new Map<string, GateSnapshot>();
    if (kept === undefined) SNAPSHOTS.set(memo, m);
    m.set(key, built.value);
    if (m.size > SNAPSHOT_KEEP) m.delete(m.keys().next().value ?? '');
  }
  return built;
}

async function buildSnapshotAt(
  repo: Repo,
  commit: string,
  gate: number,
  options: CheckOptions,
): Promise<Result<GateSnapshot>> {
  const snap = { repo, commit };
  const index = await traceIndexAt(snap, options);
  if (!index.ok) return index;
  const files = await loadDocumentFiles(snap, options);
  if (!files.ok) return files;
  const dirs = stageDirs(gate);
  const docs = files.value.filter((f) => dirs.some((d) => f.path.startsWith(`${d}/`)));
  const inputDirs = inputStages(gate).flatMap(stageDirs);
  const inputs = files.value.filter((f) => inputDirs.some((d) => f.path.startsWith(`${d}/`)));
  const listed = await listFiles(repo, commit, [
    'docs',
    `.sdlc/stages/S${gate}/collected`,
    ...PROJECT_DATA_FILES,
  ]);
  if (!listed.ok) return listed;
  const dataFiles = listed.value.filter(
    (e) => /^docs\/[^/]+\/_data\/[^/]+\.yaml$/.test(e.path) || PROJECT_DATA_FILES.includes(e.path),
  );
  const collectedFiles = listed.value.filter((e) => e.path.startsWith('.sdlc/stages/'));
  const specFiles = listed.value.filter((e) => isSpecFile(e.path, dirs));
  const blobs = await readBlobs(repo, [
    ...docs.map((d) => d.blobHash),
    ...dataFiles.map((e) => e.blobHash),
    ...collectedFiles.map((e) => e.blobHash),
    ...inputs.map((d) => d.blobHash),
    ...specFiles.map((e) => e.blobHash),
  ]);
  if (!blobs.ok) return blobs;
  const text = (i: number) => Buffer.from(blobs.value[i] ?? []).toString('utf8');
  const texts = new Map(docs.map((d, i) => [d.path, text(i)]));
  const inputBase = docs.length + dataFiles.length + collectedFiles.length;
  for (const [j, d] of inputs.entries()) texts.set(d.path, text(inputBase + j));
  const specBase = inputBase + inputs.length;
  for (const [j, e] of specFiles.entries()) texts.set(e.path, text(specBase + j));
  const data = new Map<string, unknown>();
  for (const [j, e] of dataFiles.entries()) {
    const v = parseYamlValue(text(docs.length + j), e.path);
    if (!v.ok) return v;
    data.set(e.path, v.value);
  }
  const collected = new Map<string, Collected>();
  for (const [j, e] of collectedFiles.entries()) {
    const v = parseYamlValue(text(docs.length + dataFiles.length + j), e.path);
    if (!v.ok) return v;
    const c = v.value as Partial<Collected>;
    if (typeof c.kind === 'string' && typeof c.commit === 'string')
      collected.set(c.kind, {
        kind: c.kind,
        commit: c.commit,
        at: String(c.at ?? ''),
        result: c.result,
      });
  }
  const content = await contentCommitOf(repo, commit, gate);
  if (!content.ok) return content;
  const at = await gitText(repo.root, ['show', '-s', '--format=%cI', commit]);
  if (!at.ok) return at;
  return ok({
    repo,
    commit,
    committedAt: new Date(at.value.trim()).toISOString().replace(/\.\d{3}Z$/, 'Z'),
    gate,
    index: index.value,
    files: files.value,
    docs,
    texts,
    data,
    contentCommit: content.value,
    collected,
  });
}
