import { test, expect } from '@playwright/test';

test('TC-S6-036 Tiêu đề DEF 4 ký tự không lưu', async ({ page }) => {
  // Điều kiện trước: đang tạo DEF trên SCR-62
  await page.goto('/p/DA-MAU/stage/6/defects');
  const screen = page.locator('[data-scr="SCR-62"]');
  await expect(screen).toBeVisible();
  await screen.getByRole('button', { name: 'Ghi DEF' }).or(screen.getByRole('link', { name: 'Ghi DEF' })).first().click();

  // Bước 1: nhập tiêu đề 4 ký tự
  const title = page.getByLabel('Tiêu đề');
  await expect(title).toBeVisible();
  await title.fill('Lỗi.');

  // Bước 2: lưu
  await page.getByRole('button', { name: 'Lưu DEF' }).click();

  // Kết quả mong đợi: không lưu; trường Tiêu đề báo lỗi 5 đến 150 ký tự
  await expect(title).toHaveAttribute('aria-invalid', 'true');
  await expect(title).toHaveAccessibleDescription(/5 đến 150 ký tự/);
  await expect(page.getByRole('cell', { name: 'Lỗi.', exact: true })).toHaveCount(0);
});
