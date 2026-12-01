/**
 * Kiểm axe-core trên 8 màn hình của Pha 0 (TSK-032 bước 2; NFR-17): SCR-01 đến 05, 07, 19, 20, cùng
 * các màn hình của Pha 1 (SCR-06, 08 đến 16, 18, 21 đến 23, 25 đến 29, 31 đến 37). Mỗi
 * màn hình được tìm theo `data-scr` ở phần tử gốc, đợi hết trạng thái đang tải, rồi kiểm; không
 * được có vi phạm mức critical hoặc serious. Chạy trên máy chủ riêng để thấy SCR-01 trước khi thiết
 * lập lần đầu.
 */
import { readdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { api, axeSerious, ensureProject, expect, test } from './fixtures.js';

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
