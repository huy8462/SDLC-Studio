import { test, expect } from '@playwright/test';

test('TC-AIC-015 Bỏ chọn mọi mô hình báo cần ít nhất 1 mô hình', async ({ page }) => {
  await page.goto('/p/DA-MAU/settings/claude');
  const screen = page.locator('[data-scr="SCR-20"]');
  await expect(screen).toBeVisible();
  await screen.getByRole('radio', { name: 'Khóa API' }).check();

  // Bước 1: bỏ chọn mọi mô hình (xóa từng thẻ mô hình bằng phím xóa lùi)
  const models = screen.getByLabel('Danh sách mô hình được dùng');
  await models.click();
  for (let i = 0; i < 10; i += 1) await models.press('Backspace');

  // Bước 2: lưu
  await page.getByRole('button', { name: 'Lưu kết nối' }).click();

  // Kết quả mong đợi: không lưu; trường Danh sách mô hình báo cần ít nhất 1 mô hình
  await expect(models).toHaveAttribute('aria-invalid', 'true');
  await expect(models).toHaveAccessibleDescription(/ít nhất 1 mô hình/);
  await expect(screen.getByText('Đã kiểm tra và lưu kết nối Claude.')).toHaveCount(0);
});
