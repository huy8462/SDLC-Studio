/**
 * Luồng UC-5.1 (xuất bản) trên SCR-09 (TSK-063): mở từ SCR-07 của SRS-00 trong repo SDLC-Studio,
 * xuất HTML (sơ đồ vẽ qua CMP-19), tải tệp từ bảng "Tệp đã xuất"; xuất ma trận truy vết ra XLSX trên
 * SCR-13; xuất DOCX (TSK-088).
 */
import { readFileSync } from 'node:fs';

import { ensureProject, expect, test } from './fixtures.js';

test('UC-5.1: xuất SRS-00 ra HTML và tải tệp; xuất ma trận ra XLSX', async ({ page, studio }) => {
  test.setTimeout(120_000);
  await page.goto(studio.origin + '/projects');
  await ensureProject(page, studio, 'SELF', studio.repo('self'));
  await page.goto(`${studio.origin}/p/SELF/doc/SRS-00`);
  await page.locator('a[href$="/export?doc=SRS-00"]').click();
  const main = page.locator('main[data-scr="SCR-09"]');
  await expect(main).toHaveAttribute('data-state', 'default');
  await page.getByLabel('HTML').check();
  await page.getByRole('button', { name: 'Xuất bản' }).click();
  await expect(page.getByText('Đã xuất 1 tệp.')).toBeVisible({ timeout: 90_000 });
  const link = page.getByRole('link', { name: /^Tải tệp SRS-00-.*\.vi-draft\.html$/ }).first();
  const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
  expect(download.suggestedFilename()).toMatch(/^SRS-00-[\d.]+\.vi-draft\.html$/);
  const html = readFileSync(await download.path(), 'utf8');
  expect(html).toContain('<!doctype html>');
  expect(html).toContain('Bản nháp');
  expect(html).toMatch(/<figure class="diagram"[^>]*><svg/);

  await page.goto(`${studio.origin}/p/SELF/trace/matrix`);
  await expect(page.locator('main[data-scr="SCR-13"]')).toHaveAttribute('data-state', 'default');
  await page.getByRole('button', { name: 'Xuất XLSX' }).click();
  await expect(page.getByRole('link', { name: /^SELF-TRACE-[0-9a-f]{12}\.vi\.xlsx$/ })).toBeVisible(
    {
      timeout: 60_000,
    },
  );
});

test('UC-5.1: xuất SRS-00 ra DOCX theo template của gói miền', async ({ page, studio }) => {
  test.setTimeout(120_000);
  await page.goto(studio.origin + '/projects');
  await ensureProject(page, studio, 'SELF', studio.repo('self'));
  await page.goto(`${studio.origin}/p/SELF/export?doc=SRS-00`);
  await expect(page.locator('main[data-scr="SCR-09"]')).toHaveAttribute('data-state', 'default');
  await page.getByLabel('DOCX').check();
  await page.getByRole('button', { name: 'Xuất bản' }).click();
  await expect(page.getByText(/Đã xuất \d+ tệp\./)).toBeVisible({ timeout: 90_000 });
  const link = page.getByRole('link', { name: /^Tải tệp SRS-00-.*\.vi-draft\.docx$/ }).first();
  const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
  expect(download.suggestedFilename()).toMatch(/^SRS-00-[\d.]+\.vi-draft\.docx$/);
  // Tệp DOCX là tệp zip (chữ ký PK).
  expect(
    readFileSync(await download.path())
      .subarray(0, 2)
      .toString('latin1'),
  ).toBe('PK');
});
