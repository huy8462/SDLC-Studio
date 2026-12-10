import { test, expect } from '@playwright/test';

test('TC-PRJ-045 Vai trò ký 51 ký tự không lưu', async ({ page }) => {
  // Bước 1: mở SCR-05
  await page.goto('/p/DA-MAU/settings');
  const screen = page.locator('[data-scr="SCR-05"]');
  await expect(screen).toBeVisible();
  const gate1 = screen.getByLabel('Vai trò ký của cổng 1');
  await expect(gate1).not.toHaveValue('');
  const oldRoles = await gate1.inputValue();

  // Bước 2: nhập tên vai trò 51 ký tự cho cổng 1
  await gate1.fill('a'.repeat(51));

  // Bước 3: lưu
  await screen.getByRole('button', { name: 'Lưu cấu hình' }).click();

  // Kết quả mong đợi: không lưu; trường báo lỗi mỗi tên vai trò 1 đến 50 ký tự
  await expect(gate1).toHaveAttribute('aria-invalid', 'true');
  await expect(gate1).toHaveAccessibleDescription(/1 đến 50 ký tự/);
  await expect(screen.getByText('Đã lưu cấu hình dự án.')).toHaveCount(0);
  await page.goto('/p/DA-MAU/settings');
  await expect(screen.getByLabel('Vai trò ký của cổng 1')).toHaveValue(oldRoles);
});
