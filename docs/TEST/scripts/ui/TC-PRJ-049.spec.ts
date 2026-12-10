import { test, expect } from '@playwright/test';

test('TC-PRJ-049 Số ngày tối đa = 3651 không lưu', async ({ page }) => {
  // Bước 1: mở SCR-05
  await page.goto('/p/DA-MAU/settings');
  const screen = page.locator('[data-scr="SCR-05"]');
  await expect(screen).toBeVisible();
  const days = screen.getByLabel('Số ngày tối đa của tuổi số liệu');
  await expect(days).not.toHaveValue('');
  const oldValue = await days.inputValue();

  // Bước 2: nhập giá trị 3651
  await days.fill('3651');

  // Bước 3: lưu
  await screen.getByRole('button', { name: 'Lưu cấu hình' }).click();

  // Kết quả mong đợi: không lưu; trường báo lỗi từ 1 đến 3.650
  await expect(days).toHaveAttribute('aria-invalid', 'true');
  await expect(days).toHaveAccessibleDescription(/từ 1 đến 3\.650/);
  await expect(screen.getByText('Đã lưu cấu hình dự án.')).toHaveCount(0);
  await page.goto('/p/DA-MAU/settings');
  await expect(screen.getByLabel('Số ngày tối đa của tuổi số liệu')).toHaveValue(oldValue);
});
