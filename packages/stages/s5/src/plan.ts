/**
 * Kế hoạch triển khai chi tiết (FR-S5-01, FR-S5-02, FR-S5-17 đến FR-S5-21; BR-S5-02, BR-S5-08,
 * BR-S5-22, BR-S5-25; mục 5.1 và 5.8 của DDD-05; TSK-121, TSK-122): sửa phần tổng quan (`saveWorkPlan`),
 * sửa, gộp, tách, bỏ TSK (`saveTasks`), duyệt (`approveWorkPlan`), đọc kế hoạch kèm bảng phủ, tiến độ,
 * cảnh báo.
 *
 * - Kế hoạch `draft`: sửa ghi thẳng vào tệp kế hoạch và tệp TSK. `revising`: sửa đi vào tệp nháp của bản
 *   sửa đổi (`revision.ts`). `approved`: ERR-S5-10.
 * - `saveTasks` nhận danh sách TSK mới của đợt: TSK có mã đang có được sửa; TSK không có mã (hoặc mã chưa
 *   có) là TSK mới, được cấp mã kế tiếp (không tái sử dụng: lớn hơn mọi mã đã có và bộ đếm `TSK` của
 *   `.sdlc/counters.yaml`, ghi bộ đếm trong cùng commit); TSK vắng mặt hoặc mang `status: not_applicable`
 *   chuyển `not_applicable` (bị gộp hoặc bỏ). Gộp: giao diện gửi TSK nhận gộp với hợp các mã và bước nối
 *   tiếp, TSK bị gộp vắng mặt. Phụ thuộc tạo vòng: ERR-S5-07.
 * - Duyệt (mục 5.1): nhóm 1 (ERR-S5-07) rồi nhóm 2 (ERR-S5-08); đạt thì một commit: người duyệt,
 *   `approved`, TSK `new` sang `ready`, sinh lại `plans/<đợt>.md`. Kế hoạch `revising`: duyệt bản sửa đổi.
 *
 * Quyền (mục 5.7): sửa cần `document.edit`; duyệt cần người ký giữ vai trò ký Trưởng nhóm kỹ thuật của
 * cổng 5 (không vai trò nào mang tên đó thì mọi vai trò ký của cổng 5).
 */
import { COUNTERS_PATH, formatCounters, readCounters } from '@sdlc-studio/core/docstore';
import { headCommit, type CommitFile } from '@sdlc-studio/core/git';
import { err, ok, type Clock, type Result } from '@sdlc-studio/core/kernel';
import { authorize, type Actor, type OpenedProject } from '@sdlc-studio/core/project';

import {
  planCoverage,
  sizeWarnings,
  type CoverageRow,
  type DesignModel,
  type SizeWarning,
} from './coverage.js';
import type { Task, WorkPlan } from './model.js';
import { applyPlanEdit, applyTaskEdits, approvalProblem, numberOf } from './plan-edit.js';
import {
  isoSeconds,
  planContext,
  planOf,
  tasksOf,
  techLeadSignRoles,
  writeS5,
  type Ctx,
} from './plan-io.js';
import { planProgress, type ProgressRow } from './progress.js';
import { renderPlan } from './render.js';
import {
  approveRevision,
  draftOf,
  draftTasks,
  openRevisionOf,
  pendingTasks,
  revisedPlan,
  saveRevisionPlan,
  saveRevisionTasks,
} from './revision.js';
import { formatPlan, formatTask, planPath, readS5Data, taskPath } from './store.js';

export * from './plan-edit.js';
export {
  developerSignRoles,
  planContext,
  techLeadSignRoles,
  type Ctx,
  type PlanContext,
} from './plan-io.js';

export interface WorkPlanView {
  /** Kế hoạch; khi `revising` là nội dung đã áp tệp nháp của bản sửa đổi. */
  readonly plan: WorkPlan;
  /** TSK của đợt theo mã (cả TSK Không áp dụng); khi `revising` là TSK đã áp tệp nháp. */
  readonly tasks: readonly Task[];
  readonly coverage: readonly CoverageRow[];
  readonly coveragePercent: number;
  readonly progress: readonly ProgressRow[];
  readonly warnings: readonly SizeWarning[];
  /** Bản sửa đổi chưa duyệt: số bản, lý do, TSK thêm, sửa, bỏ trong tệp nháp. */
  readonly revision?: {
    readonly number: number;
    readonly reason: string;
    readonly changedTasks: readonly string[];
  };
}

