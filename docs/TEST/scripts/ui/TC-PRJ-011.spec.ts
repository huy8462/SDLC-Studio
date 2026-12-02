import { test, expect } from '@playwright/test';

test('TC-PRJ-011 Mã dự án chữ thường báo lỗi định dạng', async ({ page }) => {
  // Bước 1: mở SCR-03
  await page.goto('/projects/new');
  const screen = page.locator('[data-scr="SCR-03"]');
  await expect(screen).toBeVisible();

  // Bước 2: nhập dữ liệu
  const code = screen.getByLabel('Mã dự án');
  await code.fill('da-mau');
  await screen.getByLabel('Tên dự án').fill('Mã chữ thường');
  await screen.getByLabel('Đường dẫn repo').fill('repo-moi-6');

  // Bước 3: bấm "Tạo"
  await screen.getByRole('button', { name: 'Tạo dự án' }).click();

  // Kết quả mong đợi: trường Mã dự án báo lỗi chỉ nhận chữ in hoa, chữ số, gạch nối; không tạo dự án
  await expect(code).toHaveAttribute('aria-invalid', 'true');
  await expect(code).toHaveAccessibleDescription(/chữ in hoa, chữ số, gạch nối/);
  await expect(page).toHaveURL(/\/projects\/new$/);
  await page.goto('/projects');
  await expect(page.locator('[data-scr="SCR-02"]')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Dự án mẫu ngân hàng', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Mã chữ thường', exact: true })).toHaveCount(0);
});
