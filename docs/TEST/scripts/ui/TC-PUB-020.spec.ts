import { test, expect } from '@playwright/test';

test('TC-PUB-020 SCR-21 hiện gói ngân hàng và nội dung gói', async ({ page }) => {
  // Bước 1: mở SCR-21
  await page.goto('/p/DA-MAU/settings/pack');
  const screen = page.locator('[data-scr="SCR-21"]');
  await expect(screen).toBeVisible();

  // Kết quả mong đợi: gói đang dùng là gói ngân hàng
  await expect(screen.getByText('Gói đang dùng').first()).toBeVisible();
  await expect(screen.getByText(/ngân hàng/i).first()).toBeVisible();

  // Danh sách template theo loại tài liệu
  await screen.getByRole('tab', { name: 'Template' }).click();
  await expect(screen.getByRole('columnheader', { name: 'Loại tài liệu' })).toBeVisible();
  await expect(screen.getByRole('tabpanel').getByRole('row').nth(1)).toBeVisible();

  // Bảng thuật ngữ có cặp Việt, Anh
  await screen.getByRole('tab', { name: 'Bảng thuật ngữ' }).click();
  await expect(screen.getByRole('columnheader', { name: 'Thuật ngữ chuẩn' })).toBeVisible();
  await expect(screen.getByRole('columnheader', { name: 'Tiếng Anh' })).toBeVisible();
  await expect(screen.getByRole('tabpanel').getByRole('row').nth(1)).toBeVisible();

  // Danh mục từ mơ hồ
  await screen.getByRole('tab', { name: 'Từ mơ hồ' }).click();
  await expect(screen.getByRole('tabpanel').getByRole('row').nth(1)).toBeVisible();

  // Danh sách CHK bổ sung
  await screen.getByRole('tab', { name: 'CHK bổ sung' }).click();
  await expect(screen.getByRole('tabpanel').getByText(/CHK-/).first()).toBeVisible();
});
