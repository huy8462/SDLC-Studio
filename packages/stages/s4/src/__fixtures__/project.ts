/**
 * Dự án mẫu nhỏ của giai đoạn 4 cho kiểm thử: một SRS (FR, SCR, bảng trường, ERR, UC), `docs/UIUX`
 * đúng quy ước của mục 2.2 của DDD-04 và các bản ghi trong `.sdlc/stages/S4`. Tùy chọn `planted` cài
 * sẵn 1 SCR thiếu một trạng thái, 1 màn hình thừa một trường và 1 màu ngoài bộ quy chuẩn (tiêu chí
 * chấp nhận 2 của SRS-04).
 */
import { generateTokensCss } from '../css.js';
import type { DesignTokensFile } from '../model.js';
import { tokensHash } from '../store.js';

export const head = (id: string, type: string, stage: number, title: string) => `---
sdlc: 1
id: ${id}
type: ${type}
stage: ${stage}
title: ${title}
language: vi
version: "0.1"
---
# ${title}

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 01/12/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |
`;

export const SRS_PATH = 'docs/SRS/srs-mau.vi.md';

export const SRS = `${head('SRS-MAU', 'SRS', 2, 'SRS mẫu')}
## 1. Chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-AB-01 | Hệ thống lưu hồ sơ | BRQ-01 | Bắt buộc | 2 |
| FR-AB-02 | Hệ thống tra cứu hồ sơ | BRQ-01 | Bắt buộc | 3 |

## 2. Use case

<!-- sdlc:table declares=UC -->
| Mã | Tên | Tác nhân | Ưu tiên | FR chính |
|---|---|---|---|---|
| UC-1.1 | Lập và tra cứu hồ sơ | Người soạn | Must Have | FR-AB-01 |

## 3. Màn hình

<!-- sdlc:table declares=SCR -->
| Mã | Tên | Mục đích và nội dung chính | FR | Quyền |
|---|---|---|---|---|
| SCR-01 | Hồ sơ | Nhập hồ sơ | FR-AB-01 | Sửa: Người soạn; Mọi quyền chỉ xem |
| SCR-02 | Tra cứu | Tìm hồ sơ đã lưu | FR-AB-02 | Mọi quyền |

SCR-01 Hồ sơ:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Họ tên | Văn bản | M | (trống) | 1 đến 100 ký tự: ERR-AB-01 |
| 2 | Thư điện tử | Văn bản | O | (trống) | Địa chỉ hợp lệ |

## 4. Mã lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện phát sinh | Thông báo cho người dùng | Phản ứng hệ thống | Hành động khuyến nghị | Màn hình |
|---|---|---|---|---|---|
| ERR-AB-01 | Họ tên trống | Cần nhập họ tên, kèm tên trường | Không lưu | Nhập họ tên | SCR-01 |
| ERR-AB-02 | Không tìm thấy hồ sơ | Không có hồ sơ phù hợp | Hiện danh sách rỗng | Đổi điều kiện | SCR-02 |
`;

export const TOKENS: DesignTokensFile = {
  $description: 'Bộ quy chuẩn mẫu',
  color: {
    $type: 'color',
    primary: { $value: '#13699b' },
    surface: { $value: '#ffffff' },
    text: { $value: '{color.primary}' },
  },
  typography: {
    'font-size': { md: { $value: '1rem' } },
    'font-weight': { bold: { $value: 650 } },
  },
  spacing: { sm: { $value: '0.5rem' }, md: { $value: '1rem' } },
  components: [{ name: 'Nút', description: 'Nút bấm' }],
};

export const TOKENS_JSON = JSON.stringify(TOKENS, null, 2) + '\n';

const states1 = ['default', 'loading', 'empty', 'error', 'role-nguoi-soan', 'role-moi-quyen-chi-xem'];
const states2 = ['default', 'loading', 'empty', 'error', 'role-moi-quyen'];

export interface FixtureOptions {
  /** Cài sẵn 3 lỗi của tiêu chí chấp nhận 2. */
  readonly planted?: boolean;
  /** Bỏ liên kết của cạnh luồng trên SCR-01 (CHK-S4-04 không đạt). */
  readonly brokenLink?: boolean;
  /** Ảnh không có `alt` trên SCR-02 (vi phạm critical của axe-core). */
  readonly a11yIssue?: boolean;
}

