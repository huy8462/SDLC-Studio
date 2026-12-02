/**
 * Báo cáo thời gian và chi phí (TSK-140; FR-AIC-08, FR-AIC-09; SCR-17) trên dự án mẫu với bộ nối
 * Claude giả: nộp cổng 1 làm tác tử review chạy một lần với kết nối thuê bao; SCR-17 hiện số lần chạy,
 * token vào, ra và cột chi phí "Thuê bao" (không có chi phí với thuê bao). Kiểm axe ở trạng thái có dữ
 * liệu; không có vi phạm CSP.
 */
import {
  api,
  axeSerious,
  connectClaude,
  ensureProject,
  expect,
  submitGate,
  test,
} from './fixtures.js';

test.use({ studioName: 'usage' });

test('FR-AIC-09: SCR-17 tổng hợp lần chạy tác tử theo giai đoạn', async ({ page, studio, csp }) => {
  test.setTimeout(240_000);
  await page.goto(`${studio.origin}/projects`);
  await ensureProject(page, studio, 'USE', studio.repo('sample'));
  await connectClaude(page, studio);
  await submitGate(page, studio, 'USE', 1);
  // Đợi tác tử review của lần nộp chạy xong.
  await expect
    .poll(
      async () => {
        const runs = (await api(page, studio, 'GET', '/projects/USE/runs')) as {
          outcome: string;
        }[];
        return runs.some((r) => r.outcome === 'completed');
      },
      { timeout: 60_000 },
    )
    .toBe(true);

  await page.goto(`${studio.origin}/p/USE/reports/usage`);
  const main = page.locator('main[data-scr="SCR-17"]');
  await expect(main).toHaveAttribute('data-state', 'default');
  await expect(main.getByTestId('total-cost')).toContainText('Thuê bao');
  // Dòng giai đoạn kèm dòng con theo tác tử (M4.2): kiểm dòng giai đoạn.
  await expect(main.locator('tr[data-stage="1"]:not([data-agent])')).toContainText('Thuê bao');
  expect(await axeSerious(page, 'SCR-17')).toEqual([]);
  expect(csp).toEqual([]);
});
