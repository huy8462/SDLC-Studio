import { test, expect } from '@playwright/test';

test('TC-GAT-017 Lý do trả lại 9 ký tự không lưu', async ({ page }) => {
  await page.goto('/p/DA-MAU/gate/1/sign');
  const screen = page.locator('[data-scr="SCR-11"]');
  await expect(screen).toBeVisible();

  // Bước 1: nhập lý do 9 ký tự
  const reason = screen.getByLabel('Lý do trả lại');
  await reason.fill('Thiếu BO.');

  // Bước 2: bấm "Trả lại"
  await screen.getByRole('button', { name: 'Trả lại' }).click();

  // Kết quả mong đợi: không lưu; trường Lý do trả lại báo lỗi 10 đến 2.000 ký tự
  await expect(reason).toHaveAttribute('aria-invalid', 'true');
  await expect(reason).toHaveAccessibleDescription(/10 đến 2\.000 ký tự/);
  const gates = await page.request.get('/api/v1/projects/DA-MAU/gates');
  const list = (await gates.json()) as { gate: number; status: string }[];
  expect(list.find((g) => g.gate === 1)?.status).toBe('awaiting_sign');
});
