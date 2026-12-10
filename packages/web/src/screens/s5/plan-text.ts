/**
 * Phần thuần của SCR-53 (TSK-125): bảng TSK đang soạn trên trình duyệt, thứ tự tô-pô, lọc, tách, gộp,
 * quyền sửa theo trạng thái (bảng của mục 5.8 của DDD-05), số liệu của thẻ thống kê và thân yêu cầu
 * của `saveTasks`. Máy chủ kiểm lại mọi quy tắc; ở đây chỉ để hiện đúng và tránh lời gọi vô ích.
 */
import type {
  CoverageRow,
  Task,
  TaskLayer,
  TaskStatus,
  TaskStep,
  WorkPlan,
  WorkPlanView,
} from '../../api/s5.js';

/** TSK trên bảng đang soạn: `key` là mã, hoặc mã tạm `moi-<n>` của TSK chưa lưu. */
export type EditTask = Omit<Task, 'code'> & { readonly code?: string; readonly key: string };

export const isLive = (t: { readonly status: TaskStatus }) => t.status !== 'not_applicable';

export const editTasks = (tasks: readonly Task[]): EditTask[] =>
  tasks.map((t) => ({ ...t, key: t.code }));

const num = (code: string | undefined) => Number(/([0-9]+)$/.exec(code ?? '')?.[1] ?? Infinity);

/**
 * Thứ tự thực hiện: TSK còn sống theo thứ tự tô-pô của `dependsOn` (cùng bậc thì theo thứ tự của lớp
 * trong `buildOrder`, rồi theo mã; TSK mới sau TSK có mã), TSK Không áp dụng ở cuối. Vòng phụ thuộc:
 * các TSK trong vòng xếp sau theo mã (máy chủ báo ERR-S5-07 khi lưu).
 */
export function taskOrder(
  tasks: readonly EditTask[],
  buildOrder: readonly string[] = [],
): EditTask[] {
  const rank = (t: EditTask) => {
    const i = t.layer === undefined ? -1 : buildOrder.indexOf(t.layer);
    return i < 0 ? buildOrder.length : i;
  };
  const byKey = (a: EditTask, b: EditTask) =>
    rank(a) - rank(b) || num(a.code) - num(b.code) || tasks.indexOf(a) - tasks.indexOf(b);
  const live = tasks.filter(isLive);
  const codes = new Set(live.flatMap((t) => (t.code ? [t.code] : [])));
  const waiting = new Map(
    live.map((t) => [t.key, (t.dependsOn ?? []).filter((d) => codes.has(d)).length]),
  );
  const order: EditTask[] = [];
  const done = new Set<string>();
  while (order.length < live.length) {
    const next = live.filter((t) => !done.has(t.key) && waiting.get(t.key) === 0).sort(byKey)[0];
    if (next === undefined) break;
    order.push(next);
    done.add(next.key);
    for (const t of live)
      if (next.code !== undefined && (t.dependsOn ?? []).includes(next.code))
        waiting.set(t.key, (waiting.get(t.key) ?? 0) - 1);
  }
  const rest = live.filter((t) => !done.has(t.key)).sort(byKey);
  const dropped = tasks.filter((t) => !isLive(t)).sort(byKey);
  return [...order, ...rest, ...dropped];
}

export interface TaskFilter {
  readonly status: string;
  readonly layer: string;
  readonly milestone: string;
}

export const filterTasks = (tasks: readonly EditTask[], f: TaskFilter) =>
  tasks.filter(
    (t) =>
      (f.status === '' || t.status === f.status) &&
      (f.layer === '' || t.layer === f.layer) &&
      (f.milestone === '' || (t.milestone ?? '') === f.milestone),
  );

/** Kế hoạch sửa được: Chưa duyệt hoặc Đang sửa đổi. */
export const planEditable = (plan: Pick<WorkPlan, 'status'>) =>
  plan.status === 'draft' || plan.status === 'revising';

/** Phần sửa được của một TSK theo trạng thái (mục 5.8): mọi trường, chỉ bước, hoặc không. */
export function editScope(status: TaskStatus): 'all' | 'steps' | 'none' {
  if (status === 'new' || status === 'ready') return 'all';
  if (status === 'in_progress' || status === 'awaiting_accept') return 'steps';
  return 'none';
}

