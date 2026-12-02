import { test, expect } from '@playwright/test';

test('TC-PRJ-050 Giá trị mặc định của SCR-05 khi dự án vừa tạo', async ({ page }) => {
  // Bước 1: mở SCR-05
  await page.goto('/p/DA-MAU/settings');
  const screen = page.locator('[data-scr="SCR-05"]');
  await expect(screen).toBeVisible();

  // Bước 2: đọc giá trị mặc định
  await expect(screen.getByLabel('Mức rủi ro')).toHaveValue('Trung bình');
  const roles = (n: number) => screen.getByLabel(`Vai trò ký của cổng ${n}`, { exact: true });
  await expect(roles(1)).toHaveValue('Chủ sản phẩm');
  await expect(roles(2)).toHaveValue('Đơn vị nghiệp vụ, Trưởng nhóm BA');
  await expect(roles(3)).toHaveValue('Kiến trúc sư trưởng');
  await expect(roles(4)).toHaveValue('Đơn vị nghiệp vụ, Trưởng thiết kế');
  await expect(roles(5)).toHaveValue('Trưởng nhóm kỹ thuật');
  await expect(roles(6)).toHaveValue('Trưởng nhóm kiểm thử, Đơn vị nghiệp vụ');
  await expect(roles(7)).toHaveValue('Vận hành, An toàn thông tin');
  await expect(roles(8)).toHaveValue('Vận hành, Đơn vị nghiệp vụ');
  await expect(screen.getByLabel('Số ngày tối đa của tuổi số liệu')).toHaveValue('90');
});
