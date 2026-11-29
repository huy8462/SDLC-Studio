/**
 * Nhóm điểm cuối "Truy vết" của Pha 0 (TSK-022): `checkTrace`. Phản hồi là đúng chuỗi JSON mà
 * `sdlc check --format json` in ra trên cùng commit (tiêu chí chấp nhận 2 của SRS-00; mục 5.17 của
 * DDD-00), nên được tuần tự hóa bằng `stableJson` của lõi và gửi nguyên văn.
 */
import { ok, stableJson } from '@sdlc-studio/core/kernel';
import { checkProjectTrace } from '@sdlc-studio/core/project';

import { projectAndActor } from '../actor.js';
import type { RouteTable } from '../app.js';
import { CODE_LOADERS } from './projects.js';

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
};
