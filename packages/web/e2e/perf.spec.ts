/**
 * Đo thời gian mở tổng quan dự án (SCR-04) và SRS-00, DDD-00 (SCR-07) của repo SDLC-Studio (NFR-09;
 * TSK-023 bước 3): 20 lần mỗi trang, tính từ lúc điều hướng tới khi màn hình ở trạng thái có dữ
 * liệu; in P95. Chỉ chạy khi đặt `E2E_PERF=1`; kết quả ghi vào `test-results/perf-docs.json` để
 * chép vào báo cáo hiệu năng.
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

test('mở tổng quan dự án, SRS-00 và DDD-00: P95 của 20 lần tối đa 2 giây', async ({
  page,
  studio,
}) => {
  test.setTimeout(600_000);
  await page.goto(studio.origin + '/projects');
  await ensureProject(page, studio, 'PERF', studio.repo('self'));
  const out: Record<string, { first: number; runs: number[]; p95: number }> = {};
  const pages: [string, string, string][] = [
    ['SCR-04', '/p/PERF', 'SCR-04'],
    ['SRS-00', '/p/PERF/doc/SRS-00', 'SCR-07'],
    ['DDD-00', '/p/PERF/doc/DDD-00', 'SCR-07'],
  ];
  for (const [name, path, scr] of pages) {
    const runs: number[] = [];
    let first = 0;
    for (let i = 0; i < RUNS + 1; i += 1) {
      await page.goto('about:blank');
      const t0 = Date.now();
      await page.goto(`${studio.origin}${path}`);
      await expect(page.locator(`main[data-scr="${scr}"]`)).toHaveAttribute(
        'data-state',
        'default',
      );
      // Lần đầu làm nóng bộ đệm; ghi riêng, không tính vào P95.
      if (i > 0) runs.push(Date.now() - t0);
      else first = Date.now() - t0;
    }
    out[name] = { first, runs, p95: p95(runs) };
  }
  const dir = join(ROOT, 'test-results');
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, 'perf-docs.json'),
    JSON.stringify({ platform: process.platform, ...out }, null, 2),
  );
  console.log(
    JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [v.first, v.p95]]))),
  );
  for (const r of Object.values(out)) expect(r.p95).toBeLessThanOrEqual(2000);
});
