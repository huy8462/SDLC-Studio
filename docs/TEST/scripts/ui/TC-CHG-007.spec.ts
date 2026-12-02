import { test, expect } from '@playwright/test';

test('TC-CHG-007 Mô tả thay đổi 9 ký tự báo lỗi độ dài', async ({ page }) => {
  await page.goto('/p/DA-MAU/cr/new');
  const screen = page.locator('[data-scr="SCR-16"]');
  await expect(screen).toBeVisible();

  // Bước 1: nhập mô tả 9 ký tự
  await screen.getByLabel('Tiêu đề').fill('Mô tả ngắn');
  const description = screen.getByLabel('Mô tả thay đổi');
  await description.fill('Đổi BO-01');
  const codes = screen.getByLabel('Mã bị thay đổi');
  await codes.fill('BO-01');
  await codes.press('Enter');
  await expect(screen.getByRole('region', { name: 'Danh sách tác động' })).toBeVisible();

  // Bước 2: bấm "Gửi duyệt"
  const submit = screen.getByRole('button', { name: /^(Gửi duyệt|Tạo CR)$/ });
  if (await submit.isEnabled()) await submit.click();

  // Kết quả mong đợi: không tạo CR; trường Mô tả thay đổi báo lỗi 10 đến 5.000 ký tự
  await expect(page).toHaveURL(/\/cr\/new$/);
  await expect(description).toHaveAttribute('aria-invalid', 'true');
  await expect(description).toHaveAccessibleDescription(/10 đến 5\.000 ký tự/);
});
