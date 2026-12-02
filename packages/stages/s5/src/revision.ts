/**
 * Bản sửa đổi kế hoạch (FR-S5-21; BR-S5-08; mục 5.8 của DDD-05; TSK-122).
 *
 * - `openPlanRevision`: kế hoạch `approved`, lý do 10 đến 5.000 ký tự (ERR-S5-10). Một commit: kế hoạch
 *   sang `revising` với một `PlanRevision` chưa duyệt (số bản = `version + 1`), tệp nháp
 *   `plans/<đợt>.revision.yaml` rỗng.
 * - Trong lúc `revising`, `saveWorkPlan` và `saveTasks` chỉ ghi tệp nháp. Quy tắc theo trạng thái TSK
 *   ở tệp: `new`, `ready` sửa mọi thứ, gộp, tách, bỏ; `in_progress`, `awaiting_accept` chỉ sửa `steps`;
 *   `accepted`, `not_applicable` không sửa (ERR-S5-10). TSK mới mang mã tạm trong tệp nháp; mã chính thức
 *   được cấp khi duyệt.
 * - Duyệt bản sửa đổi (`approveWorkPlan` khi `revising`): hai nhóm kiểm tra của mục 5.1 trên nội dung đã
 *   áp tệp nháp, rồi một commit: kế hoạch và TSK thay đổi, mã mới và bộ đếm `TSK`, TSK mới sang `ready`,
 *   TSK bỏ sang `not_applicable`, `version + 1`, `PlanRevision` được duyệt, gỡ dấu cần rà lại của TSK
 *   thay đổi, xóa tệp nháp, sinh lại `plans/<đợt>.md`.
 * - `cancelPlanRevision`: xóa tệp nháp, bỏ `PlanRevision` chưa duyệt, kế hoạch về `approved`; `version`
 *   không đổi.
 */
import { COUNTERS_PATH, formatCounters, readCounters } from '@sdlc-studio/core/docstore';
import { headCommit, type CommitFile } from '@sdlc-studio/core/git';
import { err, ok, type Clock, type Result } from '@sdlc-studio/core/kernel';
import { authorize, type Actor, type OpenedProject } from '@sdlc-studio/core/project';

import type { DesignModel } from './coverage.js';
import type { PlanRevision, RevisionDraft, Task, TaskStatus, WorkPlan } from './model.js';
import {
  applyPlanEdit,
  applyTaskEdits,
  approvalProblem,
  numberOf,
  tskCode,
  without,
} from './plan-edit.js';
import { isoSeconds, planOf, tasksOf, writeS5, type Ctx, type PlanContext } from './plan-io.js';
import { renderPlan } from './render.js';
import {
  formatPlan,
  formatRevision,
  formatTask,
  planPath,
  readS5Data,
  revisionPath,
  taskPath,
  type S5Data,
} from './store.js';

export const REVISION_REASON = { min: 10, max: 5000 } as const;

const fail = (batch: string, reason: string) => err('ERR-S5-10', { batch, reason });

// ---------------------------------------------------------------------------------------------
// Hàm thuần

/** Bản sửa đổi chưa duyệt của kế hoạch. */
export const openRevisionOf = (plan: WorkPlan): PlanRevision | undefined =>
  (plan.revisions ?? []).find((r) => r.approvedAt === undefined);

/** Mở bản sửa đổi trên dữ liệu: kế hoạch `revising` và tệp nháp rỗng. */
export function openRevision(
  plan: WorkPlan,
  reason: unknown,
  by: string,
  at: string,
): Result<{ plan: WorkPlan; draft: RevisionDraft }> {
  if (plan.status !== 'approved')
    return fail(
      plan.batch,
      plan.status === 'revising'
        ? 'kế hoạch đã có bản sửa đổi chưa duyệt'
        : 'kế hoạch chưa duyệt lần nào',
    );
  const text = typeof reason === 'string' ? reason.trim() : '';
  if (text.length < REVISION_REASON.min || text.length > REVISION_REASON.max)
    return fail(plan.batch, 'lý do sửa đổi dài 10 đến 5.000 ký tự');
  const number = plan.version + 1;
  const revision: PlanRevision = {
    number,
    reason: text,
    openedBy: by,
    openedAt: at,
    changedTasks: [],
  };
  return ok({
    plan: { ...plan, status: 'revising', revisions: [...(plan.revisions ?? []), revision] },
    draft: { batch: plan.batch, number, tasks: [], removed: [] },
  });
}

