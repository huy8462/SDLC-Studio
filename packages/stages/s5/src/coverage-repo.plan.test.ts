/**
 * Bảng phủ của kế hoạch P0 đến P4 của chính repo SDLC-Studio (TSK-121; BR-S5-26). Phép kiểm dữ liệu
 * kế hoạch trong `.sdlc/stages/S5`, không phải unit test của mã: chạy bằng `npm run check:plan`
 * (vitest.plan.config.ts), không nằm trong `npm test`. Lý do (CR số 16, buổi test Windows Pha 4):
 * CHK-S5-04 chạy unit test ở commit nội dung, mà commit nội dung bỏ qua `.sdlc/`, nên test đọc
 * `.sdlc` sẽ thấy dữ liệu cũ khi TSK được sửa sau commit mã cuối.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { buildGateSnapshot } from '@sdlc-studio/core/gate';
import { createTempRepo } from '@sdlc-studio/core/testing';
import { describe, expect, it } from 'vitest';

import { designModel, planCoverage, sizeWarnings } from './coverage.js';
import type { WorkPlan } from './model.js';
import { s5DataFrom } from './store.js';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const walk = (dir: string): string[] =>
  readdirSync(root + dir).flatMap((n) => {
    const p = `${dir}/${n}`;
    return statSync(root + p).isDirectory() ? walk(p) : [p];
  });

describe('bảng phủ của kế hoạch P0 đến P4 của SDLC-Studio', () => {
  it('cùng số mục, cùng tỷ lệ phủ như `python3 tools/plan/gen.py --check`', async () => {
    const t = await createTempRepo();
    try {
      const files: Record<string, string> = {};
      for (const d of ['docs/SRS', 'docs/TSD', 'docs/DDD', '.sdlc/stages/S5'])
        for (const p of walk(d)) files[p] = readFileSync(root + p, 'utf8').replaceAll('\r\n', '\n');
      await t.write(files);
      const snap = await buildGateSnapshot(t.repo, 'HEAD', 5);
      if (!snap.ok) throw new Error(JSON.stringify(snap.error));
      const m = designModel(
        snap.value.index,
        snap.value.data.get('docs/DDD/_data/entities.yaml'),
        snap.value.data.get('docs/DDD/_data/endpoints.yaml'),
      );
      const s5 = s5DataFrom(new Map(Object.entries(files)));
      if (!s5.ok) throw new Error(JSON.stringify(s5.error));
      const all = [...s5.value.tasks.values()];
      const result = Object.fromEntries(
        [...s5.value.plans.values()].map((plan: WorkPlan) => {
          // Như sau khi nạp kế hoạch (TSK-123): TSK của các đợt khác đã nhận.
          const tasks = all.map((x) =>
            x.batch === plan.batch ? x : { ...x, status: 'accepted' as const },
          );
          const c = planCoverage(plan, tasks, m);
          return [plan.batch, `${c.total} ${c.coveragePercent}`];
        }),
      );
      expect(result).toEqual({
        P0: '64 100', // CR-016: getTraceReport (DEF-P4-012)
        P1: '133 100',
        P2: '66 100', // CR-016: listIntegrationApis (DEF-P4-044), saveFrAssignment (DEF-P4-043)
        P3: '68 100',
        P4: '85 100', // CR-016: PerfScenario, listPerfScenarios (TSK-161); PentestImport, getEvidencePack (M4.4); OpsItem, OpsStep, UgItem, UgStep, listOpsItems, listUgItems (M4.5); downloadGuideScreenshot (M4.6)
      });
      expect(sizeWarnings(all)).toEqual([]);
    } finally {
      t.dispose();
    }
  }, 60_000);
});
