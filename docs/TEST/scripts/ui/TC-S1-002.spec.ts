import { test, expect } from '@playwright/test';

test('TC-S1-002 Phiếu ý tưởng thiếu Vấn đề báo ERR-S1-01', async ({ page }) => {
  await page.goto('/p/DA-MAU/stage/1/idea');
  const screen = page.locator('[data-scr="SCR-25"]');
  await expect(screen).toBeVisible();
  const before = await page.request.get('/api/v1/projects/DA-MAU/s1/idea');
  const beforeBody = before.status() === 200 ? await before.text() : '';

  // Bước 1: để trống Vấn đề, các trường khác như TC-S1-001
  await screen.getByLabel('Vấn đề').fill('');
  await screen.getByLabel('Người dùng dự kiến').fill('Chủ sản phẩm và chuyên viên phân tích của ngân hàng mẫu');
  await screen.getByLabel('Kết quả mong muốn').fill('Mỗi yêu cầu truy vết được tới test case và bản phát hành');
  await screen.getByLabel('Ràng buộc đã biết').fill('Không có');

  // Bước 2: lưu
  await screen.getByRole('button', { name: 'Lưu và sang hỏi đáp làm rõ' }).click();

  // Kết quả mong đợi: báo "Cần nhập đủ 4 trường của phiếu ý tưởng"; không lưu
  await expect(page.getByText('Cần nhập đủ 4 trường của phiếu ý tưởng').first()).toBeVisible();
  await expect(page).toHaveURL(/\/stage\/1\/idea$/);
  const after = await page.request.get('/api/v1/projects/DA-MAU/s1/idea');
  expect(after.status() === 200 ? await after.text() : '').toBe(beforeBody);
});
