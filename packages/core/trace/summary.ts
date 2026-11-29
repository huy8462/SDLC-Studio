/** Số vi phạm theo loại, để hiển thị sau mỗi lần lưu (FR-TRC-05). */
import { VIOLATION_KINDS, type TraceReport, type ViolationKind } from './model.js';

export type ViolationCounts = Readonly<Record<ViolationKind, number>> & { readonly total: number };

/** Đếm vi phạm theo loại; khóa luôn đủ 5 loại theo thứ tự cố định, kèm tổng. */
export function violationCounts(report: Pick<TraceReport, 'violations'>): ViolationCounts {
  const counts = Object.fromEntries(VIOLATION_KINDS.map((k) => [k, 0])) as Record<
    ViolationKind,
    number
  >;
  for (const v of report.violations) counts[v.kind] += 1;
  return { ...counts, total: report.violations.length };
}
