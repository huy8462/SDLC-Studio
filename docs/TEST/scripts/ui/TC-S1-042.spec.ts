import { test, expect } from '@playwright/test';

test('TC-S1-042 Quyết định khác 4 ký tự không lưu', async ({ page }) => {
  // Điều kiện trước: BRD ở Nháp; điểm mở 1 chưa quyết định
  await page.goto('/p/DA-MAU/stage/1/open-items');
  const screen = page.locator('[data-scr="SCR-29"]');
  await expect(screen).toBeVisible();
  await screen.getByRole('button', { name: 'Chọn điểm mở 1' }).or(screen.getByRole('link', { name: 'Chọn điểm mở 1' })).first().click();

  // Bước 1: chọn "Quyết định khác", nhập nội dung 4 ký tự
  const otherRadio = screen.getByRole('radio', { name: 'Quyết định khác' });
  if ((await otherRadio.count()) > 0) {
    await otherRadio.check();
  } else {
    await screen.getByLabel('Phương án được chọn').click();
    await page.getByRole('option', { name: 'Quyết định khác' }).click();
  }
  const other = screen.getByLabel('Nội dung quyết định khác');
  await other.fill('Hoãn');

  // Bước 2: lưu
  await screen.getByRole('button', { name: /^(Lưu quyết định|Ghi quyết định)$/ }).click();

  // Kết quả mong đợi: không lưu; trường Nội dung quyết định khác báo lỗi 5 đến 2.000 ký tự
  await expect(other).toHaveAttribute('aria-invalid', 'true');
  await expect(other).toHaveAccessibleDescription(/5 đến 2\.000 ký tự/);
  await expect(screen.getByText('Đã ghi quyết định vào BRD')).toHaveCount(0);
});
