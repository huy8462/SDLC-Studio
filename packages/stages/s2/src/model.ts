/**
 * Mô hình dữ liệu của gói giai đoạn 2 (mục 3 của DDD-02; TSK-082): dòng đánh giá BRD, chức năng,
 * duyệt danh sách chức năng, ví dụ số, vị trí từ mơ hồ. Điểm mở (`OpenItem`) dùng kiểu và lược đồ
 * của lõi.
 *
 * Tệp trong `docs/SRS/_data/` (thuộc nội dung được ký của cổng 2) có dạng `items: [...]`:
 * `brd-review.yaml`, `functions.yaml`, `examples.yaml`, `open-items.yaml`. Bản ghi duyệt danh sách
 * chức năng ở `.sdlc/stages/S2/function-approval.yaml`. `VagueWordHit` là giá trị tính.
 */
import { OPEN_ITEM_SCHEMA, type OpenItem } from '@sdlc-studio/core/docstore';
import { compileSchema } from '@sdlc-studio/core/kernel';

export const REVIEW_LINE_KINDS = ['missing_info', 'conflict', 'question'] as const;
export const REVIEW_LINE_STATUSES = ['new', 'answered', 'open_item', 'cr'] as const;
export const ROUNDINGS = ['truncate', 'half_up', 'none'] as const;
export const FUNCTION_NAME_MAX = 150;
export const DECIMALS_MAX = 6;

export type ReviewLineKind = (typeof REVIEW_LINE_KINDS)[number];
export type ReviewLineStatus = (typeof REVIEW_LINE_STATUSES)[number];
export type Rounding = (typeof ROUNDINGS)[number];

/** Dòng đánh giá BRD (`BrdReviewLine`). */
export interface BrdReviewLine {
  readonly id: number;
  readonly kind: ReviewLineKind;
  readonly brqCodes: readonly string[];
  readonly content: string;
  readonly status: ReviewLineStatus;
  readonly answer?: string;
  readonly crCode?: string;
}

/** Chức năng (`FunctionItem`) của danh sách chức năng theo pha. */
export interface FunctionItem {
  readonly no: number;
  readonly name: string;
  readonly phase: number;
  readonly note?: string;
}

/** Duyệt danh sách chức năng (`FunctionListApproval`); `listHash` là SHA-256 của `functions.yaml`. */
export interface FunctionListApproval {
  readonly approvedBy: string;
  readonly approvedAt: string;
  readonly listHash: string;
}

/** Ví dụ số (`NumericExample`, BR-S2-21). */
export interface NumericExample {
  readonly br: string;
  readonly expression: string;
  readonly variables: Readonly<Record<string, number | string>>;
  readonly rounding: Rounding;
  readonly decimals: number;
  readonly result: string;
}

/** Vị trí từ mơ hồ (`VagueWordHit`, BR-S2-23). */
export interface VagueWordHit {
  readonly word: string;
  readonly docId: string;
  readonly code?: string;
  readonly line: number;
  readonly suggestion?: string;
}

export type { OpenItem };

/** Thứ tự thuộc tính của từng thực thể, như openapi.yaml. */
export const FIELDS = {
  BrdReviewLine: ['id', 'kind', 'brqCodes', 'content', 'status', 'answer', 'crCode'],
  FunctionItem: ['no', 'name', 'phase', 'note'],
  FunctionListApproval: ['approvedBy', 'approvedAt', 'listHash'],
  NumericExample: ['br', 'expression', 'variables', 'rounding', 'decimals', 'result'],
  VagueWordHit: ['word', 'docId', 'code', 'line', 'suggestion'],
} as const;

const text = { type: 'string', minLength: 1 } as const;
const positive = { type: 'integer', minimum: 1 } as const;
const CODE = '^[A-Z]{2,4}(-[A-Z0-9]+)?-[0-9]+(\\.[0-9]+)?$';

export const REVIEW_LINE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['id', 'kind', 'brqCodes', 'content', 'status'],
  properties: {
    id: positive,
    kind: { enum: REVIEW_LINE_KINDS },
    brqCodes: { type: 'array', minItems: 1, items: { type: 'string', pattern: CODE } },
    content: text,
    status: { enum: REVIEW_LINE_STATUSES },
    answer: { type: 'string' },
    crCode: { type: 'string', pattern: '^CR-[0-9]+$' },
  },
} as const;

export const FUNCTION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['no', 'name', 'phase'],
  properties: {
    no: positive,
    name: { type: 'string', minLength: 1, maxLength: FUNCTION_NAME_MAX },
    phase: { type: 'integer', minimum: 0 },
    note: { type: 'string' },
  },
} as const;

export const APPROVAL_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['approvedBy', 'approvedAt', 'listHash'],
  properties: {
    approvedBy: text,
    approvedAt: text,
    listHash: { type: 'string', pattern: '^[0-9a-f]{64}$' },
  },
} as const;

export const EXAMPLE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['br', 'expression', 'variables', 'rounding', 'decimals', 'result'],
  properties: {
    br: { type: 'string', pattern: CODE },
    expression: text,
    variables: {
      type: 'object',
      additionalProperties: { anyOf: [{ type: 'number' }, { type: 'string' }] },
    },
    rounding: { enum: ROUNDINGS },
    decimals: { type: 'integer', minimum: 0, maximum: DECIMALS_MAX },
    result: { type: 'string', pattern: '^-?[0-9]+(\\.[0-9]+)?$' },
  },
} as const;

const listOf = <T>(item: object) =>
  compileSchema<{ items: T[] }>({
    type: 'object',
    additionalProperties: false,
    required: ['items'],
    properties: { items: { type: 'array', items: item } },
  });

export const validateReviewLines = listOf<BrdReviewLine>(REVIEW_LINE_SCHEMA);
export const validateFunctions = listOf<FunctionItem>(FUNCTION_SCHEMA);
export const validateExamples = listOf<NumericExample>(EXAMPLE_SCHEMA);
export const validateOpenItems = listOf<OpenItem>(OPEN_ITEM_SCHEMA);
export const validateApproval = compileSchema<FunctionListApproval>(APPROVAL_SCHEMA);
export const validateExample = compileSchema<NumericExample>(EXAMPLE_SCHEMA);
