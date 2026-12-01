/**
 * Dấu cần rà lại của TSK (FR-S5-22; BR-S5-08; mục 5.8 của DDD-05; TSK-122). Dấu được gắn ở hai thời
 * điểm:
 *
 * 1. CR được duyệt (sự kiện `cr.approved` của CMP-10): TSK chưa `accepted`, chưa `not_applicable` có
 *    `frCodes`, `defCodes`, mã BR liên kết với các FR đó (hai chiều trong chỉ mục) hoặc trong `brCodes`
 *    của bước, hay mã trong `designRefs` trùng với một mã trong danh sách tác động (mã bị thay đổi và mã
 *    của các dòng tác động còn hiệu lực) thì mang dấu, nguyên nhân `<mã CR>: <mã>`.
 * 2. `checkDesignDrift(đợt)`: so dấu vân tay của mỗi mã trong `frCodes` và mỗi phần tử của `designRefs`
 *    giữa `baselineCommit` của kế hoạch và đầu nhánh: mã của tài liệu theo mã băm mục khai báo (CMP-03),
 *    thực thể và điểm cuối theo khối của chúng trong `entities.yaml`, `endpoints.yaml` (nguồn của
 *    `openapi.yaml`). Khác nhau thì mang dấu, nguyên nhân `<mục>: đổi sau commit cơ sở`. Khi có dấu mới,
 *    cùng commit ghi `baselineCommit` bằng commit vừa đối chiếu; không có dấu mới thì không commit (lần
 *    đối chiếu sau vẫn so từ cơ sở cũ nên không bỏ sót).
 *
 * `confirmTaskReview` gỡ dấu, ghi `Sdlc-Task` và một dòng lưu vết `task_review` trong cùng commit.
 */
import { audit } from '@sdlc-studio/core/audit';
import {
  effectiveImpact,
  type CrApprovedEvent,
  type CrEvents,
  type CrRecord,
} from '@sdlc-studio/core/change';
import { buildGateSnapshot, type GateSnapshot } from '@sdlc-studio/core/gate';
import { headCommit } from '@sdlc-studio/core/git';
import { err, ok, type Clock, type Result } from '@sdlc-studio/core/kernel';
import { authorize, projectCache, type Actor, type OpenedProject } from '@sdlc-studio/core/project';
import type { Link } from '@sdlc-studio/core/trace';

import { listOf } from './coverage.js';
import type { Task } from './model.js';
import { numberOf, without } from './plan-edit.js';
import { developerSignRoles, planOf, tasksOf, writeS5, type Ctx } from './plan-io.js';
import { formatPlan, formatTask, planPath, readS5Data, taskPath } from './store.js';

// ---------------------------------------------------------------------------------------------
// Hàm thuần

/** TSK còn phải rà: chưa Đã nhận, chưa Không áp dụng. */
export const reviewable = (t: Task): boolean =>
  t.status !== 'accepted' && t.status !== 'not_applicable';

/** Dấu vân tay của một mục thiết kế ở một commit; `undefined` khi không có mục đó. */
export type Fingerprint = (ref: string) => string | undefined;

/**
 * Dấu vân tay từ ảnh chụp của cổng: mã khai báo trong tài liệu (bản ngôn ngữ gốc) theo mã băm của mục
 * khai báo; thực thể theo khối trong `entities.yaml`; điểm cuối theo khối trong `endpoints.yaml`.
 */
export function designFingerprint(
  snap: Pick<GateSnapshot, 'index' | 'files' | 'data'>,
): Fingerprint {
  const src = snap.index.sourceLanguage;
  const declared = new Map<string, { docId: string; sectionId: string }>();
  for (const c of snap.index.codes)
    if (c.language === src || !declared.has(c.code)) declared.set(c.code, c);
  const sections = new Map<string, string>();
  for (const f of snap.files) {
    if (f.meta.language !== src) continue;
    for (const s of f.parsed.sections) sections.set(`${f.meta.id}\0${s.id}`, s.hash);
  }
  const blocks = new Map<string, string>();
  const add = (data: unknown, key: string, name: string) => {
    for (const e of listOf(data, key))
      if (
        typeof e === 'object' &&
        e !== null &&
        typeof (e as Record<string, unknown>)[name] === 'string'
      )
        blocks.set(String((e as Record<string, unknown>)[name]), `${key}:${JSON.stringify(e)}`);
  };
  add(snap.data.get('docs/DDD/_data/entities.yaml'), 'entities', 'name');
  add(snap.data.get('docs/DDD/_data/endpoints.yaml'), 'endpoints', 'operation');
  return (ref) => {
    const d = declared.get(ref);
    if (d !== undefined)
      return `${d.docId}#${d.sectionId}:${sections.get(`${d.docId}\0${d.sectionId}`) ?? ''}`;
    return blocks.get(ref);
  };
}

