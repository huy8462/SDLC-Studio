import { test, expect } from '@playwright/test';

test('TC-AIC-019 Đơn giá vào 4 chữ số thập phân lưu được', async ({ page }) => {
  await page.goto('/p/DA-MAU/settings/claude');
  const screen = page.locator('[data-scr="SCR-20"]');
  await expect(screen).toBeVisible();
  await screen.getByRole('radio', { name: 'Khóa API' }).check();

  // Bước 1: nhập đơn giá vào = 3,1234
  const priceIn = screen.getByLabel('Đơn giá vào của claude-sonnet-5-5');
  await priceIn.fill('3.1234');

  // Bước 2: lưu
  await page.getByRole('button', { name: 'Lưu kết nối' }).click();

  // Kết quả mong đợi: lưu được với 4 chữ số thập phân
  await expect(screen.getByText('Đã kiểm tra và lưu kết nối Claude.')).toBeVisible({ timeout: 35000 });
  await page.reload();
  await expect(screen.getByLabel('Đơn giá vào của claude-sonnet-5-5')).toHaveValue('3.1234');
});
