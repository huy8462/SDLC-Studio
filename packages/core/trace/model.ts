/**
 * Thực thể của chỉ mục và kiểm tra truy vết (mục 3.2 của DDD-00): `CodeEntry`, `Link`,
 * `Violation`, `CoverageRow`, `TraceReport`.
 */
import type { DocLanguage } from '../docstore/index.js';

/** Mã định danh (`CodeEntry`). */
export interface CodeEntry {
  readonly code: string;
  /** Loại mã: tiền tố loại ghi ở chỉ thị khai báo. */
  readonly type: string;
  readonly docId: string;
  readonly language: DocLanguage;
  readonly sectionId: string;
  readonly line: number;
  readonly status: 'active' | 'not_applicable';
  readonly reason?: string;
  readonly phase?: number;
}

/** Liên kết (`Link`): mã `to` được tham chiếu trong vùng khai báo của mã `from`. */
export interface Link {
  readonly from: string;
  readonly to: string;
  readonly docId: string;
  readonly line: number;
}

export const VIOLATION_KINDS = ['bad_format', 'duplicate', 'dangling', 'orphan', 'rule'] as const;
export type ViolationKind = (typeof VIOLATION_KINDS)[number];

/** Vi phạm (`Violation`). Thứ tự sắp: check, docId, line, code. */
export interface Violation {
  readonly kind: ViolationKind;
  readonly check?: string;
  readonly code?: string;
  readonly docId?: string;
  readonly sectionId?: string;
  readonly line?: number;
  readonly message: string;
}

/** Tỷ lệ phủ của một cặp tầng (`CoverageRow`), theo BR-COR-21. */
export interface CoverageRow {
  readonly upper: string;
  readonly lower: string;
  /** B: số mã còn hiệu lực ở tầng trên. */
  readonly total: number;
  /** A: số mã trong B có ít nhất một mã tầng dưới liên kết tới. */
  readonly covered: number;
  /** Cắt bỏ tới 1 chữ số thập phân; không có khi `total` bằng 0. */
  readonly percent?: string;
}

/** Kết quả kiểm tra truy vết (`TraceReport`), đầu ra của API-03. */
export interface TraceReport {
  readonly commit: string;
  readonly violations: readonly Violation[];
  readonly coverage: readonly CoverageRow[];
}

/** Tên thuộc tính của từng thực thể, để test so với lược đồ trong openapi.yaml. */
export const TRACE_FIELDS = {
  CodeEntry: [
    'code',
    'type',
    'docId',
    'language',
    'sectionId',
    'line',
    'status',
    'reason',
    'phase',
  ],
  Link: ['from', 'to', 'docId', 'line'],
  Violation: ['kind', 'check', 'code', 'docId', 'sectionId', 'line', 'message'],
  CoverageRow: ['upper', 'lower', 'total', 'covered', 'percent'],
  TraceReport: ['commit', 'violations', 'coverage'],
} as const satisfies {
  CodeEntry: readonly (keyof CodeEntry)[];
  Link: readonly (keyof Link)[];
  Violation: readonly (keyof Violation)[];
  CoverageRow: readonly (keyof CoverageRow)[];
  TraceReport: readonly (keyof TraceReport)[];
};

/** Chiều của một liên kết theo số tầng của hai loại mã (mục 3.5 của DDD tổng quan). */
export type LinkDirection = 'up' | 'down' | 'same' | 'none';

export interface IndexLink extends Link {
  readonly direction: LinkDirection;
}

/** Một tham chiếu trong chỉ mục: mã nguồn (hoặc không có), mã đích, vị trí. */
export interface IndexRef {
  readonly from?: string;
  readonly to: string;
  readonly docId: string;
  readonly language: DocLanguage;
  readonly sectionId: string;
  readonly line: number;
}

/** Chỉ mục của một commit: bảng mã, bảng tham chiếu, bảng liên kết (mục 4.7 của DDD tổng quan). */
export interface Index {
  readonly commit: string;
  /** Ngôn ngữ gốc của dự án; liên kết chỉ lập trên bản ngôn ngữ này. */
  readonly sourceLanguage: DocLanguage;
  readonly codes: readonly CodeEntry[];
  readonly refs: readonly IndexRef[];
  readonly links: readonly IndexLink[];
}
