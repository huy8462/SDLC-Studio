/**
 * Tiến độ theo kế hoạch (`planProgress`; FR-S5-23; mục 5.9 của DDD-05; TSK-121). Hàm thuần: một dòng
 * cho mỗi lớp theo thứ tự `buildOrder` và một dòng cho mỗi mốc theo thứ tự `milestones`, mỗi dòng có
 * số TSK theo trạng thái, số TSK Sẵn sàng còn chờ phụ thuộc chưa Đã nhận, số TSK mang dấu cần rà lại.
 * Số liệu tính từ tệp TSK của commit đang đọc; không lưu riêng.
 */
import { TASK_STATUSES, type Task, type TaskStatus, type WorkPlan } from './model.js';

export interface ProgressRow {
  readonly group: 'layer' | 'milestone';
  readonly key: string;
  readonly total: number;
  readonly byStatus: Readonly<Record<TaskStatus, number>>;
  /** TSK `ready` còn ít nhất một TSK trong `dependsOn` chưa `accepted`. */
  readonly waiting: number;
  readonly needsReview: number;
}

const emptyCounts = (): Record<TaskStatus, number> =>
  Object.fromEntries(TASK_STATUSES.map((s) => [s, 0])) as Record<TaskStatus, number>;

/**
 * `planProgress`. `tasks`: mọi TSK của mọi đợt (để biết TSK phụ thuộc ở đợt khác đã nhận chưa); chỉ TSK
 * của đợt được đếm. TSK có mốc không nằm trong `milestones` được đếm ở dòng mốc riêng, sau các mốc đã
 * khai báo.
 */
export function planProgress(
  plan: Pick<WorkPlan, 'batch' | 'buildOrder' | 'milestones'>,
  tasks: readonly Task[],
): ProgressRow[] {
  const statusOf = new Map(tasks.map((t) => [t.code, t.status]));
  const own = tasks.filter((t) => t.batch === plan.batch);
  const waiting = (t: Task) =>
    t.status === 'ready' && (t.dependsOn ?? []).some((d) => statusOf.get(d) !== 'accepted');
  const row = (group: ProgressRow['group'], key: string, list: readonly Task[]): ProgressRow => {
    const byStatus = emptyCounts();
    for (const t of list) byStatus[t.status] += 1;
    return {
      group,
      key,
      total: list.length,
      byStatus,
      waiting: list.filter(waiting).length,
      needsReview: list.filter((t) => t.needsReview).length,
    };
  };
  const layers = [
    ...plan.buildOrder,
    ...new Set(own.map((t) => t.layer).filter((l) => !plan.buildOrder.includes(l))),
  ];
  const declared = plan.milestones ?? [];
  const milestones = [
    ...declared,
    ...new Set(
      own.flatMap((t) =>
        t.milestone !== undefined && !declared.includes(t.milestone) ? [t.milestone] : [],
      ),
    ),
  ];
  return [
    ...layers.map((l) =>
      row(
        'layer',
        l,
        own.filter((t) => t.layer === l),
      ),
    ),
    ...milestones.map((m) =>
      row(
        'milestone',
        m,
        own.filter((t) => t.milestone === m),
      ),
    ),
  ];
}
