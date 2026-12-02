import { test, expect } from '@playwright/test';

test('TC-CHG-009 Mô tả thay đổi 5.001 ký tự không được nhận', async ({ page }) => {
  await page.goto('/p/DA-MAU/cr/new');
  const screen = page.locator('[data-scr="SCR-16"]');
  await expect(screen).toBeVisible();

  // Bước 1: nhập dữ liệu (mô tả 5.001 ký tự lặp chữ a)
  await screen.getByLabel('Tiêu đề').fill('Mô tả dài');
  const description = screen.getByLabel('Mô tả thay đổi');
  await description.fill('a'.repeat(5000));
  await description.press('End');
  await description.pressSequentially('a');
  const typed = await description.inputValue();
  const codes = screen.getByLabel('Mã bị thay đổi');
  await codes.fill('BO-01');
  await codes.press('Enter');

  // Kết quả mong đợi: ô không nhận ký tự thứ 5.001, hoặc trường báo lỗi 10 đến 5.000 ký tự và không tạo CR
  if (typed.length > 5000) {
    // Bước 2: bấm "Gửi duyệt"
    const submit = screen.getByRole('button', { name: /^(Gửi duyệt|Tạo CR)$/ });
    if (await submit.isEnabled()) await submit.click();
    await expect(page).toHaveURL(/\/cr\/new$/);
    await expect(description).toHaveAttribute('aria-invalid', 'true');
    await expect(description).toHaveAccessibleDescription(/10 đến 5\.000 ký tự/);
  } else {
    expect(typed.length).toBe(5000);
  }
});
