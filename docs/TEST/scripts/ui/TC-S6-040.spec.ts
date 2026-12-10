import { test, expect } from '@playwright/test';

test('TC-S6-040 Bước tái hiện 6 ký tự không lưu', async ({ page }) => {
  // Điều kiện trước: đang tạo DEF trên SCR-62
  await page.goto('/p/DA-MAU/stage/6/defects');
  const screen = page.locator('[data-scr="SCR-62"]');
  await expect(screen).toBeVisible();
  await screen.getByRole('button', { name: 'Ghi DEF' }).or(screen.getByRole('link', { name: 'Ghi DEF' })).first().click();

  // Bước 1: nhập bước tái hiện 6 ký tự
  const repro = page.getByLabel('Bước tái hiện');
  await expect(repro).toBeVisible();
  await repro.fill('Mở màn');

  // Bước 2: lưu
  await page.getByRole('button', { name: 'Lưu DEF' }).click();

  // Kết quả mong đợi: không lưu; trường báo lỗi 10 đến 5.000 ký tự
  await expect(repro).toHaveAttribute('aria-invalid', 'true');
  await expect(repro).toHaveAccessibleDescription(/10 đến 5\.000 ký tự/);
});
