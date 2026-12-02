import { test, expect } from '@playwright/test';

test('TC-PRJ-017 Giá trị mặc định của SCR-03', async ({ page }) => {
  // Bước 1: mở SCR-03
  await page.goto('/projects/new');
  const screen = page.locator('[data-scr="SCR-03"]');
  await expect(screen).toBeVisible();

  // Bước 2: đọc giá trị mặc định của các trường
  await expect(screen.getByLabel('Gói miền')).toHaveValue(/ngân hàng/i);
  await expect(screen.getByLabel('Ngôn ngữ gốc')).toHaveValue('Tiếng Việt');
  await expect(screen.getByLabel('Mức rủi ro')).toHaveValue('Trung bình');
  await expect(screen.getByLabel('Mã dự án')).toHaveValue('');
  await expect(screen.getByLabel('Tên dự án')).toHaveValue('');
  await expect(screen.getByLabel('Mô tả')).toHaveValue('');
  await expect(screen.getByLabel('Đường dẫn repo')).toHaveValue('');
});
