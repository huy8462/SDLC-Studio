import { test, expect } from '@playwright/test';

test('TC-AIC-017 Đơn giá vào âm không lưu', async ({ page }) => {
  await page.goto('/p/DA-MAU/settings/claude');
  const screen = page.locator('[data-scr="SCR-20"]');
  await expect(screen).toBeVisible();
  await screen.getByRole('radio', { name: 'Khóa API' }).check();

  // Bước 1: nhập đơn giá vào của claude-sonnet-5-5 = -0,01
  const priceIn = screen.getByLabel('Đơn giá vào của claude-sonnet-5-5');
  await priceIn.fill('-0.01');

  // Bước 2: lưu
  await page.getByRole('button', { name: 'Lưu kết nối' }).click();

  // Kết quả mong đợi: không lưu; trường đơn giá báo phải lớn hơn hoặc bằng 0
  await expect(priceIn).toHaveAttribute('aria-invalid', 'true');
  await expect(priceIn).toHaveAccessibleDescription(/lớn hơn hoặc bằng 0/);
  await expect(screen.getByText('Đã kiểm tra và lưu kết nối Claude.')).toHaveCount(0);
});
