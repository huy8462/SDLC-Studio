import { test, expect } from '@playwright/test';

test('TC-PRJ-006 Tạo dự án trùng mã DA-MAU báo ERR-PRJ-01', async ({ page }) => {
  // Bước 1: mở SCR-03
  await page.goto('/projects/new');
  const screen = page.locator('[data-scr="SCR-03"]');
  await expect(screen).toBeVisible();

  // Bước 2: nhập dữ liệu
  await screen.getByLabel('Mã dự án').fill('DA-MAU');
  await screen.getByLabel('Tên dự án').fill('Trùng mã');
  await screen.getByLabel('Đường dẫn repo').fill('repo-moi-1');

  // Bước 3: bấm "Tạo"
  await screen.getByRole('button', { name: 'Tạo dự án' }).click();

  // Kết quả mong đợi: thông báo ERR-PRJ-01, không tạo dự án
  await expect(page.getByText('Mã dự án đã được dùng')).toBeVisible();
  await expect(page).toHaveURL(/\/projects\/new$/);
  await page.goto('/projects');
  await expect(page.locator('[data-scr="SCR-02"]')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Dự án mẫu ngân hàng', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Trùng mã', exact: true })).toHaveCount(0);
});
