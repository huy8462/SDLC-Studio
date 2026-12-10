/**
 * Luồng đầu cuối của giai đoạn 8 rồi giai đoạn 7 trên máy chủ thật (TSK-176; FR-S7-21, FR-S8-17): dự án
 * thử từ repo mẫu, công cụ giả (k6 giả cho kiểm thử tải, ZAP giả cho quét chủ động) đặt đầu `PATH` của
 * `sdlc serve` và khai báo trong `.sdlc/project/tools.yaml`.
 *
 * - Chuẩn bị: môi trường SIT trỏ vào hệ thống thử giả (máy chủ HTTP nhỏ trong tiến trình test, chạy
 *   bản build b7), REL-0.1.0 tạo trên SCR-73 với bản build đó.
 * - Giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng (dữ liệu tác tử soạn, ghi bằng commit) trên
 *   SCR-74, SCR-77; khai báo cảnh báo SCR-75, ghi chạy thử đạt SCR-76; chụp ảnh thật bằng Chromium
 *   SCR-78 (hai ngôn ngữ giao diện); release notes SCR-79 (tác tử chạy bằng bộ nối giả không soạn
 *   được nên hai tệp vi, en được ghi bằng commit như kết quả của tác tử); SCR-80 rỗng. Nộp, ký cổng 8
 *   (hai nhóm ký Vận hành, Đơn vị nghiệp vụ).
 * - Giai đoạn 7: SCR-65 môi trường, SCR-66 quy trình triển khai (rỗng), SCR-67 chạy kiểm thử tải bằng k6
 *   giả, SCR-68 ghi văn bản cho phép pentest, SCR-69 chạy quét bằng ZAP giả, SCR-70 checklist Hoàn
 *   thành (ops_docs theo cổng 8 đã ký), SCR-71 diễn tập rollback, SCR-72 lập gói bằng chứng, SCR-73 bản
 *   phát hành. Nộp, ký cổng 7; sau đó ghi triển khai được.
 *
 * Mỗi màn hình SCR-65 đến SCR-80 được kiểm axe ở trạng thái có dữ liệu (SCR-66, SCR-80: trạng thái
 * rỗng); không có vi phạm mức critical, serious; không có vi phạm CSP.
 */
import { chmodSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';

import type { Page } from '@playwright/test';

import {
  api,
  axeSerious,
  commitFiles,
  connectClaude,
  ensureProject,
  expect,
  optionalGatesBefore,
  signGate,
  submitGate,
  test,
  type Studio,
} from './fixtures.js';

test.use({ studioName: 's78' });

const CODE = 'GD78';
const REL = 'REL-0.1.0';
/** Bản build của REL-0.1.0, cũng là bản build hệ thống thử đang chạy trên SIT. */
const BUILD = 'b7';

/**
 * Hệ thống thử giả chạy trên SIT: `GET /api/v1/session` trả bản build đang chạy (bước 2 của chụp ảnh,
 * cột bản build đang chạy của SCR-65), `/` trả một trang theo ngôn ngữ của trình duyệt (`Accept-Language`).
 * Máy chủ của luồng không dùng được làm SIT vì `getSession` cần cookie phiên.
 */
async function startSut(): Promise<{ server: Server; origin: string }> {
  const server = createServer((req, res) => {
    if (req.url?.startsWith('/api/v1/session')) {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ version: BUILD, setupDone: true, uiLanguage: 'vi' }));
      return;
    }
    const en = /^en/i.test(req.headers['accept-language'] ?? '');
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(
      `<!doctype html><html lang="${en ? 'en' : 'vi'}"><head><meta charset="utf-8"><title>SUT</title></head>` +
        `<body><main><h1>${en ? 'Sign in' : 'Đăng nhập'}</h1></main></body></html>`,
    );
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  return { server, origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}` };
}

/** Một tệp chạy giả trong thư mục `bin` của máy chủ (đầu `PATH` của `sdlc serve`). */
function fakeTool(studio: Studio, name: string, source: string): void {
  const bin = join(studio.tmp, 'bin');
  const js = join(bin, `${name}.mjs`);
  writeFileSync(js, source);
  const sh = join(bin, name);
  writeFileSync(sh, `#!/bin/sh\nexec "${process.execPath}" "${js}" "$@"\n`);
  chmodSync(sh, 0o755);
  // Windows không chạy tệp shell: thêm tệp .cmd, bộ tìm lệnh theo PATHEXT nhận và chạy bằng node.
  if (process.platform === 'win32')
    writeFileSync(join(bin, `${name}.cmd`), `@echo off\r\n"${process.execPath}" "${js}" %*\r\n`);
}

