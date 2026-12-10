/**
 * Kho bản xuất của một dự án (thực thể `ExportFile` ở mục 4 của DDD-00; `createExport`,
 * `listExports`, `downloadExport`; TSK-062).
 *
 * Nơi lưu: `<thư mục dữ liệu>/exports/<mã dự án>/<mã bản xuất>/`, ngoài repo. Mỗi bản xuất một thư
 * mục: tệp xuất và `export.json` (bản ghi `ExportFile`). Mã bản xuất bắt đầu bằng thời điểm xuất
 * nên sắp theo mã là sắp theo thời gian.
 */
import { randomBytes } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import type { Diagram, RenderedDiagram } from '../browser/index.js';
import type { DocType, DocumentStatus } from '../docstore/index.js';
import type { TraceMatrix } from '../trace/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import { exportDocx } from './docx.js';
import { exportHtml, writeAtomic } from './html.js';
import { toPubDoc, type PubMeta } from './model.js';
import { exportTables, matrixSheet, specTables } from './xlsx.js';

export type ExportKind = 'document' | 'spec_table' | 'trace_matrix';
export type ExportFormat = 'docx' | 'html' | 'xlsx';

/** Thân yêu cầu của `createExport`. */
export interface ExportRequest {
  readonly kind: ExportKind;
  readonly docId?: string;
  /** Loại mã của bảng đặc tả (`FR`, `BR`...); bỏ trống thì mọi bảng. */
  readonly table?: string;
  readonly format: ExportFormat;
  readonly language: 'vi' | 'en';
  /** Commit cần xuất (FR-PUB-03, DEF-P4-030); bỏ trống là đầu nhánh. */
  readonly commit?: string;
  /** Bộ lọc của ma trận truy vết đang hiển thị trên SCR-13 (FR-TRC-08, DEF-P4-029). */
  readonly layers?: string;
  readonly phase?: number;
  readonly status?: 'all' | 'gaps' | 'full';
  readonly query?: string;
}

/** Bản ghi `ExportFile`. */
export interface ExportFile {
  readonly id: string;
  readonly docId?: string;
  readonly language: 'vi' | 'en';
  readonly format: ExportFormat;
  readonly commit: string;
  readonly version?: string;
  readonly draft: boolean;
  readonly fileName: string;
}

/** Định dạng hợp lệ theo loại bản xuất: tài liệu ra HTML, DOCX; bảng ra XLSX, HTML. */
export const EXPORT_FORMATS: Readonly<Record<ExportKind, readonly ExportFormat[]>> = {
  document: ['html', 'docx'],
  spec_table: ['xlsx', 'html'],
  trace_matrix: ['xlsx', 'html'],
};

