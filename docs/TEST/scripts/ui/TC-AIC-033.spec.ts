import { test, expect } from '@playwright/test';

test('TC-AIC-033 Báo cáo thời gian và chi phí theo giai đoạn, tác tử', async ({ page }) => {
  // Bước 1: mở SCR-17
  await page.goto('/p/DA-MAU/reports/usage');
  const screen = page.locator('[data-scr="SCR-17"]');
  await expect(screen).toBeVisible();

  // Kết quả mong đợi: giai đoạn 1 tác tử soạn 10 phút, 0,81 USD; tác tử review 2 phút, 0,20 USD
  const composeStage1 = screen
    .getByRole('row')
    .filter({ hasText: 'Tác tử soạn' })
    .filter({ hasText: /0[,.]81/ });
  await expect(composeStage1.first()).toBeVisible();
  await expect(composeStage1.first()).toContainText(/10 phút/);
  const reviewStage1 = screen
    .getByRole('row')
    .filter({ hasText: 'Tác tử review' })
    .filter({ hasText: /0[,.]20?\b/ });
  await expect(reviewStage1.first()).toBeVisible();
  await expect(reviewStage1.first()).toContainText(/2 phút/);

  // Giai đoạn 2: tác tử soạn 15 phút, 1,00 USD
  const composeStage2 = screen
    .getByRole('row')
    .filter({ hasText: 'Tác tử soạn' })
    .filter({ hasText: /1[,.]00?\b/ });
  await expect(composeStage2.first()).toBeVisible();
  await expect(composeStage2.first()).toContainText(/15 phút/);

  // Tổng dự án 27 phút, 2,01 USD
  await expect(screen.getByText(/2[,.]01/).first()).toBeVisible();
  await expect(screen.getByText(/27 phút/).first()).toBeVisible();
});