/** Kế hoạch kèm bảng phủ, tiến độ, cảnh báo cỡ TSK của đợt (`getWorkPlan`). */
export function workPlanView(
  plan: WorkPlan,
  tasks: readonly Task[],
  model: DesignModel,
): WorkPlanView {
  const c = planCoverage(plan, tasks, model);
  return {
    plan,
    tasks: tasks
      .filter((t) => t.batch === plan.batch)
      .sort((a, b) => numberOf(a.code) - numberOf(b.code)),
    coverage: c.rows,
    coveragePercent: c.coveragePercent,
    progress: planProgress(plan, tasks),
    warnings: sizeWarnings(tasks.filter((t) => t.batch === plan.batch)),
  };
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

/** `getWorkPlan`. Cần quyền đọc. Kế hoạch `revising`: nội dung đã áp tệp nháp. */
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
  const open = plan.value.status === 'revising' ? openRevisionOf(plan.value) : undefined;
  if (open === undefined) return ok(workPlanView(plan.value, tasksOf(c.value.data), c.value.model));
  const draft = draftOf(plan.value, c.value.data);
  return ok({
    ...workPlanView(
      revisedPlan(plan.value, draft),
      draftTasks(tasksOf(c.value.data), draft),
      c.value.model,
    ),
    revision: { number: open.number, reason: open.reason, changedTasks: pendingTasks(draft) },
  });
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

/** Kế hoạch đã duyệt và không có bản sửa đổi mở: không sửa được (ERR-S5-10). */
function notApproved(plan: WorkPlan): Result<void> {
  if (plan.status !== 'approved') return ok();
  return err('ERR-S5-10', {
    batch: plan.batch,
    reason: 'kế hoạch đã duyệt; mở bản sửa đổi để sửa',
  });
}

/** `saveWorkPlan`: `draft` ghi tệp kế hoạch, `revising` ghi tệp nháp. Cần quyền `document.edit`. */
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
  const can = notApproved(plan.value);
  if (!can.ok) return can;
  if (plan.value.status === 'revising')
    return saveRevisionPlan(ctx, opened, actor, c.value, plan.value, input);
  const next = applyPlanEdit(plan.value, input, c.value.model);
  if (!next.ok) return next;
  const done = await writeS5(ctx, opened, actor, {
    files: [{ path: planPath(batch), content: formatPlan(next.value) }],
    message: `Sửa kế hoạch ${batch}`,
    action: 's5.plan.save',
  });
  return done.ok ? next : done;
}

/**
 * `saveTasks`: `draft` ghi tệp TSK đổi và bộ đếm `TSK` trong một commit; `revising` ghi tệp nháp. Cần
 * `document.edit`.
 */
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
  const can = notApproved(plan.value);
  if (!can.ok) return can;
  const counters = await readCounters(opened.repo, head.value);
  if (!counters.ok) return counters;
  const counter = counters.value.counters['TSK'] ?? 0;
  if (plan.value.status === 'revising')
    return saveRevisionTasks(ctx, opened, actor, data.value, plan.value, input, counter);
  const edits = applyTaskEdits(plan.value, tasksOf(data.value), input, counter);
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
    const done = await writeS5(ctx, opened, actor, {
      files,
      message: `Sửa TSK của kế hoạch ${batch}`,
      action: 's5.tasks.save',
    });
    if (!done.ok) return done;
  }
  return ok({ tasks: edits.value.tasks, created: edits.value.created });
}

const formatTaskOrUndefined = (t: Task | undefined) => (t ? formatTask(t) : undefined);

/**
 * `approveWorkPlan`. Kế hoạch `draft`: hai nhóm kiểm tra rồi một commit (người duyệt, `approved`, TSK
 * `new` sang `ready`, `plans/<đợt>.md`). `revising`: duyệt bản sửa đổi (`revision.ts`). `approved`:
 * ERR-S5-10.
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
  if (plan.value.status === 'revising')
    return approveRevision(ctx, opened, actor, c.value, plan.value, clock);
  if (plan.value.status !== 'draft')
    return err('ERR-S5-10', { batch, reason: 'kế hoạch đã duyệt, không có bản sửa đổi mở' });
  const tasks = tasksOf(c.value.data);
  const checked = approvalProblem(plan.value, tasks, c.value.model, c.value.cmps);
  if (!checked.ok) return checked;
  const approved: WorkPlan = {
    ...plan.value,
    status: 'approved',
    approvedBy: actor.displayName,
    approvedAt: isoSeconds(clock.now()),
  };
  const readyTasks = tasks
    .filter((t) => t.batch === batch && t.status === 'new')
    .map((t): Task => ({ ...t, status: 'ready' }))
    .sort((a, b) => numberOf(a.code) - numberOf(b.code));
  const after = tasks.map((t) => readyTasks.find((r) => r.code === t.code) ?? t);
  const files: CommitFile[] = [
    { path: planPath(batch), content: formatPlan(approved) },
    ...readyTasks.map((t) => ({ path: taskPath(t.code), content: formatTask(t) })),
    {
      path: planPath(batch).replace(/\.yaml$/, '.md'),
      content: renderPlan(approved, after, c.value.model),
    },
  ];
  const done = await writeS5(ctx, opened, actor, {
    files,
    message: `Duyệt kế hoạch ${batch}`,
    action: 's5.plan.approve',
  });
  return done.ok ? ok(approved) : done;
}
