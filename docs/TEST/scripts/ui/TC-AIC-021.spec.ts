import { test, expect } from '@playwright/test';

test('TC-AIC-021 Đơn vị tiền mặc định USD, nhập US không lưu', async ({ page }) => {
  await page.goto('/p/DA-MAU/settings/claude');
  const screen = page.locator('[data-scr="SCR-20"]');
  await expect(screen).toBeVisible();
  await screen.getByRole('radio', { name: 'Khóa API' }).check();

  // Bước 1: đọc giá trị mặc định của Đơn vị tiền
  const currency = screen.getByLabel('Đơn vị tiền');
  await expect(currency).toHaveValue('USD');

  // Bước 2: nhập "US"
  await currency.fill('US');

  // Bước 3: lưu
  await page.getByRole('button', { name: 'Lưu kết nối' }).click();

  // Kết quả mong đợi: không lưu, trường báo cần 3 ký tự
  await expect(currency).toHaveAttribute('aria-invalid', 'true');
  await expect(currency).toHaveAccessibleDescription(/3 (ký tự|chữ cái)/);
  await expect(screen.getByText('Đã kiểm tra và lưu kết nối Claude.')).toHaveCount(0);
});
