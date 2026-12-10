/**
 * Luồng UC-2.1 (xem tài liệu), UC-2.2 (sửa một mục), UC-2.4 (cấp mã, bỏ mục có mã), UC-3.1 (kiểm
 * tra truy vết sau khi lưu) trên SCR-07 (TSK-032 bước 2); kèm đo thời gian mở SRS-00, DDD-00 của
 * repo SDLC-Studio (TSK-023 bước 3).
 */
import { api, ensureProject, expect, test } from './fixtures.js';

test.describe('tài liệu trên web', () => {
  test('UC-2.1: mở SRS-00 và DDD-00 của repo SDLC-Studio; bảng, sơ đồ, mã hiển thị đúng', async ({
    page,
    studio,
    csp,
  }) => {
    await page.goto(studio.origin + '/projects');
    await ensureProject(page, studio, 'SELF', studio.repo('self'));
    for (const doc of ['SRS-00', 'DDD-00']) {
      const t0 = Date.now();
      await page.goto(`${studio.origin}/p/SELF/doc/${doc}`);
      await expect(page.locator('main[data-scr="SCR-07"]')).toHaveAttribute(
        'data-state',
        'default',
      );
      const ms = Date.now() - t0;
      test.info().annotations.push({ type: 'open-ms', description: `${doc} ${ms}` });
      await expect(page.locator('.toc a').first()).toBeVisible();
      await expect(page.locator('.md table').first()).toBeVisible();
    }
    // DDD-00 có sơ đồ mermaid: vẽ thành SVG, không còn khối mã.
    await expect(page.locator('[data-testid="mermaid"] svg').first()).toBeVisible({
      timeout: 30_000,
    });
    // Bấm một mục trong mục lục: địa chỉ có mỏ neo của mục.
    await page.locator('.toc a').nth(3).click();
    await expect(page).toHaveURL(/#s-/);
    expect(csp).toEqual([]);
  });

  test('UC-2.3: so sánh hai phiên bản của SRS-00 theo mục (SCR-08)', async ({ page, studio }) => {
    await page.goto(`${studio.origin}/p/SELF/doc/SRS-00`);
    await page.getByRole('link', { name: 'So sánh phiên bản' }).click();
    const main = page.locator('main[data-scr="SCR-08"]');
    await expect(main).toHaveAttribute('data-state', 'default');
    const to = page.getByLabel('Phiên bản mới');
    await expect(to).toHaveValue('draft');
    // Phiên bản mới là phiên bản cuối của bảng; phiên bản cũ tự về phiên bản liền trước.
    const last = await to.locator('option').nth(1).getAttribute('value');
    await to.selectOption(last ?? '');
    await expect(page.locator('section.card[data-status]').first()).toBeVisible();
    await expect(page.locator('[data-testid="stat-sections"] .v')).not.toHaveText('0');
    for (const size of [
      { width: 1280, height: 900 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(size);
      const shot = process.env.E2E_SHOTS;
      if (shot)
        await page.screenshot({ path: `${shot}/SCR-08-${size.width}.png`, fullPage: false });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        size.width,
      );
    }
  });

  test('bảng 6 cột ở 390 × 844 hiển thị đủ cột bằng cuộn ngang', async ({ page, studio }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${studio.origin}/p/SELF/doc/SRS-00`);
    await expect(page.locator('main[data-scr="SCR-07"]')).toHaveAttribute('data-state', 'default');
    const wrap = page
      .locator('.md .tbl-wrap')
      .filter({ has: page.locator('th:nth-child(6)') })
      .first();
    await expect(wrap).toBeVisible();
    const m = await wrap.evaluate((el) => ({
      scroll: el.scrollWidth,
      client: el.clientWidth,
      overflow: getComputedStyle(el).overflowX,
      body: document.documentElement.scrollWidth,
    }));
    expect(m.overflow).toBe('auto');
    expect(m.scroll).toBeGreaterThan(m.client);
    expect(m.body).toBeLessThanOrEqual(390);
  });

  test('UC-2.2, UC-3.1: sửa một mục tạo 1 commit, số vi phạm cập nhật; xung đột giữ nội dung', async ({
    page,
    studio,
    csp,
  }) => {
    await page.goto(studio.origin + '/projects');
    await ensureProject(page, studio, 'MAU', studio.repo('broken'));
    await page.goto(`${studio.origin}/p/MAU/doc/SRS-01`);
    const badge = page.getByTestId('trace-badge');
    await expect(badge.locator('[data-kind="dangling"] b')).toHaveText('1');
    await page.getByRole('button', { name: 'Sửa mục 2. Quy tắc nghiệp vụ' }).click();
    const area = page.getByLabel('Nội dung mục');
    await area.fill((await area.inputValue()) + '\n\nCũng áp dụng cho FR-PRJ-77.');
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await expect(page.getByTestId('saved')).toBeVisible();
    await expect(badge.locator('[data-kind="dangling"] b')).toHaveText('2');
    // Bấm số vi phạm: danh sách có liên kết tới đúng mục.
    await badge.click();
    const link = page.locator('#violation-list a', { hasText: /Tới dòng/ }).first();
    await expect(link).toBeVisible();

    // Xung đột: mở sửa, trong lúc đó mục bị sửa ở nơi khác.
    await page.getByRole('button', { name: 'Sửa mục 2. Quy tắc nghiệp vụ' }).click();
    const view = (await api(page, studio, 'GET', '/projects/MAU/documents/SRS-01')) as {
      sections: { id: string; hash: string; lineStart: number; lineEnd: number }[];
      source: string;
    };
    const s = view.sections.find((x) => x.id === '2');
    if (!s) throw new Error('không có mục 2');
    const text = view.source
      .split('\n')
      .slice(s.lineStart - 1, s.lineEnd)
      .join('\n');
    await api(page, studio, 'PUT', '/projects/MAU/documents/SRS-01/sections/2', {
      content: text + '\n\nSửa từ nơi khác.',
      baseHash: s.hash,
      language: 'vi',
    });
    await page.getByLabel('Nội dung mục').fill('## 2. Quy tắc nghiệp vụ\n\nĐang gõ dở.');
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await expect(page.locator('[data-err="ERR-DOC-02"]')).toBeVisible();
    await expect(page.getByLabel('Nội dung mục')).toHaveValue(
      '## 2. Quy tắc nghiệp vụ\n\nĐang gõ dở.',
    );
    expect(csp).toEqual([]);
  });

  test('UC-2.4: cấp mã chèn vào ô văn bản; bỏ mục có mã cần lý do', async ({
    page,
    studio,
    csp,
  }) => {
    await page.goto(`${studio.origin}/p/MAU/doc/SRS-01`);
    await page.getByRole('button', { name: 'Sửa mục 1. Yêu cầu chức năng' }).click();
    await page.getByLabel('Tiền tố mã').fill('FR-PRJ');
    await page.getByRole('button', { name: 'Cấp mã' }).click();
    await expect(page.getByLabel('Nội dung mục')).toHaveValue(/FR-PRJ-05/);
    await page.getByRole('button', { name: 'Hủy' }).click();

    await page.getByRole('button', { name: 'Bỏ mục có mã trong 1. Yêu cầu chức năng' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('textbox', { name: 'Mã' }).click();
    await dialog.getByRole('option', { name: 'FR-PRJ-02' }).click();
    const confirm = dialog.getByRole('button', { name: 'Bỏ mục' });
    // Nút luôn bấm được, thiếu lý do thì báo tại trường (DEF-P4-023).
    await confirm.click();
    await expect(dialog).toBeVisible();
    await dialog.getByLabel(/Lý do không áp dụng/).fill('Gộp vào FR-PRJ-01');
    await confirm.click();
    await expect(dialog).toBeHidden();
    await expect(page.locator('[data-section="1"]')).toContainText(
      'Không áp dụng: Gộp vào FR-PRJ-01',
    );
    expect(csp).toEqual([]);
  });
});
