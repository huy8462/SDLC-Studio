import { test, expect } from '@playwright/test';

test('TC-AIC-020 Đơn giá vào 5 chữ số thập phân không lưu', async ({ page }) => {
  await page.goto('/p/DA-MAU/settings/claude');
  const screen = page.locator('[data-scr="SCR-20"]');
  await expect(screen).toBeVisible();
  await screen.getByRole('radio', { name: 'Khóa API' }).check();

  // Bước 1: nhập đơn giá vào = 3,12345
  const priceIn = screen.getByLabel('Đơn giá vào của claude-sonnet-5-5');
  await priceIn.fill('3.12345');

  // Bước 2: lưu
  await page.getByRole('button', { name: 'Lưu kết nối' }).click();

  // Kết quả mong đợi: không lưu; trường báo tối đa 4 chữ số thập phân
  await expect(priceIn).toHaveAttribute('aria-invalid', 'true');
  await expect(priceIn).toHaveAccessibleDescription(/tối đa 4 chữ số thập phân/);
  await expect(screen.getByText('Đã kiểm tra và lưu kết nối Claude.')).toHaveCount(0);
});
