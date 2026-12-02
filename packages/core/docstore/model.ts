/**
 * Mô hình tài liệu theo mục (mục 3.2 của DDD-00: `Document`, `Section`) và kết quả đọc một tệp
 * nguồn (mục 3.9 của DDD tổng quan).
 */
import type { DocLanguage, DocType } from './doc-types.js';

export const DOCUMENT_STATUSES = [
  'draft',
  'awaiting_sign',
  'signed',
  'needs_update',
  'retired',
] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

/** Tài liệu (`Document`). `status` và `contentCommit` là giá trị tính. */
export interface Document {
  readonly docId: string;
  readonly type: DocType;
  readonly stage: number;
  readonly language: DocLanguage;
  readonly translationOf?: string;
  readonly sourceHashes?: Readonly<Record<string, string>>;
  readonly version: string;
  readonly title: string;
  readonly parent?: string;
  readonly status: DocumentStatus;
  readonly contentCommit: string;
}

/** Mục của tài liệu (`Section`), tính từ tệp nguồn. */
export interface Section {
  readonly id: string;
  readonly title: string;
  readonly level: number;
  readonly lineStart: number;
  readonly lineEnd: number;
  readonly hash: string;
  readonly translationStale?: boolean;
}

/** Tên thuộc tính của hai thực thể, để test so với lược đồ trong openapi.yaml. */
export const DOCUMENT_FIELDS: readonly (keyof Document)[] = [
  'docId',
  'type',
  'stage',
  'language',
  'translationOf',
  'sourceHashes',
  'version',
  'title',
  'parent',
  'status',
  'contentCommit',
];
export const SECTION_FIELDS: readonly (keyof Section)[] = [
  'id',
  'title',
  'level',
  'lineStart',
  'lineEnd',
  'hash',
  'translationStale',
];

/** Phần đầu YAML của tệp nguồn (mục 3.2 của DDD tổng quan). */
export interface FrontMatter {
  readonly sdlc: 1;
  readonly id: string;
  readonly type: DocType;
  readonly stage: number;
  readonly title: string;
  readonly language: DocLanguage;
  readonly version: string;
  readonly parent?: string | null;
  readonly translationOf?: string | null;
  readonly sourceHashes?: Readonly<Record<string, string>>;
  readonly template?: string;
  /** Bản build mà tài liệu nói tới (biên bản nghiệm thu, template `acceptance@1`; mục 8 của DDD-06). */
  readonly build?: string;
}

/** Một mã được khai báo trong tệp nguồn (mục 3.4 của DDD tổng quan). */
export interface Declaration {
  readonly code: string;
  /** Loại mã: giá trị `declares` của bảng, hoặc tiền tố của mã ở chỉ thị `sdlc:item`. */
  readonly kind: string;
  readonly via: 'table' | 'item';
  readonly sectionId: string;
  readonly line: number;
  /** Vùng khai báo: từ dòng `regionStart` tới hết dòng `regionEnd`. */
  readonly regionStart: number;
  readonly regionEnd: number;
  readonly status: 'active' | 'not_applicable';
  readonly reason?: string;
  /** Pha, đọc từ cột "Pha" của dòng khai báo. */
  readonly phase?: number;
}

/** Một tham chiếu tới mã (mục 3.5 của DDD tổng quan). */
export interface Reference {
  readonly code: string;
  readonly sectionId: string;
  readonly line: number;
  /** Mã có vùng khai báo chứa tham chiếu; tham chiếu trong văn xuôi thì không có. */
  readonly from?: string;
  /** Mã nằm giữa hai đầu của một khoảng (`A đến B`), không được viết ra trong văn bản. */
  readonly ranged?: true;
}

export const DIAGRAM_TYPES = [
  'context',
  'container',
  'component',
  'sequence',
  'state',
  'flow',
  'usecase',
  'er',
  'screenflow',
] as const;
export type DiagramType = (typeof DIAGRAM_TYPES)[number];

export interface Diagram {
  readonly type: DiagramType;
  readonly ref: string;
  readonly sectionId: string;
  /** Dòng của chỉ thị `sdlc:diagram`. */
  readonly line: number;
}

/** Chuỗi trạng thái thông tin (mục 3.6 của DDD tổng quan). */
export interface InfoState {
  readonly state: 'proposed' | 'unconfirmed';
  /** Số Open item, chỉ có ở trạng thái chờ xác nhận. */
  readonly openItem?: number;
  readonly sectionId: string;
  readonly line: number;
}

/** Một dòng của bảng ghi nhận thay đổi (mục 3.7 của DDD tổng quan), 6 cột theo thứ tự cố định. */
export interface ChangelogRow {
  readonly oldVersion: string;
  readonly date: string;
  readonly location: string;
  readonly description: string;
  readonly reason: string;
  readonly newVersion: string;
  readonly line: number;
}

/** Kết quả của `parseDocument`. */
export interface ParsedDocument {
  readonly path: string;
  /** Phần đầu YAML; chỉ vắng khi đọc ở chế độ `frontMatter: 'optional'` (dùng cho `sdlc migrate`). */
  readonly meta?: FrontMatter;
  /** Số dòng của tệp. */
  readonly lineCount: number;
  readonly sections: readonly Section[];
  readonly declarations: readonly Declaration[];
  readonly references: readonly Reference[];
  readonly diagrams: readonly Diagram[];
  readonly infoStates: readonly InfoState[];
  readonly changelog: readonly ChangelogRow[];
}
