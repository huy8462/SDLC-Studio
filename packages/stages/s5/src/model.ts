/**
 * Mô hình dữ liệu của gói giai đoạn 5 (mục 3.2 của DDD-05; CMP-25; TSK-119): kế hoạch công việc của
 * đợt (`WorkPlan`) với mục để lại (`DeferredItem`) và bản sửa đổi (`PlanRevision`), TSK (`Task`) với
 * bước thực hiện (`TaskStep`), cấu hình công cụ (`ToolConfig`, ở `core/tools`) và kết quả kiểm tra của
 * TSK (`TaskCheckResult`).
 *
 * Lược đồ kiểm độ dài, enum, mẫu mã; `taskProblem`, `planProblem` kiểm phần lược đồ không nói được:
 * `order` liên tục từ 1, tệp dự kiến nằm trong repo và ngoài `docs/`, `.sdlc/`, TSK có ít nhất một FR
 * hoặc DEF, tối đa một bản sửa đổi chưa duyệt.
 */
import { compileSchema, err, ok, type Result } from '@sdlc-studio/core/kernel';
import {
  insideRoot,
  TASK_CHECK_TYPES,
  type TaskCheckType,
  type ToolFinding,
} from '@sdlc-studio/core/tools';

export const TASK_LAYERS = [
  'database',
  'backend',
  'api',
  'frontend',
  'integration',
  'other',
] as const;
export type TaskLayer = (typeof TASK_LAYERS)[number];

export const TASK_STATUSES = [
  'new',
  'ready',
  'in_progress',
  'awaiting_accept',
  'accepted',
  'not_applicable',
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const PLAN_STATUSES = ['draft', 'approved', 'revising'] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number];

export const CHECK_OUTCOMES = ['pass', 'fail', 'not_run'] as const;
export type CheckOutcome = (typeof CHECK_OUTCOMES)[number];

export interface DeferredItem {
  readonly ref: string;
  readonly reason: string;
}

export interface PlanRevision {
  readonly number: number;
  readonly reason: string;
  readonly openedBy: string;
  readonly openedAt: string;
  readonly approvedBy?: string;
  readonly approvedAt?: string;
  readonly changedTasks: readonly string[];
}

export interface WorkPlan {
  readonly batch: string;
  readonly frCodes: readonly string[];
  readonly defCodes?: readonly string[];
  readonly version: number;
  readonly status: PlanStatus;
  readonly approach: string;
  readonly buildOrder: readonly TaskLayer[];
  readonly milestones?: readonly string[];
  readonly risks?: string;
  readonly baselineCommit: string;
  readonly deferred?: readonly DeferredItem[];
  readonly revisions?: readonly PlanRevision[];
  readonly approvedBy?: string;
  readonly approvedAt?: string;
}

export interface TaskStep {
  readonly order: number;
  readonly action: string;
  readonly files?: readonly string[];
  readonly brCodes?: readonly string[];
  readonly verify: string;
}

export interface Task {
  readonly code: string;
  readonly batch: string;
  readonly description: string;
  readonly layer: TaskLayer;
  readonly milestone?: string;
  readonly cmp: string;
  readonly frCodes?: readonly string[];
  readonly defCodes?: readonly string[];
  readonly designRefs?: readonly string[];
  readonly dependsOn?: readonly string[];
  readonly steps?: readonly TaskStep[];
  readonly doneCriteria: string;
  readonly needsReview: boolean;
  readonly reviewCauses?: readonly string[];
  readonly status: TaskStatus;
  readonly branch?: string;
  readonly returnCount: number;
  readonly lastReturnReason?: string;
  readonly mergeCommit?: string;
}

export interface TaskCheckResult {
  readonly task: string;
  readonly commit: string;
  readonly checkType: TaskCheckType;
  readonly tool: string;
  readonly outcome: CheckOutcome;
  readonly findings: readonly ToolFinding[];
  /** Tỷ lệ phủ dòng (%) khi cấu hình công cụ có `coverageReport` (TSK-151). */
  readonly coveragePercent?: number;
}

/**
 * Nội dung đang soạn của một bản sửa đổi (`plans/<đợt>.revision.yaml`): phần tổng quan mới của kế
 * hoạch (khi đổi), TSK thêm hoặc sửa, mã TSK bỏ (sang Không áp dụng khi bản sửa đổi được duyệt).
 */
