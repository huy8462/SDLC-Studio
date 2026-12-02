import { test, expect } from '@playwright/test';

test('TC-S1-005 Ràng buộc đã biết 5.000 ký tự được lưu đủ', async ({ page }) => {
  const text5000 = 'a'.repeat(5000);
  await page.goto('/p/DA-MAU/stage/1/idea');
  const screen = page.locator('[data-scr="SCR-25"]');
  await expect(screen).toBeVisible();

  // Bước 1: nhập dữ liệu (Ràng buộc đã biết 5.000 ký tự lặp chữ a)
  await screen.getByLabel('Vấn đề').fill('Đội dự án mất nhiều thời gian đối chiếu tài liệu giữa các giai đoạn');
  await screen.getByLabel('Người dùng dự kiến').fill('Chủ sản phẩm và chuyên viên phân tích của ngân hàng mẫu');
  await screen.getByLabel('Kết quả mong muốn').fill('Mỗi yêu cầu truy vết được tới test case và bản phát hành');
  await screen.getByLabel('Ràng buộc đã biết').fill(text5000);

  // Bước 2: lưu
  await screen.getByRole('button', { name: 'Lưu và sang hỏi đáp làm rõ' }).click();

  // Kết quả mong đợi: phiếu được lưu, trường lưu đủ 5.000 ký tự
  await expect
    .poll(async () => {
      const res = await page.request.get('/api/v1/projects/DA-MAU/s1/idea');
      if (res.status() !== 200) return undefined;
      return ((await res.json()) as { constraints?: string }).constraints?.length;
    })
    .toBe(5000);
});
