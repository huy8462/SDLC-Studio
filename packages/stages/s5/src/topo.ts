/** Thứ tự tô-pô của TSK (BR-S5-22; TSK-121). Hàm thuần. */
import type { Task } from './model.js';

/**
 * Thứ tự tô-pô theo thuật toán Kahn (BR-S5-22), ổn định theo thứ tự đầu vào; phụ thuộc ngoài tập bỏ
 * qua. Có vòng thì `cycle` là các TSK còn lại.
 */
export function topoOrder(tasks: readonly Task[]): { order: Task[]; cycle: string[] } {
  const codes = new Set(tasks.map((t) => t.code));
  const indeg = new Map(
    tasks.map((t) => [t.code, (t.dependsOn ?? []).filter((d) => codes.has(d)).length]),
  );
  const order: Task[] = [];
  const done = new Set<string>();
  while (order.length < tasks.length) {
    const next = tasks.find((t) => !done.has(t.code) && indeg.get(t.code) === 0);
    if (next === undefined) break;
    order.push(next);
    done.add(next.code);
    for (const t of tasks)
      if ((t.dependsOn ?? []).includes(next.code)) indeg.set(t.code, (indeg.get(t.code) ?? 0) - 1);
  }
  return { order, cycle: tasks.filter((t) => !done.has(t.code)).map((t) => t.code) };
}