export interface RevisionDraft {
  readonly batch: string;
  readonly number: number;
  readonly plan?: Partial<
    Pick<WorkPlan, 'approach' | 'buildOrder' | 'milestones' | 'risks' | 'deferred'>
  >;
  readonly tasks: readonly Task[];
  readonly removed: readonly string[];
}

/** Thứ tự thuộc tính khi ghi tệp (theo bảng thực thể của DDD-05). */
export const FIELDS = {
  WorkPlan: [
    'batch',
    'frCodes',
    'defCodes',
    'version',
    'status',
    'approach',
    'buildOrder',
    'milestones',
    'risks',
    'baselineCommit',
    'deferred',
    'revisions',
    'approvedBy',
    'approvedAt',
  ],
  DeferredItem: ['ref', 'reason'],
  PlanRevision: [
    'number',
    'reason',
    'openedBy',
    'openedAt',
    'approvedBy',
    'approvedAt',
    'changedTasks',
  ],
  Task: [
    'code',
    'batch',
    'description',
    'layer',
    'milestone',
    'cmp',
    'frCodes',
    'defCodes',
    'designRefs',
    'dependsOn',
    'steps',
    'doneCriteria',
    'needsReview',
    'reviewCauses',
    'status',
    'branch',
    'returnCount',
    'lastReturnReason',
    'mergeCommit',
  ],
  TaskStep: ['order', 'action', 'files', 'brCodes', 'verify'],
  TaskCheckResult: [
    'task',
    'commit',
    'checkType',
    'tool',
    'outcome',
    'findings',
    'coveragePercent',
  ],
  ToolFinding: ['level', 'location', 'description'],
  ToolConfig: [
    'checkType',
    'tool',
    'command',
    'cwd',
    'timeoutSeconds',
    'resultMode',
    'reportPath',
    'highLevel',
    'jsonPath',
    'coverageReport',
  ],
  RevisionDraft: ['batch', 'number', 'plan', 'tasks', 'removed'],
} as const satisfies Record<string, readonly string[]>;

export const TASK_CODE_PATTERN = '^TSK-[0-9]{3,}$';
const CODE = { type: 'string', pattern: '^[A-Z][A-Z0-9]*(-[A-Z0-9]+)*-[0-9]{2,}$' } as const;
const CODES = { type: 'array', items: CODE } as const;
const TSK = { type: 'string', pattern: TASK_CODE_PATTERN } as const;
const COMMIT = { type: 'string', pattern: '^[0-9a-f]{7,64}$' } as const;
const TEXT = { type: 'string', minLength: 1 } as const;
const TIME = { type: 'string', format: 'date-time' } as const;

const DEFERRED_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['ref', 'reason'],
  properties: {
    ref: TEXT,
    reason: { type: 'string', minLength: 10, maxLength: 1000 },
  },
} as const;

const REVISION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['number', 'reason', 'openedBy', 'openedAt', 'changedTasks'],
  properties: {
    number: { type: 'integer', minimum: 2 },
    reason: { type: 'string', minLength: 10, maxLength: 5000 },
    openedBy: TEXT,
    openedAt: TIME,
    approvedBy: TEXT,
    approvedAt: TIME,
    changedTasks: { type: 'array', items: TSK },
  },
} as const;

const PLAN_FIELDS_SCHEMA = {
  approach: { type: 'string', minLength: 50, maxLength: 10_000 },
  buildOrder: {
    type: 'array',
    minItems: 1,
    uniqueItems: true,
    items: { enum: [...TASK_LAYERS] },
  },
  milestones: {
    type: 'array',
    uniqueItems: true,
    items: { type: 'string', minLength: 1, maxLength: 100 },
  },
  risks: { type: 'string', maxLength: 10_000 },
  deferred: { type: 'array', items: DEFERRED_SCHEMA },
} as const;

export const WORK_PLAN_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['batch', 'frCodes', 'version', 'status', 'approach', 'buildOrder', 'baselineCommit'],
  properties: {
    batch: { type: 'string', pattern: '^[A-Za-z0-9][A-Za-z0-9._-]{0,31}$' },
    frCodes: { ...CODES, minItems: 1 },
    defCodes: CODES,
    version: { type: 'integer', minimum: 1 },
    status: { enum: [...PLAN_STATUSES] },
    ...PLAN_FIELDS_SCHEMA,
    baselineCommit: COMMIT,
    revisions: { type: 'array', items: REVISION_SCHEMA },
    approvedBy: TEXT,
    approvedAt: TIME,
  },
} as const;

