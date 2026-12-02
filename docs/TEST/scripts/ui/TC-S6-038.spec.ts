import { test, expect } from '@playwright/test';

test('TC-S6-038 Tiêu đề DEF 151 ký tự không được nhận', async ({ page }) => {
  // Điều kiện trước: đang tạo DEF trên SCR-62
  await page.goto('/p/DA-MAU/stage/6/defects');
  const screen = page.locator('[data-scr="SCR-62"]');
  await expect(screen).toBeVisible();
  await screen.getByRole('button', { name: 'Ghi DEF' }).or(screen.getByRole('link', { name: 'Ghi DEF' })).first().click();

  // Bước 1: nhập tiêu đề 151 ký tự (lặp chữ a)
  const title = page.getByLabel('Tiêu đề');
  await expect(title).toBeVisible();
  await title.fill('a'.repeat(150));
  await title.press('End');
  await title.pressSequentially('a');
  const typed = await title.inputValue();

  // Kết quả mong đợi: ô không nhận ký tự thứ 151, hoặc không lưu và trường báo lỗi 5 đến 150 ký tự
  if (typed.length > 150) {
    // Bước 2: lưu
    await page.getByRole('button', { name: 'Lưu DEF' }).click();
    await expect(title).toHaveAttribute('aria-invalid', 'true');
    await expect(title).toHaveAccessibleDescription(/5 đến 150 ký tự/);
  } else {
    expect(typed.length).toBe(150);
  }
});
