import { test, expect } from '@playwright/test';

test('TC-AIC-016 Danh sách chọn mô hình của tác tử soạn giai đoạn 1', async ({ page }) => {
  await page.goto('/p/DA-MAU/settings/claude');
  const screen = page.locator('[data-scr="SCR-20"]');
  await expect(screen).toBeVisible();

  // Bước 1: mở danh sách chọn mô hình cho tác tử soạn giai đoạn 1
  const select = screen.getByLabel('Mô hình cho Tác tử soạn giai đoạn 1');
  await expect(select).toBeVisible();

  // Kết quả mong đợi: mặc định là claude-sonnet-5-5 (mô hình đầu tiên)
  const current = await select.inputValue();
  if (current === '') {
    await expect(select).toHaveAttribute('placeholder', /claude-sonnet-5-5/);
  } else {
    expect(current).toBe('claude-sonnet-5-5');
  }

  // Danh sách chỉ có 2 mô hình đã cấu hình
  await select.click();
  const listbox = page.getByRole('listbox');
  await expect(listbox).toBeVisible();
  const options = (await listbox.getByRole('option').allInnerTexts()).map((s) => s.trim());
  expect([...options].sort()).toEqual(['claude-haiku-5-5', 'claude-sonnet-5-5']);
});
