import { test, expect } from '@playwright/test';

test('TC-PRJ-042 Mô tả 1.001 ký tự trên SCR-05 không lưu', async ({ page }) => {
  // Bước 1: mở SCR-05
  await page.goto('/p/DA-MAU/settings');
  const screen = page.locator('[data-scr="SCR-05"]');
  await expect(screen).toBeVisible();
  const description = screen.getByLabel('Mô tả', { exact: true });
  await expect(screen.getByLabel('Tên dự án')).not.toHaveValue('');
  const oldDescription = await description.inputValue();

  // Bước 2: nhập mô tả 1.001 ký tự (lặp chữ a)
  await description.fill('a'.repeat(1000));
  await description.press('End');
  await description.pressSequentially('a');
  const typed = await description.inputValue();

  // Bước 3: lưu
  await screen.getByRole('button', { name: 'Lưu cấu hình' }).click();

  // Kết quả mong đợi: không lưu; trường Mô tả báo lỗi tối đa 1.000 ký tự
  if (typed.length > 1000) {
    await expect(description).toHaveAttribute('aria-invalid', 'true');
    await expect(description).toHaveAccessibleDescription(/Tối đa 1\.000 ký tự/);
  }
  await expect(screen.getByText('Đã lưu cấu hình dự án.')).toHaveCount(0);
  await page.goto('/p/DA-MAU/settings');
  await expect(screen.getByLabel('Mô tả', { exact: true })).toHaveValue(oldDescription);
});