/** Nguyên nhân mới theo mã TSK. */
export type Causes = ReadonlyMap<string, readonly string[]>;

/** Mục 5.8 điểm 2: mục trong `frCodes`, `designRefs` có dấu vân tay khác giữa hai commit. */
export function driftCauses(
  tasks: readonly Task[],
  before: Fingerprint,
  after: Fingerprint,
): Causes {
  const out = new Map<string, string[]>();
  for (const t of tasks.filter(reviewable)) {
    const causes = [...new Set([...(t.frCodes ?? []), ...(t.designRefs ?? [])])]
      .filter((ref) => before(ref) !== after(ref))
      .map((ref) => `${ref}: đổi sau commit cơ sở`);
    if (causes.length > 0) out.set(t.code, causes);
  }
  return out;
}

/** Danh sách tác động của CR: mã bị thay đổi và mã của các dòng tác động còn hiệu lực. */
export function crImpactCodes(cr: Pick<CrRecord, 'changedCodes' | 'impact'>): Set<string> {
  return new Set([
    ...cr.changedCodes,
    ...effectiveImpact(cr.impact).flatMap((l) => (l.code === undefined ? [] : [l.code])),
  ]);
}

/** Mục 5.8 điểm 1: TSK có mã trùng danh sách tác động của CR. `links`: liên kết của chỉ mục. */
export function crCauses(
  tasks: readonly Task[],
  cr: Pick<CrRecord, 'code' | 'changedCodes' | 'impact'>,
  links: readonly Pick<Link, 'from' | 'to'>[],
): Causes {
  const impact = crImpactCodes(cr);
  const brOf = new Map<string, Set<string>>();
  const relate = (fr: string, br: string) => {
    if (!fr.startsWith('FR-') || !br.startsWith('BR-')) return;
    const set = brOf.get(fr) ?? new Set<string>();
    set.add(br);
    brOf.set(fr, set);
  };
  for (const l of links) {
    relate(l.from, l.to);
    relate(l.to, l.from);
  }
  const out = new Map<string, string[]>();
  for (const t of tasks.filter(reviewable)) {
    const frs = t.frCodes ?? [];
    const codes = new Set([
      ...frs,
      ...(t.defCodes ?? []),
      ...frs.flatMap((f) => [...(brOf.get(f) ?? [])]),
      ...(t.steps ?? []).flatMap((s) => s.brCodes ?? []),
      ...(t.designRefs ?? []),
    ]);
    const causes = [...codes].filter((c) => impact.has(c)).map((c) => `${cr.code}: ${c}`);
    if (causes.length > 0) out.set(t.code, causes);
  }
  return out;
}

/** Gắn dấu: TSK có nguyên nhân mới (chưa có trong `reviewCauses`) được trả lại, theo mã. */
export function markTasks(tasks: readonly Task[], causes: Causes): Task[] {
  const out: Task[] = [];
  for (const t of tasks) {
    const add = (causes.get(t.code) ?? []).filter((c) => !(t.reviewCauses ?? []).includes(c));
    if (add.length === 0) continue;
    out.push({ ...t, needsReview: true, reviewCauses: [...(t.reviewCauses ?? []), ...add] });
  }
  return out.sort((a, b) => numberOf(a.code) - numberOf(b.code));
}

// ---------------------------------------------------------------------------------------------
// Đọc và ghi

export interface DriftResult {
  /** TSK vừa mang dấu (hoặc thêm nguyên nhân). */
  readonly marked: readonly string[];
  /** `baselineCommit` sau lần đối chiếu. */
  readonly baselineCommit: string;
}

/**
 * `checkDesignDrift` của một đợt. Cần quyền đọc (chạy khi mở SCR-53 và khi giao TSK). Kế hoạch `draft`
 * chưa đối chiếu. `baselineCommit` không còn trong repo thì không gắn dấu.
 */
