import { test, expect } from '@playwright/test';

test('TC-PRJ-016 Mô tả 1.001 ký tự không được nhận', async ({ page }) => {
  // Bước 1: mở SCR-03
  await page.goto('/projects/new');
  const screen = page.locator('[data-scr="SCR-03"]');
  await expect(screen).toBeVisible();

  // Bước 2: nhập dữ liệu (mô tả 1.001 ký tự dựng bằng lặp chữ a)
  await screen.getByLabel('Mã dự án').fill('DA-MOTA2');
  await screen.getByLabel('Tên dự án').fill('Mô tả quá dài');
  const description = screen.getByLabel('Mô tả');
  await description.fill('a'.repeat(1000));
  await description.press('End');
  await description.pressSequentially('a');
  await screen.getByLabel('Đường dẫn repo').fill('repo-moi-11');

  // Bước 3: bấm "Tạo"
  const value = await description.inputValue();
  await screen.getByRole('button', { name: 'Tạo dự án' }).click();

  // Kết quả mong đợi: ô không nhận ký tự thứ 1.001, hoặc trường Mô tả báo lỗi tối đa 1.000 ký tự
  if (value.length > 1000) {
    await expect(description).toHaveAttribute('aria-invalid', 'true');
    await expect(description).toHaveAccessibleDescription(/Tối đa 1\.000 ký tự/);
  } else {
    expect(value.length).toBe(1000);
  }
  await page.goto('/projects');
  await expect(page.locator('[data-scr="SCR-02"]')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Dự án mẫu ngân hàng', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'DA-MOTA2', exact: true })).toHaveCount(0);
});
