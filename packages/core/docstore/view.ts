/**
 * Tài liệu để hiển thị (`DocumentView`; `getDocumentView` ở mục 5.1 của DDD-00; FR-DOC-02).
 *
 * Kho tài liệu không phụ thuộc ngược vào chỉ mục truy vết (CMP-03), nên số vi phạm theo loại do nơi
 * gọi tính rồi truyền vào. Nội dung Markdown được trả nguyên văn trong `source` để giao diện dựng
 * bằng cùng bộ unified, remark với lõi; HTML thô không bao giờ được hiển thị (mục 5.16 của DDD-00;
 * yêu cầu thay đổi số 12).
 */
import { createHash } from 'node:crypto';

import { readBlobs } from '../git/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import type { DocLanguage } from './doc-types.js';
import type { Document, Section } from './model.js';
import { loadDocument, type LoadOptions, type Snapshot } from './store.js';

/** Số vi phạm theo loại (`Violation.kind`) của một tài liệu. */
export type KindCounts = Readonly<Record<string, number>>;

/** Tài liệu để hiển thị (`DocumentView`). */
export interface DocumentView {
  readonly document: Document;
  readonly sections: readonly Section[];
  /** SHA-256 của nội dung tệp tại lúc đọc. */
  readonly blob: string;
  readonly violationCounts: KindCounts;
  /** Số Open item xuất hiện trong tài liệu, tăng dần, không lặp. */
  readonly openItems: readonly number[];
  /** Nội dung tệp nguồn nguyên văn (kể cả phần đầu YAML); dòng đếm từ 1 như `Section.lineStart`. */
  readonly source: string;
}

/** Mã băm SHA-256 dạng hex của một chuỗi byte. */
export function sha256Hex(bytes: Uint8Array | string): string {
  return createHash('sha256').update(bytes).digest('hex');
}

/**
 * Dựng `DocumentView` của tài liệu `docId` ở ngôn ngữ `language` tại `snap.commit`. Tài liệu không
 * có thì SYS-03; tệp nguồn sai cấu trúc thì ERR-TRC-01.
 */
export async function getDocumentView(
  snap: Snapshot,
  docId: string,
  language: DocLanguage,
  violationCounts: KindCounts,
  options: LoadOptions = {},
): Promise<Result<DocumentView>> {
  const loaded = await loadDocument(snap, docId, language, options);
  if (!loaded.ok) return loaded;
  const blobs = await readBlobs(snap.repo, [loaded.value.file.blobHash]);
  if (!blobs.ok) return blobs;
  const bytes = blobs.value[0];
  if (bytes === undefined) return err('SYS-03', { docId, language });
  const openItems = [
    ...new Set(
      loaded.value.file.parsed.infoStates
        .map((s) => s.openItem)
        .filter((n): n is number => n !== undefined),
    ),
  ].sort((a, b) => a - b);
  return ok({
    document: loaded.value.document,
    sections: loaded.value.sections,
    blob: sha256Hex(bytes),
    violationCounts,
    openItems,
    source: Buffer.from(bytes).toString('utf8'),
  });
}
