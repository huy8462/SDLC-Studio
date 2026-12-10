import { test, expect } from '@playwright/test';

test('TC-S1-003 Người dùng dự kiến 9 ký tự báo ERR-S1-01', async ({ page }) => {
  await page.goto('/p/DA-MAU/stage/1/idea');
  const screen = page.locator('[data-scr="SCR-25"]');
  await expect(screen).toBeVisible();
  const before = await page.request.get('/api/v1/projects/DA-MAU/s1/idea');
  const beforeBody = before.status() === 200 ? await before.text() : '';

  // Bước 1: nhập Người dùng dự kiến 9 ký tự, các trường khác như TC-S1-001
  await screen.getByLabel('Vấn đề').fill('Đội dự án mất nhiều thời gian đối chiếu tài liệu giữa các giai đoạn');
  await screen.getByLabel('Người dùng dự kiến').fill('Chín ký t');
  await screen.getByLabel('Kết quả mong muốn').fill('Mỗi yêu cầu truy vết được tới test case và bản phát hành');
  await screen.getByLabel('Ràng buộc đã biết').fill('Không có');

  // Bước 2: lưu
  await screen.getByRole('button', { name: 'Lưu và sang hỏi đáp làm rõ' }).click();

  // Kết quả mong đợi: báo ERR-S1-01; không lưu
  await expect(page.getByText('Cần nhập đủ 4 trường của phiếu ý tưởng').first()).toBeVisible();
  await expect(page).toHaveURL(/\/stage\/1\/idea$/);
  const after = await page.request.get('/api/v1/projects/DA-MAU/s1/idea');
  expect(after.status() === 200 ? await after.text() : '').toBe(beforeBody);
});
