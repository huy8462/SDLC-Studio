import { test, expect } from '@playwright/test';

test('TC-TRC-009 Lọc ma trận truy vết theo mã BRQ-01', async ({ page }) => {
  // Bước 1: mở SCR-13
  await page.goto('/p/DA-MAU/trace/matrix');
  const screen = page.locator('[data-scr="SCR-13"]');
  await expect(screen).toBeVisible();
  const table = screen.getByRole('table');
  await expect(table.getByRole('row').nth(1)).toBeVisible();

  // Bước 2: lọc theo mã BRQ-01
  await screen.getByLabel('Tìm mã').fill('BRQ-01');

  // Kết quả mong đợi: chỉ còn chuỗi truy vết chứa BRQ-01 (BO, BRQ-01, FR-S1-01 và tầng dưới của FR-S1-01)
  const bodyRows = table.locator('tbody').getByRole('row');
  await expect(bodyRows.first()).toBeVisible();
  await expect(bodyRows.filter({ hasNotText: 'BRQ-01' })).toHaveCount(0);
  await expect(bodyRows.filter({ hasText: 'FR-S1-01' }).first()).toBeVisible();
  await expect(bodyRows.filter({ hasText: /BO-\d+/ }).first()).toBeVisible();
});
