/**
 * Báo cáo thời gian và chi phí (`getUsageReport`; FR-AIC-08, FR-AIC-09; SCR-17; TSK-116): đọc các
 * bản ghi lần chạy ở đầu nhánh, gom bằng `usageReport` của CMP-11. Quyền `project.read`; khoảng ngày
 * sai (`from` sau `to`) là SYS-02. Thêm dòng chéo giai đoạn × loại tác tử (có cả `stage` và
 * `agentType`, FR-AIC-09; DEF-P4-049) ngay trước dòng tổng; thứ tự: giai đoạn, loại tác tử, chéo, tổng.
 */
import { listRuns, type AgentRun } from '@sdlc-studio/core/agent';
import { err, ok } from '@sdlc-studio/core/kernel';
import { authorize } from '@sdlc-studio/core/project';
import {
  usageReport,
  validUsageRange,
  type UsageRange,
  type UsageReport,
} from '@sdlc-studio/core/report';

import { projectAndActor } from '../actor.js';
import type { Call, RouteTable } from '../app.js';

/** Khoảng ngày từ tham số truy vấn `from`, `to` (bỏ trống là không giới hạn). */
export function usageRangeOf(call: Pick<Call, 'query'>): UsageRange {
  const from = call.query['from'];
  const to = call.query['to'];
  return {
    ...(typeof from === 'string' && from !== '' ? { from } : {}),
    ...(typeof to === 'string' && to !== '' ? { to } : {}),
  };
}

/** Báo cáo kèm dòng chéo theo giai đoạn × loại tác tử (DEF-P4-049). */
export function usageReportWithCross(runs: readonly AgentRun[], range: UsageRange): UsageReport {
  const report = usageReport(runs, range);
  const total = report.rows.at(-1);
  const stages = report.rows.flatMap((r) =>
    r.agentType === undefined && r.stage !== undefined ? [r.stage] : [],
  );
  const cross = stages.flatMap((stage) =>
    usageReport(
      runs.filter((r) => r.stage === stage),
      range,
    )
      .rows.filter((r) => r.agentType !== undefined)
      .map((r) => ({ ...r, stage })),
  );
  if (total === undefined || cross.length === 0) return report;
  return { ...report, rows: [...report.rows.slice(0, -1), ...cross, total] };
}

export const reportRoutes: RouteTable = {
  getUsageReport: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const allowed = authorize(p.value.actor, 'project.read');
    if (!allowed.ok) return allowed;
    const range = usageRangeOf(call);
    if (!validUsageRange(range)) return err('SYS-02', { field: 'from', reason: 'from sau to' });
    const runs = await listRuns(p.value.opened.repo, 'HEAD');
    if (!runs.ok) return runs;
    return ok({ body: usageReportWithCross(runs.value, range) });
  },
};
