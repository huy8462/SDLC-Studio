import { test, expect } from '@playwright/test';

test('TC-PRJ-043 Xóa hết vai trò ký của cổng 2 không lưu', async ({ page }) => {
  // Bước 1: mở SCR-05
  await page.goto('/p/DA-MAU/settings');
  const screen = page.locator('[data-scr="SCR-05"]');
  await expect(screen).toBeVisible();
  const gate2 = screen.getByLabel('Vai trò ký của cổng 2');
  await expect(gate2).not.toHaveValue('');
  const oldRoles = await gate2.inputValue();

  // Bước 2: xóa hết vai trò ký của cổng 2
  await gate2.fill('');

  // Bước 3: lưu
  await screen.getByRole('button', { name: 'Lưu cấu hình' }).click();

  // Kết quả mong đợi: không lưu; trường báo cần ít nhất 1 vai trò ký
  await expect(gate2).toHaveAttribute('aria-invalid', 'true');
  await expect(gate2).toHaveAccessibleDescription(/ít nhất 1 vai trò ký/);
  await expect(screen.getByText('Đã lưu cấu hình dự án.')).toHaveCount(0);
  await page.goto('/p/DA-MAU/settings');
  await expect(screen.getByLabel('Vai trò ký của cổng 2')).toHaveValue(oldRoles);
});
