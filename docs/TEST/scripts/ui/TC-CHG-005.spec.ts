import { test, expect } from '@playwright/test';

test('TC-CHG-005 Tiêu đề CR 150 ký tự được lưu đủ', async ({ page }) => {
  const title150 = 'a'.repeat(150);
  await page.goto('/p/DA-MAU/cr/new');
  const screen = page.locator('[data-scr="SCR-16"]');
  await expect(screen).toBeVisible();

  // Bước 1: nhập dữ liệu
  await screen.getByLabel('Tiêu đề').fill(title150);
  await screen.getByLabel('Mô tả thay đổi').fill('Mô tả đủ dài để lưu');
  const codes = screen.getByLabel('Mã bị thay đổi');
  await codes.fill('BO-01');
  await codes.press('Enter');
  await expect(screen.getByRole('region', { name: 'Danh sách tác động' })).toBeVisible();

  // Bước 2: bấm "Gửi duyệt"
  await screen.getByRole('button', { name: /^(Gửi duyệt|Tạo CR)$/ }).click();

  // Kết quả mong đợi: CR được tạo; tiêu đề lưu đủ 150 ký tự
  await expect(page).toHaveURL(/\/cr\/CR-\d+$/);
  const code = page.url().split('/').pop() ?? '';
  const res = await page.request.get(`/api/v1/projects/DA-MAU/crs/${code}`);
  expect(res.status()).toBe(200);
  const cr = (await res.json()) as { title: string };
  expect(cr.title).toBe(title150);
});