/** k6 giả: ghi tệp tóm tắt dạng `--summary-export` với p(95) của thời gian phản hồi là 123,4 ms. */
const FAKE_K6 = `import { writeFileSync } from 'node:fs';
const args = process.argv.slice(2);
const at = args.indexOf('--summary-export');
writeFileSync(args[at + 1], JSON.stringify({ metrics: { http_req_duration: { 'p(95)': 123.4, avg: 80 } } }));
console.log('k6 giả: đã chạy ' + args.at(-1));
`;

/** ZAP giả: đọc tệp kế hoạch tự động, ghi báo cáo SARIF có một phát hiện mức thấp. */
const FAKE_ZAP = `import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const args = process.argv.slice(2);
const plan = readFileSync(args[args.indexOf('-autorun') + 1], 'utf8');
const dir = /reportDir: (.+)/.exec(plan)[1].trim().replace(/^"|"$/g, '');
const file = /reportFile: (.+)/.exec(plan)[1].trim().replace(/^"|"$/g, '');
const sarif = {
  version: '2.1.0',
  runs: [{
    tool: { driver: { name: 'ZAP', rules: [{ id: '10021', name: 'X-Content-Type-Options Header Missing' }] } },
    results: [{
      ruleId: '10021',
      level: 'note',
      message: { text: 'Thiếu tiêu đề X-Content-Type-Options' },
      locations: [{ physicalLocation: { artifactLocation: { uri: process.env.SCAN_TARGET + '/' } } }],
    }],
  }],
};
writeFileSync(join(dir, file), JSON.stringify(sarif));
`;

const TOOLS = `tools:
  - checkType: load_test
    tool: k6
    command: [k6, run, --quiet, --summary-export, "{report}", "{script}"]
    cwd: .
    timeoutSeconds: 600
    resultMode: exit_code
  - checkType: active_scan
    tool: zap
    command: [zap.sh, -cmd, -autorun, "{plan}"]
    cwd: .
    timeoutSeconds: 3600
    resultMode: exit_code
`;

const envs = (sit: string) => `environments:
  - name: SIT
    kind: sit
    address: ${sit}
    isProduction: false
    usesSampleData: true
  - name: Production
    kind: production
    address: https://studio.example.vn
    isProduction: true
    usesSampleData: false
`;

/**
 * Tài liệu song ngữ do tác tử soạn: phần đầu (front matter, tiêu đề, bảng ghi nhận thay đổi của phiên bản
 * 0.1) rồi `body`; bản tiếng Anh cùng mã, cùng phiên bản (CHK-COR-06, CHK-COR-08).
 */
function bilingual(
  path: string,
  meta: { id: string; type: string; stage: number; title: string },
  body: string,
): Record<string, string> {
  const text = (language: string) => `---
sdlc: 1
id: ${meta.id}
type: ${meta.type}
stage: ${meta.stage}
title: ${meta.title}
language: ${language}
version: "0.1"
---
# ${meta.title}

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 02/12/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |

${body}`;
  return { [`${path}.vi.md`]: text('vi'), [`${path}.en.md`]: text('en') };
}

