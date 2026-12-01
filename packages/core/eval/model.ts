/**
 * Mô hình dữ liệu của CMP-12 Bộ đề đánh giá (thực thể `EvalRun`, `EvalStageResult` ở mục 3.2 của
 * DDD-00; mục 5.12 của DDD-00) và lược đồ của `suite.yaml`, `expected.yaml`.
 */
import { compileSchema } from '../kernel/index.js';

/** `suite.yaml`: tên, phiên bản, danh sách dự án mẫu (tên thư mục con của bộ đề). */
export interface EvalSuite {
  readonly schemaVersion: 1;
  readonly name: string;
  readonly version: string;
  readonly projects: readonly string[];
}

/** Một lỗi cài sẵn trong dự án mẫu. */
export interface SeededError {
  /** 0..8; 0 là lõi (kiểm tra truy vết). */
  readonly stage: number;
  /** Loại vi phạm (`duplicate`, `orphan`, ...) hoặc mã CHK. */
  readonly check: string;
  readonly docId: string;
  /** Dòng mong đợi trong tệp nguồn; vi phạm lệch không quá 2 dòng vẫn được tính. */
  readonly line?: number;
  readonly code?: string;
  readonly note?: string;
}

/** Một dòng tác động trong đáp án của CR mẫu; `sectionId` bỏ trống thì không so mục. */
export interface ExpectedImpactLine {
  readonly docId: string;
  readonly code: string;
  readonly sectionId?: string;
}

/** CR mẫu (BR-COR-24): các mã bị thay đổi và đáp án danh sách tác động. */
export interface CrSample {
  readonly id: string;
  /** Giai đoạn để báo kết quả (giai đoạn khai báo các mã bị thay đổi), 1..8. */
  readonly stage: number;
  readonly changedCodes: readonly string[];
  readonly impact: readonly ExpectedImpactLine[];
  /** Các cổng chịu tác động trong đáp án (các cổng được mở lại nếu đã ký). */
  readonly gates?: readonly number[];
  readonly note?: string;
}

/** `expected.yaml` của một dự án mẫu. */
export interface EvalExpected {
  readonly schemaVersion: 1;
  readonly project: string;
  readonly description?: string;
  readonly seeded: readonly SeededError[];
  readonly crs?: readonly CrSample[];
}

/** Kết quả bộ đề của một giai đoạn (`EvalStageResult`). */
export interface EvalStageResult {
  readonly stage: number;
  readonly seededTotal: number;
  readonly seededFound: number;
  /** Cắt bỏ tới 1 chữ số thập phân; không có khi không có lỗi cài sẵn. */
  readonly detectionPercent?: string;
  readonly impactExpected?: number;
  readonly impactMatched?: number;
  readonly impactPercent?: string;
  readonly extraLines?: number;
  /** Ghi chú, ví dụ "bỏ qua phần tác tử". */
  readonly note?: string;
}

/** Lần chạy bộ đề (`EvalRun`), lưu ở `<bộ đề>/results/<runId>.yaml`. */
export interface EvalRun {
  readonly runId: string;
  readonly at: string;
  readonly suiteVersion: string;
  /** Phiên bản của bản cài đặt SDLC Studio chạy bộ đề (FR-EVL-03). */
  readonly appVersion: string;
  /** Khóa là tên skill, giá trị là mã băm SHA-256 (12 ký tự đầu) của thư mục skill. */
  readonly skillVersions: Readonly<Record<string, string>>;
  /** Trống khi chỉ chạy phần tất định. */
  readonly model?: string;
  readonly stages: readonly EvalStageResult[];
}

const NAME = '^[a-z0-9][a-z0-9-]{0,63}$';

export const SUITE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['schemaVersion', 'name', 'version', 'projects'],
  properties: {
    schemaVersion: { const: 1 },
    name: { type: 'string', pattern: NAME },
    version: { type: 'string', minLength: 1, maxLength: 40 },
    projects: {
      type: 'array',
      minItems: 1,
      uniqueItems: true,
      items: { type: 'string', pattern: NAME },
    },
  },
} as const;

export const EXPECTED_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['schemaVersion', 'project', 'seeded'],
  properties: {
    schemaVersion: { const: 1 },
    project: { type: 'string', pattern: NAME },
    description: { type: 'string', maxLength: 1000 },
    seeded: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['stage', 'check', 'docId'],
        properties: {
          stage: { type: 'integer', minimum: 0, maximum: 8 },
          check: { type: 'string', minLength: 1 },
          docId: { type: 'string', minLength: 1 },
          line: { type: 'integer', minimum: 1 },
          code: { type: 'string', minLength: 1 },
          note: { type: 'string', maxLength: 500 },
        },
      },
    },
    crs: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'stage', 'changedCodes', 'impact'],
        properties: {
          id: { type: 'string', pattern: NAME },
          stage: { type: 'integer', minimum: 1, maximum: 8 },
          changedCodes: {
            type: 'array',
            minItems: 1,
            items: { type: 'string', minLength: 1 },
          },
          impact: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['docId', 'code'],
              properties: {
                docId: { type: 'string', minLength: 1 },
                code: { type: 'string', minLength: 1 },
                sectionId: { type: 'string', minLength: 1 },
              },
            },
          },
          gates: {
            type: 'array',
            items: { type: 'integer', minimum: 1, maximum: 8 },
          },
          note: { type: 'string', maxLength: 500 },
        },
      },
    },
  },
} as const;

export const validateSuite = compileSchema<EvalSuite>(SUITE_SCHEMA);
export const validateExpected = compileSchema<EvalExpected>(EXPECTED_SCHEMA);
