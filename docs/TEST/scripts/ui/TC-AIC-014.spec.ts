import { test, expect } from '@playwright/test';

test('TC-AIC-014 Khóa API trống báo bắt buộc', async ({ page }) => {
  await page.goto('/p/DA-MAU/settings/claude');
  const screen = page.locator('[data-scr="SCR-20"]');
  await expect(screen).toBeVisible();

  // Bước 1: chọn khóa API, để trống khóa
  await screen.getByRole('radio', { name: 'Khóa API' }).check();
  const key = screen.locator('input[type="password"]');
  await expect(key).toBeVisible();
  await key.fill('');

  // Bước 2: lưu
  await page.getByRole('button', { name: 'Lưu kết nối' }).click();

  // Kết quả mong đợi: không lưu; trường Khóa API báo bắt buộc
  await expect(key).toHaveAttribute('aria-invalid', 'true');
  await expect(screen.getByText('Nhập khóa API.')).toBeVisible();
  await expect(screen.getByText('Đã kiểm tra và lưu kết nối Claude.')).toHaveCount(0);
});