/**
 * Phần thêm vào SRS-01 của repo mẫu: SCR-01 (màn hình của bước UG-01), UC-01, NFR-09 hiệu năng (đích
 * liên kết lên của UG-01 và OPS-01, CHK-COR-03, CHK-COR-04; NFR đo ở CHK-S7-01).
 */
const SRS_MORE = `
## 4. Màn hình

<!-- sdlc:table declares=SCR -->
| Mã | Tên | FR | Pha |
|---|---|---|---|
| SCR-01 | Trang đăng nhập | FR-COR-01 | 1 |

## 5. Use case

<!-- sdlc:table declares=UC -->
| Mã | Tên | FR |
|---|---|---|
| UC-01 | Đăng nhập | FR-COR-01 |

## 6. Yêu cầu phi chức năng

<!-- sdlc:table declares=NFR -->
| Mã | Yêu cầu | Loại | BRQ nguồn |
|---|---|---|---|
| NFR-09 | Thời gian phản hồi p95 không quá 500 ms với 10 người dùng | Hiệu năng | BRQ-COR-01 |
`;

/** Tài liệu vận hành đủ 8 mục; OPS-01 loại thao tác (bước, bước quay lui), OPS-02 tham khảo. */
const OPS_DOC = bilingual(
  'docs/OPS/van-hanh',
  { id: 'OPS-VH', type: 'OPS', stage: 8, title: 'Tài liệu vận hành' },
  `## 1. Tổng quan và sơ đồ triển khai

Máy chủ chạy trên máy cài đặt, cổng 4700.

## 2. Khởi động và dừng

<!-- sdlc:item code=OPS-01 -->
### Khởi động máy chủ

| Thuộc tính | Giá trị |
|---|---|
| Loại | Thao tác |
| Điều kiện áp dụng | Sau khi cài đặt |
| NFR liên quan | NFR-09 |
| Cảnh báo liên quan | Máy chủ dừng |

<!-- sdlc:steps -->
| STT | Thao tác hoặc lệnh | Kết quả mong đợi |
|---|---|---|
| 1 | Chạy \`sdlc serve\` | Máy chủ nghe cổng 4700 |
| 2 | Mở trang chính | Thấy danh sách dự án |

<!-- sdlc:rollback -->
| STT | Thao tác hoặc lệnh | Kết quả mong đợi |
|---|---|---|
| 1 | Dừng tiến trình \`sdlc serve\` | Máy chủ dừng |

## 3. Cấu hình

<!-- sdlc:item code=OPS-02 -->
### Tham số cấu hình

| Thuộc tính | Giá trị |
|---|---|
| Loại | Tham khảo |
| NFR liên quan | NFR-09 |

Tệp cấu hình ở thư mục cài đặt.

## 4. Sao lưu và phục hồi

Sao lưu thư mục repo hằng ngày.

## 5. Triển khai và rollback

Theo kế hoạch rollback của giai đoạn 7.

## 6. Công việc định kỳ

Xem nhật ký hằng tuần.

## 7. Giám sát và cảnh báo

Theo dõi cảnh báo "Máy chủ dừng".

## 8. Liên hệ và phân cấp xử lý

Đầu mối: nhóm vận hành.
`,
);

/**
 * Hướng dẫn sử dụng: UG-01 một bước có ảnh, dẫn tới SCR-01 của hệ thống thử. Ảnh ghi dạng `![..](..)`:
 * đường dẫn trần `images/REL-0.1.0/vi/UG-01-1.png` là chữ thường nên bị đọc thành tham chiếu tới mã
 * `REL-0.1`, `UG-01-1` không có khai báo (CHK-COR-03).
 */