/** Đánh lại số thứ tự của bước từ 1. */
export const renumber = (steps: readonly TaskStep[]): TaskStep[] =>
  steps.map((s, i) => ({ ...s, order: i + 1 }));

/** Bản sao không có các khóa `keys`. */
export const without = <T extends object, K extends keyof T>(
  o: T,
  keys: readonly K[],
): Omit<T, K> =>
  Object.fromEntries(
    Object.entries(o).filter(([k]) => !(keys as readonly PropertyKey[]).includes(k)),
  ) as Omit<T, K>;

const union = (...lists: (readonly string[] | undefined)[]) => [
  ...new Set(lists.flatMap((l) => l ?? [])),
];

/**
 * Tách: TSK mới (chưa có mã) đứng sau TSK gốc, nhận nửa sau của các bước và phụ thuộc vào TSK gốc
 * (khi TSK gốc đã có mã). TSK chỉ có một bước thì cả hai giữ bước đó để người dùng sửa tiếp.
 */
export function splitTask(tasks: readonly EditTask[], key: string, newKey: string): EditTask[] {
  const i = tasks.findIndex((t) => t.key === key);
  const src = tasks[i];
  if (src === undefined) return [...tasks];
  const steps = src.steps ?? [];
  const cut = Math.ceil(steps.length / 2);
  const head = steps.length > 1 ? steps.slice(0, cut) : steps;
  const tail = steps.length > 1 ? steps.slice(cut) : steps;
  const part: EditTask = {
    ...without(src, ['code', 'reviewCauses', 'branch', 'lastReturnReason', 'mergeCommit']),
    key: newKey,
    status: 'new',
    needsReview: false,
    returnCount: 0,
    steps: renumber(tail),
    dependsOn: src.code ? union(src.dependsOn, [src.code]) : [...(src.dependsOn ?? [])],
  };
  return [...tasks.slice(0, i), { ...src, steps: renumber(head) }, part, ...tasks.slice(i + 1)];
}

/**
 * Thêm một TSK trống (TSK-150) ngay sau TSK `after` (không có thì cuối bảng): lớp, mốc, CMP lấy theo TSK
 * `after` hoặc TSK đầu tiên còn sống để người soạn chỉ cần điền mô tả, FR, bước; mã cấp khi lưu (đợt
 * Nháp) hoặc khi duyệt bản sửa đổi.
 */
export function addTask(
  tasks: readonly EditTask[],
  batch: string,
  newKey: string,
  after?: string,
): EditTask[] {
  const i = after === undefined ? -1 : tasks.findIndex((t) => t.key === after);
  const like = tasks[i] ?? tasks.find(isLive);
  const blank: EditTask = {
    key: newKey,
    batch,
    description: '',
    layer: like?.layer ?? 'other',
    ...(like?.milestone ? { milestone: like.milestone } : {}),
    cmp: like?.cmp ?? '',
    frCodes: [],
    defCodes: [],
    designRefs: [],
    dependsOn: [],
    steps: [],
    doneCriteria: '',
    needsReview: false,
    status: 'new',
    returnCount: 0,
  };
  return i < 0 ? [...tasks, blank] : [...tasks.slice(0, i + 1), blank, ...tasks.slice(i + 1)];
}

/**
 * Gộp `drop` vào `keep`: `keep` nhận thêm bước (đánh số tiếp), FR, DEF, mục thiết kế và phụ thuộc của
 * `drop`; `drop` chuyển Không áp dụng (TSK chưa có mã thì bỏ khỏi bảng); TSK khác phụ thuộc `drop` thì
 * chuyển sang phụ thuộc `keep`.
 */