/** Tệp nháp của kế hoạch `revising`; chưa có tệp thì bản nháp rỗng. */
export function draftOf(plan: WorkPlan, data: Pick<S5Data, 'revisions'>): RevisionDraft {
  return (
    data.revisions.get(plan.batch) ?? {
      batch: plan.batch,
      number: openRevisionOf(plan)?.number ?? plan.version + 1,
      tasks: [],
      removed: [],
    }
  );
}

const OVERVIEW = ['approach', 'buildOrder', 'milestones', 'risks', 'deferred'] as const;

/** Kế hoạch sau khi áp phần tổng quan của tệp nháp (nếu có). */
export function revisedPlan(plan: WorkPlan, draft: RevisionDraft): WorkPlan {
  if (draft.plan === undefined) return plan;
  return {
    ...without(plan, OVERVIEW),
    approach: plan.approach,
    buildOrder: plan.buildOrder,
    ...draft.plan,
  };
}

/** Mọi TSK sau khi áp TSK thêm, sửa của tệp nháp (chưa áp TSK bỏ). */
function withDraftTasks(all: readonly Task[], draft: RevisionDraft): Task[] {
  const byCode = new Map(all.map((t) => [t.code, t]));
  for (const t of draft.tasks) byCode.set(t.code, t);
  return [...byCode.values()];
}

/** Mọi TSK như sau khi duyệt bản sửa đổi (TSK mới còn mang mã tạm), để xem và kiểm tra. */
export function draftTasks(all: readonly Task[], draft: RevisionDraft): Task[] {
  const removed = new Set(draft.removed);
  return withDraftTasks(all, draft).map((t) =>
    removed.has(t.code) ? { ...t, status: 'not_applicable' } : t,
  );
}

/** TSK thêm, sửa, bỏ trong tệp nháp (`changedTasks` khi duyệt), theo mã. */
export const pendingTasks = (draft: RevisionDraft): string[] =>
  [...new Set([...draft.tasks.map((t) => t.code), ...draft.removed])].sort(
    (a, b) => numberOf(a) - numberOf(b),
  );

/**
 * TSK mới chỉ có trong bản sửa đổi chưa duyệt (chưa có tệp TSK trên nhánh chính); không có thì
 * `undefined` (DEF-P4-010). Hàm thuần.
 */
export function draftOnlyTask(
  data: Pick<S5Data, 'tasks' | 'revisions'>,
  code: string,
): { task: Task; draft: RevisionDraft } | undefined {
  if (data.tasks.has(code)) return undefined;
  for (const draft of data.revisions.values()) {
    const task = draft.tasks.find((t) => t.code === code);
    if (task !== undefined) return { task, draft };
  }
  return undefined;
}

const STEPS_ONLY: readonly TaskStatus[] = ['in_progress', 'awaiting_accept'];
const FROZEN: readonly TaskStatus[] = ['accepted', 'not_applicable'];

/** Quy tắc theo trạng thái ở tệp (bảng của mục 5.8). `next` là bản sửa, `undefined` khi bỏ. */
function revisionRule(batch: string, file: Task, next: Task | undefined): Result<void> {
  if (FROZEN.includes(file.status))
    return fail(batch, `${file.code} ở trạng thái ${file.status} không sửa được`);
  if (STEPS_ONLY.includes(file.status)) {
    if (next === undefined) return fail(batch, `${file.code} đang làm, không bỏ được`);
    if (formatTask({ ...next, steps: [] }) !== formatTask({ ...file, steps: [] }))
      return fail(batch, `${file.code} đang làm, chỉ sửa được bước thực hiện`);
  }
  return ok();
}

