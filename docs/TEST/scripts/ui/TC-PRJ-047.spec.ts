import { test, expect } from '@playwright/test';

test('TC-PRJ-047 Số ngày tối đa = 1 lưu được', async ({ page }) => {
  // Bước 1: mở SCR-05
  await page.goto('/p/DA-MAU/settings');
  const screen = page.locator('[data-scr="SCR-05"]');
  await expect(screen).toBeVisible();
  const days = screen.getByLabel('Số ngày tối đa của tuổi số liệu');
  await expect(days).not.toHaveValue('');

  // Bước 2: nhập giá trị 1
  await days.fill('1');

  // Bước 3: lưu
  await screen.getByRole('button', { name: 'Lưu cấu hình' }).click();

  // Kết quả mong đợi: lưu được; giá trị hiển thị lại là 1
  await expect(screen.getByRole('status').filter({ hasText: 'Đã lưu cấu hình dự án.' })).toBeVisible();
  await page.goto('/p/DA-MAU/settings');
  await expect(screen.getByLabel('Số ngày tối đa của tuổi số liệu')).toHaveValue('1');
});
