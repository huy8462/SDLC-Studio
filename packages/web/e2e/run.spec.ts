/**
 * Luồng chạy và dừng tác tử (TSK-088; UC-6.1, UC-6.2, FR-AIC-06) với bộ nối Claude giả: sau khi
 * cổng 1 Đã ký, chạy tác tử đánh giá BRD từ SCR-06 của giai đoạn 2, theo dõi trên SCR-22 rồi bấm
 * Dừng (phiên giả chạy chậm); chạy lại thì lần chạy hoàn tất. Lịch sử hiện cả hai lần.
 */
import { connectClaude, ensureProject, expect, signGate, submitGate, test } from './fixtures.js';

test.use({ studioName: 'run' });

test('UC-6.1, UC-6.2: chạy tác tử, dừng giữa chừng, chạy lại tới hoàn tất', async ({
  page,
  studio,
  csp,
}) => {
  test.setTimeout(240_000);
  await page.goto(`${studio.origin}/projects`);
  await ensureProject(page, studio, 'RUN', studio.repo('sample'));
  await connectClaude(page, studio);
  await submitGate(page, studio, 'RUN', 1);
  await signGate(page, studio, 'RUN', 1);

  const runAgent = async () => {
    await page.goto(`${studio.origin}/p/RUN/stage/2`);
    await expect(page.locator('main[data-scr="SCR-06"]')).toHaveAttribute('data-state', 'default');
    await page.getByRole('button', { name: 'Chạy Tác tử đánh giá BRD' }).click();
    await expect(page).toHaveURL(/\/p\/RUN\/runs\/[^/]+$/);
    return page.locator('main[data-scr="SCR-22"]');
  };

  studio.slowClaude(true);
  try {
    const main = await runAgent();
    await expect(main).toContainText('Đang chạy');
    await page.getByRole('button', { name: 'Dừng' }).click();
    await expect(main).toContainText('Đã dừng', { timeout: 30_000 });
  } finally {
    studio.slowClaude(false);
  }

  const main = await runAgent();
  await expect(main).toContainText('Hoàn tất', { timeout: 60_000 });
  await page.goto(`${studio.origin}/p/RUN/runs`);
  // Lịch sử còn có lần chạy của tác tử review khi ký cổng 1.
  const history = page
    .locator('main[data-scr="SCR-22"] tbody tr')
    .filter({ hasText: 'Tác tử đánh giá BRD' });
  await expect(history).toHaveCount(2);
  await expect(history.filter({ hasText: 'Đã dừng' })).toHaveCount(1);
  expect(csp).toEqual([]);
});
