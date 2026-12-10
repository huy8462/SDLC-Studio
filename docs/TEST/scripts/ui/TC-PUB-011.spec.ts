import { test, expect } from '@playwright/test';

test('TC-PUB-011 Xuất khi chưa chọn tài liệu báo cần ít nhất 1 tài liệu', async ({ page }) => {
  // Điều kiện trước: mở SCR-09 từ SCR-02 (không từ một tài liệu)
  await page.goto('/projects');
  await expect(page.locator('[data-scr="SCR-02"]')).toBeVisible();
  await page.goto('/p/DA-MAU/export');
  const screen = page.locator('[data-scr="SCR-09"]');
  await expect(screen).toBeVisible();

  // Dữ liệu: Tài liệu không chọn, Ngôn ngữ = Tiếng Việt, Định dạng = DOCX (giá trị đang chọn)
  await expect(screen.getByText('Tiếng Việt').first()).toBeVisible();
  await expect(screen.getByText('DOCX').first()).toBeVisible();

  // Bước 1: bấm xuất khi chưa chọn tài liệu
  await screen.getByRole('button', { name: 'Xuất bản' }).click();

  // Kết quả mong đợi: không xuất; trường Tài liệu báo cần ít nhất 1 tài liệu
  await expect(screen.getByText('Chọn ít nhất một tài liệu')).toBeVisible();
  await expect(screen.getByText(/Đã xuất \d+ tệp\./)).toHaveCount(0);
});
