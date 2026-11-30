/**
 * Luồng nộp và ký cổng (TSK-088; UC-4.1, UC-4.2, FR-GAT-05) trên dự án mẫu nhỏ với bộ nối Claude giả:
 * nộp BRD vào cổng 1 từ SCR-06, xem kết quả CHK (SCR-10), ký trên SCR-11 sau khi tác tử review chạy
 * xong, xem hồ sơ ký (SCR-12); cổng 2 mở, nộp SRS và ký cổng 2. Không có vi phạm CSP.
 */
import { connectClaude, ensureProject, expect, signGate, submitGate, test } from './fixtures.js';

test.use({ studioName: 'gate' });

test('UC-4.1, UC-4.2: nộp và ký cổng 1 rồi cổng 2 trên web', async ({ page, studio, csp }) => {
  test.setTimeout(240_000);
  await page.goto(`${studio.origin}/projects`);
  await ensureProject(page, studio, 'GATE', studio.repo('sample'));
  await connectClaude(page, studio);
  for (const gate of [1, 2]) {
    await submitGate(page, studio, 'GATE', gate);
    await signGate(page, studio, 'GATE', gate);
    await page.goto(`${studio.origin}/p/GATE/gate/${gate}/signoffs`);
    await expect(page.locator('main[data-scr="SCR-12"]')).toHaveAttribute('data-state', 'default');
    await expect(page.locator('main[data-scr="SCR-12"] tbody tr').first()).toContainText(
      'Còn hiệu lực',
    );
  }
  await page.goto(`${studio.origin}/p/GATE/stage/2`);
  await expect(page.locator('main[data-scr="SCR-06"]')).toContainText('Đã ký');
  expect(csp).toEqual([]);
});
