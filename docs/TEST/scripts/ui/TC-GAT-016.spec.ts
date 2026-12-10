import { test, expect } from '@playwright/test';

test('TC-GAT-016 Trả lại không nhập lý do bị từ chối', async ({ page }) => {
  // Điều kiện trước: BRD ở Chờ ký, người dùng A ở SCR-11 của cổng 1
  await page.goto('/p/DA-MAU/gate/1/sign');
  const screen = page.locator('[data-scr="SCR-11"]');
  await expect(screen).toBeVisible();
  const reason = screen.getByLabel('Lý do trả lại');
  await expect(reason).toBeVisible();
  await reason.fill('');

  // Bước 1: bấm "Trả lại" không nhập lý do
  await screen.getByRole('button', { name: 'Trả lại' }).click();

  // Kết quả mong đợi: báo "Cần nhập lý do trả lại"; không lưu; cổng giữ Chờ ký
  await expect(page.getByText('Cần nhập lý do trả lại').first()).toBeVisible();
  const gates = await page.request.get('/api/v1/projects/DA-MAU/gates');
  expect(gates.status()).toBe(200);
  const list = (await gates.json()) as { gate: number; status: string }[];
  expect(list.find((g) => g.gate === 1)?.status).toBe('awaiting_sign');
});
