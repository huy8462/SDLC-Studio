/**
 * Mô hình dữ liệu của gói giai đoạn 1 (mục 3 của DDD-01; TSK-076): phiếu ý tưởng, câu hỏi làm rõ,
 * nguồn, kết quả kiểm tra đường dẫn, số liệu, nhận định, bản ghi rà soát báo cáo thị trường. Điểm
 * mở (`OpenItem`) dùng kiểu và lược đồ của lõi.
 *
 * Tệp trong `docs/BRD/_data/` (thuộc nội dung được ký của cổng 1): `idea.yaml` là một đối tượng;
 * `questions.yaml`, `sources.yaml`, `data-points.yaml`, `claims.yaml`, `open-items.yaml` có dạng
 * `items: [...]`. Bản ghi của gói trong `.sdlc/stages/S1/`: `market-review.yaml`; kết quả kiểm tra
 * đường dẫn là dữ liệu thu thập loại `link-check` của bộ máy cổng.
 */
import { OPEN_ITEM_SCHEMA, type OpenItem } from '@sdlc-studio/core/docstore';
import { compileSchema } from '@sdlc-studio/core/kernel';

export const QUESTION_STATUSES = ['unanswered', 'answered', 'undecided'] as const;
export const SOURCE_KINDS = ['url', 'upload', 'owner'] as const;
export const SOURCE_STATUSES = ['used', 'unused'] as const;
export const CLAIM_KINDS = ['derived', 'unverified'] as const;
export const ATTACHMENT_EXTENSIONS = ['pdf', 'docx', 'xlsx', 'md', 'txt', 'png', 'jpg'] as const;
export const ATTACHMENT_MAX_BYTES = 20 * 1024 * 1024;
export const IDEA_FIELD_MIN = 10;
export const IDEA_FIELD_MAX = 5000;

export type QuestionStatus = (typeof QUESTION_STATUSES)[number];
export type SourceKind = (typeof SOURCE_KINDS)[number];
export type SourceStatus = (typeof SOURCE_STATUSES)[number];
export type ClaimKind = (typeof CLAIM_KINDS)[number];

/** Phiếu ý tưởng (`IdeaBrief`). */
export interface IdeaBrief {
  readonly problem: string;
  readonly users: string;
  readonly outcome: string;
  readonly constraints: string;
  /** Đường dẫn tương đối trong repo, dưới `docs/BRD/_data/attachments/`. */
  readonly attachments?: readonly string[];
}

/** Câu hỏi làm rõ (`ClarifyQuestion`). */
export interface ClarifyQuestion {
  readonly id: number;
  readonly content: string;
  readonly status: QuestionStatus;
  readonly answer?: string;
  readonly openItem?: number;
}

/** Nguồn (`Source`). */
export interface Source {
  readonly no: number;
  readonly kind: SourceKind;
  readonly ref: string;
  readonly status: SourceStatus;
}

/** Kết quả kiểm tra đường dẫn của một nguồn (`LinkCheck`). */
export interface LinkCheck {
  readonly sourceNo: number;
  readonly checkedAt: string;
  readonly finalStatus?: number;
  readonly passed: boolean;
}

/** Số liệu (`DataPoint`); trong văn bản tham chiếu bằng `[[SL-n]]`. */
export interface DataPoint {
  readonly id: number;
  readonly value: string;
  readonly unit?: string;
  readonly sourceNo: number;
  readonly retrievedOn: string;
  readonly excerpt: string;
  readonly needsFix: boolean;
}

/** Nhận định (`Claim`); trong văn bản tham chiếu bằng `[[ND-n]]`. */
export interface Claim {
  readonly id: number;
  readonly content: string;
  readonly kind: ClaimKind;
  readonly sourceNos?: readonly number[];
  readonly needsFix: boolean;
}

/** Bản ghi "đã rà soát xong báo cáo thị trường" (mục 5.2 của DDD-01). */
export interface MarketReview {
  readonly reviewer: string;
  readonly at: string;
  /** Commit nội dung của báo cáo thị trường lúc rà soát; báo cáo đổi thì bản ghi mất hiệu lực. */
  readonly contentCommit: string;
}