/**
 * `saveTasks` khi kế hoạch `revising`: `input` là danh sách đầy đủ TSK của đợt như `applyTaskEdits`.
 * Trả tệp nháp mới: TSK khác tệp (cả TSK mới, mang mã tạm) và mã TSK bỏ.
 */
export function reviseTasks(
  plan: Pick<WorkPlan, 'batch'>,
  all: readonly Task[],
  draft: RevisionDraft,
  input: unknown,
  counter = 0,
): Result<RevisionDraft> {
  const edits = applyTaskEdits(plan, withDraftTasks(all, draft), input, counter);
  if (!edits.ok) return edits;
  const files = new Map(all.map((t) => [t.code, t]));
  const tasks: Task[] = [];
  const removed: string[] = [];
  for (const t of edits.value.tasks) {
    const file = files.get(t.code);
    if (file === undefined) {
      if (t.status !== 'not_applicable') tasks.push(t);
      continue;
    }
    if (formatTask(t) === formatTask(file)) continue;
    const dropped = t.status === 'not_applicable' && file.status !== 'not_applicable';
    const rule = revisionRule(plan.batch, file, dropped ? undefined : t);
    if (!rule.ok) return rule;
    if (dropped) removed.push(t.code);
    else tasks.push(t);
  }
  return ok({ ...draft, tasks, removed });
}

/** `saveWorkPlan` khi kế hoạch `revising`: phần tổng quan mới vào tệp nháp. */
export function revisePlan(
  plan: WorkPlan,
  draft: RevisionDraft,
  input: unknown,
  model: DesignModel,
): Result<RevisionDraft> {
  const next = applyPlanEdit(revisedPlan(plan, draft), input, model);
  if (!next.ok) return next;
  const p = next.value;
  return ok({
    ...draft,
    plan: {
      approach: p.approach,
      buildOrder: p.buildOrder,
      ...(p.milestones !== undefined ? { milestones: p.milestones } : {}),
      ...(p.risks !== undefined ? { risks: p.risks } : {}),
      ...(p.deferred !== undefined ? { deferred: p.deferred } : {}),
    },
  });
}

export interface AppliedRevision {
  readonly plan: WorkPlan;
  /** TSK cần ghi (thêm, sửa, bỏ) với mã chính thức. */
  readonly changed: readonly Task[];
  /** Mọi TSK sau khi duyệt. */
  readonly all: readonly Task[];
  /** Mã tạm sang mã chính thức của TSK mới. */
  readonly created: ReadonlyMap<string, string>;
  readonly lastNumber: number;
}

/**
 * Áp tệp nháp khi duyệt: cấp mã chính thức cho TSK mới (lớn hơn bộ đếm và mọi mã ở tệp), đổi mã tạm
 * trong `dependsOn`, giữ trạng thái và thuộc tính hệ thống theo tệp, gỡ dấu cần rà lại. TSK ở tệp đã
 * đổi trạng thái sau khi sửa nháp mà không còn được sửa: ERR-S5-10.
 */
