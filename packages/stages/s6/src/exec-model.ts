/**
 * Mô hình dữ liệu phần thực thi của gói giai đoạn 6 (mục 3.2, 4 của DDD-06; TSK-134): đợt chạy SIT
 * (`TestRun`), kết quả TC (`TcResult`), kết quả một bước (`StepResult`), DEF (`Defect`), thay đổi
 * trạng thái (`StatusChange`), kết quả UAT (`UatResult`).
 *
 * Ràng buộc trong lược đồ (BR-S6-02, BR-S6-04): DEF phải có `requirement`, trừ khi `outOfScope`, và
 * khi đó phải có `crCode`; DEF Không phải lỗi hoặc Hoãn phải có lý do và người quyết định; bước UAT
 * Không đạt phải có nhận xét; mọi kết quả ghi bản build. Bản build là chuỗi do dự án đặt (dự án mẫu:
 * mã commit 12 ký tự), giới hạn ký tự dùng được trong tên tệp vì tệp UAT đặt tên theo bản build.
 */
import { compileSchema } from '@sdlc-studio/core/kernel';

import { TC_CODE } from './model.js';

export const TC_OUTCOMES = ['pass', 'fail', 'not_run'] as const;
export type TcOutcomeValue = (typeof TC_OUTCOMES)[number];
export const STEP_OUTCOMES = ['pass', 'fail'] as const;
export type StepOutcome = (typeof STEP_OUTCOMES)[number];
export const SEVERITIES = ['critical', 'high', 'medium', 'low'] as const;
export type Severity = (typeof SEVERITIES)[number];
export const DEFECT_STATUSES = [
  'new',
  'fixing',
  'awaiting_retest',
  'closed',
  'not_a_defect',
  'deferred',
] as const;
export type DefectStatus = (typeof DEFECT_STATUSES)[number];
export const DEFECT_SOURCES = ['sit', 'uat', 'performance', 'security'] as const;
export type DefectSource = (typeof DEFECT_SOURCES)[number];

/** Trạng thái cần lý do và người quyết định (ERR-S6-03). */
export const DECIDED_STATUSES: readonly DefectStatus[] = ['not_a_defect', 'deferred'];

/** Mẫu bản build và mã DEF, mã đợt chạy. */
export const BUILD_PATTERN = '^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$';
export const DEF_CODE = '^DEF-[0-9]{3,}$';
export const UC_CODE = '^UC(-[A-Z0-9]+)?-[0-9]+(\\.[0-9]+)?$';
/** Mã yêu cầu nguồn của DEF: FR, BR, NFR, SCR, API hoặc UC. */
export const REQUIREMENT_CODE = '^(FR|BR|NFR|SCR|API|UC)(-[A-Z0-9]+)?-[0-9]+(\\.[0-9]+)?$';
/** Mã CR như lõi cấp (`CR-01`, mục 3.2 của DDD-00). */
export const CR_CODE = '^CR-[0-9]{2,}$';

/** Độ dài nhận xét của bước Không đạt (ERR-S6-06) và lý do quyết định DEF (ERR-S6-03). */
export const STEP_MESSAGE = { min: 5, max: 2000 } as const;
export const DECISION_REASON = { min: 10, max: 2000 } as const;

export interface StepResult {
  readonly step: number;
  readonly outcome: StepOutcome;
  readonly message?: string;
}

export interface TcResult {
  readonly tc: string;
  readonly build: string;
  readonly outcome: TcOutcomeValue;
  readonly steps: readonly StepResult[];
  /** Đường dẫn dưới `.sdlc/stages/S6/evidence/`. */
  readonly evidence?: readonly string[];
  readonly def?: string;
  readonly manual: boolean;
}

export interface TestRun {
  readonly seq: number;
  readonly build: string;
  readonly environment: string;
  readonly runBy: string;
  readonly startedAt: string;
  readonly endedAt?: string;
  /** Mã lỗi khi đợt dừng giữa chừng: ERR-S6-07 môi trường mất kết nối (DEF-P4-019). */
  readonly stoppedBy?: string;
  readonly results: readonly TcResult[];
}

export interface StatusChange {
  readonly at: string;
  readonly by: string;
  readonly from: string;
  readonly to: string;
}

export interface Defect {
  readonly code: string;
  /** Tiêu đề (SRS-06 mục 7.2, 5 đến 150 ký tự; DEF-P4-016). DEF ghi trước bản sửa có thể thiếu. */
  readonly title?: string;
  readonly tc?: string;
  readonly uatStep?: string;
  readonly requirement?: string;
  readonly outOfScope: boolean;
  readonly crCode?: string;
  readonly build: string;
  readonly severity: Severity;
  readonly reproSteps: string;
  readonly evidence?: readonly string[];
  readonly status: DefectStatus;
  readonly source: DefectSource;
  readonly decisionReason?: string;
  readonly decidedBy?: string;
  readonly fixBuild?: string;
  readonly history: readonly StatusChange[];
}

export interface UatResult {
  readonly uc: string;
  readonly build: string;
  readonly steps: readonly StepResult[];
  /** Đường dẫn dưới `.sdlc/stages/S6/evidence/` (TSK-146). */
  readonly evidence?: readonly string[];
  readonly recordedBy: string;
  readonly recordedAt: string;
}

