import { test, expect } from '@playwright/test';

test('TC-PRJ-012 Tên dự án trống báo bắt buộc', async ({ page }) => {
  // Bước 1: mở SCR-03
  await page.goto('/projects/new');
  const screen = page.locator('[data-scr="SCR-03"]');
  await expect(screen).toBeVisible();

  // Bước 2: nhập dữ liệu, để trống Tên dự án
  await screen.getByLabel('Mã dự án').fill('DA-TRONG');
  const name = screen.getByLabel('Tên dự án');
  await name.fill('');
  await screen.getByLabel('Đường dẫn repo').fill('repo-moi-7');

  // Bước 3: bấm "Tạo"
  await screen.getByRole('button', { name: 'Tạo dự án' }).click();

  // Kết quả mong đợi: trường Tên dự án báo bắt buộc; không tạo dự án
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await expect(page).toHaveURL(/\/projects\/new$/);
  await page.goto('/projects');
  await expect(page.locator('[data-scr="SCR-02"]')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Dự án mẫu ngân hàng', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'DA-TRONG', exact: true })).toHaveCount(0);
});