function page(scr: string, state: string, body: string): string {
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${scr} (${state})</title>
<link rel="stylesheet" href="../assets/tokens.css">
<link rel="stylesheet" href="../assets/proto.css">
</head>
<body>
<main data-scr="${scr}" data-state="${state}">
<h1>${scr} ${state}</h1>
${body}
</main>
</body>
</html>
`;
}

function scr01(state: string, o: FixtureOptions): string {
  const extra = o.planted && state === 'default' ? '<p data-field="Ghi chú">Ghi chú</p>\n' : '';
  const link = o.brokenLink
    ? ''
    : '<p><a data-action="Tra cứu" href="../SCR-02/default.html">Tra cứu hồ sơ</a></p>\n';
  const err =
    state === 'error'
      ? '<div role="alert"><span data-err="ERR-AB-01">Cần nhập họ tên</span><span>Họ tên</span></div>\n'
      : '';
  return page(
    'SCR-01',
    state,
    `${err}<p data-field="Họ tên" style="color:var(--color-primary);padding:var(--spacing-sm) 0">Họ tên</p>
<p data-field="Thư điện tử">Thư điện tử</p>
${extra}${link}`,
  );
}

function scr02(state: string, o: FixtureOptions): string {
  const color = o.planted && state === 'default' ? ' style="color:#ff0000"' : '';
  const img = o.a11yIssue && state === 'default' ? '<img src="../assets/logo.svg">\n' : '';
  const err =
    state === 'error' ? '<div role="alert"><span data-err="ERR-AB-02">Không có hồ sơ phù hợp</span></div>\n' : '';
  return page(
    'SCR-02',
    state,
    `${err}${img}<p${color}>Danh sách hồ sơ</p>
<p><a data-action="Về hồ sơ" href="../SCR-01/default.html">Về hồ sơ</a></p>
`,
  );
}

const yq = (s: string) => JSON.stringify(s);

/** Tệp của `docs` và bản ghi duyệt bộ quy chuẩn (một commit). */
export function fixtureFiles(o: FixtureOptions = {}): Record<string, string> {
  const files: Record<string, string> = {
    [SRS_PATH]: SRS,
    'docs/UIUX/tokens.json': TOKENS_JSON,
    'docs/UIUX/flows.yaml': `flows:
  - uc: UC-1.1
    name: "Lập và tra cứu hồ sơ"
    nodes: [SCR-01, SCR-02]
    edges:
      - {from: SCR-01, to: SCR-02, action: "Tra cứu"}
`,
    'docs/UIUX/prototype/assets/tokens.css': generateTokensCss(TOKENS),
    'docs/UIUX/prototype/assets/proto.css':
      'body { color: var(--color-text); background: var(--color-surface); margin: 0; font-size: var(--font-size-md); }\nmain { padding: var(--spacing-md); }\n',
    'docs/UIUX/prototype/assets/logo.svg':
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>\n',
    'docs/UIUX/prototype/index.html':
      '<!doctype html>\n<html lang="vi"><head><meta charset="utf-8"><title>Mục lục</title></head><body><main><a href="SCR-01/default.html">SCR-01</a></main></body></html>\n',
    '.sdlc/stages/S4/tokens-approval.yaml': `approvedBy: u-thiet-ke\napprovedAt: "2026-11-30T08:00:00Z"\ntokensHash: ${tokensHash(TOKENS_JSON)}\n`,
    '.sdlc/stages/S4/comments.yaml': `items:
  - id: 1
    scr: SCR-01
    content: "Đổi nhãn nút lưu"
    author: u-nghiep-vu
    at: "2026-11-30T09:00:00Z"
    status: fixed
`,
  };
  const screens: string[] = [];
  for (const [scr, states, render] of [
    ['SCR-01', states1, scr01],
    ['SCR-02', states2, scr02],
  ] as const) {
    for (const state of states) {
      if (o.planted && scr === 'SCR-01' && state === 'role-nguoi-soan') continue;
      files[`docs/UIUX/prototype/${scr}/${state}.html`] = render(state, o);
      const fields = scr === 'SCR-01' ? '["Họ tên", "Thư điện tử"]' : '[]';
      screens.push(
        `  - scr: ${scr}\n    state: ${state}\n    file: prototype/${scr}/${state}.html\n    fields: ${fields}\n    noDataLoad: false`,
      );
    }
  }
  files['docs/UIUX/screens.yaml'] = `screens:\n${screens.join('\n')}\n`;
  return files;
}

/** Chỉ mục ảnh và ảnh trạng thái `default` (kích thước mặc định) tại commit `commit`. */
export function screenshotFiles(commit: string, scrs = ['SCR-01', 'SCR-02']): Record<string, string> {
  const short = commit.slice(0, 7);
  const rows: string[] = [];
  const files: Record<string, string> = {};
  for (const scr of scrs)
    for (const vp of ['may-tinh', 'dien-thoai']) {
      const file = `${scr}/default@${vp}.png`;
      rows.push(
        `  - {scr: ${scr}, state: default, viewport: ${vp}, commit: ${yq(short)}, file: ${file}, takenAt: "2026-11-30T10:00:00Z"}`,
      );
      files[`.sdlc/stages/S4/screenshots/${file}`] = `PNG ${scr} ${vp}`;
    }
  files['.sdlc/stages/S4/screenshots/index.yaml'] = `viewports:
  - {name: may-tinh, label: "Máy tính", width: 1440, height: 900}
  - {name: dien-thoai, label: "Điện thoại", width: 390, height: 844}
screenshots:
${rows.join('\n')}
`;
  return files;
}
