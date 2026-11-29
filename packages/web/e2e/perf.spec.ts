/**
 * Đo thời gian mở SRS-00 và DDD-00 của repo SDLC-Studio trên SCR-07 (TSK-023 bước 3): 20 lần mỗi
 * tài liệu, tính từ lúc điều hướng tới khi màn hình ở trạng thái có dữ liệu; in P95. Chỉ chạy khi
 * đặt `E2E_PERF=1`; kết quả ghi vào `test-results/perf-docs.json` để chép vào báo cáo hiệu năng.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { ensureProject, expect, ROOT, test } from './fixtures.js';

const RUNS = 20;

function p95(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  return s[Math.ceil(0.95 * s.length) - 1] ?? 0;
}

test.skip(process.env['E2E_PERF'] !== '1', 'chỉ chạy khi E2E_PERF=1');

test('mở SRS-00 và DDD-00: P95 của 20 lần tối đa 2 giây', async ({ page, studio }) => {
  test.setTimeout(600_000);
  await page.goto(studio.origin + '/projects');
  await ensureProject(page, studio, 'PERF', studio.repo('self'));
  const out: Record<string, { runs: number[]; p95: number }> = {};
  for (const doc of ['SRS-00', 'DDD-00']) {
    const runs: number[] = [];
    for (let i = 0; i < RUNS + 1; i += 1) {
      await page.goto('about:blank');
      const t0 = Date.now();
      await page.goto(`${studio.origin}/p/PERF/doc/${doc}`);
      await expect(page.locator('main[data-scr="SCR-07"]')).toHaveAttribute(
        'data-state',
        'default',
      );
      // Lần đầu làm nóng bộ đệm phân tích tệp nguồn; không tính.
      if (i > 0) runs.push(Date.now() - t0);
    }
    out[doc] = { runs, p95: p95(runs) };
  }
  const dir = join(ROOT, 'test-results');
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, 'perf-docs.json'),
    JSON.stringify({ platform: process.platform, ...out }, null, 2),
  );
  console.log(JSON.stringify({ SRS00: out['SRS-00']?.p95, DDD00: out['DDD-00']?.p95 }));
  for (const r of Object.values(out)) expect(r.p95).toBeLessThanOrEqual(2000);
});
