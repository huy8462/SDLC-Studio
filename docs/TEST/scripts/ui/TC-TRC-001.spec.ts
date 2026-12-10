import { test, expect } from '@playwright/test';

test('TC-TRC-001 Tra cứu BRQ-01 thấy nơi khai báo, tầng trên và tầng dưới', async ({ page }) => {
  // Bước 1: chạy kiểm tra truy vết (nút trên SCR-13)
  await page.goto('/p/DA-MAU/trace/matrix');
  const matrix = page.locator('[data-scr="SCR-13"]');
  await expect(matrix).toBeVisible();
  await matrix.getByRole('button', { name: 'Chạy kiểm tra truy vết' }).click();
  await expect(matrix.getByRole('button', { name: 'Chạy kiểm tra truy vết' })).toBeEnabled();

  // Bước 2: mở SCR-14, nhập BRQ-01
  await page.goto('/p/DA-MAU/trace/codes');
  const screen = page.locator('[data-scr="SCR-14"]');
  await expect(screen).toBeVisible();
  await screen.getByLabel('Mã cần tra').fill('BRQ-01');
  await screen.getByRole('button', { name: 'Tra cứu' }).click();

  // Kết quả mong đợi: nơi khai báo là BRD mục 7
  await expect(screen.getByText(/BRD.*mục 7/).first()).toBeVisible();

  // Tầng dưới có FR-S1-01 kèm tài liệu SRS và mục chứa nó
  await expect(screen.getByText('Tầng dưới').first()).toBeVisible();
  const frRow = screen.getByRole('row').filter({ hasText: 'FR-S1-01' });
  await expect(frRow.first()).toBeVisible();
  await expect(frRow.first()).toContainText(/SRS/);
  await expect(frRow.first()).toContainText(/mục/);

  // Tầng trên có BO mà BRQ-01 ghi
  await expect(screen.getByText(/^BO-\d+/).first()).toBeVisible();
});
