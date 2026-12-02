import { test, expect } from '@playwright/test';

test('TC-CHG-020 Lý do từ chối 9 ký tự không lưu', async ({ page }) => {
  // Điều kiện trước: CR-02 ở Mới
  await page.goto('/p/DA-MAU/cr/CR-02');
  const screen = page.locator('[data-scr="SCR-16"]');
  await expect(screen).toBeVisible();

  // Bước 1: nhập lý do 9 ký tự
  const reason = screen.getByLabel('Lý do từ chối');
  await reason.fill('Không cần');

  // Bước 2: bấm "Từ chối"
  const reject = screen.getByRole('button', { name: 'Từ chối' });
  if (await reject.isEnabled()) await reject.click();

  // Kết quả mong đợi: không lưu; trường Lý do từ chối báo lỗi 10 đến 2.000 ký tự
  await expect(reason).toHaveAttribute('aria-invalid', 'true');
  await expect(reason).toHaveAccessibleDescription(/10 đến 2\.000 ký tự/);
  const res = await page.request.get('/api/v1/projects/DA-MAU/crs/CR-02');
  const cr = (await res.json()) as { status: string };
  expect(cr.status).toBe('new');
});
