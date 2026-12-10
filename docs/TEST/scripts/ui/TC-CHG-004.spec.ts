import { test, expect } from '@playwright/test';

test('TC-CHG-004 Tiêu đề CR trống báo bắt buộc', async ({ page }) => {
  await page.goto('/p/DA-MAU/cr/new');
  const screen = page.locator('[data-scr="SCR-16"]');
  await expect(screen).toBeVisible();

  // Bước 1: để trống tiêu đề, nhập mô tả và mã
  const title = screen.getByLabel('Tiêu đề');
  await title.fill('');
  await screen.getByLabel('Mô tả thay đổi').fill('Mô tả đủ dài để lưu');
  const codes = screen.getByLabel('Mã bị thay đổi');
  await codes.fill('BO-01');
  await codes.press('Enter');
  await expect(screen.getByRole('region', { name: 'Danh sách tác động' })).toBeVisible();

  // Bước 2: bấm "Gửi duyệt"
  const submit = screen.getByRole('button', { name: /^(Gửi duyệt|Tạo CR)$/ });
  if (await submit.isEnabled()) await submit.click();

  // Kết quả mong đợi: không tạo CR; trường Tiêu đề báo bắt buộc
  await expect(page).toHaveURL(/\/cr\/new$/);
  await expect(title).toHaveAttribute('aria-invalid', 'true');
});
