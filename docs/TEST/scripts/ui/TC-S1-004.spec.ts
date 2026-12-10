import { test, expect } from '@playwright/test';

test('TC-S1-004 Kết quả mong muốn đúng 10 ký tự được lưu', async ({ page }) => {
  await page.goto('/p/DA-MAU/stage/1/idea');
  const screen = page.locator('[data-scr="SCR-25"]');
  await expect(screen).toBeVisible();

  // Bước 1: nhập Kết quả mong muốn đúng 10 ký tự, các trường khác như TC-S1-001
  await screen.getByLabel('Vấn đề').fill('Đội dự án mất nhiều thời gian đối chiếu tài liệu giữa các giai đoạn');
  await screen.getByLabel('Người dùng dự kiến').fill('Chủ sản phẩm và chuyên viên phân tích của ngân hàng mẫu');
  await screen.getByLabel('Kết quả mong muốn').fill('Mười ký tự');
  await screen.getByLabel('Ràng buộc đã biết').fill('Không có');

  // Bước 2: lưu
  await screen.getByRole('button', { name: 'Lưu và sang hỏi đáp làm rõ' }).click();

  // Kết quả mong đợi: phiếu được lưu
  await expect
    .poll(async () => {
      const res = await page.request.get('/api/v1/projects/DA-MAU/s1/idea');
      if (res.status() !== 200) return undefined;
      return ((await res.json()) as { outcome?: string }).outcome;
    })
    .toBe('Mười ký tự');
});
