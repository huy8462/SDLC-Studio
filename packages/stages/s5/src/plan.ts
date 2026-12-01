/**
 * Kế hoạch triển khai chi tiết (FR-S5-01, FR-S5-02, FR-S5-17 đến FR-S5-20; BR-S5-02, BR-S5-08,
 * BR-S5-22, BR-S5-25; mục 5.1 của DDD-05; TSK-121): sửa phần tổng quan (`saveWorkPlan`), sửa, gộp,
 * tách, bỏ TSK (`saveTasks`), duyệt (`approveWorkPlan`), đọc kế hoạch kèm bảng phủ, tiến độ, cảnh báo.
 *
 * - Sửa khi kế hoạch ở `draft`; ở `approved` bị từ chối (ERR-S5-10); ở `revising` sửa đi vào bản sửa đổi
 *   (TSK-122, `revision.ts`).
 * - `saveTasks` nhận danh sách TSK mới của đợt: TSK có mã đang có được sửa; TSK không có mã (hoặc mã chưa
 *   có) là TSK mới, được cấp mã kế tiếp (không tái sử dụng: lớn hơn mọi mã đã có và bộ đếm `TSK` của
 *   `.sdlc/counters.yaml`, ghi bộ đếm trong cùng commit); TSK vắng mặt hoặc mang `status: not_applicable`
 *   chuyển `not_applicable` (bị gộp hoặc bỏ). Gộp: giao diện gửi TSK nhận gộp với hợp các mã và bước nối
 *   tiếp, TSK bị gộp vắng mặt. Phụ thuộc tạo vòng: ERR-S5-07.
 * - Duyệt (mục 5.1): nhóm 1 (ERR-S5-07) rồi nhóm 2 (ERR-S5-08); đạt thì một commit: người duyệt,
 *   `approved`, TSK `new` sang `ready`, sinh lại `plans/<đợt>.md`.
 *
 * Quyền (mục 5.7): sửa cần `document.edit`; duyệt cần người ký giữ vai trò ký Trưởng nhóm kỹ thuật của
 * cổng 5 (không vai trò nào mang tên đó thì mọi vai trò ký của cổng 5).
 */
import { COUNTERS_PATH, formatCounters, readCounters } from '@sdlc-studio/core/docstore';
import { buildGateSnapshot } from '@sdlc-studio/core/gate';
import { commit, headCommit, type CommitFile } from '@sdlc-studio/core/git';
import { compileSchema, err, ok, type Clock, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  projectCache,
  type Actor,
  type OpenedProject,
  type Project,
  type ProjectContext,
} from '@sdlc-studio/core/project';

import {
  designKind,
  designModel,
  planCoverage,
  sizeWarnings,
  type CoverageRow,
  type DesignModel,
  type SizeWarning,
} from './coverage.js';
import {
  validateTask,
  WORK_PLAN_SCHEMA,
  type Task,
  type TaskLayer,
  type WorkPlan,
} from './model.js';
import { planProgress, type ProgressRow } from './progress.js';
import { renderPlan } from './render.js';
import { topoOrder } from './topo.js';
import { formatPlan, formatTask, planPath, readS5Data, taskPath, type S5Data } from './store.js';

type Ctx = Pick<ProjectContext, 'paths' | 'commitOptions'>;

// ---------------------------------------------------------------------------------------------
// Hàm thuần

export { topoOrder };

const live = (t: Task) => t.status !== 'not_applicable';
const list = (xs: readonly string[]) => xs.join(', ');

/**
 * Hai nhóm kiểm tra của `approveWorkPlan` (mục 5.1). `tasks`: mọi TSK của mọi đợt; `cmps`: mã CMP còn
 * hiệu lực trong chỉ mục.
 */