export const STEP_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['order', 'action', 'verify'],
  properties: {
    order: { type: 'integer', minimum: 1 },
    action: { type: 'string', minLength: 10, maxLength: 2000 },
    files: { type: 'array', items: TEXT },
    brCodes: CODES,
    verify: { type: 'string', minLength: 1, maxLength: 500 },
  },
} as const;

export const TASK_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'code',
    'batch',
    'description',
    'layer',
    'cmp',
    'doneCriteria',
    'needsReview',
    'status',
    'returnCount',
  ],
  properties: {
    code: TSK,
    batch: TEXT,
    description: TEXT,
    layer: { enum: [...TASK_LAYERS] },
    milestone: { type: 'string', minLength: 1, maxLength: 100 },
    cmp: { type: 'string', pattern: '^CMP-[0-9]{2,3}$' },
    frCodes: CODES,
    defCodes: CODES,
    designRefs: { type: 'array', items: TEXT },
    dependsOn: { type: 'array', items: TSK },
    steps: { type: 'array', items: STEP_SCHEMA },
    doneCriteria: TEXT,
    needsReview: { type: 'boolean' },
    reviewCauses: { type: 'array', items: TEXT },
    status: { enum: [...TASK_STATUSES] },
    branch: { type: 'string', pattern: '^tsk/TSK-[0-9]{3,}$' },
    returnCount: { type: 'integer', minimum: 0 },
    lastReturnReason: TEXT,
    mergeCommit: COMMIT,
  },
} as const;

export const CHECK_RESULT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['task', 'commit', 'checkType', 'tool', 'outcome', 'findings'],
  properties: {
    task: TSK,
    commit: COMMIT,
    checkType: { enum: [...TASK_CHECK_TYPES] },
    tool: TEXT,
    outcome: { enum: [...CHECK_OUTCOMES] },
    findings: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['level', 'description'],
        properties: {
          level: { enum: ['note', 'warning', 'error'] },
          location: { type: 'string' },
          description: { type: 'string' },
        },
      },
    },
    coveragePercent: { type: 'number', minimum: 0, maximum: 100 },
  },
} as const;

export const REVISION_DRAFT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['batch', 'number', 'tasks', 'removed'],
  properties: {
    batch: TEXT,
    number: { type: 'integer', minimum: 2 },
    plan: { type: 'object', additionalProperties: false, properties: PLAN_FIELDS_SCHEMA },
    tasks: { type: 'array', items: TASK_SCHEMA },
    removed: { type: 'array', items: TSK },
  },
} as const;

export const validateWorkPlanShape = compileSchema<WorkPlan>(WORK_PLAN_SCHEMA);
export const validateTaskShape = compileSchema<Task>(TASK_SCHEMA);
/**
 * Lược đồ đọc TSK từ repo: cho thiếu `layer` (TSK sửa tay), để một TSK thiếu lớp không làm hỏng cả
 * kế hoạch với ERR-TRC-01; duyệt kế hoạch báo ERR-S5-08 nêu TSK thiếu lớp (DEF-P4-007). Ghi qua API
 * vẫn dùng `TASK_SCHEMA` (bắt buộc lớp).
 */
const TASK_READ_SCHEMA = {
  ...TASK_SCHEMA,
  required: TASK_SCHEMA.required.filter((k) => k !== 'layer'),
};
const validateTaskReadShape = compileSchema<Task>(TASK_READ_SCHEMA);
export const validateCheckResult = compileSchema<TaskCheckResult>(CHECK_RESULT_SCHEMA);
export const validateRevisionDraftShape = compileSchema<RevisionDraft>(REVISION_DRAFT_SCHEMA);

export interface Problem {
  /** JSON Pointer trong tệp. */
  readonly path: string;
  readonly reason: string;
}

/** Tệp dự kiến của bước: tương đối, nằm trong repo, ngoài `docs/` và `.sdlc/`. */
export function stepFileProblem(file: string): string | undefined {
  const norm = file.replaceAll('\\', '/');
  if (insideRoot('/repo', norm) === undefined) return 'đường dẫn phải tương đối và nằm trong repo';
  if (/^(\.\/)?(docs|\.sdlc)(\/|$)/.test(norm)) return 'tệp dự kiến nằm ngoài docs/ và .sdlc/';
  return undefined;
}