export type { OpenItem };

/** Thứ tự thuộc tính của từng thực thể, như openapi.yaml. */
export const FIELDS = {
  IdeaBrief: ['problem', 'users', 'outcome', 'constraints', 'attachments'],
  ClarifyQuestion: ['id', 'content', 'status', 'answer', 'openItem'],
  Source: ['no', 'kind', 'ref', 'status'],
  LinkCheck: ['sourceNo', 'checkedAt', 'finalStatus', 'passed'],
  DataPoint: ['id', 'value', 'unit', 'sourceNo', 'retrievedOn', 'excerpt', 'needsFix'],
  Claim: ['id', 'content', 'kind', 'sourceNos', 'needsFix'],
} as const;

const text = { type: 'string', minLength: 1 } as const;
const positive = { type: 'integer', minimum: 1 } as const;
const date = { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' } as const;

export const IDEA_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['problem', 'users', 'outcome', 'constraints'],
  properties: {
    problem: { type: 'string' },
    users: { type: 'string' },
    outcome: { type: 'string' },
    constraints: { type: 'string' },
    attachments: {
      type: 'array',
      items: { type: 'string', pattern: '^docs/BRD/_data/attachments/[^/]+$' },
    },
  },
} as const;

export const QUESTION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['id', 'content', 'status'],
  properties: {
    id: positive,
    content: text,
    status: { enum: QUESTION_STATUSES },
    answer: { type: 'string' },
    openItem: positive,
  },
} as const;

export const SOURCE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['no', 'kind', 'ref', 'status'],
  properties: {
    no: positive,
    kind: { enum: SOURCE_KINDS },
    ref: text,
    status: { enum: SOURCE_STATUSES },
  },
} as const;

export const LINK_CHECK_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['sourceNo', 'checkedAt', 'passed'],
  properties: {
    sourceNo: positive,
    checkedAt: text,
    finalStatus: { type: 'integer' },
    passed: { type: 'boolean' },
  },
} as const;

export const DATA_POINT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['id', 'value', 'sourceNo', 'retrievedOn', 'excerpt', 'needsFix'],
  properties: {
    id: positive,
    value: text,
    unit: { type: 'string' },
    sourceNo: positive,
    retrievedOn: date,
    excerpt: { type: 'string', minLength: 1, maxLength: 500 },
    needsFix: { type: 'boolean' },
  },
} as const;

export const CLAIM_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['id', 'content', 'kind', 'needsFix'],
  properties: {
    id: positive,
    content: text,
    kind: { enum: CLAIM_KINDS },
    sourceNos: { type: 'array', items: positive },
    needsFix: { type: 'boolean' },
  },
} as const;

export const MARKET_REVIEW_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['reviewer', 'at', 'contentCommit'],
  properties: {
    reviewer: text,
    at: text,
    contentCommit: { type: 'string', pattern: '^[0-9a-f]{40}$' },
  },
} as const;

const listOf = <T>(item: object) =>
  compileSchema<{ items: T[] }>({
    type: 'object',
    additionalProperties: false,
    required: ['items'],
    properties: { items: { type: 'array', items: item } },
  });

export const validateIdea = compileSchema<IdeaBrief>(IDEA_SCHEMA);
export const validateQuestions = listOf<ClarifyQuestion>(QUESTION_SCHEMA);
export const validateSources = listOf<Source>(SOURCE_SCHEMA);
export const validateDataPoints = listOf<DataPoint>(DATA_POINT_SCHEMA);
export const validateClaims = listOf<Claim>(CLAIM_SCHEMA);
export const validateOpenItems = listOf<OpenItem>(OPEN_ITEM_SCHEMA);
export const validateLinkChecks = compileSchema<LinkCheck[]>({
  type: 'array',
  items: LINK_CHECK_SCHEMA,
});
export const validateMarketReview = compileSchema<MarketReview>(MARKET_REVIEW_SCHEMA);
