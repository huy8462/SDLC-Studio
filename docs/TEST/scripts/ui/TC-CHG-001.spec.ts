import { test, expect } from '@playwright/test';

test('TC-CHG-001 Tạo CR đầu tiên nhận mã CR-01, trạng thái Mới', async ({ page }) => {
  // Bước 1: mở SCR-15, bấm "Tạo CR"
  await page.goto('/p/DA-MAU/cr');
  const list = page.locator('[data-scr="SCR-15"]');
  await expect(list).toBeVisible();
  await list.getByRole('link', { name: 'Tạo CR' }).or(list.getByRole('button', { name: 'Tạo CR' })).first().click();
  const screen = page.locator('[data-scr="SCR-16"]');
  await expect(screen).toBeVisible();

  // Bước 2: nhập dữ liệu
  await screen.getByLabel('Tiêu đề').fill('Đổi chỉ số của BO-01');
  await screen.getByLabel('Mô tả thay đổi').fill('Đổi chỉ số đo của BO-01 sang tỷ lệ phần trăm');
  const codes = screen.getByLabel('Mã bị thay đổi');
  await codes.fill('BO-01');
  await codes.press('Enter');
  await expect(screen.getByRole('region', { name: 'Danh sách tác động' })).toBeVisible();

  // Bước 3: bấm "Gửi duyệt"
  await screen.getByRole('button', { name: /^(Gửi duyệt|Tạo CR)$/ }).click();

  // Kết quả mong đợi: CR được cấp mã CR-01, trạng thái Mới
  await expect(page).toHaveURL(/\/p\/DA-MAU\/cr\/CR-01$/);
  await expect(screen.getByText('Mới').first()).toBeVisible();
  const res = await page.request.get('/api/v1/projects/DA-MAU/crs/CR-01');
  expect(res.status()).toBe(200);
  const cr = (await res.json()) as { status: string; changedCodes: string[]; impact: unknown[] };
  expect(cr.status).toBe('new');
  expect(cr.changedCodes).toEqual(['BO-01']);
  expect(cr.impact.length).toBeGreaterThan(0);
});
