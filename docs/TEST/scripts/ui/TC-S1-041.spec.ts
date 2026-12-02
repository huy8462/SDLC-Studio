import { test, expect } from '@playwright/test';

test('TC-S1-041 Chọn phương án khi BRD đã ký báo ERR-S1-03 và mở SCR-16', async ({ page }) => {
  // Điều kiện trước: BRD ở Đã ký
  // Bước 1: mở SCR-29, chọn phương án cho điểm mở 2
  await page.goto('/p/DA-MAU/stage/1/open-items');
  const screen = page.locator('[data-scr="SCR-29"]');
  await expect(screen).toBeVisible();
  await screen.getByRole('button', { name: 'Chọn điểm mở 2' }).or(screen.getByRole('link', { name: 'Chọn điểm mở 2' })).first().click();
  const optionC = screen.getByRole('radio', { name: /^Phương án C/ });
  if ((await optionC.count()) > 0) {
    await optionC.check();
  } else {
    await screen.getByLabel('Phương án được chọn').click();
    await page.getByRole('option', { name: /^Phương án C/ }).click();
  }

  // Bước 2: lưu
  await screen.getByRole('button', { name: /^(Lưu quyết định|Ghi quyết định)$/ }).click();

  // Kết quả mong đợi: báo "BRD đã ký; cần có yêu cầu thay đổi" (ERR-S1-03); không lưu quyết định
  await expect(page.getByText('BRD đã ký; cần có yêu cầu thay đổi').first()).toBeVisible();
  await expect(screen.getByText('Đã ghi quyết định vào BRD')).toHaveCount(0);

  // SCR-16 mở với mã liên quan
  const toCr = page.getByRole('link', { name: 'Tạo CR' }).or(page.getByRole('button', { name: 'Tạo CR' }));
  if (!/\/cr\/new/.test(page.url())) await toCr.first().click();
  await expect(page).toHaveURL(/\/p\/DA-MAU\/cr\/new/);
  await expect(page.locator('[data-scr="SCR-16"]')).toBeVisible();
});
