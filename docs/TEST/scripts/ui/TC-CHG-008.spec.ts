import { test, expect } from '@playwright/test';

test('TC-CHG-008 Mô tả thay đổi 10 ký tự tạo được CR', async ({ page }) => {
  await page.goto('/p/DA-MAU/cr/new');
  const screen = page.locator('[data-scr="SCR-16"]');
  await expect(screen).toBeVisible();

  // Bước 1: nhập mô tả 10 ký tự
  await screen.getByLabel('Tiêu đề').fill('Mô tả 10 ký tự');
  await screen.getByLabel('Mô tả thay đổi').fill('Đổi BO-01.');
  const codes = screen.getByLabel('Mã bị thay đổi');
  await codes.fill('BO-01');
  await codes.press('Enter');
  await expect(screen.getByRole('region', { name: 'Danh sách tác động' })).toBeVisible();

  // Bước 2: bấm "Gửi duyệt"
  await screen.getByRole('button', { name: /^(Gửi duyệt|Tạo CR)$/ }).click();

  // Kết quả mong đợi: CR được tạo
  await expect(page).toHaveURL(/\/cr\/CR-\d+$/);
  const code = page.url().split('/').pop() ?? '';
  const res = await page.request.get(`/api/v1/projects/DA-MAU/crs/${code}`);
  expect(res.status()).toBe(200);
  const cr = (await res.json()) as { description: string; status: string };
  expect(cr.description).toBe('Đổi BO-01.');
  expect(cr.status).toBe('new');
});
