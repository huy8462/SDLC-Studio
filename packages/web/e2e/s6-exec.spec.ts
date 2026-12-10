/**
 * Luồng SIT, UAT của Pha 3 (TSK-140; UC-16.3 đến UC-16.5; FR-S6-08 đến FR-S6-14, FR-S6-17) trên dự
 * án mẫu: cổng 5 đặt không bắt buộc để phần thực hiện của giai đoạn 6 mở; môi trường SIT là chính máy
 * chủ `sdlc serve` của luồng. Chạy một đợt SIT trên SCR-60 (một TC thủ công), nhập kết quả Không đạt
 * trên SCR-61, ghi DEF trên SCR-62 rồi chuyển Không phải lỗi, ghi UAT một UC trên SCR-63, lập biên
 * bản nghiệm thu trên SCR-64; môi trường SIT khai báo trên SCR-65 (TSK-145); SCR-66, SCR-67 kiểm axe (TSK-162). Mỗi màn hình được kiểm axe ở trạng thái có dữ liệu; không có vi phạm
 * CSP.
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

test.use({ studioName: 's6-exec' });

const CICD = `---
sdlc: 1
id: REL-CICD
type: RELEASE
stage: 7
title: Quy trình CI/CD
language: vi
version: "0.1"
---
# Quy trình CI/CD

## 1. Các bước

| Thứ tự | Bước | Lệnh hoặc công việc | Điều kiện chạy | Kết quả khi lỗi |
|---|---|---|---|---|
| 1 | Build và unit test | \`npm run build && npm test\` | Mọi commit | Dừng |
`;
const PERF_SCENARIOS = `scenarios:
  - nfr: NFR-09
    script: NFR-09.js
    targetLoad: 1
    durationSeconds: 120
    metric: http_req_duration.p(95)
    comparator: lte
    threshold: '2000'
    unit: ms
`;
const PERF_RESULTS = `results:
  - nfr: NFR-09
    scenario: docs/RELEASE/perf/NFR-09.js
    build: 1.0.0-rc.1
    environment: sit-local
    sizing: ''
    metric: http_req_duration.p(95)
    comparator: lte
    threshold: '2000'
    measured: '2400.5'
    passed: false
    at: '2026-12-02T10:00:00Z'
`;

const front = (id: string, title: string) => `---
sdlc: 1
id: ${id}
type: TEST
stage: 6
title: ${title}
language: vi
version: "0.1"
---
# ${title}

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 02/12/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |
`;

const TESTS = `${front('TEST-E2E', 'Test case kiểm thử giao diện')}
## 1. Test case

<!-- sdlc:table declares=TC -->
| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |
|---|---|---|---|---|---|---|---|---|
| TC-COR-001 | FR-COR-01 | Đã có dự án | Mã mẫu | 1. Mở danh sách. 2. Tạo mục | 1. Thấy danh sách. 2. Mục mới có trong danh sách | Thuận | Thủ công | Nên có |
`;

const UAT = `${front('TEST-UAT', 'Kịch bản UAT')}
## 1. UC-01 Tạo mục

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Người dùng mở danh sách mục | Thấy danh sách | FR-COR-01 |
`;

test('UC-16.3 đến UC-16.5: đợt SIT, DEF, UAT, biên bản nghiệm thu', async ({
  page,
  studio,
  csp,
}) => {
  test.setTimeout(300_000);
  const dir = studio.repo('sample');
  await page.goto(`${studio.origin}/projects`);
  await ensureProject(page, studio, 'SIT', dir);
  // Cổng 1 đến 5 không bắt buộc (dự án mẫu chưa có giai đoạn 5) để phần thực hiện của giai đoạn 6 mở.
  commitFiles(
    dir,
    {
      ...optionalGatesBefore(dir, 6),
      'docs/TEST/test-case-e2e.vi.md': TESTS,
      'docs/TEST/kich-ban-uat.vi.md': UAT,
    },
    'TSK-140: dữ liệu mẫu cho SIT, UAT',
  );
  const base = `${studio.origin}/p/SIT/stage/6`;

  // SCR-65 (TSK-145): khai báo môi trường SIT là chính máy chủ của luồng.
  await page.goto(`${studio.origin}/p/SIT/stage/7/environments`);
  const envs = page.locator('main[data-scr="SCR-65"]');
  await expect(envs).toHaveAttribute('data-state', 'empty');
  await envs.getByRole('button', { name: 'Thêm môi trường' }).click();
  await envs.getByRole('textbox', { name: 'Môi trường' }).fill('sit-local');
  await envs.getByRole('textbox', { name: 'Địa chỉ' }).fill(studio.origin);
  await envs.getByLabel('Dùng dữ liệu mẫu').check();
  await envs.getByRole('button', { name: 'Lưu' }).click();
  await expect(envs.locator('tr[data-env="sit-local"]')).toBeVisible();
  expect(await axeSerious(page, 'SCR-65')).toEqual([]);

  // SCR-66, SCR-67 (TSK-162): quy trình triển khai có bảng các bước của tài liệu CI/CD; hiệu năng có
  // một kịch bản và một lần đo không đạt (nút Tạo DEF, Tạo CR).
  commitFiles(
    dir,
    {
      'docs/RELEASE/ci-cd.vi.md': CICD,
      'docs/RELEASE/perf/scenarios.yaml': PERF_SCENARIOS,
      '.sdlc/stages/S7/perf/1.0.0-rc.1.yaml': PERF_RESULTS,
    },
    'TSK-162: tài liệu CI/CD, kịch bản tải và kết quả đo mẫu',
  );
  await page.goto(`${studio.origin}/p/SIT/stage/7/pipeline`);
  const pipeline = page.locator('main[data-scr="SCR-66"]');
  await expect(pipeline).toHaveAttribute('data-state', 'default');
  await expect(pipeline.getByTestId('pipeline-steps')).toContainText('npm test');
  expect(await axeSerious(page, 'SCR-66')).toEqual([]);
  await page.goto(`${studio.origin}/p/SIT/stage/7/performance`);
  const perf = page.locator('main[data-scr="SCR-67"]');
  await expect(perf).toHaveAttribute('data-state', 'default');
  await expect(perf.getByRole('link', { name: 'Tạo DEF cho NFR-09' })).toBeVisible();
  expect(await axeSerious(page, 'SCR-67')).toEqual([]);

  // SCR-60: chạy một đợt SIT trên bản build 1.0.0-rc.1.
  await page.goto(`${base}/runs`);
  const runs = page.locator('main[data-scr="SCR-60"]');
  await expect(runs).toHaveAttribute('data-state', 'empty');
  await runs.getByLabel('Bản build').fill('1.0.0-rc.1');
  await expect(runs.getByLabel('Môi trường')).toHaveValue('sit-local');
  await runs.getByRole('button', { name: 'Bắt đầu đợt chạy' }).click();
  await expect(page).toHaveURL(/\/stage\/6\/runs\/1$/, { timeout: 60_000 });
  await expect(runs).toHaveAttribute('data-state', 'default');
  const row = runs.locator('tr[data-tc="TC-COR-001"]');
  await expect(row).toContainText('Chờ nhập');
  expect(await axeSerious(page, 'SCR-60')).toEqual([]);

  // SCR-61: bước 2 Không đạt, kèm nhận xét.
  await row.getByRole('link', { name: 'Nhập kết quả' }).click();
  const manual = page.locator('main[data-scr="SCR-61"]');
  await expect(manual).toHaveAttribute('data-state', 'default');
  const step1 = manual.locator('[data-step="1"]');
  const step2 = manual.locator('[data-step="2"]');
  await step1.getByLabel('Đạt', { exact: true }).check();
  await step2.getByLabel('Không đạt').check();
  await step2.getByLabel('Nhận xét').fill('Mục mới không hiện trong danh sách');
  // Tệp bằng chứng (TSK-146): tải lên ngay khi chọn, có liên kết tải về.
  await manual.locator('input[type="file"]').setInputFiles({
    name: 'man-hinh.png',
    mimeType: 'image/png',
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]),
  });
  const evidenceLink = manual.locator('[data-field="evidence"] a');
  await expect(evidenceLink).toHaveCount(1);
  const download = await page.request.get(
    `${studio.origin}${(await evidenceLink.getAttribute('href')) ?? ''}`,
  );
  expect(download.status()).toBe(200);
  expect(download.headers()['content-type']).toContain('image/png');
  expect(await axeSerious(page, 'SCR-61')).toEqual([]);
  await manual.getByRole('button', { name: 'Lưu kết quả' }).click();
  await expect(manual).toContainText('Kết quả TC: Không đạt');

  // SCR-62: Ghi DEF điền sẵn từ bước không đạt, rồi chuyển Không phải lỗi.
  await manual.getByRole('link', { name: 'Ghi DEF từ bước không đạt' }).click();
  const defects = page.locator('main[data-scr="SCR-62"]');
  await expect(defects.getByLabel('Mã yêu cầu').first()).toHaveValue('FR-COR-01');
  // Tiêu đề bắt buộc từ DEF-P4-056 (TSK-154).
  await defects
    .getByRole('textbox', { name: 'Tiêu đề' })
    .fill('Mục mới không hiện trong danh sách');
  await defects.getByLabel('Mức nghiêm trọng').selectOption('low');
  await defects.getByRole('button', { name: 'Lưu DEF' }).click();
  await expect(page).toHaveURL(/\/stage\/6\/defects\/DEF-001$/, { timeout: 30_000 });
  const detail = defects.getByTestId('defect-detail');
  await expect(detail).toContainText('Mới');
  expect(await axeSerious(page, 'SCR-62')).toEqual([]);
  await detail.getByLabel('Chuyển sang').selectOption('not_a_defect');
  await detail.getByLabel('Lý do').fill('Danh sách cần tải lại, đúng thiết kế hiện tại');
  await detail.getByRole('button', { name: 'Áp dụng' }).click();
  await expect(defects.locator('tr[data-def="DEF-001"]')).toContainText('Không phải lỗi');

  // SCR-63: UAT UC-01 trên bản build.
  await page.goto(`${base}/uat/UC-01?build=1.0.0-rc.1`);
  const uat = page.locator('main[data-scr="SCR-63"]');
  await expect(uat).toHaveAttribute('data-state', 'default');
  await uat.getByRole('button', { name: 'Bắt đầu phiên UAT' }).click();
  const session = uat.getByTestId('uat-session');
  await session.locator('[data-step="1"]').getByLabel('Đạt', { exact: true }).check();
  expect(await axeSerious(page, 'SCR-63')).toEqual([]);
  await session.getByRole('button', { name: 'Lưu kết quả' }).click();
  await expect(uat.locator('tr[data-uc="UC-01"]')).toContainText('Đạt');

  // SCR-64: lập biên bản nghiệm thu cho bản build.
  await uat.getByRole('link', { name: 'Lập biên bản nghiệm thu' }).click();
  const acc = page.locator('main[data-scr="SCR-64"]');
  await expect(acc).toHaveAttribute('data-state', 'empty');
  await acc.getByRole('button', { name: 'Lập biên bản' }).click();
  await expect(acc).toHaveAttribute('data-state', 'default', { timeout: 30_000 });
  await expect(acc).toContainText('UC-01');
  await expect(acc).toContainText('bản build 1.0.0-rc.1');
  expect(await axeSerious(page, 'SCR-64')).toEqual([]);

  // Ma trận độ phủ có kết quả lần chạy gần nhất.
  const cov = (await api(page, studio, 'GET', '/projects/SIT/s6/coverage')) as {
    rows: { code: string; lastResult?: string }[];
  };
  expect(cov.rows.find((r) => r.code === 'FR-COR-01')?.lastResult).toBe('fail');
  expect(csp).toEqual([]);
});
