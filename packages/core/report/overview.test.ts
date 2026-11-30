import { afterEach, describe, expect, it } from 'vitest';

import type { TempRepo } from '../git/temp-repo.js';
import { sampleProject } from '../project/__fixtures__/samples.js';
import { createFixtureRepo } from '../trace/fixture-repo.js';
import { checkTrace } from '../trace/index.js';
import { getProjectOverview } from './overview.js';

let repo: TempRepo | undefined;
afterEach(() => repo?.dispose());

describe('getProjectOverview (FR-PRJ-05, SCR-04)', () => {
  it('dự án mẫu trả đủ 8 giai đoạn: cổng 1 Đang soạn, cổng 2 đến 8 Chưa mở; tỷ lệ truy vết khớp coverage của CMP-03', async () => {
    repo = await createFixtureRepo('clean');
    const r = await getProjectOverview(repo.repo, sampleProject());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.gates.map((g) => [g.gate, g.status])).toEqual(
      [1, 2, 3, 4, 5, 6, 7, 8].map((g) => [g, g === 1 ? 'drafting' : 'not_open']),
    );
    const report = await checkTrace({ repo: repo.repo, commit: 'HEAD' });
    expect(report.ok && r.value.coverage).toEqual(report.ok && report.value.coverage);
    expect(r.value.coverage.some((c) => c.total > 0)).toBe(true);
    expect([r.value.crNew, r.value.crApproved, r.value.crInProgress]).toEqual([0, 0, 0]);
  });
});
