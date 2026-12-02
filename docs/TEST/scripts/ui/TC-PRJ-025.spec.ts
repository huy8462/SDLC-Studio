import { test, expect } from '@playwright/test';

test('TC-PRJ-025 Bỏ hết quyền của người dùng F không lưu', async ({ page }) => {
  // Bước 1: mở SCR-19
  await page.goto('/p/DA-MAU/settings/users');
  const screen = page.locator('[data-scr="SCR-19"]');
  await expect(screen).toBeVisible();
  const rowF = screen.getByRole('row').filter({ hasText: 'Người dùng mẫu F' });
  await expect(rowF).toBeVisible();
  const boxes = rowF.getByRole('checkbox');
  const before: boolean[] = [];
  for (const box of await boxes.all()) before.push(await box.isChecked());
  expect(before.some((c) => c)).toBe(true);

  // Bước 2: bỏ chọn mọi quyền của F
  for (const box of await boxes.all()) {
    if (await box.isChecked()) await box.uncheck();
  }

  // Bước 3: lưu
  await screen.getByRole('button', { name: 'Lưu thay đổi' }).click();

  // Kết quả mong đợi: không lưu; trường Quyền hệ thống báo cần ít nhất 1 quyền; quyền cũ giữ nguyên
  await expect(rowF.getByText('Chọn ít nhất 1 quyền.')).toBeVisible();
  await expect(screen.getByText('Đã lưu vai trò.')).toHaveCount(0);
  await page.goto('/p/DA-MAU/settings/users');
  await expect(rowF).toBeVisible();
  const after: boolean[] = [];
  for (const box of await rowF.getByRole('checkbox').all()) after.push(await box.isChecked());
  expect(after).toEqual(before);
});