export function approvalProblem(
  plan: WorkPlan,
  tasks: readonly Task[],
  model: DesignModel,
  cmps: ReadonlySet<string>,
): Result<{ coverage: ReturnType<typeof planCoverage> }> {
  const own = tasks.filter((t) => t.batch === plan.batch && live(t));
  // Nhóm 1: FR có TSK; TSK có FR hoặc DEF và CMP tồn tại; không có vòng phụ thuộc.
  const assigned = new Set(own.flatMap((t) => t.frCodes ?? []));
  const missingFrs = plan.frCodes.filter((f) => !assigned.has(f));
  if (missingFrs.length > 0) return err('ERR-S5-07', { frs: list(missingFrs) });
  const badTasks = own.filter(
    (t) => ((t.frCodes ?? []).length === 0 && (t.defCodes ?? []).length === 0) || !cmps.has(t.cmp),
  );
  if (badTasks.length > 0) return err('ERR-S5-07', { tasks: list(badTasks.map((t) => t.code)) });
  const { cycle } = topoOrder(own);
  if (cycle.length > 0) return err('ERR-S5-07', { cycle: list(cycle) });
  // Nhóm 2: lớp và bước; thứ tự xây chứa mọi lớp; độ dài phần tổng quan; phủ 100,0 %.
  const noSteps = own.filter((t) => (t.steps ?? []).length === 0);
  if (noSteps.length > 0) return err('ERR-S5-08', { tasks: list(noSteps.map((t) => t.code)) });
  const layers = [...new Set(own.map((t) => t.layer))].filter((l) => !plan.buildOrder.includes(l));
  if (layers.length > 0) return err('ERR-S5-08', { fields: `buildOrder: ${list(layers)}` });
  const fields = planFieldProblems(plan);
  if (fields.length > 0) return err('ERR-S5-08', { fields: list(fields) });
  const coverage = planCoverage(plan, tasks, model);
  if (coverage.coveragePercent !== 100)
    return err('ERR-S5-08', {
      items: list(coverage.rows.filter((r) => !r.covered).map((r) => r.ref)),
      coveragePercent: coverage.coveragePercent,
    });
  return ok({ coverage });
}

const PLAN_EDIT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['approach', 'buildOrder'],
  properties: (() => {
    const p = WORK_PLAN_SCHEMA.properties;
    return {
      approach: p.approach,
      buildOrder: p.buildOrder,
      milestones: p.milestones,
      risks: p.risks,
      deferred: p.deferred,
    };
  })(),
} as const;
const validatePlanEdit = compileSchema<PlanEdit>(PLAN_EDIT_SCHEMA);

export interface PlanEdit {
  readonly approach: string;
  readonly buildOrder: readonly TaskLayer[];
  readonly milestones?: readonly string[];
  readonly risks?: string;
  readonly deferred?: WorkPlan['deferred'];
}

