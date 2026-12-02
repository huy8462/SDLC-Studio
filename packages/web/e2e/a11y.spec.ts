/**
 * Kiểm axe-core trên 8 màn hình của Pha 0 (TSK-032 bước 2; NFR-17): SCR-01 đến 05, 07, 19, 20, cùng
 * các màn hình của Pha 1 (SCR-06, 08 đến 16, 18, 21 đến 23, 25 đến 29, 31 đến 37) và SCR-17 (TSK-116), màn hình của Pha 3 (SCR-56, TSK-120; SCR-53 trên kế hoạch P0 đến P3 của repo SDLC-Studio, TSK-125). Mỗi
 * màn hình được tìm theo `data-scr` ở phần tử gốc, đợi hết trạng thái đang tải, rồi kiểm; không
 * được có vi phạm mức critical hoặc serious. Chạy trên máy chủ riêng để thấy SCR-01 trước khi thiết
 * lập lần đầu. Màn hình của Pha 2 (SCR-39 đến 52, 57 đến 59; TSK-110) kiểm trên bản sao repo
 * SDLC-Studio có thêm phương án kiến trúc và test case mẫu để các màn hình ở trạng thái có dữ liệu.
 * SCR-54, SCR-55 (`s5.spec.ts`), SCR-60 đến SCR-64 (`s6-exec.spec.ts`) và SCR-17 có dữ liệu
 * (`usage.spec.ts`) được kiểm axe trong luồng của chúng (TSK-140). Màn hình của Pha 4 SCR-65 đến SCR-80
 * được kiểm axe ở trạng thái có dữ liệu trong luồng giai đoạn 8 rồi 7 (`s8.spec.ts`, TSK-176), SCR-68 đến
 * SCR-73 thêm một lần trong `s7.spec.ts`.
 */
import { readdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { api, axeSerious, commitFiles, ensureProject, expect, test } from './fixtures.js';

/** Bộ đề đi kèm của repo; lần chạy của kiểm thử bị xóa sau khi kiểm. */
const EVAL_RESULTS = fileURLToPath(new URL('../../../evals/results/', import.meta.url));

test.use({ studioName: 'a11y' });

async function check(
  page: import('@playwright/test').Page,
  url: string,
  scr: string,
): Promise<void> {
  await page.goto(url);
  const main = page.locator(`main[data-scr="${scr}"]`);
  await expect(main).toBeVisible();
  await expect(main).not.toHaveAttribute('data-state', 'loading');
  expect(await axeSerious(page, scr), `${scr} ${url}`).toEqual([]);
}

test('màn hình của Pha 0 và Pha 1 không có vi phạm axe mức critical, serious', async ({
  page,
  studio,
}) => {
  const o = studio.origin;
  await check(page, `${o}/setup`, 'SCR-01');
  await api(page, studio, 'POST', '/setup', { displayName: 'Huy', uiLanguage: 'vi' });
  await check(page, `${o}/projects`, 'SCR-02'); // trạng thái rỗng
  await ensureProject(page, studio, 'A11Y', studio.repo('clean'));
  await check(page, `${o}/projects`, 'SCR-02');
  await check(page, `${o}/projects/new`, 'SCR-03');
  await check(page, `${o}/p/A11Y`, 'SCR-04');
  await check(page, `${o}/p/A11Y/settings`, 'SCR-05');
  await check(page, `${o}/p/A11Y/doc/SRS-01`, 'SCR-07');
  await check(page, `${o}/p/A11Y/doc/SRS-01/diff`, 'SCR-08');
  await check(page, `${o}/p/A11Y/export?doc=SRS-01`, 'SCR-09');
  await check(page, `${o}/p/A11Y/trace/matrix`, 'SCR-13');
  await check(page, `${o}/p/A11Y/trace/codes/FR-PRJ-01`, 'SCR-14');
  await check(page, `${o}/p/A11Y/stage/1`, 'SCR-06');
  // Màn hình của gói giai đoạn 1 và 2 (TSK-088).
  const s1 = { idea: 'SCR-25', clarify: 'SCR-26', market: 'SCR-27', objectives: 'SCR-28' };
  for (const [path, scr] of Object.entries(s1))
    await check(page, `${o}/p/A11Y/stage/1/${path}`, scr);
  await check(page, `${o}/p/A11Y/stage/1/open-items`, 'SCR-29');
  const s2 = {
    'brd-review': 'SCR-31',
    functions: 'SCR-32',
    spec: 'SCR-33',
    screens: 'SCR-34',
    api: 'SCR-35',
    diagrams: 'SCR-36',
    quality: 'SCR-37',
  };
  for (const [path, scr] of Object.entries(s2))
    await check(page, `${o}/p/A11Y/stage/2/${path}`, scr);
  await check(page, `${o}/p/A11Y/gate/1/checks`, 'SCR-10'); // trạng thái rỗng
  await api(page, studio, 'POST', '/projects/A11Y/gates/1/submissions', { documents: ['BRD-01'] });
  await check(page, `${o}/p/A11Y/gate/1/checks`, 'SCR-10');
  await check(page, `${o}/p/A11Y/gate/1/sign/1`, 'SCR-11');
  await check(page, `${o}/p/A11Y/gate/1/signoffs`, 'SCR-12');
  await check(page, `${o}/p/A11Y/reports/usage`, 'SCR-17'); // trạng thái rỗng (TSK-116)
  await check(page, `${o}/p/A11Y/reports/gates`, 'SCR-18');
  await check(page, `${o}/p/A11Y/runs`, 'SCR-22'); // trạng thái rỗng
  await check(page, `${o}/p/A11Y/settings/users`, 'SCR-19');
  await check(page, `${o}/p/A11Y/settings/claude`, 'SCR-20');
  await check(page, `${o}/p/A11Y/settings/pack`, 'SCR-21');
  await check(page, `${o}/p/A11Y/settings/pack?tab=glossary`, 'SCR-21');
  await check(page, `${o}/p/A11Y/cr`, 'SCR-15'); // trạng thái rỗng
  await check(page, `${o}/p/A11Y/cr/new?code=FR-PRJ-01`, 'SCR-16');
  const preview = (await api(page, studio, 'POST', '/projects/A11Y/crs/impact-preview', {
    changedCodes: ['FR-PRJ-01'],
  })) as { impact: unknown[] };
  await api(page, studio, 'POST', '/projects/A11Y/crs', {
    title: 'Đổi quy tắc tạo dự án',
    description: 'Mã dự án cho phép chữ thường.',
    changedCodes: ['FR-PRJ-01'],
    impact: preview.impact,
  });
  await check(page, `${o}/p/A11Y/cr`, 'SCR-15');
  await check(page, `${o}/p/A11Y/cr/CR-01`, 'SCR-16');
  const before = await readdir(EVAL_RESULTS).catch(() => [] as string[]);
  if (before.length === 0) await check(page, `${o}/evals`, 'SCR-23'); // trạng thái rỗng
  const run = (await api(page, studio, 'POST', '/evals', { suitePath: '' })) as { runId: string };
  try {
    await check(page, `${o}/evals`, 'SCR-23');
  } finally {
    await rm(`${EVAL_RESULTS}${run.runId}.yaml`, { force: true });
    if (before.length === 0) await rm(EVAL_RESULTS, { recursive: true, force: true });
  }
});

const TEST_DOC = `---
sdlc: 1
id: TEST-A11Y
type: TEST
stage: 6
title: Test case mẫu
language: vi
version: "0.1"
---
# Test case mẫu

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 01/12/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |

## 1. Test case

<!-- sdlc:table declares=TC -->
| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |
|---|---|---|---|---|---|---|---|---|
| TC-A11Y-001 | FR-PRJ-01 | Đã cài đặt | Mã dự án mẫu | Tạo dự án | Dự án được tạo | Thuận | Tự động | Bắt buộc |
`;

const OPTIONS = `decisions:
- key: luu-tru
  title: Cách lưu dữ liệu
items:
- decisionKey: luu-tru
  name: Tệp YAML trong git
  description: Lưu mọi dữ liệu thành tệp trong repo.
  pros: Đơn giản
  cons: Chậm khi lớn
  ratings: []
  chosen: false
- decisionKey: luu-tru
  name: Cơ sở dữ liệu nhúng
  description: Lưu vào một tệp cơ sở dữ liệu.
  pros: Nhanh
  cons: Thêm phụ thuộc
  ratings: []
  chosen: false
`;

test('màn hình của Pha 2 không có vi phạm axe mức critical, serious', async ({ page, studio }) => {
  test.setTimeout(300_000);
  const dir = studio.repo('self');
  commitFiles(
    dir,
    { 'docs/TSD/_data/options.yaml': OPTIONS, 'docs/TEST/test-case-a11y.vi.md': TEST_DOC },
    'TSK-110: dữ liệu mẫu cho kiểm axe',
  );
  await page.goto(`${studio.origin}/projects`);
  await ensureProject(page, studio, 'PHA2', dir);
  const o = `${studio.origin}/p/PHA2/stage`;
  const screens: [string, string][] = [
    ['3/constraints', 'SCR-39'],
    ['3/options', 'SCR-40'],
    ['3/adrs', 'SCR-41'],
    ['3/adrs/ADR-001', 'SCR-41'],
    ['3/architecture', 'SCR-42'],
    ['3/assignment', 'SCR-43'],
    ['3/data-model', 'SCR-44'],
    ['3/api-spec', 'SCR-45'],
    ['3/threats', 'SCR-46'],
    ['4/tokens', 'SCR-47'],
    ['4/flows', 'SCR-48'],
    ['4/screens', 'SCR-49'],
    ['4/prototype/SCR-02', 'SCR-50'],
    ['4/screenshots', 'SCR-51'],
    ['4/a11y', 'SCR-52'],
    ['6/test-plan', 'SCR-57'],
    ['6/test-cases', 'SCR-58'],
    ['6/coverage', 'SCR-59'],
  ];
  for (const [path, scr] of screens) await check(page, `${o}/${path}`, scr);
});

test('màn hình của Pha 3 không có vi phạm axe mức critical, serious', async ({ page, studio }) => {
  test.setTimeout(300_000);
  await page.goto(`${studio.origin}/projects`);
  await ensureProject(page, studio, 'PHA3', studio.repo('clean'));
  const o = `${studio.origin}/p/PHA3/stage`;
  // SCR-56: cấu hình mặc định (chưa lưu) với tám thẻ loại kiểm tra (TSK-120).
  await check(page, `${o}/5/tools`, 'SCR-56');
  // SCR-53: kế hoạch P0 đến P3 của chính SDLC-Studio (TSK-125).
  await ensureProject(page, studio, 'PHA3S', studio.repo('self'));
  for (const p of ['P0', 'P1', 'P2', 'P3']) {
    await check(page, `${studio.origin}/p/PHA3S/stage/5/plans/${p}`, 'SCR-53');
    await expect(page.locator('tr[data-task]').first()).toBeVisible();
  }
});