export const CONTENT_TYPES: Readonly<Record<ExportFormat, string>> = {
  html: 'text/html; charset=utf-8',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

const RECORD = 'export.json';
const ID = /^\d{8}T\d{6}Z-[0-9a-f]{6}$/;

/** Thư mục bản xuất của dự án. */
export const projectExportsDir = (exportsDir: string, projectCode: string): string =>
  join(exportsDir, projectCode);

/** Mã bản xuất mới: thời điểm (UTC, đến giây) và 6 ký tự ngẫu nhiên. */
export function newExportId(now: Date): string {
  const stamp = now
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z');
  return `${stamp}-${randomBytes(3).toString('hex')}`;
}

/** Kiểm thân yêu cầu: định dạng hợp loại, tài liệu và bảng cần `docId`. Sai thì SYS-02. */
export function checkExportRequest(r: ExportRequest): Result<ExportRequest> {
  if (!EXPORT_FORMATS[r.kind].includes(r.format)) return err('SYS-02', { fields: 'body.format' });
  if (r.kind !== 'trace_matrix' && (r.docId ?? '') === '') {
    return err('SYS-02', { fields: 'body.docId' });
  }
  return ok(r);
}

/** Nguồn của một bản xuất, do nơi gọi đọc từ repo tại commit đầu nhánh. */
export type ExportSource =
  | {
      readonly kind: 'document' | 'spec_table';
      /** Nội dung tệp nguồn của tài liệu ở ngôn ngữ được chọn. */
      readonly source: string;
      readonly meta: {
        readonly id: string;
        readonly type: DocType;
        readonly title: string;
        readonly version: string;
        readonly status: DocumentStatus;
      };
      /** Ảnh PNG theo đường dẫn ghi trong tài liệu (FR-S8-12). */
      readonly images?: ReadonlyMap<string, Uint8Array>;
    }
  | { readonly kind: 'trace_matrix'; readonly matrix: TraceMatrix; readonly projectCode: string };

export interface CreateExportOptions {
  /** Thư mục bản xuất của dự án (`projectExportsDir`). */
  readonly dir: string;
  /** Thư mục gói miền (khung trang của từng loại tài liệu). */
  readonly packDir: string;
  /** Commit đầu nhánh (40 ký tự). */
  readonly commit: string;
  readonly now: Date;
  /** Vẽ sơ đồ (CMP-19); `png` khi xuất DOCX. Kiểm thử thay bằng bản giả. */
  readonly render?: (
    diagrams: readonly Diagram[],
    png: boolean,
  ) => Promise<Result<readonly RenderedDiagram[]>>;
}

/** Nhãn của ma trận truy vết theo ngôn ngữ. */
const MATRIX_TITLE = { vi: 'Ma trận truy vết', en: 'Traceability matrix' } as const;

/**
 * Tạo một bản xuất: dựng tệp vào thư mục riêng của bản xuất rồi ghi `export.json`. Lỗi giữa
 * chừng thì xóa thư mục đó, không để lại bản xuất dở.
 */
export async function createExport(
  request: ExportRequest,
  source: ExportSource,
  options: CreateExportOptions,
): Promise<Result<ExportFile>> {
  const checked = checkExportRequest(request);
  if (!checked.ok) return checked;
  const id = newExportId(options.now);
  const outDir = join(options.dir, id);
  const exportedAt = options.now.toISOString().replace(/\.\d+Z$/, 'Z');
  const common = { language: request.language, commit: options.commit, exportedAt };
  let meta: PubMeta;
  let written: Result<{ fileName: string; path: string }>;
  if (source.kind === 'trace_matrix') {
    meta = {
      docId: `${source.projectCode}-TRACE`,
      type: 'TRACE',
      title: MATRIX_TITLE[request.language],
      version: options.commit.slice(0, 12),
      status: 'draft',
      draft: false,
      ...common,
      commit: options.commit.slice(0, 12),
    };
    written = exportTables(
      meta,
      [matrixSheet(source.matrix, MATRIX_TITLE[request.language])],
      outDir,
      request.format === 'xlsx' ? 'xlsx' : 'html',
    );
  } else {
    const doc = toPubDoc(source.source, { ...source.meta, ...common });
    meta = doc.meta;
    if (source.kind === 'spec_table') {
      const all = specTables(source.source);
      const sheets = request.table ? all.filter((s) => s.name === request.table) : all;
      written = exportTables(meta, sheets, outDir, request.format === 'xlsx' ? 'xlsx' : 'html');
    } else {
      const { render } = options;
      const o = {
        packDir: options.packDir,
        outDir,
        ...(source.images ? { images: source.images } : {}),
      };
      written =
        request.format === 'docx'
          ? await exportDocx(doc, render ? { ...o, render: (d) => render(d, true) } : o)
          : await exportHtml(doc, render ? { ...o, render: (d) => render(d, false) } : o);
    }
  }
  if (!written.ok) {
    rmSync(outDir, { recursive: true, force: true });
    return written;
  }
  const record: ExportFile = {
    id,
    ...(source.kind === 'trace_matrix' ? {} : { docId: meta.docId, version: meta.version }),
    language: request.language,
    format: request.format,
    commit: options.commit,
    draft: meta.draft,
    fileName: written.value.fileName,
  };
  const saved = writeAtomic(outDir, RECORD, `${JSON.stringify(record, null, 2)}\n`);
  if (!saved.ok) {
    rmSync(outDir, { recursive: true, force: true });
    return saved;
  }
  return ok(record);
}

function readRecord(dir: string, id: string): ExportFile | undefined {
  try {
    const r = JSON.parse(readFileSync(join(dir, id, RECORD), 'utf8')) as ExportFile;
    return r.id === id && typeof r.fileName === 'string' ? r : undefined;
  } catch {
    return undefined;
  }
}

/** Các bản xuất của dự án, mới nhất trước. Thư mục chưa có thì danh sách rỗng. */
export function listExports(dir: string): ExportFile[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((n) => ID.test(n))
    .sort()
    .reverse()
    .map((id) => readRecord(dir, id))
    .filter((r): r is ExportFile => r !== undefined);
}

/** Tệp của một bản xuất để tải. Mã sai dạng hoặc không có: SYS-03. */
export function readExport(
  dir: string,
  id: string,
): Result<{ record: ExportFile; data: Buffer; contentType: string }> {
  const record = ID.test(id) ? readRecord(dir, id) : undefined;
  const path = record ? join(dir, id, record.fileName) : undefined;
  if (!record || !path || record.fileName.includes('/') || !existsSync(path)) {
    return err('SYS-03', { exportId: id });
  }
  return ok({ record, data: readFileSync(path), contentType: CONTENT_TYPES[record.format] });
}
