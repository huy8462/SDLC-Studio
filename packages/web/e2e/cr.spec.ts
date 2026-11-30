/**
 * Luồng CR (TSK-088; UC-4.4, FR-CHG-05) trên dự án mẫu đã ký cổng 1 và 2: tạo CR cho FR-COR-01 trên
 * SCR-16, duyệt CR, cổng 1 và 2 chuyển sang Mở lại (SCR-06), nộp lại và ký lại; CR hiện bước "đã ký
 * lại" của từng cổng và Đã đóng trên SCR-16, SCR-15.
 */
import { connectClaude, ensureProject, expect, signGate, submitGate, test } from './fixtures.js';

test.use({ studioName: 'cr' });

test('UC-4.4: CR mở lại cổng 2, ký lại thì CR ghi nhận', async ({ page, studio, csp }) => {
  test.setTimeout(240_000);
  await page.goto(`${studio.origin}/projects`);
  await ensureProject(page, studio, 'CRP', studio.repo('sample'));
  await connectClaude(page, studio);
  for (const gate of [1, 2]) {
    await submitGate(page, studio, 'CRP', gate);
    await signGate(page, studio, 'CRP', gate);
  }

  await page.goto(`${studio.origin}/p/CRP/cr/new?code=FR-COR-01`);
  await expect(page.locator('tr[data-gate="2"]')).toBeVisible({ timeout: 30_000 });
  await page.getByLabel(/Tiêu đề/).fill('Đổi cách đặt tên tệp BRD');
  await page.getByLabel(/Mô tả thay đổi/).fill('Tên tệp BRD thêm ngày lập để dễ tìm.');
  await page.getByRole('button', { name: 'Tạo CR' }).last().click();
  await expect(page).toHaveURL(/\/cr\/CR-\d+$/);
  const crUrl = page.url();
  await page.getByRole('button', { name: 'Duyệt', exact: true }).click();
  const main = page.locator('main[data-scr="SCR-16"]');
  await expect(main).toContainText('Cổng 2 chuyển sang Mở lại', { timeout: 30_000 });

  await page.goto(`${studio.origin}/p/CRP/stage/2`);
  await expect(page.getByText('Cổng 2 đang mở lại')).toBeVisible();
  // CR tác động cả BRD-01 (truy vết tới BRQ-COR-01) nên cổng 1 cũng mở lại; ký lại theo thứ tự.
  for (const gate of [1, 2]) {
    await submitGate(page, studio, 'CRP', gate);
    await signGate(page, studio, 'CRP', gate);
  }

  await page.goto(crUrl);
  await expect(main).toContainText('Cổng 1 đã ký lại');
  await expect(main).toContainText('Cổng 2 đã ký lại');
  await expect(main).toContainText('Đã đóng');
  await page.goto(`${studio.origin}/p/CRP/cr`);
  await expect(page.locator('main[data-scr="SCR-15"]')).toContainText('Đã đóng');
  expect(csp).toEqual([]);
});
