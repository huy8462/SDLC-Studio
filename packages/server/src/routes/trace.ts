/**
 * Nhóm điểm cuối "Truy vết": `checkTrace` (TSK-022), `getTraceReport` (DEF-P4-012); `getTraceMatrix`, `getCodeNeighbors`,
 * `searchCodes` (TSK-039). Phản hồi là đúng chuỗi JSON mà
 * `sdlc check --format json` in ra trên cùng commit (tiêu chí chấp nhận 2 của SRS-00; mục 5.17 của
 * DDD-00), nên được tuần tự hóa bằng `stableJson` của lõi và gửi nguyên văn.
 */
import { ok, stableJson, type Result } from '@sdlc-studio/core/kernel';
import {
  checkProjectTrace,
  getProjectCodeNeighbors,
  getProjectTraceReport,
  getProjectTraceMatrix,
  searchProjectCodes,
} from '@sdlc-studio/core/project';

import { projectAndActor } from '../actor.js';
import type { Outcome, RouteTable } from '../app.js';
import { CODE_LOADERS } from './projects.js';

const TRACE = { loaders: CODE_LOADERS };
const body200 = <T>(r: Result<T>): Result<Outcome> => (r.ok ? ok({ body: r.value }) : r);

export const traceRoutes: RouteTable = {
  checkTrace: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const commit = call.body['commit'];
    const report = await checkProjectTrace(
      call.ctx,
      p.value.opened,
      p.value.actor,
      { loaders: CODE_LOADERS },
      typeof commit === 'string' ? commit : undefined,
    );
    return report.ok ? ok({ json: stableJson(report.value) }) : report;
  },
  /** Xem kết quả kiểm tra (chỉ đọc, mọi quyền; DEF-P4-012): SCR-07 hiện số vi phạm. */
  getTraceReport: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const commit = call.query['commit'];
    const report = await getProjectTraceReport(
      call.ctx,
      p.value.opened,
      p.value.actor,
      { loaders: CODE_LOADERS },
      typeof commit === 'string' ? commit : undefined,
    );
    return report.ok ? ok({ json: stableJson(report.value) }) : report;
  },
  getTraceMatrix: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const { layers, phase, onlyGaps } = call.query;
    const m = await getProjectTraceMatrix(call.ctx, p.value.opened, p.value.actor, TRACE, {
      ...(typeof layers === 'string' && layers !== '' ? { layers } : {}),
      ...(typeof phase === 'number' ? { phase } : {}),
      ...(onlyGaps === true ? { onlyGaps: true } : {}),
    });
    return m.ok ? ok({ body: { rows: m.value.rows, coverage: m.value.coverage } }) : m;
  },
  getCodeNeighbors: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return body200(
      await getProjectCodeNeighbors(
        call.ctx,
        p.value.opened,
        p.value.actor,
        TRACE,
        String(call.params['code']),
      ),
    );
  },
  searchCodes: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return body200(
      await searchProjectCodes(
        call.ctx,
        p.value.opened,
        p.value.actor,
        TRACE,
        String(call.query['q'] ?? ''),
      ),
    );
  },
};
