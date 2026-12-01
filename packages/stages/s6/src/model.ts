/**
 * Mô hình dữ liệu của gói giai đoạn 6, phần thiết kế test (mục 3, mục 5.1, 5.2 của DDD-06;
 * TSK-105): duyệt bộ test case (`TestCaseApproval`), lần sửa kết quả mong đợi (`ExpectedEdit`),
 * ngưỡng của BR do người soạn sửa (`BrThreshold`, BR-S6-21).
 *
 * Bản ghi duyệt ở `.sdlc/stages/S6/tc-approval.yaml` (một đối tượng `TestCaseApproval`). Bảng ngưỡng
 * ở `docs/TEST/_data/br-thresholds.yaml` có dạng `items: [...]`: mỗi dòng thay số `G` (số ngưỡng
 * trong điều kiện KHI) và `N` (số NGOẠI LỆ) mà phép đếm tự động cho ra với một BR; BR không có dòng
 * thì dùng số đếm tự động. Phần SIT và UAT (`execution`) thuộc đợt sau, không có ở đây.
 */
import { compileSchema } from '@sdlc-studio/core/kernel';

/** Độ dài lý do sửa kết quả mong đợi sau khi duyệt (mục 5.2 của DDD-06). */
export const EDIT_REASON_MIN = 10;
export const EDIT_REASON_MAX = 2000;
/** Độ dài ghi chú của một dòng ngưỡng. */
export const THRESHOLD_NOTE_MAX = 500;

/**
 * Lần sửa kết quả mong đợi (`ExpectedEdit`). Bốn thuộc tính đầu theo openapi.yaml; `reason`,
 * `editedBy`, `editedAt` là phần thêm để SCR-58 hiện lý do, người sửa và thời điểm trong lịch sử.
 */
export interface ExpectedEdit {
  readonly tc: string;
  readonly commit: string;
  readonly oldValue: string;
  readonly newValue: string;
  readonly reason?: string;
  readonly editedBy?: string;
  readonly editedAt?: string;
}

/** Duyệt bộ test case (`TestCaseApproval`). */
export interface TestCaseApproval {
  readonly approvedBy: string;
  readonly approvedAt: string;
  /** Commit của bộ test case lúc duyệt. */
  readonly commit: string;
  readonly expectedEdits: readonly ExpectedEdit[];
}

/** Ngưỡng của một BR do người soạn sửa (BR-S6-21): số TC tối thiểu là `1 + 2 × G + N`. */
export interface BrThreshold {
  readonly br: string;
  readonly G: number;
  readonly N: number;
  readonly note?: string;
}

/** Thứ tự thuộc tính của từng thực thể, như openapi.yaml (phần thêm đặt cuối). */
export const FIELDS = {
  TestCaseApproval: ['approvedBy', 'approvedAt', 'commit', 'expectedEdits'],
  ExpectedEdit: ['tc', 'commit', 'oldValue', 'newValue', 'reason', 'editedBy', 'editedAt'],
  BrThreshold: ['br', 'G', 'N', 'note'],
} as const;

/** Thuộc tính của `ExpectedEdit` có trong openapi.yaml. */
export const EXPECTED_EDIT_CONTRACT_FIELDS = ['tc', 'commit', 'oldValue', 'newValue'] as const;

const COMMIT = '^[0-9a-f]{40}$';
/** Mã TC dạng `TC-<nhóm của FR>-<nnn>` (mục 3.3 của DDD-06), con của mẫu mã chung. */
export const TC_CODE = '^TC(-[A-Z0-9]+)?-[0-9]+(\\.[0-9]+)?$';
export const BR_CODE = '^BR(-[A-Z0-9]+)?-[0-9]+(\\.[0-9]+)?$';
const text = { type: 'string', minLength: 1 } as const;
const count = { type: 'integer', minimum: 0 } as const;

export const EXPECTED_EDIT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['tc', 'commit', 'oldValue', 'newValue'],
  properties: {
    tc: { type: 'string', pattern: TC_CODE },
    commit: { type: 'string', pattern: COMMIT },
    oldValue: { type: 'string' },
    newValue: { type: 'string' },
    reason: { type: 'string', minLength: EDIT_REASON_MIN, maxLength: EDIT_REASON_MAX },
    editedBy: text,
    editedAt: { type: 'string', format: 'date-time' },
  },
} as const;

export const TC_APPROVAL_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['approvedBy', 'approvedAt', 'commit', 'expectedEdits'],
  properties: {
    approvedBy: text,
    approvedAt: { type: 'string', format: 'date-time' },
    commit: { type: 'string', pattern: COMMIT },
    expectedEdits: { type: 'array', items: EXPECTED_EDIT_SCHEMA },
  },
} as const;

export const BR_THRESHOLD_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['br', 'G', 'N'],
  properties: {
    br: { type: 'string', pattern: BR_CODE },
    G: count,
    N: count,
    note: { type: 'string', minLength: 1, maxLength: THRESHOLD_NOTE_MAX },
  },
} as const;

export const validateTcApproval = compileSchema<TestCaseApproval>(TC_APPROVAL_SCHEMA);
export const validateExpectedEdit = compileSchema<ExpectedEdit>(EXPECTED_EDIT_SCHEMA);
export const validateBrThresholds = compileSchema<{ items: BrThreshold[] }>({
  type: 'object',
  additionalProperties: false,
  required: ['items'],
  properties: { items: { type: 'array', items: BR_THRESHOLD_SCHEMA } },
});
