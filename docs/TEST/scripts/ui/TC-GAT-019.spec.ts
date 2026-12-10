import { test, expect } from '@playwright/test';

test('TC-GAT-019 Lý do trả lại 2.000 ký tự lưu được', async ({ page }) => {
  await page.goto('/p/DA-MAU/gate/1/sign');
  const screen = page.locator('[data-scr="SCR-11"]');
  await expect(screen).toBeVisible();

  // Bước 1: nhập lý do 2.000 ký tự (lặp chữ a)
  const reason = screen.getByLabel('Lý do trả lại');
  await reason.fill('a'.repeat(2000));
  await expect(reason).toHaveValue('a'.repeat(2000));

  // Bước 2: bấm "Trả lại"
  await screen.getByRole('button', { name: 'Trả lại' }).click();

  // Kết quả mong đợi: lưu được (cổng 1 về Đang soạn)
  await expect
    .poll(async () => {
      const res = await page.request.get('/api/v1/projects/DA-MAU/gates');
      const list = (await res.json()) as { gate: number; status: string }[];
      return list.find((g) => g.gate === 1)?.status;
    })
    .toBe('drafting');
});
