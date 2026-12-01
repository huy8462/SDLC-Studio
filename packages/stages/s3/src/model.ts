/**
 * Mô hình dữ liệu của gói giai đoạn 3 (mục 3 của DDD-03; TSK-090): ràng buộc kỹ thuật, phương án
 * kiến trúc, mức đáp ứng NFR, khác biệt API, thống kê bảng gán. Điểm mở dùng kiểu của lõi.
 *
 * Tệp trong `docs/TSD/_data/` (nội dung được ký của cổng 3): `constraints.yaml` (`items`),
 * `options.yaml` (`decisions` và `items`), `assignment-rules.yaml` (quy tắc gán FR vào CMP, mục 5.3
 * của DDD-03), `open-items.yaml`. `ApiDiff` và `AssignmentStats` là giá trị tính.
 */
import type { OpenItem } from '@sdlc-studio/core/docstore';
import { compileSchema } from '@sdlc-studio/core/kernel';

export const CONSTRAINT_KINDS = ['must_use', 'must_not_use', 'available'] as const;
export const NFR_LEVELS = ['meets', 'partial', 'fails'] as const;
export const DIFF_SUBJECTS = ['field', 'error', 'operation'] as const;
export const DIFF_ATTRIBUTES = ['missing_in_ddd', 'extra_in_ddd', 'type', 'required'] as const;

export const CONSTRAINT_NAME_MAX = 100;
export const CONSTRAINT_VERSION_MAX = 50;
export const CONSTRAINT_NOTE_MAX = 500;
export const RATING_REASON_MAX = 500;
/** Số phương án của một quyết định (FR-S3-02). */
export const OPTIONS_MIN = 2;
export const OPTIONS_MAX = 3;

export type ConstraintKind = (typeof CONSTRAINT_KINDS)[number];
export type NfrLevel = (typeof NFR_LEVELS)[number];
export type DiffSubject = (typeof DIFF_SUBJECTS)[number];
export type DiffAttribute = (typeof DIFF_ATTRIBUTES)[number];

/** Ràng buộc kỹ thuật (`TechConstraint`). */
export interface TechConstraint {
  readonly kind: ConstraintKind;
  readonly name: string;
  readonly version?: string;
  readonly note?: string;
}

/** Mức đáp ứng một NFR của một phương án (`NfrRating`, BR-S3-23). */
export interface NfrRating {
  readonly nfr: string;
  readonly level: NfrLevel;
  readonly reason: string;
}

/** Phương án kiến trúc (`ArchOption`). */
export interface ArchOption {
  readonly decisionKey: string;
  readonly name: string;
  readonly description: string;
  readonly pros: string;
  readonly cons: string;
  readonly ratings: readonly NfrRating[];
  readonly chosen: boolean;
}

/** Một quyết định kiến trúc mà các phương án thuộc về (khóa, tiêu đề, bối cảnh cho ADR). */
export interface ArchDecision {
  readonly key: string;
  readonly title: string;
  readonly context?: string;
}

/** Khác biệt API giữa SRS và DDD (`ApiDiff`, BR-S3-21). */
export interface ApiDiff {
  readonly api: string;
  readonly operation?: string;
  readonly subject: DiffSubject;
  readonly name: string;
  readonly attribute: DiffAttribute;
  readonly srsValue?: string;
  readonly dddValue?: string;
}

/** Thống kê bảng gán (`AssignmentStats`). */
export interface AssignmentStats {
  readonly unassignedRequirements: readonly string[];
  readonly emptyComponents: readonly string[];
}

/** Quy tắc gán mặc định theo nhóm FR (`FR-<nhóm>-nn`). */
export interface GroupRule {
  readonly group: string;
  readonly cmps: readonly string[];
}

/** Ghi đè cho một FR: thay toàn bộ (`replace`) hoặc thêm (`add`) CMP. */
export interface FrOverride {
  readonly fr: string;
  readonly mode: 'replace' | 'add';
  readonly cmps: readonly string[];
}

/** Bộ quy tắc gán (`assignment-rules.yaml`, mục 5.3 của DDD-03). */
export interface AssignmentRules {
  readonly defaults: readonly GroupRule[];
  readonly overrides: readonly FrOverride[];
}

export type { OpenItem };

/** Thứ tự thuộc tính của từng thực thể, như openapi.yaml. */
export const FIELDS = {
  TechConstraint: ['kind', 'name', 'version', 'note'],
  ArchOption: ['decisionKey', 'name', 'description', 'pros', 'cons', 'ratings', 'chosen'],
  NfrRating: ['nfr', 'level', 'reason'],
  ApiDiff: ['api', 'operation', 'subject', 'name', 'attribute', 'srsValue', 'dddValue'],
  AssignmentStats: ['unassignedRequirements', 'emptyComponents'],
  ArchDecision: ['key', 'title', 'context'],
} as const;

