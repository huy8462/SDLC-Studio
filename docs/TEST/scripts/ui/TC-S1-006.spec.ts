import { test, expect } from '@playwright/test';

test('TC-S1-006 Ràng buộc đã biết 5.001 ký tự không được lưu', async ({ page }) => {
  await page.goto('/p/DA-MAU/stage/1/idea');
  const screen = page.locator('[data-scr="SCR-25"]');
  await expect(screen).toBeVisible();

  // Bước 1: nhập dữ liệu (Ràng buộc đã biết 5.001 ký tự lặp chữ a)
  await screen.getByLabel('Vấn đề').fill('Đội dự án mất nhiều thời gian đối chiếu tài liệu giữa các giai đoạn');
  await screen.getByLabel('Người dùng dự kiến').fill('Chủ sản phẩm và chuyên viên phân tích của ngân hàng mẫu');
  await screen.getByLabel('Kết quả mong muốn').fill('Mỗi yêu cầu truy vết được tới test case và bản phát hành');
  const constraints = screen.getByLabel('Ràng buộc đã biết');
  await constraints.fill('a'.repeat(5000));
  await constraints.press('End');
  await constraints.pressSequentially('a');
  const typed = await constraints.inputValue();

  // Bước 2: lưu
  await screen.getByRole('button', { name: 'Lưu và sang hỏi đáp làm rõ' }).click();

  // Kết quả mong đợi: báo ERR-S1-01 hoặc ô không nhận ký tự thứ 5.001; không lưu chuỗi quá dài
  if (typed.length > 5000) {
    await expect(page.getByText('Cần nhập đủ 4 trường của phiếu ý tưởng').first()).toBeVisible();
  } else {
    expect(typed.length).toBe(5000);
  }
  const res = await page.request.get('/api/v1/projects/DA-MAU/s1/idea');
  if (res.status() === 200) {
    const idea = (await res.json()) as { constraints?: string };
    expect((idea.constraints ?? '').length).toBeLessThanOrEqual(5000);
  }
});
