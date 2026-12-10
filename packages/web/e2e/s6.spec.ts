/**
 * Luồng thiết kế test của Pha 2 (TSK-110; FR-S6-06, FR-S6-19) trên bản sao repo SDLC-Studio: tác tử
 * `test-design` (giả lập bằng một commit) để lại bảng test case; người ký duyệt bộ test case trên
 * SCR-58, trạng thái chuyển Đã duyệt; ma trận độ phủ SCR-59 hiện BR đã có test case. Không có vi phạm
 * CSP.
 */
import { api, commitFiles, ensureProject, expect, test } from './fixtures.js';

test.use({ studioName: 's6' });

const testDoc = (fr: string, br: string) => `---
sdlc: 1
id: TEST-E2E
type: TEST
stage: 6
title: Test case kiểm thử giao diện
language: vi
version: "0.1"
---
# Test case kiểm thử giao diện

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 01/12/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |

## 1. Test case

<!-- sdlc:table declares=TC -->
| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |
|---|---|---|---|---|---|---|---|---|
| TC-E2E-001 | ${fr}, ${br} | Đã có dự án | Mã dự án mẫu | Tạo tài liệu | Tệp có tên là mã tài liệu | Thuận | Tự động | Bắt buộc |
| TC-E2E-002 | ${br} | Đã có dự án | Mã trùng | Tạo tài liệu | Báo lỗi trùng mã | Nghịch | Thủ công | Bắt buộc |
`;

test('FR-S6-06: duyệt bộ test case, xem ma trận độ phủ', async ({ page, studio, csp }) => {
  test.setTimeout(240_000);
  const dir = studio.repo('self');
  await page.goto(`${studio.origin}/projects`);
  await ensureProject(page, studio, 'PHA2', dir);
  // Một FR và một BR của đợt hiện tại, lấy từ ma trận độ phủ (chưa có test case nào).
  const { rows } = (await api(page, studio, 'GET', '/projects/PHA2/s6/coverage')) as {
    rows: { code: string; kind: string }[];
  };
  const fr = rows.find((r) => r.kind === 'FR')?.code ?? '';
  const br = rows.find((r) => r.kind === 'BR')?.code ?? '';
  expect(fr && br).toBeTruthy();
  commitFiles(dir, { 'docs/TEST/test-case-e2e.vi.md': testDoc(fr, br) }, 'TSK-110: test case mẫu');

  await page.goto(`${studio.origin}/p/PHA2/stage/6/test-cases`);
  const main = page.locator('main[data-scr="SCR-58"]');
  await expect(main).toHaveAttribute('data-state', 'default');
  await expect(main).toContainText('TC-E2E-001');
  await main.getByRole('button', { name: 'Duyệt test case' }).click();
  // Repo SDLC-Studio có sẵn bộ TC hơn 600 mục (văn bản TC có chữ "Đã duyệt"): đợi bản ghi duyệt.
  await expect
    .poll(
      () =>
        api(page, studio, 'GET', '/projects/PHA2/s6/test-cases/approval').then(
          () => true,
          () => false,
        ),
      { timeout: 120_000 },
    )
    .toBe(true);
  const approval = (await api(page, studio, 'GET', '/projects/PHA2/s6/test-cases/approval')) as {
    approvedBy?: string;
  };
  expect(approval.approvedBy).toBeTruthy();

  await page.goto(`${studio.origin}/p/PHA2/stage/6/coverage`);
  const cov = page.locator('main[data-scr="SCR-59"]');
  await expect(cov).toHaveAttribute('data-state', 'default');
  await expect(cov).toContainText(br);
  expect(csp).toEqual([]);
});
