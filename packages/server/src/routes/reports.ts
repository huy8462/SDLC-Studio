/**
 * Báo cáo thời gian và chi phí (`getUsageReport`; FR-AIC-08, FR-AIC-09; SCR-17; TSK-116): đọc các
 * bản ghi lần chạy ở đầu nhánh, gom bằng `usageReport` của CMP-11. Quyền `project.read`; khoảng ngày
 * sai (`from` sau `to`) là SYS-02.
 */
import { listRuns } from '@sdlc-studio/core/agent';
import { err, ok } from '@sdlc-studio/core/kernel';
import { authorize } from '@sdlc-studio/core/project';
import { usageReport, validUsageRange, type UsageRange } from '@sdlc-studio/core/report';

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
    return ok({ body: usageReport(runs.value, range) });
  },
};
