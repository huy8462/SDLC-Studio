import { test, expect } from '@playwright/test';

test('TC-PRJ-041 Tên dự án 101 ký tự trên SCR-05 không lưu', async ({ page }) => {
  // Bước 1: mở SCR-05
  await page.goto('/p/DA-MAU/settings');
  const screen = page.locator('[data-scr="SCR-05"]');
  await expect(screen).toBeVisible();
  const name = screen.getByLabel('Tên dự án');
  await expect(name).not.toHaveValue('');
  const oldName = await name.inputValue();

  // Bước 2: nhập tên 101 ký tự (lặp chữ a)
  await name.fill('');
  await name.pressSequentially('a'.repeat(101));
  const typed = await name.inputValue();

  // Bước 3: lưu
  await screen.getByRole('button', { name: 'Lưu cấu hình' }).click();

  // Kết quả mong đợi: không lưu; trường Tên dự án báo lỗi 1 đến 100 ký tự; tên cũ giữ nguyên
  if (typed.length > 100) {
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    await expect(name).toHaveAccessibleDescription(/1 đến 100 ký tự/);
  } else {
    expect(typed.length).toBe(100);
  }
  await expect(screen.getByText('Đã lưu cấu hình dự án.')).toHaveCount(0);
  await page.goto('/p/DA-MAU/settings');
  await expect(screen.getByLabel('Tên dự án')).toHaveValue(oldName);
});
