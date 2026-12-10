import { test, expect } from '@playwright/test';

test('TC-PRJ-044 Vai trò ký 50 ký tự được lưu và có trên SCR-19', async ({ page }) => {
  const role50 = 'a'.repeat(50);

  // Bước 1: mở SCR-05
  await page.goto('/p/DA-MAU/settings');
  const screen = page.locator('[data-scr="SCR-05"]');
  await expect(screen).toBeVisible();

  // Bước 2: nhập tên vai trò 50 ký tự cho cổng 1
  const gate1 = screen.getByLabel('Vai trò ký của cổng 1');
  await gate1.fill(role50);

  // Bước 3: lưu
  await screen.getByRole('button', { name: 'Lưu cấu hình' }).click();

  // Kết quả mong đợi: lưu được
  await expect(screen.getByRole('status').filter({ hasText: 'Đã lưu cấu hình dự án.' })).toBeVisible();
  await page.goto('/p/DA-MAU/settings');
  await expect(screen.getByLabel('Vai trò ký của cổng 1')).toHaveValue(role50);

  // Vai trò 50 ký tự có trong danh sách chọn của SCR-19
  await page.goto('/p/DA-MAU/settings/users');
  const users = page.locator('[data-scr="SCR-19"]');
  await expect(users).toBeVisible();
  await users.getByLabel('Vai trò ký của Người dùng mẫu B').click();
  await expect(page.getByRole('listbox').getByRole('option', { name: role50, exact: true })).toBeVisible();
});