export function applyRevision(
  plan: WorkPlan,
  all: readonly Task[],
  draft: RevisionDraft,
  counter: number,
  by: string,
  at: string,
): Result<AppliedRevision> {
  const open = openRevisionOf(plan);
  if (plan.status !== 'revising' || open === undefined)
    return fail(plan.batch, 'kế hoạch không có bản sửa đổi chưa duyệt');
  const files = new Map(all.map((t) => [t.code, t]));
  let next = Math.max(counter, ...all.map((t) => numberOf(t.code)), 0);
  const created = new Map<string, string>();
  for (const t of [...draft.tasks].sort((a, b) => numberOf(a.code) - numberOf(b.code)))
    if (!files.has(t.code)) created.set(t.code, tskCode(++next));
  const rename = (c: string) => created.get(c) ?? c;
  const changed: Task[] = [];
  const clean = (t: Task): Task => ({ ...without(t, ['reviewCauses']), needsReview: false });
  for (const t of draft.tasks) {
    const file = files.get(t.code);
    if (file !== undefined) {
      const rule = revisionRule(plan.batch, file, t);
      if (!rule.ok) return rule;
    }
    const content = without(t, ['branch', 'lastReturnReason', 'mergeCommit']);
    changed.push(
      clean({
        ...content,
        code: rename(t.code),
        ...(t.dependsOn ? { dependsOn: t.dependsOn.map(rename) } : {}),
        status: file?.status ?? 'ready',
        returnCount: file?.returnCount ?? 0,
        ...(file?.branch ? { branch: file.branch } : {}),
        ...(file?.lastReturnReason ? { lastReturnReason: file.lastReturnReason } : {}),
        ...(file?.mergeCommit ? { mergeCommit: file.mergeCommit } : {}),
      }),
    );
  }
  for (const code of draft.removed) {
    const file = files.get(code);
    if (file === undefined) continue;
    const rule = revisionRule(plan.batch, file, undefined);
    if (!rule.ok) return rule;
    changed.push(clean({ ...file, status: 'not_applicable' }));
  }
  changed.sort((a, b) => numberOf(a.code) - numberOf(b.code));
  const after = new Map(all.map((t) => [t.code, t]));
  for (const t of changed) after.set(t.code, t);
  const approved: WorkPlan = {
    ...revisedPlan(plan, draft),
    status: 'approved',
    version: open.number,
    revisions: (plan.revisions ?? []).map((r) =>
      r === open
        ? { ...r, approvedBy: by, approvedAt: at, changedTasks: changed.map((t) => t.code) }
        : r,
    ),
  };
  return ok({ plan: approved, changed, all: [...after.values()], created, lastNumber: next });
}

/** Hủy trên dữ liệu: bỏ `PlanRevision` chưa duyệt, kế hoạch về `approved`. */
export function cancelRevision(plan: WorkPlan): Result<WorkPlan> {
  const open = openRevisionOf(plan);
  if (plan.status !== 'revising' || open === undefined)
    return fail(plan.batch, 'kế hoạch không có bản sửa đổi chưa duyệt');
  const revisions = (plan.revisions ?? []).filter((r) => r !== open);
  return ok({
    ...without(plan, ['revisions']),
    status: 'approved',
    ...(revisions.length > 0 ? { revisions } : {}),
  });
}

// ---------------------------------------------------------------------------------------------
// Đọc và ghi

async function dataAtHead(opened: OpenedProject): Promise<Result<S5Data>> {
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  return readS5Data(opened.repo, head.value);
}

/** `openPlanRevision`. Cần quyền `document.edit`. */
export async function openPlanRevision(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  batch: string,
  reason: unknown,
  clock: Pick<Clock, 'now'>,
): Promise<Result<WorkPlan>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const data = await dataAtHead(opened);
  if (!data.ok) return data;
  const plan = planOf(data.value, batch);
  if (!plan.ok) return plan;
  const r = openRevision(plan.value, reason, actor.displayName, isoSeconds(clock.now()));
  if (!r.ok) return r;
  const done = await writeS5(ctx, opened, actor, {
    files: [
      { path: planPath(batch), content: formatPlan(r.value.plan) },
      { path: revisionPath(batch), content: formatRevision(r.value.draft) },
    ],
    message: `Mở bản sửa đổi ${r.value.draft.number} của kế hoạch ${batch}`,
    action: 's5.plan.revision.open',
  });
  return done.ok ? ok(r.value.plan) : done;
}

/** `cancelPlanRevision`. Cần quyền `document.edit`. */
export async function cancelPlanRevision(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  batch: string,
): Promise<Result<WorkPlan>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const data = await dataAtHead(opened);
  if (!data.ok) return data;
  const plan = planOf(data.value, batch);
  if (!plan.ok) return plan;
  const r = cancelRevision(plan.value);
  if (!r.ok) return r;
  const done = await writeS5(ctx, opened, actor, {
    files: [{ path: planPath(batch), content: formatPlan(r.value) }],
    deletes: data.value.revisions.has(batch) ? [revisionPath(batch)] : [],
    message: `Hủy bản sửa đổi của kế hoạch ${batch}`,
    action: 's5.plan.revision.cancel',
  });
  return done.ok ? r : done;
}

