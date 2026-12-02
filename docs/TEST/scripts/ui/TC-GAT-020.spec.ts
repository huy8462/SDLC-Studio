import { test, expect } from '@playwright/test';

test('TC-GAT-020 Lý do trả lại 2.001 ký tự không lưu', async ({ page }) => {
  await page.goto('/p/DA-MAU/gate/1/sign');
  const screen = page.locator('[data-scr="SCR-11"]');
  await expect(screen).toBeVisible();

  // Bước 1: nhập lý do 2.001 ký tự (lặp chữ a)
  const reason = screen.getByLabel('Lý do trả lại');
  await reason.fill('a'.repeat(2000));
  await reason.press('End');
  await reason.pressSequentially('a');
  const typed = await reason.inputValue();

  // Bước 2: bấm "Trả lại"
  await screen.getByRole('button', { name: 'Trả lại' }).click();

  // Kết quả mong đợi: không lưu; báo lỗi 10 đến 2.000 ký tự hoặc ô không nhận ký tự thứ 2.001
  if (typed.length > 2000) {
    await expect(reason).toHaveAttribute('aria-invalid', 'true');
    await expect(reason).toHaveAccessibleDescription(/10 đến 2\.000 ký tự/);
    const res = await page.request.get('/api/v1/projects/DA-MAU/gates');
    const list = (await res.json()) as { gate: number; status: string }[];
    expect(list.find((g) => g.gate === 1)?.status).toBe('awaiting_sign');
  } else {
    expect(typed.length).toBe(2000);
  }
});