/** Lỗi nghiệp vụ của một TSK ngoài lược đồ; đạt thì `undefined`. */
export function taskProblem(t: Task): Problem | undefined {
  if ((t.frCodes ?? []).length === 0 && (t.defCodes ?? []).length === 0)
    return { path: '/frCodes', reason: 'TSK cần ít nhất một FR hoặc một DEF' };
  for (const [i, s] of (t.steps ?? []).entries()) {
    if (s.order !== i + 1)
      return { path: `/steps/${i}/order`, reason: `order phải liên tục từ 1 (cần ${i + 1})` };
    for (const [j, f] of (s.files ?? []).entries()) {
      const p = stepFileProblem(f);
      if (p) return { path: `/steps/${i}/files/${j}`, reason: p };
    }
  }
  if (t.needsReview && (t.reviewCauses ?? []).length === 0)
    return { path: '/reviewCauses', reason: 'TSK cần rà lại phải có nguyên nhân' };
  if (t.branch !== undefined && t.branch !== `tsk/${t.code}`)
    return { path: '/branch', reason: `nhánh phải là tsk/${t.code}` };
  if (t.status === 'accepted' && t.mergeCommit === undefined)
    return { path: '/mergeCommit', reason: 'TSK Đã nhận phải có commit gộp' };
  if ((t.dependsOn ?? []).includes(t.code))
    return { path: '/dependsOn', reason: 'TSK không phụ thuộc chính nó' };
  return undefined;
}

/** Lỗi nghiệp vụ của một kế hoạch ngoài lược đồ; đạt thì `undefined`. */
export function planProblem(p: WorkPlan): Problem | undefined {
  const open = (p.revisions ?? []).filter((r) => r.approvedAt === undefined);
  if (open.length > 1) return { path: '/revisions', reason: 'tối đa một bản sửa đổi chưa duyệt' };
  if (p.status === 'revising' && open.length === 0)
    return { path: '/status', reason: 'kế hoạch Đang sửa đổi phải có một bản sửa đổi chưa duyệt' };
  if (p.status === 'approved' && (p.approvedAt === undefined || p.approvedBy === undefined))
    return { path: '/approvedAt', reason: 'kế hoạch Đã duyệt phải có người và thời điểm duyệt' };
  return undefined;
}

function withProblem<T>(
  shape: Result<T>,
  problem: (v: T) => Problem | undefined,
  file: string,
): Result<T> {
  if (!shape.ok) return shape;
  const p = problem(shape.value);
  return p ? err('ERR-TRC-01', { file, path: p.path, reason: p.reason }) : shape;
}

export const validateWorkPlan = (value: unknown, file: string): Result<WorkPlan> =>
  withProblem(validateWorkPlanShape(value, { file }), planProblem, file);

export const validateTask = (value: unknown, file: string): Result<Task> =>
  withProblem(validateTaskShape(value, { file }), taskProblem, file);

/**
 * Lớp để trống trong tệp sửa tay (`layer:` hay `layer: ''`, YAML đọc ra null) coi như thiếu lớp
 * (DEF-P4-053, bổ sung DEF-P4-007).
 */
function dropEmptyLayer(value: unknown): unknown {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return value;
  const layer = (value as { layer?: unknown }).layer;
  if (layer !== null && layer !== '') return value;
  return Object.fromEntries(Object.entries(value).filter(([k]) => k !== 'layer'));
}

/** Đọc TSK từ tệp trong repo (lược đồ đọc, DEF-P4-007). */
export const readTask = (value: unknown, file: string): Result<Task> =>
  withProblem(validateTaskReadShape(dropEmptyLayer(value), { file }), taskProblem, file);

export const validateRevisionDraft = (value: unknown, file: string): Result<RevisionDraft> => {
  const shape = validateRevisionDraftShape(value, { file });
  if (!shape.ok) return shape;
  for (const [i, t] of shape.value.tasks.entries()) {
    const p = taskProblem(t);
    if (p) return err('ERR-TRC-01', { file, path: `/tasks/${i}${p.path}`, reason: p.reason });
  }
  return ok(shape.value);
};
