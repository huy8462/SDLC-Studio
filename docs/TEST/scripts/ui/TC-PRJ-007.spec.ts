import { test, expect } from '@playwright/test';

test('TC-PRJ-007 Mã dự án 2 ký tự báo lỗi độ dài', async ({ page }) => {
  // Bước 1: mở SCR-03
  await page.goto('/projects/new');
  const screen = page.locator('[data-scr="SCR-03"]');
  await expect(screen).toBeVisible();

  // Bước 2: nhập dữ liệu
  const code = screen.getByLabel('Mã dự án');
  await code.fill('AB');
  await screen.getByLabel('Tên dự án').fill('Mã 2 ký tự');
  await screen.getByLabel('Đường dẫn repo').fill('repo-moi-2');

  // Bước 3: bấm "Tạo"
  await screen.getByRole('button', { name: 'Tạo dự án' }).click();

  // Kết quả mong đợi: trường Mã dự án báo lỗi độ dài 3 đến 20 ký tự; không tạo dự án
  await expect(code).toHaveAttribute('aria-invalid', 'true');
  await expect(code).toHaveAccessibleDescription(/3 đến 20 ký tự/);
  await expect(page).toHaveURL(/\/projects\/new$/);
});
