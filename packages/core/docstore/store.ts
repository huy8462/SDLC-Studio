/**
 * Kho tài liệu, phần đọc (mục 5.1 của DDD-00, FR-DOC-01, FR-DOC-02): liệt kê và nạp tài liệu của
 * một commit qua cổng git. Mọi hàm đọc kho đối tượng của git, không đọc cây làm việc, nên kết quả
 * chỉ phụ thuộc mã commit (NFR-11).
 */
import { lastCommitTouching, listFiles, readBlobs, type Repo } from '../git/index.js';
import { err, ok, timed, type Result } from '../kernel/index.js';
import { DOCS_ROOT, isSourceFile, type DocLanguage } from './doc-types.js';
import type { Document, DocumentStatus, FrontMatter, ParsedDocument, Section } from './model.js';
import { parseDocument } from './parse.js';

/** Một ảnh chụp của repo: mọi thao tác đọc gắn với đúng một commit. */
export interface Snapshot {
  readonly repo: Repo;
  readonly commit: string;
}

/** Tệp nguồn đã đọc, luôn có phần đầu YAML. */
export interface DocumentFile {
  readonly path: string;
  readonly blobHash: string;
  readonly meta: FrontMatter;
  readonly parsed: ParsedDocument;
}

/** Bộ đệm kết quả đọc theo mã băm blob (mục 4.7 của DDD tổng quan); CMP-03 cung cấp bản ghi đĩa. */
export interface ParseCache {
  get(blobHash: string): Promise<Omit<ParsedDocument, 'path'> | undefined>;
  set(blobHash: string, parsed: Omit<ParsedDocument, 'path'>): Promise<void>;
}

export interface LoadStats {
  /** Số tệp phải phân tích trong lần gọi này. */
  parsed: number;
  /** Số tệp lấy từ bộ đệm. */
  cached: number;
}

export interface LoadOptions {
  readonly cache?: ParseCache;
  /** Nếu có, hàm cộng số tệp đã phân tích và số tệp lấy từ bộ đệm vào đây. */
  readonly stats?: LoadStats;
  /**
   * Trạng thái tính của tài liệu (mục 4.2 của DDD-00) do bộ máy cổng CMP-04 cung cấp; thiếu thì mọi
   * tài liệu là Nháp.
   */
  readonly statusOf?: (meta: FrontMatter) => DocumentStatus;
}

/**
 * Đọc mọi tệp nguồn (`docs/` có đuôi `.vi.md`, `*.en.md`) của một commit, sắp theo đường dẫn. Một tệp
 * lỗi làm cả lần đọc dừng với ERR-TRC-01 kèm tên tệp và dòng.
 */
export async function loadDocumentFiles(
  snap: Snapshot,
  options: LoadOptions = {},
): Promise<Result<DocumentFile[]>> {
  // Hai yêu cầu cùng lúc trên cùng commit (danh sách tài liệu và tài liệu đang mở khi bộ đệm còn
  // trống) dùng chung một lần đọc thay vì cùng phân tích lại mọi tệp (TSK-114; NFR-09).
  const key = FULL_COMMIT.test(snap.commit) ? `${snap.repo.root}\0${snap.commit}` : '';
  const running = key !== '' ? LOADING.get(key) : undefined;
  if (running !== undefined) return timed('wait', () => running);
  const load = loadFiles(snap, options);
  if (key === '') return load;
  LOADING.set(key, load);
  try {
    return await load;
  } finally {
    LOADING.delete(key);
  }
}

const FULL_COMMIT = /^[0-9a-f]{40}([0-9a-f]{24})?$/;
const LOADING = new Map<string, Promise<Result<DocumentFile[]>>>();

async function loadFiles(snap: Snapshot, options: LoadOptions): Promise<Result<DocumentFile[]>> {
  const listed = await timed('git', () => listFiles(snap.repo, snap.commit, [DOCS_ROOT]));
  if (!listed.ok) return listed;
  const entries = listed.value.filter((e) => isSourceFile(e.path));
  const results = new Map<string, Omit<ParsedDocument, 'path'>>();
  const cache = options.cache;
  if (cache) {
    await timed('cache', async () => {
      for (const hash of new Set(entries.map((e) => e.blobHash))) {
        const hit = await cache.get(hash);
        if (hit) results.set(hash, hit);
      }
    });
  }
  const missing = entries.filter((e) => !results.has(e.blobHash));
  const blobs = await timed('git', () =>
    readBlobs(
      snap.repo,
      missing.map((e) => e.blobHash),
    ),
  );
  if (!blobs.ok) return blobs;
  const failed = await timed('parse', async () => {
    for (const [i, entry] of missing.entries()) {
      if (results.has(entry.blobHash)) continue;
      const parsed = parseDocument(entry.path, blobs.value[i] ?? new Uint8Array());
      if (!parsed.ok) return parsed;
      const rest: Omit<ParsedDocument, 'path'> & { path?: string } = { ...parsed.value };
      delete rest.path;
      results.set(entry.blobHash, rest);
      if (options.stats) options.stats.parsed += 1;
      await options.cache?.set(entry.blobHash, rest);
    }
    return undefined;
  });
  if (failed !== undefined) return failed;
  if (options.stats) options.stats.cached += entries.length - missing.length;
  const files: DocumentFile[] = [];
  for (const entry of entries) {
    const parsed = results.get(entry.blobHash);
    if (!parsed?.meta)
      return err('ERR-TRC-01', { file: entry.path, line: 1, reason: 'thiếu phần đầu YAML' });
    files.push({
      path: entry.path,
      blobHash: entry.blobHash,
      meta: parsed.meta,
      parsed: { path: entry.path, ...parsed },
    });
  }
  return ok(files);
}

