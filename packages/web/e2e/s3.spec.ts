/**
 * Luồng giai đoạn 3 của Pha 2 (TSK-110; UC-13.2, FR-S3-02, FR-S3-03, FR-S3-06) trên bản sao repo
 * SDLC-Studio: tác tử `options` (giả lập bằng một commit) để lại hai phương án cho một quyết định,
 * người dùng chọn phương án trên SCR-40 kèm lý do, ADR mới hiện trên SCR-41 ở trạng thái Đã chọn,
 * rồi xem bảng gán FR, NFR vào CMP trên SCR-43. Không có vi phạm CSP.
 */
import { api, commitFiles, ensureProject, expect, test } from './fixtures.js';

test.use({ studioName: 's3' });

interface Row {
  readonly code: string;
  readonly kind: 'FR' | 'NFR';
}

test('UC-13.2: chọn phương án kiến trúc sinh ADR, xem bảng gán', async ({ page, studio, csp }) => {
  test.setTimeout(240_000);
  const dir = studio.repo('self');
  await page.goto(`${studio.origin}/projects`);
  await ensureProject(page, studio, 'PHA2', dir);

  // Mức đáp ứng cho mọi NFR mà bảng gán biết, để lần chọn không gặp ERR-S3-04.
  const table = (await api(page, studio, 'GET', '/projects/PHA2/s3/assignment')) as { rows: Row[] };
  const nfrs = table.rows.filter((r) => r.kind === 'NFR').map((r) => r.code);
  expect(nfrs.length).toBeGreaterThan(0);
  const ratings = (level: string) =>
    nfrs.map((nfr) => ({ nfr, level, reason: `Đánh giá ${nfr} của kiểm thử giao diện` }));
  const option = (name: string, level: string) => ({
    decisionKey: 'luu-tru-e2e',
    name,
    description: `Phương án ${name} cho kiểm thử giao diện.`,
    pros: 'Đơn giản',
    cons: 'Chưa thử ở quy mô lớn',
    ratings: ratings(level),
    chosen: false,
  });
  commitFiles(
    dir,
    {
      // JSON là YAML hợp lệ, nên tệp đọc được mà không cần bộ ghi YAML.
      'docs/TSD/_data/options.yaml': JSON.stringify({
        decisions: [
          { key: 'luu-tru-e2e', title: 'Cách lưu dữ liệu e2e', context: 'Cần chọn nơi lưu.' },
        ],
        items: [option('Tệp YAML trong git', 'meets'), option('Cơ sở dữ liệu nhúng', 'partial')],
      }),
    },
    'TSK-110: phương án mẫu của tác tử options',
  );

  await page.goto(`${studio.origin}/p/PHA2/stage/3/options`);
  const main = page.locator('main[data-scr="SCR-40"]');
  await expect(main).toHaveAttribute('data-state', 'default');
  const form = main.getByRole('region', { name: 'Chọn phương án' });
  await form.getByLabel('Tệp YAML trong git').check();
  await form
    .getByLabel('Lý do chọn')
    .fill('Đáp ứng mọi NFR, không cần thêm máy chủ cơ sở dữ liệu.');
  await form.getByRole('button', { name: 'Chọn và tạo ADR' }).click();

  // Lần chọn mở ADR mới trên SCR-41.
  const adrs = page.locator('main[data-scr="SCR-41"]');
  await expect(adrs).toHaveAttribute('data-state', 'default', { timeout: 30_000 });
  await expect(adrs).toContainText('Cách lưu dữ liệu e2e: Tệp YAML trong git');
  const after = (await api(page, studio, 'GET', '/projects/PHA2/s3/options')) as {
    name: string;
    chosen: boolean;
  }[];
  expect(after.filter((o) => o.chosen).map((o) => o.name)).toEqual(['Tệp YAML trong git']);

  await page.goto(`${studio.origin}/p/PHA2/stage/3/assignment`);
  const assign = page.locator('main[data-scr="SCR-43"]');
  await expect(assign).toHaveAttribute('data-state', 'default');
  await expect(assign).toContainText('FR-PRJ-01');
  await expect(assign).toContainText('CMP-');
  expect(csp).toEqual([]);
});