/** Trường của phần tổng quan sai độ dài hoặc sai dạng (theo lược đồ của `WorkPlan`). */
function planFieldProblems(p: Partial<PlanEdit>): string[] {
  const shape = validatePlanEdit({
    approach: p.approach,
    buildOrder: p.buildOrder,
    ...(p.milestones !== undefined ? { milestones: p.milestones } : {}),
    ...(p.risks !== undefined ? { risks: p.risks } : {}),
    ...(p.deferred !== undefined ? { deferred: p.deferred } : {}),
  });
  if (shape.ok) return [];
  const path = String(shape.error.params['path'] ?? '/');
  return [path.replace(/^\//, '') || 'plan'];
}

/**
 * Phần tổng quan sau khi sửa (`saveWorkPlan`): sai độ dài hoặc mục để lại không phải mục thiết kế là
 * ERR-S5-08 kèm trường hoặc mục.
 */
export function applyPlanEdit(
  plan: WorkPlan,
  input: unknown,
  model: DesignModel,
): Result<WorkPlan> {
  const o = typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {};
  const edit = validatePlanEdit(o);
  if (!edit.ok) {
    const path = String(edit.error.params['path'] ?? '/').replace(/^\//, '');
    return err('ERR-S5-08', {
      fields: path || 'plan',
      reason: String(edit.error.params['reason']),
    });
  }
  const e = edit.value;
  const unknownRefs = (e.deferred ?? []).filter((d) => designKind(model, d.ref) === undefined);
  if (unknownRefs.length > 0)
    return err('ERR-S5-08', { items: list(unknownRefs.map((d) => d.ref)) });
  const rest = Object.fromEntries(
    Object.entries(plan).filter(([k]) => !['milestones', 'risks', 'deferred'].includes(k)),
  ) as Omit<WorkPlan, 'milestones' | 'risks' | 'deferred'>;
  return ok({
    ...rest,
    approach: e.approach,
    buildOrder: e.buildOrder,
    ...(e.milestones !== undefined ? { milestones: e.milestones } : {}),
    ...(e.risks !== undefined ? { risks: e.risks } : {}),
    ...(e.deferred !== undefined && e.deferred.length > 0 ? { deferred: e.deferred } : {}),
  });
}

const TSK_NUMBER = /^TSK-([0-9]{3,})$/;
const numberOf = (code: string) => Number(TSK_NUMBER.exec(code)?.[1] ?? 0);
export const tskCode = (n: number) => `TSK-${String(n).padStart(3, '0')}`;

/** Thuộc tính do hệ thống giữ, không lấy từ đầu vào của `saveTasks`. */
const SYSTEM_FIELDS = [
  'code',
  'batch',
  'status',
  'needsReview',
  'reviewCauses',
  'branch',
  'returnCount',
  'lastReturnReason',
  'mergeCommit',
] as const;

export interface TaskEdits {
  /** TSK của đợt sau khi sửa (cả TSK chuyển `not_applicable`), theo mã. */
  readonly tasks: readonly Task[];
  /** Mã đã cấp cho TSK mới, theo thứ tự trong đầu vào. */
  readonly created: readonly string[];
  /** Số lớn nhất đã cấp (ghi vào bộ đếm `TSK`). */
  readonly lastNumber: number;
}

/**
 * `saveTasks` trên dữ liệu (kế hoạch ở `draft`): `all` là mọi TSK của mọi đợt, `counter` là bộ đếm `TSK`
 * hiện tại. Lỗi dạng của một TSK là SYS-02 kèm `tasks/<chỉ số>/<trường>`; phụ thuộc vào TSK không có
 * hoặc đã `not_applicable` là SYS-02; TSK `not_applicable` không trở lại được (ERR-DOC-01); vòng phụ
 * thuộc là ERR-S5-07.
 */
export function applyTaskEdits(
  plan: Pick<WorkPlan, 'batch'>,
  all: readonly Task[],
  input: unknown,
  counter = 0,
): Result<TaskEdits> {
  if (!Array.isArray(input)) return err('SYS-02', { field: 'tasks' });
  const existing = new Map(all.map((t) => [t.code, t]));
  let next = Math.max(counter, ...all.map((t) => numberOf(t.code)), 0);
  const created: string[] = [];
  const seen = new Set<string>();
  const out: Task[] = [];
  for (const [i, raw] of input.entries()) {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
      return err('SYS-02', { field: `tasks/${i}` });
    const item = raw as Record<string, unknown>;
    const given = typeof item['code'] === 'string' ? item['code'] : '';
    const old = existing.get(given);
    if (old !== undefined && old.batch !== plan.batch)
      return err('SYS-02', { field: `tasks/${i}/code`, reason: `${given} thuộc đợt ${old.batch}` });
    if (old !== undefined && seen.has(old.code))
      return err('SYS-02', { field: `tasks/${i}/code`, reason: `${given} xuất hiện hai lần` });
    const code = old?.code ?? tskCode(++next);
    if (old === undefined) created.push(code);
    seen.add(code);
    const dropped = item['status'] === 'not_applicable';
    if (old?.status === 'not_applicable' && !dropped)
      return err('ERR-DOC-01', { code, from: 'not_applicable', to: old.status });
    const body = Object.fromEntries(
      Object.entries(item).filter(([k]) => !(SYSTEM_FIELDS as readonly string[]).includes(k)),
    );
    const value = {
      ...body,
      code,
      batch: plan.batch,
      status: dropped ? 'not_applicable' : (old?.status ?? 'new'),
      needsReview: old?.needsReview ?? false,
      ...(old?.reviewCauses ? { reviewCauses: old.reviewCauses } : {}),
      ...(old?.branch ? { branch: old.branch } : {}),
      returnCount: old?.returnCount ?? 0,
      ...(old?.lastReturnReason ? { lastReturnReason: old.lastReturnReason } : {}),
      ...(old?.mergeCommit ? { mergeCommit: old.mergeCommit } : {}),
    };
    const t = validateTask(value, taskPath(code));
    if (!t.ok)
      return err('SYS-02', {
        field: `tasks/${i}${String(t.error.params['path'] ?? '')}`.replace(/\/$/, ''),
        reason: String(t.error.params['reason'] ?? ''),
      });
    out.push(t.value);
  }
  // TSK vắng mặt: bị gộp hoặc bỏ.
  for (const t of all)
    if (t.batch === plan.batch && !seen.has(t.code))
      out.push(t.status === 'not_applicable' ? t : { ...t, status: 'not_applicable' });
  const after = new Map(all.map((t) => [t.code, t]));
  for (const t of out) after.set(t.code, t);
  for (const [i, t] of out.entries()) {
    if (!live(t)) continue;
    const bad = (t.dependsOn ?? []).find((d) => {
      const dep = after.get(d);
      return dep === undefined || !live(dep);
    });
    if (bad !== undefined)
      return err('SYS-02', {
        field: `tasks/${i}/dependsOn`,
        reason: `${bad} không có hoặc đã không áp dụng`,
      });
  }
  const { cycle } = topoOrder(out.filter(live));
  if (cycle.length > 0) return err('ERR-S5-07', { cycle: list(cycle) });
  out.sort((a, b) => numberOf(a.code) - numberOf(b.code));
  return ok({ tasks: out, created, lastNumber: next });
}

// ---------------------------------------------------------------------------------------------
// Đọc và ghi

const TECH_LEAD = /trưởng nhóm kỹ thuật|tech(nical)? lead/i;

/** Vai trò ký được duyệt kế hoạch: Trưởng nhóm kỹ thuật của cổng 5, không có thì mọi vai trò ký của cổng 5. */
export function techLeadSignRoles(project: Pick<Project, 'gates'>): string[] {
  const roles = project.gates.find((g) => g.gate === 5)?.signRoles ?? [];
  const leads = roles.filter((r) => TECH_LEAD.test(r));
  return leads.length > 0 ? leads : [...roles];
}

export interface PlanContext {
  readonly head: string;
  readonly data: S5Data;
  readonly model: DesignModel;
  readonly cmps: ReadonlySet<string>;
}

/** Dữ liệu giai đoạn 5, mô hình thiết kế và mã CMP ở đầu nhánh. */
export async function planContext(ctx: Ctx, opened: OpenedProject): Promise<Result<PlanContext>> {
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const data = await readS5Data(opened.repo, head.value);
  if (!data.ok) return data;
  const snap = await buildGateSnapshot(opened.repo, head.value, 5, projectCache(ctx, opened));
  if (!snap.ok) return snap;
  const s = snap.value;
  const model = designModel(
    s.index,
    s.data.get('docs/DDD/_data/entities.yaml'),
    s.data.get('docs/DDD/_data/endpoints.yaml'),
  );
  const cmps = new Set(
    s.index.codes.filter((c) => c.type === 'CMP' && c.status === 'active').map((c) => c.code),
  );
  return ok({ head: head.value, data: data.value, model, cmps });
}

export interface WorkPlanView {
  readonly plan: WorkPlan;
  readonly coverage: readonly CoverageRow[];
  readonly coveragePercent: number;
  readonly progress: readonly ProgressRow[];
  readonly warnings: readonly SizeWarning[];
}

const tasksOf = (data: S5Data) => [...data.tasks.values()];

/** Kế hoạch kèm bảng phủ, tiến độ, cảnh báo cỡ TSK của đợt (`getWorkPlan`). */
export function workPlanView(
  plan: WorkPlan,
  tasks: readonly Task[],
  model: DesignModel,
): WorkPlanView {
  const c = planCoverage(plan, tasks, model);
  return {
    plan,
    coverage: c.rows,
    coveragePercent: c.coveragePercent,
    progress: planProgress(plan, tasks),
    warnings: sizeWarnings(tasks.filter((t) => t.batch === plan.batch)),
  };
}

function planOf(data: S5Data, batch: string): Result<WorkPlan> {
  const plan = data.plans.get(batch);
  return plan ? ok(plan) : err('SYS-03', { planId: batch });
}

/** `listWorkPlans`. Cần quyền đọc. */
export async function listWorkPlans(
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<readonly WorkPlan[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const data = await readS5Data(opened.repo, head.value);
  return data.ok ? ok([...data.value.plans.values()]) : data;
}

/** `getWorkPlan`. Cần quyền đọc. */
export async function getWorkPlan(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  batch: string,
): Promise<Result<WorkPlanView>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const c = await planContext(ctx, opened);
  if (!c.ok) return c;
  const plan = planOf(c.value.data, batch);
  if (!plan.ok) return plan;
  return ok(workPlanView(plan.value, tasksOf(c.value.data), c.value.model));
}

/** `listTasks`: TSK theo mã, lọc theo đợt và trạng thái. Cần quyền đọc. */
export async function listTasks(
  opened: OpenedProject,
  actor: Actor,
  filter: { readonly batch?: string; readonly status?: string } = {},
): Promise<Result<readonly Task[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const data = await readS5Data(opened.repo, head.value);
  if (!data.ok) return data;
  return ok(
    tasksOf(data.value).filter(
      (t) =>
        (filter.batch === undefined || t.batch === filter.batch) &&
        (filter.status === undefined || t.status === filter.status),
    ),
  );
}

async function write(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  files: readonly CommitFile[],
  message: string,
  action: string,
): Promise<Result<string>> {
  const done = await commit(
    opened.repo,
    {
      files,
      message,
      trailers: { 'Sdlc-Action': action },
      author: { name: actor.displayName, email: actor.email },
    },
    ctx.commitOptions,
  );
  return done.ok ? ok(done.value.commit) : done;
}

/** Kế hoạch sửa được trực tiếp: `draft`. `approved`: ERR-S5-10; `revising`: sửa qua bản sửa đổi. */
function editable(plan: WorkPlan): Result<void> {
  if (plan.status === 'draft') return ok();
  return err('ERR-S5-10', {
    batch: plan.batch,
    reason:
      plan.status === 'approved'
        ? 'kế hoạch đã duyệt; mở bản sửa đổi để sửa'
        : 'kế hoạch đang sửa đổi; sửa trong bản sửa đổi',
  });
}

/** `saveWorkPlan` (kế hoạch ở `draft`). Cần quyền `document.edit`. */
export async function saveWorkPlan(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  batch: string,
  input: unknown,
): Promise<Result<WorkPlan>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const c = await planContext(ctx, opened);
  if (!c.ok) return c;
  const plan = planOf(c.value.data, batch);
  if (!plan.ok) return plan;
  const can = editable(plan.value);
  if (!can.ok) return can;
  const next = applyPlanEdit(plan.value, input, c.value.model);
  if (!next.ok) return next;
  const done = await write(
    ctx,
    opened,
    actor,
    [{ path: planPath(batch), content: formatPlan(next.value) }],
    `Sửa kế hoạch ${batch}`,
    's5.plan.save',
  );
  return done.ok ? next : done;
}

/** `saveTasks` (kế hoạch ở `draft`): một commit cho tệp TSK đổi và bộ đếm `TSK`. Cần `document.edit`. */
export async function saveTasks(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  batch: string,
  input: unknown,
): Promise<Result<{ tasks: readonly Task[]; created: readonly string[] }>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const data = await readS5Data(opened.repo, head.value);
  if (!data.ok) return data;
  const plan = planOf(data.value, batch);
  if (!plan.ok) return plan;
  const can = editable(plan.value);
  if (!can.ok) return can;
  const counters = await readCounters(opened.repo, head.value);
  if (!counters.ok) return counters;
  const edits = applyTaskEdits(
    plan.value,
    tasksOf(data.value),
    input,
    counters.value.counters['TSK'] ?? 0,
  );
  if (!edits.ok) return edits;
  const before = data.value.tasks;
  const changed = edits.value.tasks.filter(
    (t) => formatTask(t) !== formatTaskOrUndefined(before.get(t.code)),
  );
  const files: CommitFile[] = changed.map((t) => ({
    path: taskPath(t.code),
    content: formatTask(t),
  }));
  if (edits.value.created.length > 0)
    files.push({
      path: COUNTERS_PATH,
      content: formatCounters({ ...counters.value.counters, TSK: edits.value.lastNumber }),
      ...(counters.value.blobHash ? { baseBlobHash: counters.value.blobHash } : {}),
    });
  if (files.length > 0) {
    const done = await write(
      ctx,
      opened,
      actor,
      files,
      `Sửa TSK của kế hoạch ${batch}`,
      's5.tasks.save',
    );
    if (!done.ok) return done;
  }
  return ok({ tasks: edits.value.tasks, created: edits.value.created });
}

const formatTaskOrUndefined = (t: Task | undefined) => (t ? formatTask(t) : undefined);

/**
 * `approveWorkPlan` (kế hoạch ở `draft`): hai nhóm kiểm tra rồi một commit (người duyệt, `approved`,
 * TSK `new` sang `ready`, `plans/<đợt>.md`). Kế hoạch ở `revising`: duyệt bản sửa đổi (TSK-122).
 */
export async function approveWorkPlan(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  batch: string,
  clock: Pick<Clock, 'now'>,
): Promise<Result<WorkPlan>> {
  const allowed = authorize(actor, 'gate.approve', {
    signRoles: techLeadSignRoles(opened.project.value),
  });
  if (!allowed.ok) return allowed;
  const c = await planContext(ctx, opened);
  if (!c.ok) return c;
  const plan = planOf(c.value.data, batch);
  if (!plan.ok) return plan;
  if (plan.value.status !== 'draft')
    return err('ERR-S5-10', { batch, reason: 'kế hoạch không ở trạng thái Chưa duyệt' });
  const tasks = tasksOf(c.value.data);
  const checked = approvalProblem(plan.value, tasks, c.value.model, c.value.cmps);
  if (!checked.ok) return checked;
  const approved: WorkPlan = {
    ...plan.value,
    status: 'approved',
    approvedBy: actor.displayName,
    approvedAt: clock
      .now()
      .toISOString()
      .replace(/\.\d{3}Z$/, 'Z'),
  };
  const readyTasks = tasks
    .filter((t) => t.batch === batch && t.status === 'new')
    .map((t): Task => ({ ...t, status: 'ready' }));
  const after = tasks.map((t) => readyTasks.find((r) => r.code === t.code) ?? t);
  const files: CommitFile[] = [
    { path: planPath(batch), content: formatPlan(approved) },
    ...readyTasks.map((t) => ({ path: taskPath(t.code), content: formatTask(t) })),
    {
      path: planPath(batch).replace(/\.yaml$/, '.md'),
      content: renderPlan(approved, after, c.value.model),
    },
  ];
  const done = await write(ctx, opened, actor, files, `Duyệt kế hoạch ${batch}`, 's5.plan.approve');
  return done.ok ? ok(approved) : done;
}
