import { test, expect } from '@playwright/test';

test('TC-PRJ-014 Tên dự án 101 ký tự không được nhận', async ({ page }) => {
  // Bước 1: mở SCR-03
  await page.goto('/projects/new');
  const screen = page.locator('[data-scr="SCR-03"]');
  await expect(screen).toBeVisible();

  // Bước 2: nhập dữ liệu (tên 101 ký tự dựng bằng lặp chữ a)
  await screen.getByLabel('Mã dự án').fill('DA-TEN101');
  const name = screen.getByLabel('Tên dự án');
  await name.pressSequentially('a'.repeat(101));
  await screen.getByLabel('Đường dẫn repo').fill('repo-moi-9');

  // Bước 3: bấm "Tạo"
  const value = await name.inputValue();
  await screen.getByRole('button', { name: 'Tạo dự án' }).click();

  // Kết quả mong đợi: ô không nhận ký tự thứ 101, hoặc trường báo lỗi độ dài 1 đến 100 ký tự
  if (value.length > 100) {
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    await expect(name).toHaveAccessibleDescription(/1 đến 100 ký tự/);
  } else {
    expect(value.length).toBe(100);
  }
  await page.goto('/projects');
  await expect(page.locator('[data-scr="SCR-02"]')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Dự án mẫu ngân hàng', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'DA-TEN101', exact: true })).toHaveCount(0);
});
