/**
 * Mô hình dữ liệu của CMP-07 Bộ nối Claude (thực thể `ClaudeConnection`, `ModelPrice`,
 * `ConnectionTestResult` ở mục 3.2 của DDD-00; định nghĩa `StepEvent`, `Usage`, `RunStatus` của
 * API-01 trong integrations.yaml).
 *
 * `ClaudeConnection` nằm trong `config.yaml` của bản cài đặt, ngoài mọi repo (FR-AIC-03). Khóa API
 * không bao giờ nằm trong đối tượng này: chỉ có tên mục trong kho bí mật (`secretRef`) và 4 ký tự
 * cuối (`last4`). Với cách thuê bao, chỉ lưu `mode`: Claude Code tự giữ phiên đăng nhập (ADR-006).
 */
import { CONNECTION_MODES, type ConnectionMode } from '../audit/index.js';
import { compileSchema } from '../kernel/index.js';

export { CONNECTION_MODES, type ConnectionMode };

/** Tên mục của khóa API trong kho bí mật (ADR-013). */
export const API_KEY_SECRET = 'sdlc-studio/claude/api-key';
export const DEFAULT_CURRENCY = 'USD';

/** Kết quả kiểm tra kết nối (FR-AIC-02); giá trị cuối là kỹ thuật (ADR-006). */
export const TEST_OUTCOMES = [
  'ok',
  'auth_failed',
  'quota_exceeded',
  'unreachable',
  'claude_code_missing',
] as const;
export type TestOutcome = (typeof TEST_OUTCOMES)[number];

/** Mã lỗi mà mỗi kết quả không đạt tương ứng (bảng ánh xạ lỗi ở mục 5.7 của DDD-00). */
export const OUTCOME_ERROR: Readonly<Record<Exclude<TestOutcome, 'ok'>, string>> = {
  claude_code_missing: 'ERR-AIC-01',
  auth_failed: 'ERR-AIC-02',
  quota_exceeded: 'ERR-AIC-03',
  unreachable: 'ERR-AIC-05',
};

/**
 * Đơn giá mô hình (`ModelPrice`), cho 1.000.000 token. Kiểu `decimal` của mô hình dữ liệu được giữ
 * dạng chuỗi số thập phân (như lược đồ `ModelPrice` của openapi.yaml), để không mất độ chính xác.
 */
export interface ModelPrice {
  readonly model: string;
  readonly inputPerMTok: string;
  readonly outputPerMTok: string;
}

/** Số thập phân không âm, tối đa 4 chữ số sau dấu chấm. */
export const PRICE_PATTERN = '^[0-9]{1,9}(\\.[0-9]{1,4})?$';

/** Kết quả kiểm tra kết nối (`ConnectionTestResult`). */
export interface ConnectionTestResult {
  readonly at: string;
  readonly outcome: TestOutcome;
}

/** Kết nối Claude (`ClaudeConnection`). */
export interface ClaudeConnection {
  readonly mode: ConnectionMode;
  /** Bắt buộc khi `mode` là `api_key`. */
  readonly secretRef?: string;
  /** 4 ký tự cuối của khóa API. */
  readonly last4?: string;
  readonly models: readonly string[];
  /** Chỉ dùng khi `mode` là `api_key`. */
  readonly prices?: readonly ModelPrice[];
  readonly currency: string;
  readonly claudeCodeVersion?: string;
  readonly lastTest?: ConnectionTestResult;
}

/** Tên mô hình: chữ, số, chấm, gạch nối, gạch dưới, ngoặc vuông (ví dụ `claude-opus-5-5[1m]`). */
export const MODEL_PATTERN = '^[A-Za-z0-9][A-Za-z0-9._\\-\\[\\]]{0,99}$';

const PRICE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['model', 'inputPerMTok', 'outputPerMTok'],
  properties: {
    model: { type: 'string', pattern: MODEL_PATTERN },
    inputPerMTok: { type: 'string', pattern: PRICE_PATTERN },
    outputPerMTok: { type: 'string', pattern: PRICE_PATTERN },
  },
} as const;

export const CLAUDE_CONNECTION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['mode', 'models', 'currency'],
  properties: {
    mode: { enum: [...CONNECTION_MODES] },
    secretRef: { type: 'string', minLength: 1 },
    last4: { type: 'string', minLength: 4, maxLength: 4 },
    models: {
      type: 'array',
      minItems: 1,
      uniqueItems: true,
      items: { type: 'string', pattern: MODEL_PATTERN },
    },
    prices: { type: 'array', items: PRICE_SCHEMA },
    currency: { type: 'string', pattern: '^[A-Z]{3}$' },
    claudeCodeVersion: { type: 'string', minLength: 1 },
    lastTest: {
      type: 'object',
      additionalProperties: false,
      required: ['at', 'outcome'],
      properties: {
        at: { type: 'string', format: 'date-time' },
        outcome: { enum: [...TEST_OUTCOMES] },
      },
    },
  },
} as const;

export const validateConnection = compileSchema<ClaudeConnection>(CLAUDE_CONNECTION_SCHEMA);

/** Lượng sử dụng (`Usage` của API-01). */
export interface Usage {
  readonly source: 'api_tokens' | 'subscription_reported';
  readonly inputTokens?: number;
  readonly outputTokens?: number;
  /** Lượng sử dụng do gói thuê bao báo, giữ nguyên dạng Claude Code trả về. */
  readonly reported?: Readonly<Record<string, unknown>>;
}

/** Mức đã dùng của cửa sổ hạn mức, đọc từ dòng `rate_limit_event`; không lưu vào hồ sơ. */
export interface RateLimitInfo {
  readonly status: string;
  readonly window?: string;
  readonly utilization?: number;
  /** Giây kể từ mốc Unix. */
  readonly resetsAt?: number;
}

export const STEP_KINDS = ['step', 'file_written', 'usage', 'ended'] as const;
export type StepKind = (typeof STEP_KINDS)[number];

/**
 * Diễn biến một bước (`StepEvent`). `message` chỉ chứa tên công cụ hoặc đường dẫn tệp, không có
 * nội dung hội thoại. `usage`, `rateLimit` đi kèm sự kiện `usage`; `terminalReason` đi kèm `ended`.
 */
export interface StepEvent {
  readonly seq: number;
  readonly at: string;
  readonly kind: StepKind;
  readonly message?: string;
  readonly usage?: Usage;
  readonly rateLimit?: RateLimitInfo;
  /** Tên đơn vị khi tác tử in dòng `<<unit-done: tên>>` (ranh giới đơn vị, mục 5.6 của DDD-00). */
  readonly unitDone?: string;
}

/** Trạng thái lần chạy (`RunStatus`). */
export type RunStatus = 'completed' | 'stopped' | 'error';
