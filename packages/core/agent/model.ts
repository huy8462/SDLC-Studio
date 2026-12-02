/**
 * Mô hình dữ liệu của CMP-06 Bộ điều phối tác tử (thực thể `AgentRun`, `RunUnit`, `RunEvent` ở mục
 * 3.2 của DDD-00; TSK-052). `AgentModelConfig` nằm trong `project.yaml` (CMP-05).
 *
 * Bản ghi lần chạy ở `.sdlc/runs/<năm>/<runId>.yaml`, ghi hai lần: lúc bắt đầu (`agent.start`,
 * `outcome = running`) và lúc kết thúc (`agent.end`). Không lưu nội dung hội thoại.
 */
import { compileSchema, type Clock } from '../kernel/index.js';
import { CONNECTION_MODES, type ConnectionMode } from '../audit/index.js';

export type { AgentModelConfig } from '../project/model.js';

export const RUN_OUTCOMES = ['running', 'completed', 'stopped', 'error'] as const;
export type RunOutcome = (typeof RUN_OUTCOMES)[number];

export const COST_NOTES = ['priced', 'no_price', 'subscription'] as const;
export type CostNote = (typeof COST_NOTES)[number];

export const UNIT_STATUSES = ['committed', 'rejected'] as const;
export type UnitStatus = (typeof UNIT_STATUSES)[number];

export const RUN_EVENT_KINDS = [
  'step',
  'file_written',
  'unit_committed',
  'unit_rejected',
  'usage',
  'stalled',
  'ended',
] as const;
export type RunEventKind = (typeof RUN_EVENT_KINDS)[number];

/** Đơn vị của lần chạy (`RunUnit`). */
export interface RunUnit {
  readonly name: string;
  readonly status: UnitStatus;
  /** Commit trên nhánh chính; có khi `committed`. */
  readonly commit?: string;
  readonly files: readonly string[];
  /** Mã ERR khi bị loại. */
  readonly rejectReason?: string;
  /** Chi tiết khi bị loại: tệp và lý do (test Windows Pha 2: ERR-TRC-01 không nói tệp nào sai). */
  readonly rejectDetail?: string;
  /**
   * Mã ERR khi đơn vị được commit nhưng một phần thay đổi ngoài phạm vi đã bị loại (DEF-P4-008:
   * ERR-S2-03, ERR-S4-05 "giữ phần hợp lệ").
   */
  readonly warning?: string;
  /** Phần bị loại (mục, tệp) của `warning`. */
  readonly warningDetail?: string;
}

/** Lần chạy tác tử (`AgentRun`). */
export interface AgentRun {
  readonly runId: string;
  readonly stage: number;
  readonly agentType: string;
  readonly model: string;
  readonly connectionMode: ConnectionMode;
  readonly startedBy: string;
  readonly startedAt: string;
  readonly endedAt?: string;
  readonly inputTokens?: number;
  readonly outputTokens?: number;
  /** Số thập phân dạng chuỗi (BR-COR-22). */
  readonly cost?: string;
  readonly costNote?: CostNote;
  readonly outcome: RunOutcome;
  readonly errorCode?: string;
  readonly target?: string;
  readonly units: readonly RunUnit[];
}

/** Sự kiện tiến độ (`RunEvent`); không lưu, đẩy qua SSE. */
export interface RunEvent {
  readonly runId: string;
  readonly seq: number;
  readonly at: string;
  readonly kind: RunEventKind;
  readonly message?: string;
}

/** Thứ tự thuộc tính theo `components.schemas` của openapi.yaml. */
export const AGENT_FIELDS = {
  AgentRun: [
    'runId',
    'stage',
    'agentType',
    'model',
    'connectionMode',
    'startedBy',
    'startedAt',
    'endedAt',
    'inputTokens',
    'outputTokens',
    'cost',
    'costNote',
    'outcome',
    'errorCode',
    'target',
    'units',
  ],
  RunUnit: [
    'name',
    'status',
    'commit',
    'files',
    'rejectReason',
    'rejectDetail',
    'warning',
    'warningDetail',
  ],
  RunEvent: ['runId', 'seq', 'at', 'kind', 'message'],
} as const satisfies Record<string, readonly string[]>;

export const RUN_ID_PATTERN = '^R[0-9]{8}-[0-9]{6}-[a-z0-9]{4}$';
const RUN_ID_RE = new RegExp(RUN_ID_PATTERN);

export const isRunId = (value: string): boolean => RUN_ID_RE.test(value);

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

/**
 * Mã lần chạy `R<yyyymmdd>-<hhmmss>-<4 ký tự>` theo giờ UTC của `clock`; `random` trả 4 ký tự
 * `[a-z0-9]` (mặc định ngẫu nhiên).
 */
export function newRunId(
  clock: Clock,
  random: () => string = () =>
    Array.from(
      { length: 4 },
      () => '0123456789abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 36)],
    ).join(''),
): string {
  const d = clock.now();
  const date = `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`;
  const time = `${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}`;
  return `R${date}-${time}-${random()}`;
}

/** Đường dẫn bản ghi lần chạy trong repo: năm lấy từ mã lần chạy. */
export function runPath(runId: string): string {
  return `.sdlc/runs/${runId.slice(1, 5)}/${runId}.yaml`;
}

const DATETIME = {
  type: 'string',
  pattern: '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z$',
} as const;

export const RUN_UNIT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'status', 'files'],
  properties: {
    name: { type: 'string', minLength: 1 },
    status: { enum: [...UNIT_STATUSES] },
    commit: { type: 'string', pattern: '^[0-9a-f]{40}$' },
    files: { type: 'array', items: { type: 'string', minLength: 1 } },
    rejectReason: { type: 'string', minLength: 1 },
    rejectDetail: { type: 'string', minLength: 1 },
    warning: { type: 'string', minLength: 1 },
    warningDetail: { type: 'string', minLength: 1 },
  },
} as const;

export const AGENT_RUN_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'runId',
    'stage',
    'agentType',
    'model',
    'connectionMode',
    'startedBy',
    'startedAt',
    'outcome',
    'units',
  ],
  properties: {
    runId: { type: 'string', pattern: RUN_ID_PATTERN },
    stage: { type: 'integer', minimum: 1, maximum: 8 },
    agentType: { type: 'string', pattern: '^[a-z][a-z0-9-]{0,39}$' },
    model: { type: 'string', minLength: 1 },
    connectionMode: { enum: [...CONNECTION_MODES] },
    startedBy: { type: 'string', minLength: 1 },
    startedAt: DATETIME,
    endedAt: DATETIME,
    inputTokens: { type: 'integer', minimum: 0 },
    outputTokens: { type: 'integer', minimum: 0 },
    cost: { type: 'string', pattern: '^[0-9]+(\\.[0-9]{1,4})?$' },
    costNote: { enum: [...COST_NOTES] },
    outcome: { enum: [...RUN_OUTCOMES] },
    errorCode: { type: 'string', minLength: 1 },
    target: { type: 'string', minLength: 1 },
    units: { type: 'array', items: RUN_UNIT_SCHEMA },
  },
} as const;

export const RUN_EVENT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['runId', 'seq', 'at', 'kind'],
  properties: {
    runId: { type: 'string', pattern: RUN_ID_PATTERN },
    seq: { type: 'integer', minimum: 1 },
    at: DATETIME,
    kind: { enum: [...RUN_EVENT_KINDS] },
    message: { type: 'string' },
  },
} as const;

export const validateAgentRun = compileSchema<AgentRun>(AGENT_RUN_SCHEMA);
