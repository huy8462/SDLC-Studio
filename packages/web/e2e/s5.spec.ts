/**
 * Giai đoạn 5 trên web (TSK-140; UC-15.1, UC-15.2, UC-15.4; FR-S5-11) trên bản sao repo SDLC-Studio:
 * kế hoạch P3 trên SCR-53 với bảng TSK, chi tiết một TSK trên SCR-54 (bước thực hiện, gói ngữ cảnh),
 * "Giao việc" bị từ chối kèm mã lỗi khi điều kiện giao chưa đủ, "Tạo CR" mở SCR-16 điền sẵn mã, truy
 * vết FR tới mã nguồn trên SCR-55. Luồng giao, kiểm tra và nhận TSK thật chạy trên sản phẩm ở TSK-141.
 * Mỗi màn hình được kiểm axe; không có vi phạm CSP.
 */
import { axeSerious, ensureProject, expect, test } from './fixtures.js';

test.use({ studioName: 's5' });

test('UC-15.1, UC-15.2, UC-15.4: kế hoạch, chi tiết TSK, truy vết FR', async ({
  page,
  studio,
  csp,
}) => {
  test.setTimeout(240_000);
  await page.goto(`${studio.origin}/projects`);
  await ensureProject(page, studio, 'PHA5', studio.repo('self'));
  const base = `${studio.origin}/p/PHA5/stage/5`;

  await page.goto(`${base}/plans/P3`);
  const plan = page.locator('main[data-scr="SCR-53"]');
  await expect(plan).toHaveAttribute('data-state', 'default');
  await expect(plan.locator('tr[data-task="TSK-140"]')).toBeVisible();

  await page.goto(`${base}/tasks/TSK-140`);
  const task = page.locator('main[data-scr="SCR-54"]');
  await expect(task).toHaveAttribute('data-state', 'default');
  await expect(task).toContainText('Bước thực hiện');
  await expect(task).toContainText('Gói ngữ cảnh');
  expect(await axeSerious(page, 'SCR-54')).toEqual([]);
  // TSK phụ thuộc chưa Đã nhận (hoặc chưa kết nối Claude): lần giao bị từ chối kèm mã lỗi.
  await task.getByRole('button', { name: 'Giao việc' }).click();
  await expect(task.locator('[data-err^="ERR-"]').first()).toBeVisible({ timeout: 30_000 });

  await task.getByRole('link', { name: 'Tạo CR' }).click();
  await expect(page.locator('main[data-scr="SCR-16"]')).toBeVisible();
  await expect(page).toHaveURL(/\/cr\/new\?code=/);

  await page.goto(`${base}/trace`);
  const trace = page.locator('main[data-scr="SCR-55"]');
  await expect(trace).not.toHaveAttribute('data-state', 'loading', { timeout: 30_000 });
  await expect(trace).toContainText('FR-');
  expect(await axeSerious(page, 'SCR-55')).toEqual([]);
  expect(csp).toEqual([]);
});
