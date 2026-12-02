import { test, expect } from '@playwright/test';

test('TC-PRJ-039 Sửa tên, mô tả, số ngày tối đa trên SCR-05', async ({ page }) => {
  // Bước 1: mở SCR-05
  await page.goto('/p/DA-MAU/settings');
  const screen = page.locator('[data-scr="SCR-05"]');
  await expect(screen).toBeVisible();

  // Bước 2: sửa 3 trường
  await screen.getByLabel('Tên dự án').fill('Dự án mẫu ngân hàng sửa');
  await screen.getByLabel('Mô tả', { exact: true }).fill('Mô tả mới');
  await screen.getByLabel('Số ngày tối đa của tuổi số liệu').fill('60');

  // Bước 3: lưu
  await screen.getByRole('button', { name: 'Lưu cấu hình' }).click();
  await expect(screen.getByRole('status').filter({ hasText: 'Đã lưu cấu hình dự án.' })).toBeVisible();

  // Bước 4: mở lại SCR-05; ba giá trị mới được lưu và hiển thị lại
  await page.goto('/p/DA-MAU/settings');
  await expect(screen).toBeVisible();
  await expect(screen.getByLabel('Tên dự án')).toHaveValue('Dự án mẫu ngân hàng sửa');
  await expect(screen.getByLabel('Mô tả', { exact: true })).toHaveValue('Mô tả mới');
  await expect(screen.getByLabel('Số ngày tối đa của tuổi số liệu')).toHaveValue('60');
});