const CODE = '^[A-Z]{2,4}(-[A-Z0-9]+)?-[0-9]+(\\.[0-9]+)?$';
const CMP = '^CMP-[0-9]{2,3}$';
const KEY = '^[a-z0-9][a-z0-9-]{0,63}$';
const text = { type: 'string', minLength: 1 } as const;

export const CONSTRAINT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['kind', 'name'],
  properties: {
    kind: { enum: CONSTRAINT_KINDS },
    name: { type: 'string', minLength: 1, maxLength: CONSTRAINT_NAME_MAX },
    version: { type: 'string', maxLength: CONSTRAINT_VERSION_MAX },
    note: { type: 'string', maxLength: CONSTRAINT_NOTE_MAX },
  },
} as const;

export const RATING_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['nfr', 'level', 'reason'],
  properties: {
    nfr: { type: 'string', pattern: CODE },
    level: { enum: NFR_LEVELS },
    reason: { type: 'string', minLength: 1, maxLength: RATING_REASON_MAX },
  },
} as const;

export const OPTION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['decisionKey', 'name', 'description', 'pros', 'cons', 'ratings', 'chosen'],
  properties: {
    decisionKey: { type: 'string', pattern: KEY },
    name: text,
    description: text,
    pros: text,
    cons: text,
    ratings: { type: 'array', items: RATING_SCHEMA },
    chosen: { type: 'boolean' },
  },
} as const;

export const DECISION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['key', 'title'],
  properties: {
    key: { type: 'string', pattern: KEY },
    title: text,
    context: { type: 'string' },
  },
} as const;

export const DIFF_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['api', 'subject', 'name', 'attribute'],
  properties: {
    api: { type: 'string', pattern: CODE },
    operation: { type: 'string' },
    subject: { enum: DIFF_SUBJECTS },
    name: text,
    attribute: { enum: DIFF_ATTRIBUTES },
    srsValue: { type: 'string' },
    dddValue: { type: 'string' },
  },
} as const;

export const STATS_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['unassignedRequirements', 'emptyComponents'],
  properties: {
    unassignedRequirements: { type: 'array', items: { type: 'string', pattern: CODE } },
    emptyComponents: { type: 'array', items: { type: 'string', pattern: CODE } },
  },
} as const;

export const RULES_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['defaults', 'overrides'],
  properties: {
    defaults: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['group', 'cmps'],
        properties: {
          group: { type: 'string', pattern: '^[A-Z0-9]{2,4}$' },
          cmps: { type: 'array', minItems: 1, items: { type: 'string', pattern: CMP } },
        },
      },
    },
    overrides: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['fr', 'mode', 'cmps'],
        properties: {
          fr: { type: 'string', pattern: '^FR-[A-Z0-9]{2,4}-[0-9]+$' },
          mode: { enum: ['replace', 'add'] },
          cmps: { type: 'array', minItems: 1, items: { type: 'string', pattern: CMP } },
        },
      },
    },
  },
} as const;

export const validateConstraints = compileSchema<{ items: TechConstraint[] }>({
  type: 'object',
  additionalProperties: false,
  required: ['items'],
  properties: { items: { type: 'array', items: CONSTRAINT_SCHEMA } },
});

export const validateOptions = compileSchema<{
  decisions?: ArchDecision[];
  items: ArchOption[];
}>({
  type: 'object',
  additionalProperties: false,
  required: ['items'],
  properties: {
    decisions: { type: 'array', items: DECISION_SCHEMA },
    items: { type: 'array', items: OPTION_SCHEMA },
  },
});

export const validateRules = compileSchema<AssignmentRules>(RULES_SCHEMA);
export const validateRatings = compileSchema<NfrRating[]>({ type: 'array', items: RATING_SCHEMA });

/** Mã của phương án trong đường dẫn (`{optionId}`): khóa quyết định và số thứ tự từ 1. */
export function optionId(decisionKey: string, n: number): string {
  return `${decisionKey}.${n}`;
}

/** Tách `{optionId}`; sai dạng thì `undefined`. */
export function parseOptionId(id: string): { decisionKey: string; n: number } | undefined {
  const m = /^([a-z0-9][a-z0-9-]{0,63})\.([1-9][0-9]*)$/.exec(id);
  return m ? { decisionKey: m[1] ?? '', n: Number(m[2]) } : undefined;
}
