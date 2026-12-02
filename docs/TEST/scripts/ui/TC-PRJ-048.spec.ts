import { test, expect } from '@playwright/test';

test('TC-PRJ-048 Số ngày tối đa = 3650 lưu được', async ({ page }) => {
  // Bước 1: mở SCR-05
  await page.goto('/p/DA-MAU/settings');
  const screen = page.locator('[data-scr="SCR-05"]');
  await expect(screen).toBeVisible();
  const days = screen.getByLabel('Số ngày tối đa của tuổi số liệu');
  await expect(days).not.toHaveValue('');

  // Bước 2: nhập giá trị 3650
  await days.fill('3650');

  // Bước 3: lưu
  await screen.getByRole('button', { name: 'Lưu cấu hình' }).click();

  // Kết quả mong đợi: lưu được; giá trị hiển thị lại là 3.650
  await expect(screen.getByRole('status').filter({ hasText: 'Đã lưu cấu hình dự án.' })).toBeVisible();
  await page.goto('/p/DA-MAU/settings');
  await expect(screen.getByLabel('Số ngày tối đa của tuổi số liệu')).toHaveValue(/^3[.,]?650$/);
});
