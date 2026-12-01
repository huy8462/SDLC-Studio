/**
 * Luồng giai đoạn 4 của Pha 2 (TSK-110; UC-14.3, FR-S4-05, FR-S4-06) trên bản sao repo SDLC-Studio:
 * mở prototype của một SCR trên SCR-50 (iframe sandbox, tệp do máy chủ phục vụ chỉ đọc), ghi một
 * nhận xét, thấy nhận xét trong danh sách Mới. Không có vi phạm CSP ở trang chính.
 */
import { api, ensureProject, expect, test } from './fixtures.js';

test.use({ studioName: 's4' });

test('UC-14.3: mở prototype và ghi nhận xét', async ({ page, studio, csp }) => {
  test.setTimeout(240_000);
  await page.goto(`${studio.origin}/projects`);
  await ensureProject(page, studio, 'PHA2', studio.repo('self'));

  await page.goto(`${studio.origin}/p/PHA2/stage/4/prototype/SCR-02`);
  const main = page.locator('main[data-scr="SCR-50"]');
  await expect(main).toHaveAttribute('data-state', 'default');
  const frame = main.locator('iframe');
  await expect(frame).toHaveAttribute('sandbox', 'allow-scripts');
  // Trang của prototype nạp được trong iframe (qua mã thông hành của đường dẫn).
  await expect(page.frameLocator('main[data-scr="SCR-50"] iframe').locator('body')).not.toBeEmpty();

  const text = 'Nút tạo dự án nên nằm bên phải tiêu đề.';
  await main.getByLabel('Nội dung nhận xét').fill(text);
  await main.getByRole('button', { name: 'Gửi', exact: true }).click();
  // Lưu xong thì ô nhận xét được xóa và nhận xét hiện ở thẻ Mới.
  await expect(main.getByLabel('Nội dung nhận xét')).toHaveValue('', { timeout: 30_000 });
  await expect(main.getByRole('region', { name: 'Nhận xét', exact: true })).toContainText(text);
  const comments = (await api(page, studio, 'GET', '/projects/PHA2/s4/comments')) as {
    scr: string;
    content: string;
    status: string;
  }[];
  expect(comments.some((c) => c.scr === 'SCR-02' && c.content === text && c.status === 'new')).toBe(
    true,
  );
  expect(csp).toEqual([]);
});
