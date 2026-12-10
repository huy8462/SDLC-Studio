/**
 * Hàm thuần của kế hoạch triển khai (mục 5.1 của DDD-05; TSK-121): hai nhóm kiểm tra khi duyệt, sửa
 * phần tổng quan, sửa, gộp, tách, bỏ TSK. Dùng chung cho kế hoạch `draft` (`plan.ts`) và bản sửa đổi
 * (`revision.ts`).
 */
import { compileSchema, err, ok, type Result } from '@sdlc-studio/core/kernel';

import { designKind, planCoverage, type DesignModel } from './coverage.js';
import {
  validateTask,
  WORK_PLAN_SCHEMA,
  type Task,
  type TaskLayer,
  type WorkPlan,
} from './model.js';
import { taskPath } from './store.js';
import { topoOrder } from './topo.js';

export { topoOrder };

/** Bản sao của `o` không có các khóa `keys`. */
export function without<T extends object, K extends keyof T>(o: T, keys: readonly K[]): Omit<T, K> {
  return Object.fromEntries(
    Object.entries(o).filter(([k]) => !(keys as readonly PropertyKey[]).includes(k)),
  ) as Omit<T, K>;
}

export const live = (t: Task) => t.status !== 'not_applicable';
export const list = (xs: readonly string[]) => xs.join(', ');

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
  // TSK sửa tay thiếu lớp (lược đồ đọc cho phép; DEF-P4-007).
  const noLayer = own.filter((t) => (t.layer as string | undefined) === undefined);
  if (noLayer.length > 0)
    return err('ERR-S5-08', { tasks: list(noLayer.map((t) => t.code)), fields: 'layer' });
  const noSteps = own.filter((t) => (t.steps ?? []).length === 0);
  if (noSteps.length > 0) return err('ERR-S5-08', { tasks: list(noSteps.map((t) => t.code)) });
  const layers = [...new Set(own.map((t) => t.layer))].filter((l) => !plan.buildOrder.includes(l));
  if (layers.length > 0) return err('ERR-S5-08', { fields: `buildOrder: ${list(layers)}` });
  const fields = planFieldProblems(plan);
  if (fields.length > 0) return err('ERR-S5-08', { fields: list(fields) });
  const coverage = planCoverage(plan, tasks, model);
  // So số mục, không so phần trăm đã làm tròn (DEF-P4-005).
  if (coverage.covered !== coverage.total)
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
export const numberOf = (code: string) => Number(TSK_NUMBER.exec(code)?.[1] ?? 0);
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