const UG_DOC = bilingual(
  'docs/UG/huong-dan-nguoi-soan',
  { id: 'UG-HD', type: 'UG', stage: 8, title: 'Hướng dẫn sử dụng' },
  `## 1. Giới thiệu

Hướng dẫn cho người soạn tài liệu.

## 2. Các việc thường làm

<!-- sdlc:item code=UG-01 -->
### Đăng nhập

| Thuộc tính | Giá trị |
|---|---|
| UC | UC-01 |
| Vai trò áp dụng | Người soạn |
| Mục đích | Vào hệ thống |
| SCR và FR liên quan | SCR-01, FR-COR-01 |

| STT | Thao tác | SCR | Ảnh |
|---|---|---|---|
| 1 | Mở địa chỉ của hệ thống trên trình duyệt | SCR-01 | ![Bước 1](images/${REL}/vi/UG-01-1.png) |
`,
);

/** Kịch bản chụp của UG-01: mở trang, đợi tiêu đề, chụp bước 1. */
const CAPTURE_UG01 = `steps:
  - action: open
    value: /
  - action: wait
    selector: h1
    capture: true
    step: 1
`;

/** Release notes của REL-0.1.0, nêu FR-COR-01 (CHK-S8-06). */
const NOTES = bilingual(
  `docs/OPS/release-notes/${REL}`,
  { id: 'OPS-RN-010', type: 'OPS', stage: 8, title: 'Release notes' },
  `## 1. Tính năng mới

- FR-COR-01: tạo BRD từ template trong một lần bấm.

## 2. Lỗi đã sửa

Không có.

## 3. Thay đổi ảnh hưởng tới người dùng

Không có.

## 4. Vấn đề đã biết

Không có.
`,
);

const SCENARIOS = `scenarios:
  - nfr: NFR-09
    script: nfr-09.js
    targetLoad: 10
    durationSeconds: 5
    metric: http_req_duration.p(95)
    comparator: lte
    threshold: "500"
    unit: ms
`;

const ROLLBACK = bilingual(
  'docs/RELEASE/rollback',
  { id: 'REL-RB', type: 'RELEASE', stage: 7, title: 'Kế hoạch rollback' },
  `## 1. Điều kiện rollback

Triển khai lỗi hoặc kiểm tra sau triển khai không đạt.

## 2. Các bước

| STT | Thao tác | Kết quả mong đợi |
|---|---|---|
| 1 | Dừng máy chủ, cài lại bản build trước | Máy chủ chạy bản build trước |

Thời gian dự kiến: 15 phút.
`,
);

const ACCEPTANCE = bilingual(
  'docs/TEST/bien-ban-nghiem-thu',
  { id: 'TEST-NT', type: 'TEST', stage: 6, title: 'Biên bản nghiệm thu' },
  `## 1. Kết luận

Đơn vị nghiệp vụ nghiệm thu bản build ${BUILD} của ${REL}.
`,
);

