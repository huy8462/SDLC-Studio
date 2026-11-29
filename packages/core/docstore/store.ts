/**
 * Kho tài liệu, phần đọc (mục 5.1 của DDD-00, FR-DOC-01, FR-DOC-02): liệt kê và nạp tài liệu của
 * một commit qua cổng git. Mọi hàm đọc kho đối tượng của git, không đọc cây làm việc, nên kết quả
 * chỉ phụ thuộc mã commit (NFR-11).
 */
import { lastCommitTouching, listFiles, readBlobs, type Repo } from '../git/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import { DOCS_ROOT, isSourceFile, type DocLanguage } from './doc-types.js';
import type { Document, FrontMatter, ParsedDocument, Section } from './model.js';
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
}

/**
 * Đọc mọi tệp nguồn (`docs/` có đuôi `.vi.md`, `*.en.md`) của một commit, sắp theo đường dẫn. Một tệp
 * lỗi làm cả lần đọc dừng với ERR-TRC-01 kèm tên tệp và dòng.
 */
export async function loadDocumentFiles(
  snap: Snapshot,
  options: LoadOptions = {},
): Promise<Result<DocumentFile[]>> {
  const listed = await listFiles(snap.repo, snap.commit, [DOCS_ROOT]);
  if (!listed.ok) return listed;
  const entries = listed.value.filter((e) => isSourceFile(e.path));
  const results = new Map<string, Omit<ParsedDocument, 'path'>>();
  if (options.cache) {
    for (const hash of new Set(entries.map((e) => e.blobHash))) {
      const hit = await options.cache.get(hash);
      if (hit) results.set(hash, hit);
    }
  }
  const missing = entries.filter((e) => !results.has(e.blobHash));
  const blobs = await readBlobs(
    snap.repo,
    missing.map((e) => e.blobHash),
  );
  if (!blobs.ok) return blobs;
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

async function toDocument(snap: Snapshot, file: DocumentFile): Promise<Result<Document>> {
  const last = await lastCommitTouching(snap.repo, [file.path], snap.commit);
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
    // Trạng thái tính theo mục 4.2 của DDD-00 từ hồ sơ cổng trong `.sdlc`; bộ máy cổng (CMP-04)
    // chưa có ở mốc M0.2 nên mọi tài liệu là Nháp.
    status: 'draft',
    contentCommit: last.value?.commit ?? snap.commit,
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
  const docs: Document[] = [];
  for (const file of files.value) {
    if (filter.stage !== undefined && file.meta.stage !== filter.stage) continue;
    if (filter.language !== undefined && file.meta.language !== filter.language) continue;
    const doc = await toDocument(snap, file);
    if (!doc.ok) return doc;
    docs.push(doc.value);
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
  const document = await toDocument(snap, file);
  if (!document.ok) return document;
  return ok({ document: document.value, sections: file.parsed.sections, file });
}
