import { test, expect } from '@playwright/test';

test('TC-PRJ-010 Mã dự án 21 ký tự không được nhận', async ({ page }) => {
  // Bước 1: mở SCR-03
  await page.goto('/projects/new');
  const screen = page.locator('[data-scr="SCR-03"]');
  await expect(screen).toBeVisible();

  // Bước 2: nhập dữ liệu (gõ từng ký tự để ô nhập áp giới hạn độ dài)
  const code = screen.getByLabel('Mã dự án');
  await code.pressSequentially('ABCDEFGHIJ-KLMNOPQRST');
  await screen.getByLabel('Tên dự án').fill('Mã 21 ký tự');
  await screen.getByLabel('Đường dẫn repo').fill('repo-moi-5');

  // Kết quả mong đợi (phần ô nhập): ô không nhận ký tự thứ 21, hoặc trường báo lỗi độ dài
  const value = await code.inputValue();
  if (value.length > 20) {
    await screen.getByRole('button', { name: 'Tạo dự án' }).click();
    await expect(code).toHaveAttribute('aria-invalid', 'true');
    await expect(code).toHaveAccessibleDescription(/3 đến 20 ký tự/);
  } else {
    expect(value).toBe('ABCDEFGHIJ-KLMNOPQRS');
  }

  // Bước 3: bấm "Tạo"; không có dự án mã 21 ký tự
  await screen.getByRole('button', { name: 'Tạo dự án' }).click();
  await page.goto('/projects');
  await expect(page.locator('[data-scr="SCR-02"]')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Dự án mẫu ngân hàng', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'ABCDEFGHIJ-KLMNOPQRST', exact: true })).toHaveCount(0);
});
