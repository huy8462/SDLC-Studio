import { test, expect } from '@playwright/test';

test('TC-PRJ-026 Danh sách vai trò ký chỉ gồm vai trò đã cấu hình', async ({ page }) => {
  // Bước 1: mở SCR-19, chọn người dùng B
  await page.goto('/p/DA-MAU/settings/users');
  const screen = page.locator('[data-scr="SCR-19"]');
  await expect(screen).toBeVisible();
  const signRoles = screen.getByLabel('Vai trò ký của Người dùng mẫu B');
  await expect(signRoles).toBeVisible();

  // Bước 2: mở danh sách Vai trò ký
  await signRoles.click();
  const listbox = page.getByRole('listbox');
  await expect(listbox).toBeVisible();

  // Kết quả mong đợi: danh sách chỉ gồm các vai trò đã cấu hình cho 8 cổng
  const expected = [
    'Chủ sản phẩm',
    'Đơn vị nghiệp vụ',
    'Trưởng nhóm BA',
    'Kiến trúc sư trưởng',
    'Trưởng thiết kế',
    'Trưởng nhóm kỹ thuật',
    'Trưởng nhóm kiểm thử',
    'Vận hành',
    'An toàn thông tin',
  ];
  const options = (await listbox.getByRole('option').allInnerTexts()).map((s) => s.trim());
  expect([...options].sort()).toEqual([...expected].sort());

  // Không nhập được tên vai trò khác
  await signRoles.pressSequentially('Vai trò lạ');
  await signRoles.press('Enter');
  await expect(screen.getByText('Vai trò lạ', { exact: true })).toHaveCount(0);
});