export function mergeTasks(tasks: readonly EditTask[], drop: string, keep: string): EditTask[] {
  const a = tasks.find((t) => t.key === drop);
  const b = tasks.find((t) => t.key === keep);
  if (a === undefined || b === undefined || a === b) return [...tasks];
  const self = new Set([a.code, b.code].filter((c): c is string => c !== undefined));
  const merged: EditTask = {
    ...b,
    steps: renumber([...(b.steps ?? []), ...(a.steps ?? [])]),
    frCodes: union(b.frCodes, a.frCodes),
    defCodes: union(b.defCodes, a.defCodes),
    designRefs: union(b.designRefs, a.designRefs),
    dependsOn: union(b.dependsOn, a.dependsOn).filter((d) => !self.has(d)),
  };
  const final = (merged.defCodes ?? []).length === 0 ? without(merged, ['defCodes']) : merged;
  return tasks.flatMap((t): EditTask[] => {
    if (t === a) return a.code === undefined ? [] : [{ ...a, status: 'not_applicable' }];
    if (t === b) return [final];
    if (a.code !== undefined && (t.dependsOn ?? []).includes(a.code))
      return [
        {
          ...t,
          dependsOn: union(
            (t.dependsOn ?? []).map((d) => (d === a.code ? (b.code ?? d) : d)),
          ).filter((d) => d !== t.code && d !== a.code),
        },
      ];
    return [t];
  });
}

/** Thân `tasks` của `saveTasks`: bỏ khóa tạm; máy chủ tự giữ các trường của hệ thống. */
export const tasksBody = (tasks: readonly EditTask[]): object[] =>
  tasks.map((t) => without(t, ['key']));

/** Giá trị của danh sách nhập cách nhau bằng dấu phẩy hoặc xuống dòng, bỏ phần tử rỗng và trùng. */
export const listOf = (text: string): string[] => [
  ...new Set(
    text
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter((s) => s !== ''),
  ),
];

/** FR của đợt chưa có TSK còn sống. */
export const frWithoutTask = (plan: Pick<WorkPlan, 'frCodes'>, tasks: readonly EditTask[]) =>
  plan.frCodes.filter((fr) => !tasks.some((t) => isLive(t) && (t.frCodes ?? []).includes(fr)));

export type CoverageState = 'covered' | 'earlier' | 'deferred' | 'missing';

export function coverageState(row: CoverageRow): CoverageState {
  if (row.tasks.length > 0) return 'covered';
  if (row.earlier.length > 0) return 'earlier';
  if (row.deferred !== undefined) return 'deferred';
  return 'missing';
}

export interface PlanStats {
  readonly total: number;
  readonly byStatus: Readonly<Partial<Record<TaskStatus, number>>>;
  readonly waiting: readonly string[];
  readonly needsReview: readonly EditTask[];
  readonly covered: number;
  readonly designTotal: number;
  readonly missing: number;
  readonly deferred: number;
}

/**
 * Số liệu của bốn thẻ: TSK của đợt (trừ Không áp dụng) theo trạng thái; TSK Sẵn sàng còn phụ thuộc
 * chưa Đã nhận (kèm TSK đang chờ); TSK cần rà lại; mục thiết kế đã phủ trên tổng.
 */
export function planStats(view: WorkPlanView, tasks: readonly EditTask[]): PlanStats {
  const live = tasks.filter(isLive);
  const byStatus: Partial<Record<TaskStatus, number>> = {};
  for (const t of live) byStatus[t.status] = (byStatus[t.status] ?? 0) + 1;
  const accepted = new Set(tasks.filter((t) => t.status === 'accepted').map((t) => t.code));
  const own = new Set(tasks.map((t) => t.code));
  const waiting = live
    .filter((t) => t.status === 'ready')
    .flatMap((t) => {
      const open = (t.dependsOn ?? []).filter((d) => own.has(d) && !accepted.has(d));
      return open.length > 0 ? [`${t.code ?? t.key} ← ${open.join(', ')}`] : [];
    });
  const states = view.coverage.map(coverageState);
  return {
    total: live.length,
    byStatus,
    waiting,
    needsReview: live.filter((t) => t.needsReview),
    covered: states.filter((s) => s === 'covered' || s === 'earlier' || s === 'deferred').length,
    designTotal: view.coverage.length,
    missing: states.filter((s) => s === 'missing').length,
    deferred: states.filter((s) => s === 'deferred').length,
  };
}

/** Lớp có TSK còn sống nhưng chưa có trong thứ tự xây (máy chủ báo SYS-02 khi lưu). */
export const missingLayers = (buildOrder: readonly string[], tasks: readonly EditTask[]) =>
  [...new Set(tasks.filter(isLive).map((t) => t.layer))].filter(
    (l): l is TaskLayer => l !== undefined && !buildOrder.includes(l),
  );