/** Thứ tự khóa khi ghi, như openapi.yaml. */
export const EXEC_FIELDS = {
  TestRun: ['seq', 'build', 'environment', 'runBy', 'startedAt', 'endedAt', 'stoppedBy', 'results'],
  TcResult: ['tc', 'build', 'outcome', 'steps', 'evidence', 'def', 'manual'],
  StepResult: ['step', 'outcome', 'message'],
  Defect: [
    'code',
    'title',
    'tc',
    'uatStep',
    'requirement',
    'outOfScope',
    'crCode',
    'build',
    'severity',
    'reproSteps',
    'evidence',
    'status',
    'source',
    'decisionReason',
    'decidedBy',
    'fixBuild',
    'history',
  ],
  StatusChange: ['at', 'by', 'from', 'to'],
  UatResult: ['uc', 'build', 'steps', 'evidence', 'recordedBy', 'recordedAt'],
} as const;

const text = { type: 'string', minLength: 1 } as const;

/** Độ dài tiêu đề và bước tái hiện khi ghi DEF (SRS-06 mục 7.2; DEF-P4-016). */
export const DEFECT_TITLE = { min: 5, max: 150 } as const;
export const DEFECT_REPRO = { min: 10, max: 5000 } as const;
const datetime = { type: 'string', format: 'date-time' } as const;
const build = { type: 'string', pattern: BUILD_PATTERN } as const;
const evidence = {
  type: 'array',
  items: { type: 'string', pattern: '^\\.sdlc/stages/S6/evidence/[^\\\\]+$' },
} as const;

const STEP_RESULT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['step', 'outcome'],
  properties: {
    step: { type: 'integer', minimum: 1 },
    outcome: { enum: [...STEP_OUTCOMES] },
    message: { type: 'string', minLength: 1, maxLength: STEP_MESSAGE.max },
  },
} as const;

/** Bước Không đạt phải có nhận xét (ERR-S6-06). */
const FAIL_STEP_SCHEMA = {
  ...STEP_RESULT_SCHEMA,
  if: { properties: { outcome: { const: 'fail' } } },
  then: { properties: { message: true }, required: ['message'] },
} as const;

const TC_RESULT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['tc', 'build', 'outcome', 'steps', 'manual'],
  properties: {
    tc: { type: 'string', pattern: TC_CODE },
    build,
    outcome: { enum: [...TC_OUTCOMES] },
    steps: { type: 'array', items: STEP_RESULT_SCHEMA },
    evidence,
    def: { type: 'string', pattern: DEF_CODE },
    manual: { type: 'boolean' },
  },
} as const;

export const TEST_RUN_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['seq', 'build', 'environment', 'runBy', 'startedAt', 'results'],
  properties: {
    seq: { type: 'integer', minimum: 1 },
    build,
    environment: text,
    runBy: text,
    startedAt: datetime,
    endedAt: datetime,
    stoppedBy: { type: 'string', pattern: '^ERR-[A-Z0-9]+-[0-9]{2}$' },
    results: { type: 'array', items: TC_RESULT_SCHEMA },
  },
} as const;

const STATUS_CHANGE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['at', 'by', 'from', 'to'],
  properties: { at: datetime, by: text, from: { type: 'string' }, to: text },
} as const;

/**
 * Lược đồ đọc của DEF: chỉ kiểm kiểu (DEF-P4-007). Ràng buộc nghiệp vụ (mã yêu cầu hoặc CR theo
 * `outOfScope`; lý do và người quyết định khi Hoãn, Không phải lỗi) do API kiểm khi ghi
 * (`createDefect`, `changeDefectStatus`) và do CHK-S6-04, CHK-S6-06 báo theo từng DEF khi tệp sửa
 * tay thiếu, thay vì làm hỏng cả sổ lỗi với ERR-TRC-01.
 */
export const DEFECT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'code',
    'outOfScope',
    'build',
    'severity',
    'reproSteps',
    'status',
    'source',
    'history',
  ],
  properties: {
    code: { type: 'string', pattern: DEF_CODE },
    title: { type: 'string', minLength: 1, maxLength: DEFECT_TITLE.max },
    tc: { type: 'string', pattern: TC_CODE },
    uatStep: { type: 'string', minLength: 1, maxLength: 200 },
    requirement: { type: 'string', pattern: REQUIREMENT_CODE },
    outOfScope: { type: 'boolean' },
    crCode: { type: 'string', pattern: CR_CODE },
    build,
    severity: { enum: [...SEVERITIES] },
    reproSteps: { type: 'string', minLength: 1, maxLength: 10_000 },
    evidence,
    status: { enum: [...DEFECT_STATUSES] },
    source: { enum: [...DEFECT_SOURCES] },
    decisionReason: {
      type: 'string',
      minLength: DECISION_REASON.min,
      maxLength: DECISION_REASON.max,
    },
    decidedBy: text,
    fixBuild: build,
    history: { type: 'array', items: STATUS_CHANGE_SCHEMA },
  },
} as const;

export const UAT_RESULT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['uc', 'build', 'steps', 'recordedBy', 'recordedAt'],
  properties: {
    uc: { type: 'string', pattern: UC_CODE },
    build,
    steps: { type: 'array', items: FAIL_STEP_SCHEMA },
    evidence,
    recordedBy: text,
    recordedAt: datetime,
  },
} as const;

export const validateTestRun = compileSchema<TestRun>(TEST_RUN_SCHEMA);
export const validateDefect = compileSchema<Defect>(DEFECT_SCHEMA);
export const validateUatResult = compileSchema<UatResult>(UAT_RESULT_SCHEMA);
