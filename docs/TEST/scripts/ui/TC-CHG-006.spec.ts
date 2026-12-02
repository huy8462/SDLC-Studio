import { test, expect } from '@playwright/test';

test('TC-CHG-006 Tiêu đề CR 151 ký tự không được nhận', async ({ page }) => {
  await page.goto('/p/DA-MAU/cr/new');
  const screen = page.locator('[data-scr="SCR-16"]');
  await expect(screen).toBeVisible();

  // Bước 1: nhập dữ liệu (tiêu đề 151 ký tự lặp chữ a)
  const title = screen.getByLabel('Tiêu đề');
  await title.fill('a'.repeat(150));
  await title.press('End');
  await title.pressSequentially('a');
  const typed = await title.inputValue();
  await screen.getByLabel('Mô tả thay đổi').fill('Mô tả đủ dài để lưu');
  const codes = screen.getByLabel('Mã bị thay đổi');
  await codes.fill('BO-01');
  await codes.press('Enter');

  // Kết quả mong đợi: ô không nhận ký tự thứ 151, hoặc trường báo lỗi 1 đến 150 ký tự và không tạo CR
  if (typed.length > 150) {
    // Bước 2: bấm "Gửi duyệt"
    const submit = screen.getByRole('button', { name: /^(Gửi duyệt|Tạo CR)$/ });
    if (await submit.isEnabled()) await submit.click();
    await expect(page).toHaveURL(/\/cr\/new$/);
    await expect(title).toHaveAttribute('aria-invalid', 'true');
    await expect(title).toHaveAccessibleDescription(/1 đến 150 ký tự/);
  } else {
    expect(typed.length).toBe(150);
  }
});