async function writeDraft(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  draft: RevisionDraft,
  message: string,
): Promise<Result<string>> {
  return writeS5(ctx, opened, actor, {
    files: [{ path: revisionPath(draft.batch), content: formatRevision(draft) }],
    message,
    action: 's5.plan.revision.save',
  });
}

/** `saveWorkPlan` khi `revising` (người gọi đã kiểm quyền): chỉ ghi tệp nháp. */
export async function saveRevisionPlan(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  c: PlanContext,
  plan: WorkPlan,
  input: unknown,
): Promise<Result<WorkPlan>> {
  const draft = revisePlan(plan, draftOf(plan, c.data), input, c.model);
  if (!draft.ok) return draft;
  const done = await writeDraft(
    ctx,
    opened,
    actor,
    draft.value,
    `Sửa phần tổng quan trong bản sửa đổi của kế hoạch ${plan.batch}`,
  );
  return done.ok ? ok(revisedPlan(plan, draft.value)) : done;
}

/** `saveTasks` khi `revising` (người gọi đã kiểm quyền): chỉ ghi tệp nháp; `created` là mã tạm. */
export async function saveRevisionTasks(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  data: S5Data,
  plan: WorkPlan,
  input: unknown,
  counter: number,
): Promise<Result<{ tasks: readonly Task[]; created: readonly string[] }>> {
  const all = tasksOf(data);
  const before = draftOf(plan, data);
  const draft = reviseTasks(plan, all, before, input, counter);
  if (!draft.ok) return draft;
  const done = await writeDraft(
    ctx,
    opened,
    actor,
    draft.value,
    `Sửa TSK trong bản sửa đổi của kế hoạch ${plan.batch}`,
  );
  if (!done.ok) return done;
  const had = new Set([...data.tasks.keys(), ...before.tasks.map((t) => t.code)]);
  return ok({
    tasks: draftTasks(all, draft.value)
      .filter((t) => t.batch === plan.batch)
      .sort((a, b) => numberOf(a.code) - numberOf(b.code)),
    created: draft.value.tasks.map((t) => t.code).filter((code) => !had.has(code)),
  });
}

/** Duyệt bản sửa đổi (người gọi `approveWorkPlan` đã kiểm quyền duyệt). */
export async function approveRevision(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  c: PlanContext,
  plan: WorkPlan,
  clock: Pick<Clock, 'now'>,
): Promise<Result<WorkPlan>> {
  const counters = await readCounters(opened.repo, c.head);
  if (!counters.ok) return counters;
  const draft = draftOf(plan, c.data);
  const applied = applyRevision(
    plan,
    tasksOf(c.data),
    draft,
    counters.value.counters['TSK'] ?? 0,
    actor.displayName,
    isoSeconds(clock.now()),
  );
  if (!applied.ok) return applied;
  const a = applied.value;
  const checked = approvalProblem(a.plan, a.all, c.model, c.cmps);
  if (!checked.ok) return checked;
  const files: CommitFile[] = [
    { path: planPath(plan.batch), content: formatPlan(a.plan) },
    ...a.changed.map((t) => ({ path: taskPath(t.code), content: formatTask(t) })),
    {
      path: planPath(plan.batch).replace(/\.yaml$/, '.md'),
      content: renderPlan(a.plan, a.all, c.model),
    },
  ];
  if (a.created.size > 0)
    files.push({
      path: COUNTERS_PATH,
      content: formatCounters({ ...counters.value.counters, TSK: a.lastNumber }),
      ...(counters.value.blobHash ? { baseBlobHash: counters.value.blobHash } : {}),
    });
  const done = await writeS5(ctx, opened, actor, {
    files,
    deletes: c.data.revisions.has(plan.batch) ? [revisionPath(plan.batch)] : [],
    message: `Duyệt bản sửa đổi ${a.plan.version} của kế hoạch ${plan.batch}`,
    action: 's5.plan.approve',
  });
  return done.ok ? ok(a.plan) : done;
}
