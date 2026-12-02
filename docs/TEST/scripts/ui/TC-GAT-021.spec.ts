import { test, expect } from '@playwright/test';

test('TC-GAT-021 Ghi chú của người ký 2.001 ký tự không lưu', async ({ page }) => {
  await page.goto('/p/DA-MAU/gate/1/sign');
  const screen = page.locator('[data-scr="SCR-11"]');
  await expect(screen).toBeVisible();

  // Bước 1: nhập ghi chú 2.001 ký tự (lặp chữ a)
  const note = screen.getByLabel('Ghi chú của người ký');
  await note.fill('a'.repeat(2000));
  await note.press('End');
  await note.pressSequentially('a');
  const typed = await note.inputValue();

  // Bước 2: bấm "Duyệt" khi ghi chú dài hơn 2.000 ký tự
  if (typed.length > 2000) {
    await screen.getByRole('button', { name: 'Duyệt' }).click();

    // Kết quả mong đợi: không lưu; trường Ghi chú báo lỗi tối đa 2.000 ký tự
    await expect(note).toHaveAttribute('aria-invalid', 'true');
    await expect(note).toHaveAccessibleDescription(/2\.000 ký tự/);
    const res = await page.request.get('/api/v1/projects/DA-MAU/gates');
    const list = (await res.json()) as { gate: number; status: string }[];
    expect(list.find((g) => g.gate === 1)?.status).toBe('awaiting_sign');
  } else {
    // Ô nhập không nhận ký tự thứ 2.001
    expect(typed.length).toBe(2000);
  }
});
