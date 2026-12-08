/**
 * Giai đoạn 5 trên web (TSK-140; UC-15.1, UC-15.2, UC-15.4; FR-S5-11) trên bản sao repo SDLC-Studio:
 * kế hoạch P3 trên SCR-53 với bảng TSK, chi tiết một TSK trên SCR-54 (bước thực hiện, gói ngữ cảnh),
 * "Giao việc" bị từ chối kèm mã lỗi khi điều kiện giao chưa đủ, "Tạo CR" mở SCR-16 điền sẵn mã, truy
 * vết FR tới mã nguồn trên SCR-55. Luồng giao, kiểm tra và nhận TSK thật chạy trên sản phẩm ở TSK-141.
 * Mỗi màn hình được kiểm axe; không có vi phạm CSP. Cổng 5 không có tài liệu vẫn nộp được từ SCR-06
 * (TSK-141).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  axeSerious,
  commitFiles,
  ensureProject,
  expect,
  optionalGatesBefore,
  test,
} from './fixtures.js';

test.use({ studioName: 's5' });

test('UC-15.1, UC-15.2, UC-15.4: kế hoạch, chi tiết TSK, truy vết FR', async ({
  page,
  studio,
  csp,
}) => {
  test.setTimeout(240_000);
  const dir = studio.repo('self');
  // Bản sao repo mang trạng thái thật của P3 (Đã nhận sau khi gộp Pha 3): đưa TSK-140 về Sẵn sàng
  // để màn hình còn nút "Giao việc", không phụ thuộc trạng thái kế hoạch trên nhánh chính.
  const tsk = '.sdlc/stages/S5/tasks/TSK-140.yaml';
  const ready = readFileSync(join(dir, tsk), 'utf8')
    .replace(/^status: .*$/m, 'status: ready')
    .replace(/^(branch|mergeCommit): .*\n/gm, '');
  commitFiles(dir, { [tsk]: ready }, 'TSK-140: TSK-140 về Sẵn sàng cho test giao diện');
  await page.goto(`${studio.origin}/projects`);
  await ensureProject(page, studio, 'PHA5', dir);
  const base = `${studio.origin}/p/PHA5/stage/5`;

  await page.goto(`${base}/plans/P3`);
  const plan = page.locator('main[data-scr="SCR-53"]');
  await expect(plan).toHaveAttribute('data-state', 'default');
  await expect(plan.locator('tr[data-task="TSK-140"]')).toBeVisible();

  // Lần mở chi tiết TSK đầu phân tích gói ngữ cảnh (gần 30 giây trên máy Windows chậm): làm ấm trước.
  await page.request.get(`${studio.origin}/api/v1/projects/PHA5/s5/tasks/TSK-140`, {
    headers: { Origin: studio.origin },
    timeout: 180_000,
  });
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
  await expect(page).toHaveURL(/\/cr\/new\?codes?=/);

  await page.goto(`${base}/trace`);
  const trace = page.locator('main[data-scr="SCR-55"]');
  await expect(trace).not.toHaveAttribute('data-state', 'loading', { timeout: 30_000 });
  await expect(trace).toContainText('FR-');
  expect(await axeSerious(page, 'SCR-55')).toEqual([]);
  expect(csp).toEqual([]);
});

test('cổng 5 không có tài liệu: nộp từ SCR-06, kết quả CHK-S5 trên SCR-10', async ({
  page,
  studio,
  csp,
}) => {
  test.setTimeout(120_000);
  const dir = studio.repo('sample');
  await page.goto(`${studio.origin}/projects`);
  await ensureProject(page, studio, 'NODOC', dir);
  commitFiles(dir, optionalGatesBefore(dir, 5), 'TSK-141: cổng 1 đến 4 không bắt buộc');
  await page.goto(`${studio.origin}/p/NODOC/stage/5`);
  const ws = page.locator('main[data-scr="SCR-06"]');
  await expect(ws).not.toHaveAttribute('data-state', 'loading');
  await ws.getByRole('button', { name: 'Nộp vào cổng' }).click();
  const checks = page.locator('main[data-scr="SCR-10"]');
  await expect(checks).toHaveAttribute('data-state', 'default', { timeout: 60_000 });
  await expect(checks).toContainText('CHK-S5-');
  expect(csp).toEqual([]);
});
