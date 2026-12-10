/**
 * Test hợp đồng dùng chung (bước 5 của TSK-017): mọi `operationId` đã đăng ký có trong
 * openapi.yaml; in số điểm cuối đã làm trên tổng số, và các điểm cuối chưa làm theo nhóm.
 */
import { describe, expect, it } from 'vitest';

import { loadSpec, operationIds } from './app.js';
import { ROUTES } from './routes/index.js';

const spec = loadSpec() as {
  paths: Record<string, Record<string, { operationId?: string; tags?: string[] }>>;
};

describe('hợp đồng API', () => {
  it('mọi operationId đã đăng ký có trong openapi.yaml', () => {
    const all = operationIds(spec);
    // DEF-P4-012: thêm getTraceReport; DEF-P4-044: listIntegrationApis; DEF-P4-043: saveFrAssignment.
    expect(all).toHaveLength(187); // CR-016: thêm downloadGuideScreenshot (M4.6), thêm getEvidencePack (TSK-165), listOpsItems, listUgItems (TSK-170, 171)
    const missing = Object.keys(ROUTES).filter((id) => !all.includes(id));
    expect(missing).toEqual([]);

    const byTag = new Map<string, string[]>();
    for (const item of Object.values(spec.paths)) {
      for (const op of Object.values(item)) {
        if (op.operationId === undefined || op.operationId in ROUTES) continue;
        const tag = op.tags?.[0] ?? '(không nhóm)';
        byTag.set(tag, [...(byTag.get(tag) ?? []), op.operationId]);
      }
    }
    const lines = [...byTag].map(([tag, ids]) => `  ${tag}: ${ids.length}`);
    console.log(
      `Điểm cuối đã làm: ${Object.keys(ROUTES).length}/${all.length}. Chưa làm theo nhóm:\n${lines.join('\n')}`,
    );
  });
});