/** Ngày giờ địa phương dạng `datetime-local` lệch `days` ngày so với bây giờ. */
function localInput(days: number): string {
  const d = new Date(Date.now() + days * 86_400_000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Mở màn hình, đợi hết trạng thái đang tải, kiểm axe. */
async function openScreen(page: Page, url: string, scr: string, state?: RegExp | string) {
  await page.goto(url);
  const main = page.locator(`main[data-scr="${scr}"]`);
  await expect(main).toBeVisible();
  if (state !== undefined) await expect(main).toHaveAttribute('data-state', state);
  else await expect(main).not.toHaveAttribute('data-state', 'loading');
  return main;
}

async function axeOk(page: Page, scr: string) {
  expect(await axeSerious(page, scr), scr).toEqual([]);
}

test('giai đoạn 8 rồi 7 với công cụ giả: ký cổng 8 rồi cổng 7; axe trên SCR-65 đến 80', async ({
  page,
  studio,
  csp,
}) => {
  test.setTimeout(600_000);
  fakeTool(studio, 'k6', FAKE_K6);
  fakeTool(studio, 'zap.sh', FAKE_ZAP);
  const dir = studio.repo('sample');
  await page.goto(`${studio.origin}/projects`);
  await ensureProject(page, studio, CODE, dir);
  await connectClaude(page, studio);
  const sut = await startSut();
  try {
    await flow(page, studio, dir, sut.origin);
  } finally {
    sut.server.close();
  }
  expect(csp).toEqual([]);
});

async function flow(page: Page, studio: Studio, dir: string, sit: string): Promise<void> {
  commitFiles(
    dir,
    {
      ...optionalGatesBefore(dir, 7),
      '.sdlc/project/environments.yaml': envs(sit),
      '.sdlc/project/tools.yaml': TOOLS,
      ...Object.fromEntries(
        ['vi', 'en'].map((l) => {
          const path = `docs/SRS/srs-01.${l}.md`;
          return [path, readFileSync(join(dir, path), 'utf8') + SRS_MORE];
        }),
      ),
    },
    'TSK-176: môi trường SIT, công cụ giả',
  );
  const s7 = `${studio.origin}/p/${CODE}/stage/7`;
  const s8 = `${studio.origin}/p/${CODE}/stage/8`;

  // Chuẩn bị: REL-0.1.0 trên bản build đang chạy của SIT (SCR-73).
  let main = await openScreen(page, `${s7}/releases`, 'SCR-73');
  await main.getByRole('button', { name: 'Tạo bản phát hành' }).click();
  await main.getByRole('textbox', { name: 'Số phiên bản' }).fill('0.1.0');
  await main.getByRole('textbox', { name: /Bản build/ }).fill(BUILD);
  await main.getByRole('textbox', { name: 'FR trong bản phát hành' }).fill('FR-COR-01');
  await main.getByRole('button', { name: 'Tạo', exact: true }).click();
  await expect(main.locator(`tr[data-rel="${REL}"]`)).toBeVisible();

  // ---------------------------------------------------------------- Giai đoạn 8
  // Tài liệu vận hành, hướng dẫn sử dụng và kịch bản chụp do tác tử soạn (ghi bằng commit).
  commitFiles(
    dir,
    {
      ...OPS_DOC,
      ...UG_DOC,
      'docs/UG/_data/capture/UG-01.yaml': CAPTURE_UG01,
    },
    'TSK-176: tài liệu vận hành, hướng dẫn sử dụng (tác tử soạn)',
  );

  // SCR-74: hai mục OPS, OPS-01 chưa chạy thử.
  main = await openScreen(page, `${s8}/ops`, 'SCR-74', 'default');
  await expect(main).toContainText('OPS-01');
  await expect(main).toContainText('OPS-02');
  await axeOk(page, 'SCR-74');

  // SCR-75: khai báo cảnh báo "Máy chủ dừng" xử lý bằng OPS-01.
  main = await openScreen(page, `${s8}/alerts`, 'SCR-75', 'empty');
  await main.getByRole('textbox', { name: 'Tên cảnh báo' }).fill('Máy chủ dừng');
  await main
    .getByRole('textbox', { name: 'Ý nghĩa' })
    .fill('Tiến trình sdlc serve không còn chạy.');
  await main.getByRole('radio', { name: 'Nghiêm trọng' }).check();
  await main.getByRole('textbox', { name: 'Nguồn phát' }).fill('Giám sát tiến trình');
  await main.getByRole('combobox', { name: /Mục OPS xử lý/ }).selectOption('OPS-01');
  await main.getByRole('button', { name: 'Lưu cảnh báo' }).click();
  await expect(main.locator('tr[data-alert="Máy chủ dừng"]')).toContainText('OPS-01');
  await expect(main).toHaveAttribute('data-state', 'default');
  await axeOk(page, 'SCR-75');

  // SCR-76: ghi một lần chạy thử đạt của OPS-01 trên SIT.
  main = await openScreen(page, `${s8}/trials`, 'SCR-76', 'default');
  await main
    .getByRole('combobox', { name: /Mục OPS/ })
    .first()
    .selectOption('OPS-01');
  // Danh sách môi trường nạp xong mới ghi (như SCR-78; msedge trên Windows có lúc bấm trước khi nạp).
  await expect(main.getByRole('combobox', { name: /Môi trường/ })).toHaveValue('SIT');
  await main.getByRole('radio', { name: 'Đạt', exact: true }).check();
  await main.getByRole('button', { name: 'Ghi kết quả' }).click();
  await expect(main.getByText('Đã ghi kết quả chạy thử.')).toBeVisible();
  await expect(main.getByTestId('trial-history')).toContainText('OPS-01');
  await axeOk(page, 'SCR-76');

  // SCR-77: mục lục theo vai trò có UG-01.
  main = await openScreen(page, `${s8}/user-guide`, 'SCR-77', 'default');
  await expect(main).toContainText('UG-01');
  await axeOk(page, 'SCR-77');

  // SCR-78: chụp ảnh thật từ SIT (hệ thống thử giả) bằng Chromium, hai ngôn ngữ giao diện.
  main = await openScreen(page, `${s8}/gallery?rel=${REL}`, 'SCR-78');
  await main.getByRole('button', { name: 'Chụp ảnh' }).click();
  await expect(main.getByRole('combobox', { name: /Môi trường/ })).toHaveValue('SIT');
  await main.getByRole('button', { name: 'Chụp', exact: true }).click();
  await expect(main.locator('[data-shot]')).toHaveCount(2, { timeout: 180_000 });
  await expect(main.locator(`[data-shot="docs/UG/images/${REL}/en/UG-01-1.png"]`)).toBeVisible();
  await expect(main).toHaveAttribute('data-state', 'default');
  await axeOk(page, 'SCR-78');

  // SCR-79: chạy tác tử release notes (bộ nối giả không soạn được tệp), rồi ghi release notes vi, en
  // bằng commit như kết quả của tác tử.
  main = await openScreen(page, `${s8}/release-notes?rel=${REL}`, 'SCR-79');
  const [composed] = await Promise.all([
    page.waitForResponse(
      (r) => r.request().method() === 'POST' && /\/s8\/release-notes\//.test(r.url()),
    ),
    main.getByRole('button', { name: 'Soạn bằng tác tử' }).click(),
  ]);
  expect(composed.status()).toBe(201);
  const run = ((await composed.json()) as { runId: string }).runId;
  await expect
    .poll(
      async () =>
        ((await api(page, studio, 'GET', `/projects/${CODE}/runs/${run}`)) as { outcome: string })
          .outcome,
      { timeout: 120_000 },
    )
    .not.toBe('running');
  commitFiles(dir, NOTES, `TSK-176: release notes ${REL} (tác tử soạn)`);
  main = await openScreen(page, `${s8}/release-notes?rel=${REL}`, 'SCR-79', 'default');
  await expect(main).toContainText('Mọi FR và DEF của bản phát hành đã được nêu.');
  await axeOk(page, 'SCR-79');

  // SCR-80: REL đầu tiên, không có mục nào cần cập nhật.
  await openScreen(page, `${s8}/updates?rel=${REL}`, 'SCR-80', /empty|default/);
  await axeOk(page, 'SCR-80');

  // SCR-74 sau chạy thử: không còn mục chưa có kết quả hiệu lực.
  main = await openScreen(page, `${s8}/ops`, 'SCR-74', 'default');
  await expect(main).toContainText('Đạt, còn hiệu lực');

  // Nộp và ký cổng 8 (Vận hành ký docs/OPS, Đơn vị nghiệp vụ ký docs/UG).
  await submitGate(page, studio, CODE, 8);
  await signGate(page, studio, CODE, 8);

  // ---------------------------------------------------------------- Giai đoạn 7
  commitFiles(
    dir,
    {
      'docs/RELEASE/perf/scenarios.yaml': SCENARIOS,
      'docs/RELEASE/perf/nfr-09.js':
        "import http from 'k6/http';\nexport default () => http.get(__ENV.BASE_URL);\n",
      ...ROLLBACK,
      ...ACCEPTANCE,
    },
    'TSK-176: kịch bản tải, kế hoạch rollback, biên bản nghiệm thu (tác tử soạn)',
  );

  // SCR-65: SIT và Production; bản build đang chạy của SIT là phiên bản của máy chủ.
  main = await openScreen(page, `${s7}/environments`, 'SCR-65', 'default');
  await expect(main).toContainText('SIT');
  await axeOk(page, 'SCR-65');

  // SCR-66: chưa có quy trình CI/CD.
  await openScreen(page, `${s7}/pipeline`, 'SCR-66', /empty|default/);
  await axeOk(page, 'SCR-66');

  // SCR-67: chạy kiểm thử tải bằng k6 giả trên SIT; NFR-09 đạt (123,4 ms ≤ 500 ms).
  main = await openScreen(page, `${s7}/performance`, 'SCR-67', 'default');
  await main.getByRole('button', { name: 'Chạy kiểm thử hiệu năng' }).click();
  await main.getByRole('textbox', { name: 'Bản build' }).fill(BUILD);
  await main.getByRole('combobox', { name: /Môi trường/ }).selectOption('SIT');
  await main.getByRole('button', { name: 'Chạy', exact: true }).click();
  await expect(main.getByTestId('stat-passed')).toContainText('1', { timeout: 60_000 });
  await expect(main).toContainText('123,4 ms');
  await axeOk(page, 'SCR-67');

  // SCR-68: văn bản cho phép pentest cho 127.0.0.1, còn hiệu lực.
  main = await openScreen(page, `${s7}/permits`, 'SCR-68', 'empty');
  await main.getByRole('textbox', { name: /Danh sách địa chỉ/ }).fill('127.0.0.1');
  await main.getByLabel(/Thời điểm bắt đầu/).fill(localInput(-1));
  await main.getByLabel(/Thời điểm kết thúc/).fill(localInput(10));
  await main.getByRole('textbox', { name: /Người cho phép/ }).fill('Lan, Giám đốc khối CNTT');
  await main.locator('input[type="file"]').setInputFiles({
    name: 'van-ban.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\n% văn bản cho phép\n%%EOF\n'),
  });
  await main.getByRole('button', { name: 'Lưu văn bản' }).click();
  await expect(main).toHaveAttribute('data-state', 'default');
  await expect(main).toContainText('127.0.0.1');
  await axeOk(page, 'SCR-68');

  // SCR-69: quét SIT bằng ZAP giả; một phát hiện mức thấp.
  main = await openScreen(page, `${s7}/findings`, 'SCR-69');
  await main.getByRole('combobox', { name: 'Địa chỉ đích' }).fill(sit);
  await main.getByRole('textbox', { name: /Bản build/ }).fill(BUILD);
  await main.getByRole('button', { name: 'Chạy quét' }).click();
  await expect(main.getByTestId('scans')).toContainText('Hoàn tất', { timeout: 60_000 });
  await expect(main.getByTestId('findings')).toContainText('X-Content-Type-Options');
  await expect(main).toHaveAttribute('data-state', 'default');
  await axeOk(page, 'SCR-69');

  // SCR-70: đánh dấu Hoàn thành các mục của checklist; ops_docs tự Hoàn thành theo cổng 8.
  main = await openScreen(page, `${s7}/checklist?rel=${REL}`, 'SCR-70', 'default');
  for (const key of [
    'build',
    'config',
    'data',
    'backup',
    'monitoring',
    'communication',
    'rollback',
  ]) {
    const row = main.locator(`tr[data-item="${key}"]`);
    const [saved] = await Promise.all([
      page.waitForResponse(
        (r) => r.request().method() === 'PUT' && /\/s7\/checklist\//.test(r.url()),
      ),
      row.getByRole('button').first().click(),
    ]);
    expect(saved.status()).toBeLessThan(300);
  }
  await expect(main.getByTestId('checklist-progress')).toContainText('8 / 8');
  await axeOk(page, 'SCR-70');

  // SCR-71: diễn tập rollback đạt trên bản build của REL.
  main = await openScreen(page, `${s7}/rollback`, 'SCR-71');
  await main.getByRole('textbox', { name: /Bản build/ }).fill(BUILD);
  await main.getByRole('textbox', { name: 'Thời lượng thực tế' }).fill('12');
  await main.getByRole('radio', { name: 'Đạt', exact: true }).check();
  await main.getByRole('button', { name: 'Lưu biên bản' }).click();
  await expect(main.getByTestId('drills')).toContainText('12');
  await axeOk(page, 'SCR-71');

  // SCR-72: lập gói bằng chứng, đủ 9 thành phần.
  main = await openScreen(page, `${s7}/evidence?rel=${REL}`, 'SCR-72');
  await main.getByRole('button', { name: 'Lập gói' }).click();
  await expect(main.getByTestId('evidence').locator('tbody tr')).toHaveCount(9, {
    timeout: 60_000,
  });
  await expect(main.getByRole('link', { name: /Tải tệp/ })).toBeVisible();
  const pack = (await api(page, studio, 'GET', `/projects/${CODE}/s7/evidence/${REL}`)) as {
    components: { key: string; present: boolean }[];
  };
  expect(pack.components.filter((c) => !c.present).map((c) => c.key)).toEqual([]);
  await axeOk(page, 'SCR-72');

  // Nộp cổng 7 lần 1: bước tăng phiên bản khi nộp (REL-RB 0.1 lên 0.2) đổi commit nội dung của cổng 7
  // nên gói vừa lập lệch commit, CHK-S7-07 là CHK chặn duy nhất không đạt. Lập lại gói trên SCR-72 rồi
  // nộp lần 2 (không tăng phiên bản nữa vì lần nộp trước chưa ký).
  await page.goto(`${studio.origin}/p/${CODE}/stage/7`);
  await expect(page.locator('main[data-scr="SCR-06"]')).toHaveAttribute('data-state', 'default');
  await page.getByRole('button', { name: 'Nộp vào cổng' }).click();
  await expect(page.locator('main[data-scr="SCR-10"]')).toHaveAttribute('data-state', 'default', {
    timeout: 60_000,
  });
  const subs = (await api(page, studio, 'GET', `/projects/${CODE}/gates/7/submissions`)) as {
    seq: number;
  }[];
  const first = (await api(
    page,
    studio,
    'GET',
    `/projects/${CODE}/gates/7/submissions/${Math.max(...subs.map((x) => x.seq))}`,
  )) as { checks: { check: string; kind: string; violations: { message: string }[] }[] };
  const blocking = first.checks.filter((c) => c.kind === 'block' && c.violations.length > 0);
  expect(blocking.map((c) => c.check)).toEqual(['CHK-S7-07']);
  expect(blocking[0]?.violations[0]?.message).toContain('hãy lập lại gói');
  main = await openScreen(page, `${s7}/evidence?rel=${REL}`, 'SCR-72', 'default');
  const [rebuilt] = await Promise.all([
    page.waitForResponse(
      (r) => r.request().method() === 'POST' && /\/s7\/evidence\//.test(r.url()),
    ),
    main.getByRole('button', { name: 'Lập gói' }).click(),
  ]);
  expect(rebuilt.status()).toBeLessThan(300);
  await submitGate(page, studio, CODE, 7);
  await signGate(page, studio, CODE, 7);

  // SCR-73: cổng 7 Đã ký, ghi triển khai được.
  await api(page, studio, 'POST', `/projects/${CODE}/s7/releases/${REL}/deployment`, {
    success: true,
    rolledBack: false,
    deployedAt: new Date().toISOString(),
    result: 'Đã triển khai',
  });
  main = await openScreen(page, `${s7}/releases`, 'SCR-73', 'default');
  await expect(main.locator(`tr[data-rel="${REL}"]`)).toBeVisible();
  await axeOk(page, 'SCR-73');
}
