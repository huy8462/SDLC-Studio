import { test, expect } from '@playwright/test';

test('TC-GAT-018 Trả lại với lý do 10 ký tự', async ({ page }) => {
  await page.goto('/p/DA-MAU/gate/1/sign');
  const screen = page.locator('[data-scr="SCR-11"]');
  await expect(screen).toBeVisible();

  // Bước 1: nhập lý do 10 ký tự
  await screen.getByLabel('Lý do trả lại').fill('Thiếu BO-3');

  // Bước 2: bấm "Trả lại"
  await screen.getByRole('button', { name: 'Trả lại' }).click();

  // Kết quả mong đợi: cổng 1 về Đang soạn
  await expect
    .poll(async () => {
      const res = await page.request.get('/api/v1/projects/DA-MAU/gates');
      const list = (await res.json()) as { gate: number; status: string }[];
      return list.find((g) => g.gate === 1)?.status;
    })
    .toBe('drafting');

  // BRD về Nháp và lý do hiện trong lịch sử cổng (không gian giai đoạn 1, SCR-06)
  await page.goto('/p/DA-MAU/stage/1');
  const stage = page.locator('[data-scr="SCR-06"]');
  await expect(stage).toBeVisible();
  await expect(stage.getByRole('row').filter({ hasText: 'BRD' }).first()).toContainText('Nháp');
  await expect(stage.getByText('Thiếu BO-3').first()).toBeVisible();
});