export async function checkDesignDrift(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  batch: string,
): Promise<Result<DriftResult>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const data = await readS5Data(opened.repo, head.value);
  if (!data.ok) return data;
  const plan = planOf(data.value, batch);
  if (!plan.ok) return plan;
  const base = plan.value.baselineCommit;
  const none = ok({ marked: [], baselineCommit: base });
  if (plan.value.status === 'draft' || head.value.startsWith(base)) return none;
  const cache = projectCache(ctx, opened);
  const before = await buildGateSnapshot(opened.repo, base, 5, cache);
  if (!before.ok) return none;
  const after = await buildGateSnapshot(opened.repo, head.value, 5, cache);
  if (!after.ok) return after;
  const own = tasksOf(data.value).filter((t) => t.batch === batch);
  const marked = markTasks(
    own,
    driftCauses(own, designFingerprint(before.value), designFingerprint(after.value)),
  );
  if (marked.length === 0) return none;
  const done = await writeS5(ctx, opened, actor, {
    files: [
      { path: planPath(batch), content: formatPlan({ ...plan.value, baselineCommit: head.value }) },
      ...marked.map((t) => ({ path: taskPath(t.code), content: formatTask(t) })),
    ],
    message: `Gắn dấu cần rà lại cho TSK của kế hoạch ${batch}: thiết kế đổi sau commit cơ sở`,
    action: 's5.tasks.drift',
  });
  if (!done.ok) return done;
  return ok({ marked: marked.map((t) => t.code), baselineCommit: head.value });
}

/** Bộ nghe `cr.approved`: gắn dấu cho TSK của mọi kế hoạch trong một commit (`Sdlc-Cr`). */
export async function markTasksForCr(event: CrApprovedEvent): Promise<Result<readonly string[]>> {
  const { ctx, opened, actor, cr } = event;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const data = await readS5Data(opened.repo, head.value);
  if (!data.ok) return data;
  const tasks = tasksOf(data.value);
  if (!tasks.some(reviewable)) return ok([]);
  const snap = await buildGateSnapshot(opened.repo, head.value, 5, projectCache(ctx, opened));
  if (!snap.ok) return snap;
  const marked = markTasks(tasks, crCauses(tasks, cr, snap.value.index.links));
  if (marked.length === 0) return ok([]);
  const done = await writeS5(ctx, opened, actor, {
    files: marked.map((t) => ({ path: taskPath(t.code), content: formatTask(t) })),
    message: `Gắn dấu cần rà lại cho TSK theo ${cr.code}`,
    action: 's5.tasks.review-mark',
    trailers: { 'Sdlc-Cr': cr.code },
  });
  return done.ok ? ok(marked.map((t) => t.code)) : done;
}

/** Đăng ký bộ nghe của giai đoạn 5 vào bộ phát sự kiện của CMP-10. */
export const registerS5Events = (events: CrEvents): (() => void) =>
  events.onCrApproved(markTasksForCr);

/**
 * `confirmTaskReview`: người ký giữ vai trò ký Lập trình viên hoặc Trưởng nhóm kỹ thuật của cổng 5.
 * TSK không mang dấu thì trả nguyên, không commit.
 */
export async function confirmTaskReview(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  code: string,
  clock: Clock,
): Promise<Result<Task>> {
  const allowed = authorize(actor, 'gate.approve', {
    signRoles: developerSignRoles(opened.project.value),
  });
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const data = await readS5Data(opened.repo, head.value);
  if (!data.ok) return data;
  const task = data.value.tasks.get(code);
  if (task === undefined) return err('SYS-03', { tsk: code });
  if (!task.needsReview) return ok(task);
  const next: Task = { ...without(task, ['reviewCauses']), needsReview: false };
  const done = await writeS5(ctx, opened, actor, {
    files: [{ path: taskPath(code), content: formatTask(next) }],
    audit: [
      audit(actor, 'task_review', code, 'ok', {
        clock,
        baseCommit: head.value,
        oldValue: (task.reviewCauses ?? []).join('; '),
      }),
    ],
    message: `Xác nhận đã rà ${code}`,
    action: 's5.task.confirm-review',
    trailers: { 'Sdlc-Task': code },
  });
  return done.ok ? ok(next) : done;
}
