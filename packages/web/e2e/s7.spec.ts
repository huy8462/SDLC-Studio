/**
 * Luồng go-live của giai đoạn 7 trên máy chủ thật (TSK-168): tạo REL trên SCR-73, checklist SCR-70,
 * diễn tập rollback SCR-71, lập gói bằng chứng SCR-72; SCR-68 và SCR-69 ở trạng thái rỗng. Mỗi màn hình
 * được kiểm axe; không có vi phạm mức critical, serious. Ghi triển khai khi cổng 7 chưa ký: ERR-S7-08.
 */
import {
  api,
  axeSerious,
  commitFiles,
  ensureProject,
  expect,
  optionalGatesBefore,
  test,
} from './fixtures.js';

const ENVS = `environments:
  - name: SIT
    kind: sit
    address: http://sit.example.vn:4700
    isProduction: false
    usesSampleData: true
`;

test('go-live giai đoạn 7: REL, checklist, diễn tập, gói bằng chứng; axe trên SCR-68 đến 73', async ({
  page,
  studio,
}) => {
  test.setTimeout(300_000);
  const dir = studio.repo('sample');
  await page.goto(`${studio.origin}/projects`);
  await ensureProject(page, studio, 'GOLIVE', dir);
  commitFiles(
    dir,
    { ...optionalGatesBefore(dir, 7), '.sdlc/project/environments.yaml': ENVS },
    'TSK-168: môi trường SIT cho luồng go-live',
  );
  const o = `${studio.origin}/p/GOLIVE/stage/7`;

  // SCR-68, SCR-69: chưa có văn bản cho phép, chưa có phát hiện.
  await page.goto(`${o}/permits`);
  await expect(page.locator('main[data-scr="SCR-68"]')).toHaveAttribute(
    'data-state',
    /empty|default/,
  );
  expect(await axeSerious(page, 'SCR-68')).toEqual([]);
  await page.goto(`${o}/findings`);
  await expect(page.locator('main[data-scr="SCR-69"]')).toHaveAttribute(
    'data-state',
    /empty|default/,
  );
  expect(await axeSerious(page, 'SCR-69')).toEqual([]);

  // SCR-73: tạo REL-0.1.0 trên bản build b7.
  await page.goto(`${o}/releases`);
  const rels = page.locator('main[data-scr="SCR-73"]');
  await rels.getByRole('button', { name: 'Tạo bản phát hành' }).click();
  await rels.getByRole('textbox', { name: 'Số phiên bản' }).fill('0.1.0');
  await rels.getByRole('textbox', { name: /Bản build/ }).fill('b7');
  await rels.getByRole('button', { name: 'Tạo', exact: true }).click();
  await expect(rels.locator('tr[data-rel="REL-0.1.0"]')).toBeVisible();
  expect(await axeSerious(page, 'SCR-73')).toEqual([]);

  // SCR-70: checklist của REL có mục ops_docs theo cổng 8.
  await page.goto(`${o}/checklist?rel=REL-0.1.0`);
  const cl = page.locator('main[data-scr="SCR-70"]');
  await expect(cl.locator('tr[data-item="ops_docs"]')).toBeVisible();
  expect(await axeSerious(page, 'SCR-70')).toEqual([]);

  // SCR-71: một biên bản diễn tập đạt (ghi bằng API), bảng hiện số phút thực tế.
  await api(page, studio, 'POST', '/projects/GOLIVE/s7/drills', {
    build: 'b7',
    environment: 'SIT',
    performedBy: 'Huy',
    date: '2026-12-02',
    actualMinutes: 12,
    passed: true,
  });
  await page.goto(`${o}/rollback`);
  const drills = page.locator('main[data-scr="SCR-71"]');
  await expect(drills.getByTestId('drills')).toContainText('12');
  expect(await axeSerious(page, 'SCR-71')).toEqual([]);

  // SCR-72: lập gói bằng chứng, có 9 thành phần và liên kết tải tệp.
  await page.goto(`${o}/evidence?rel=REL-0.1.0`);
  const ev = page.locator('main[data-scr="SCR-72"]');
  await ev.getByRole('button', { name: 'Lập gói' }).click();
  await expect(ev.getByTestId('evidence').locator('tbody tr')).toHaveCount(9, { timeout: 60_000 });
  await expect(ev.getByRole('link', { name: /Tải tệp/ })).toBeVisible();
  expect(await axeSerious(page, 'SCR-72')).toEqual([]);

  // Cổng 7 chưa Đã ký: ghi triển khai bị từ chối ERR-S7-08.
  await expect(
    api(page, studio, 'POST', '/projects/GOLIVE/s7/releases/REL-0.1.0/deployment', {
      success: true,
      rolledBack: false,
      deployedAt: '2026-12-02T10:00:00Z',
      result: 'Đã triển khai',
    }),
  ).rejects.toThrow('ERR-S7-08');
});
