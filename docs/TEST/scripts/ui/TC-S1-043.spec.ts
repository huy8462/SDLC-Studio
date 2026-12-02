import { test, expect } from '@playwright/test';

test('TC-S1-043 Quyết định khác 5 ký tự được lưu', async ({ page }) => {
  // Điều kiện trước: BRD ở Nháp; điểm mở 1 chưa quyết định
  await page.goto('/p/DA-MAU/stage/1/open-items');
  const screen = page.locator('[data-scr="SCR-29"]');
  await expect(screen).toBeVisible();
  await screen.getByRole('button', { name: 'Chọn điểm mở 1' }).or(screen.getByRole('link', { name: 'Chọn điểm mở 1' })).first().click();

  // Bước 1: chọn "Quyết định khác", nhập nội dung 5 ký tự
  const otherRadio = screen.getByRole('radio', { name: 'Quyết định khác' });
  if ((await otherRadio.count()) > 0) {
    await otherRadio.check();
  } else {
    await screen.getByLabel('Phương án được chọn').click();
    await page.getByRole('option', { name: 'Quyết định khác' }).click();
  }
  await screen.getByLabel('Nội dung quyết định khác').fill('Hoãn.');

  // Bước 2: lưu
  await screen.getByRole('button', { name: /^(Lưu quyết định|Ghi quyết định)$/ }).click();

  // Kết quả mong đợi: quyết định "Hoãn." được lưu cho điểm mở 1
  await expect(screen.getByText('Đã ghi quyết định vào BRD')).toBeVisible({ timeout: 30000 });
  await page.reload();
  await expect(screen).toBeVisible();
  await expect(screen.getByText(/Điểm mở 1: Hoãn\./).first()).toBeVisible();
});
