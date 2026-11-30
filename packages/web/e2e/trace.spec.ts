/**
 * UC-3.2 (ma trận truy vết) và UC-3.3 (tra cứu theo mã) trên repo SDLC-Studio (TSK-040): ma trận
 * BO tới FR, NFR; mở một mã từ ma trận đi tới SCR-14; bảng cuộn ngang trên điện thoại.
 */
import { ensureProject, expect, test } from './fixtures.js';

test.describe('truy vết trên web', () => {
  test('UC-3.2, UC-3.3: ma trận BO tới FR của repo, mở mã sang SCR-14', async ({
    page,
    studio,
  }) => {
    await page.goto(studio.origin + '/projects');
    await ensureProject(page, studio, 'SELF', studio.repo('self'));
    await page.goto(`${studio.origin}/p/SELF/trace/matrix`);
    const main = page.locator('main[data-scr="SCR-13"]');
    await expect(main).toHaveAttribute('data-state', 'default');
    await expect(page.locator('tbody tr[data-row="BO-01"]')).toBeVisible();
    await expect(page.locator('thead th')).toHaveText(['BO', 'BRQ', 'FR, NFR']);
    const shots = process.env.E2E_SHOTS;
    for (const size of [
      { width: 1280, height: 900 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(size);
      if (shots) await page.screenshot({ path: `${shots}/SCR-13-${size.width}.png` });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        size.width,
      );
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.locator('tbody tr[data-row="BO-01"] td').first().getByRole('link').click();
    await expect(page.locator('main[data-scr="SCR-14"]')).toHaveAttribute('data-state', 'default');
    await expect(page.locator('[data-code="BO-01"]')).toBeVisible();
    // Tra một mã FR: tầng trên có BRQ, tầng dưới có SCR.
    await page.getByLabel('Mã cần tra').fill('FR-PRJ-01');
    await page.getByRole('button', { name: 'Tra cứu' }).click();
    await expect(page).toHaveURL(/\/trace\/codes\/FR-PRJ-01$/);
    await expect(page.getByRole('region', { name: 'Tầng trên' })).toContainText('BRQ-COR-21');
    await expect(page.getByRole('region', { name: 'Tầng dưới' })).toContainText('SCR-03');
    for (const size of [
      { width: 1280, height: 900 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(size);
      if (shots) await page.screenshot({ path: `${shots}/SCR-14-${size.width}.png` });
    }
  });
});
