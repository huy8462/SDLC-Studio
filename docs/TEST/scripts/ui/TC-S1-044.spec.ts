import { test, expect } from '@playwright/test';

test('TC-S1-044 Ghi chú quyết định 501 ký tự không lưu', async ({ page }) => {
  // Điều kiện trước: BRD ở Nháp
  await page.goto('/p/DA-MAU/stage/1/open-items');
  const screen = page.locator('[data-scr="SCR-29"]');
  await expect(screen).toBeVisible();
  await screen.getByRole('button', { name: 'Chọn điểm mở 1' }).or(screen.getByRole('link', { name: 'Chọn điểm mở 1' })).first().click();

  // Chọn Phương án A
  const optionA = screen.getByRole('radio', { name: /^Phương án A/ });
  if ((await optionA.count()) > 0) {
    await optionA.check();
  } else {
    await screen.getByLabel('Phương án được chọn').click();
    await page.getByRole('option', { name: /^Phương án A/ }).click();
  }

  // Bước 1: nhập ghi chú 501 ký tự (lặp chữ a)
  const note = screen.getByLabel('Ghi chú', { exact: true });
  await note.fill('a'.repeat(500));
  await note.press('End');
  await note.pressSequentially('a');
  const typed = await note.inputValue();

  // Kết quả mong đợi: ô không nhận ký tự thứ 501, hoặc không lưu và trường báo lỗi tối đa 500 ký tự
  if (typed.length > 500) {
    // Bước 2: lưu
    await screen.getByRole('button', { name: /^(Lưu quyết định|Ghi quyết định)$/ }).click();
    await expect(note).toHaveAttribute('aria-invalid', 'true');
    await expect(note).toHaveAccessibleDescription(/Tối đa 500 ký tự/);
    await expect(screen.getByText('Đã ghi quyết định vào BRD')).toHaveCount(0);
  } else {
    expect(typed.length).toBe(500);
  }
});
