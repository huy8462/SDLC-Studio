/**
 * Yêu cầu thay đổi (CMP-10; thực thể `Cr`, `ImpactLine`, `CrDecision` ở mục 3.2 của DDD-00;
 * TSK-068).
 *
 * Mỗi CR là một tệp `.sdlc/cr/CR-<nn>.yaml`. Trạng thái là giá trị tính (mục 4.5 của DDD-00) nên
 * tệp không ghi `status`; `Cr` trả qua API thì có thêm `status`.
 */

export const CR_STATUSES = ['new', 'approved', 'in_progress', 'closed', 'rejected'] as const;
export type CrStatus = (typeof CR_STATUSES)[number];
export const IMPACT_SOURCES = ['system', 'manual_add', 'manual_remove'] as const;
export type ImpactSource = (typeof IMPACT_SOURCES)[number];

/** Dòng tác động (`ImpactLine`). */
export interface ImpactLine {
  readonly stage: number;
  readonly docId: string;
  readonly sectionId?: string;
  readonly code?: string;
  readonly gate: number;
  readonly source: ImpactSource;
  /** Lý do sửa tay; bắt buộc khi `source` khác `system` (ERR-CHG-02). */
  readonly reason?: string;
}

/** Quyết định CR (`CrDecision`). */
export interface CrDecision {
  readonly by: string;
  readonly at: string;
  readonly approved: boolean;
  /** Lý do từ chối (ERR-CHG-03). */
  readonly reason?: string;
  /** Các cổng chuyển sang Mở lại. */
  readonly reopenedGates?: readonly number[];
}

/** Nội dung tệp `.sdlc/cr/CR-<nn>.yaml`. */
export interface CrRecord {
  readonly code: string;
  readonly title: string;
  readonly description: string;
  readonly changedCodes: readonly string[];
  readonly createdBy: string;
  readonly createdAt: string;
  readonly impact: readonly ImpactLine[];
  /** Danh sách do hệ thống lập trước khi người dùng sửa tay (BR-COR-24); không sửa sau khi tạo. */
  readonly systemImpact: readonly ImpactLine[];
  readonly decision?: CrDecision;
}

/** Yêu cầu thay đổi (`Cr`) kèm trạng thái tính. */
export interface Cr extends CrRecord {
  readonly status: CrStatus;
}

export const CR_DIR = '.sdlc/cr';
export const CR_CODE = /^CR-[0-9]{2,}$/;
export const crPath = (code: string): string => `${CR_DIR}/${code}.yaml`;

/** Tên thuộc tính của từng thực thể, để test so với lược đồ trong openapi.yaml. */
export const CR_FIELDS = {
  Cr: [
    'code',
    'title',
    'description',
    'changedCodes',
    'createdBy',
    'createdAt',
    'impact',
    'systemImpact',
    'decision',
    'status',
  ],
  ImpactLine: ['stage', 'docId', 'sectionId', 'code', 'gate', 'source', 'reason'],
  CrDecision: ['by', 'at', 'approved', 'reason', 'reopenedGates'],
} as const satisfies {
  Cr: readonly (keyof Cr)[];
  ImpactLine: readonly (keyof ImpactLine)[];
  CrDecision: readonly (keyof CrDecision)[];
};

/** Dòng tác động còn hiệu lực: dòng `manual_remove` chỉ để lưu vết (mục 5.10 của DDD-00). */
export const effectiveImpact = (lines: readonly ImpactLine[]): ImpactLine[] =>
  lines.filter((l) => l.source !== 'manual_remove');

/** Khóa so sánh của một dòng: (tài liệu, mục, mã). */
export const impactKey = (l: Pick<ImpactLine, 'docId' | 'sectionId' | 'code'>): string =>
  `${l.docId}\0${l.sectionId ?? ''}\0${l.code ?? ''}`;