/**
 * Commit gần nhất chạm tới một tệp, nhớ theo (repo, commit, đường dẫn) khi `commit` là mã đầy đủ:
 * kết quả không đổi với cùng commit, mà mỗi lần gọi là một tiến trình git (chậm trên Windows; NFR-09).
 */
const CONTENT_COMMITS = new Map<string, string | undefined>();
const CONTENT_COMMITS_LIMIT = 10_000;
const FULL_HASH = /^[0-9a-f]{40}([0-9a-f]{24})?$/;

async function contentCommitOf(snap: Snapshot, path: string): Promise<Result<string | undefined>> {
  const key = FULL_HASH.test(snap.commit) ? `${snap.repo.root}\0${snap.commit}\0${path}` : '';
  if (key !== '' && CONTENT_COMMITS.has(key)) return ok(CONTENT_COMMITS.get(key));
  const last = await lastCommitTouching(snap.repo, [path], snap.commit);
  if (!last.ok) return last;
  if (key !== '') {
    if (CONTENT_COMMITS.size >= CONTENT_COMMITS_LIMIT) CONTENT_COMMITS.clear();
    CONTENT_COMMITS.set(key, last.value?.commit);
  }
  return ok(last.value?.commit);
}

async function toDocument(
  snap: Snapshot,
  file: DocumentFile,
  statusOf?: LoadOptions['statusOf'],
): Promise<Result<Document>> {
  const last = await contentCommitOf(snap, file.path);
  if (!last.ok) return last;
  const m = file.meta;
  return ok({
    docId: m.id,
    type: m.type,
    stage: m.stage,
    language: m.language,
    ...(m.translationOf ? { translationOf: m.translationOf } : {}),
    ...(m.sourceHashes && m.translationOf ? { sourceHashes: m.sourceHashes } : {}),
    version: m.version,
    title: m.title,
    ...(m.parent ? { parent: m.parent } : {}),
    status: statusOf ? statusOf(m) : 'draft',
    contentCommit: last.value ?? snap.commit,
  });
}

export interface DocumentFilter {
  readonly stage?: number;
  readonly language?: DocLanguage;
}

/** Tài liệu của một commit theo giai đoạn và ngôn ngữ, sắp theo mã tài liệu rồi ngôn ngữ. */
export async function listDocuments(
  snap: Snapshot,
  filter: DocumentFilter = {},
  options: LoadOptions = {},
): Promise<Result<Document[]>> {
  const files = await loadDocumentFiles(snap, options);
  if (!files.ok) return files;
  const wanted = files.value.filter(
    (f) =>
      (filter.stage === undefined || f.meta.stage === filter.stage) &&
      (filter.language === undefined || f.meta.language === filter.language),
  );
  // Gọi git song song theo nhóm nhỏ: mỗi tài liệu một lệnh `git log -1` khi chưa có trong bộ nhớ.
  const docs: Document[] = [];
  for (let i = 0; i < wanted.length; i += 8) {
    const batch = await Promise.all(
      wanted.slice(i, i + 8).map((f) => toDocument(snap, f, options.statusOf)),
    );
    for (const doc of batch) {
      if (!doc.ok) return doc;
      docs.push(doc.value);
    }
  }
  docs.sort((a, b) =>
    a.docId !== b.docId ? (a.docId < b.docId ? -1 : 1) : a.language < b.language ? -1 : 1,
  );
  return ok(docs);
}

export interface LoadedDocument {
  readonly document: Document;
  readonly sections: readonly Section[];
  readonly file: DocumentFile;
}

/** Nạp một tài liệu theo mã và ngôn ngữ. Không có thì SYS-03. */
export async function loadDocument(
  snap: Snapshot,
  docId: string,
  language: DocLanguage,
  options: LoadOptions = {},
): Promise<Result<LoadedDocument>> {
  const files = await loadDocumentFiles(snap, options);
  if (!files.ok) return files;
  const file = files.value.find((f) => f.meta.id === docId && f.meta.language === language);
  if (!file) return err('SYS-03', { docId, language });
  const document = await toDocument(snap, file, options.statusOf);
  if (!document.ok) return document;
  return ok({ document: document.value, sections: file.parsed.sections, file });
}
