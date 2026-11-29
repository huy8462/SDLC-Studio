/**
 * Luồng UC-1.1 đến UC-1.4 (TSK-032 bước 1) theo `docs/UIUX/flows.yaml`: thiết lập lần đầu (SCR-01),
 * tạo dự án (SCR-02, SCR-03, SCR-04), xem danh sách và tổng quan, gán vai trò (SCR-19), cấu hình dự
 * án (SCR-05). Chạy trên máy chủ riêng chưa thiết lập lần đầu; các test nối tiếp nhau.
 */
import { expect, test } from './fixtures.js';

test.use({ studioName: 'du-an' });
test.describe.configure({ mode: 'serial' });

const scr = (page: import('@playwright/test').Page, id: string) =>
  page.locator(`main[data-scr="${id}"]`);

test.describe('dự án và người dùng', () => {
  test('UC-1.1: thiết lập lần đầu, tạo dự án từ danh sách, tới tổng quan', async ({
    page,
    studio,
    csp,
  }) => {
    await page.goto(`${studio.origin}/setup`);
    await expect(scr(page, 'SCR-01')).toBeVisible();
    await page.getByLabel(/Tên hiển thị/).fill('Huy');
    await page.getByRole('button', { name: 'Bắt đầu' }).click();

    await expect(page).toHaveURL(/\/projects$/);
    await expect(scr(page, 'SCR-02')).toHaveAttribute('data-state', 'empty');
    await page.getByRole('link', { name: 'Tạo dự án' }).first().click();

    await expect(page).toHaveURL(/\/projects\/new$/);
    await expect(scr(page, 'SCR-03')).toBeVisible();
    await page.getByLabel(/Mã dự án/).fill('MAU');
    await page.getByLabel(/Tên dự án/).fill('Dự án mẫu');
    await page.getByLabel(/Đường dẫn repo/).fill(studio.repo('clean'));
    await page.getByRole('button', { name: 'Tạo dự án' }).click();

    await expect(page).toHaveURL(/\/p\/MAU$/);
    await expect(scr(page, 'SCR-04')).toHaveAttribute('data-state', 'default');
    await expect(page.getByText('Tỷ lệ truy vết').first()).toBeVisible();
    expect(csp).toEqual([]);
  });

  test('UC-1.2: danh sách dự án có dự án vừa tạo; mở ra tổng quan', async ({ page, studio }) => {
    await page.goto(`${studio.origin}/projects`);
    await expect(scr(page, 'SCR-02')).toHaveAttribute('data-state', 'default');
    const row = page.getByRole('row').filter({ hasText: 'MAU' });
    await expect(row).toContainText('Dự án mẫu');
    await row.getByRole('link').first().click();
    await expect(page).toHaveURL(/\/p\/MAU$/);
    await expect(scr(page, 'SCR-04')).toHaveAttribute('data-state', 'default');
  });

  test('UC-1.3: từ tổng quan sang người dùng và vai trò; thêm người dùng', async ({
    page,
    studio,
  }) => {
    await page.goto(`${studio.origin}/p/MAU`);
    await page.getByRole('link', { name: 'Người dùng và vai trò' }).click();
    await expect(page).toHaveURL(/\/p\/MAU\/settings\/users$/);
    await expect(scr(page, 'SCR-19')).toHaveAttribute('data-state', 'default');
    await expect(page.getByRole('row').filter({ hasText: 'Huy' })).toContainText('Đang dùng');

    await page.getByRole('button', { name: 'Thêm người dùng' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel(/Tên hiển thị/).fill('Lan');
    await dialog.getByLabel(/Thư điện tử/).fill('lan@example.invalid');
    await dialog.getByRole('button', { name: 'Thêm' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('row').filter({ hasText: 'Lan' })).toContainText('Chỉ ghi tên');
  });

  test('UC-1.4: từ tổng quan sang cấu hình dự án; lưu tên mới có lưu vết', async ({
    page,
    studio,
  }) => {
    await page.goto(`${studio.origin}/p/MAU`);
    await page.getByRole('link', { name: 'Cấu hình dự án' }).click();
    await expect(page).toHaveURL(/\/p\/MAU\/settings$/);
    await expect(scr(page, 'SCR-05')).toHaveAttribute('data-state', 'default');
    await page.getByLabel(/Tên dự án/).fill('Dự án mẫu đã đổi tên');
    await page.getByRole('button', { name: 'Lưu cấu hình' }).click();
    await expect(page.getByText('Đã lưu cấu hình dự án.')).toBeVisible();
    await expect(
      page.getByRole('region', { name: 'Lưu vết thao tác' }).getByText('Sửa cấu hình dự án'),
    ).toBeVisible();

    await page.goto(`${studio.origin}/projects`);
    await expect(page.getByRole('row').filter({ hasText: 'MAU' })).toContainText(
      'Dự án mẫu đã đổi tên',
    );
  });
});
