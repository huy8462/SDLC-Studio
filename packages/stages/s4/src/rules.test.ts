/** Quy tắc của giai đoạn 4 (TSK-099): BR-S4-21, BR-S4-03, đọc SRS, đọc tệp màn hình, CSS. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { SRS, SRS_PATH, TOKENS } from './__fixtures__/project.js';
import {
  checkDeclaration,
  cssContent,
  generateTokensCss,
  scanCss,
  stripVars,
  tokenNames,
  tokensCssMatches,
  valueCategory,
} from './css.js';
import { validateTokensFile } from './model.js';
import {
  fieldDiff,
  frCodesIn,
  isNoDataLoad,
  isScreenFile,
  parseScreenHtml,
  readSrsCatalog,
  requiredStates,
  roleLevels,
  slug,
  srsErrorsOf,
  srsFieldNames,
  uiErrorMessage,
  unescapeHtml,
} from './rules.js';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));

describe('BR-S4-21: trạng thái bắt buộc của một SCR', () => {
  it('SCR có 2 mức phân quyền cần 4 + 2 = 6 trạng thái (ví dụ của SRS-04)', () => {
    const levels = roleLevels('Sửa: Người soạn; duyệt: Trưởng thiết kế');
    expect(levels.map((l) => l.state)).toEqual(['role-nguoi-soan', 'role-truong-thiet-ke']);
    expect(requiredStates(levels)).toEqual([
      'default',
      'loading',
      'empty',
      'error',
      'role-nguoi-soan',
      'role-truong-thiet-ke',
    ]);
  });

  it('SCR "không tải dữ liệu" kèm lý do bỏ loading và empty', () => {
    const levels = roleLevels('Lần chạy đầu');
    expect(requiredStates(levels, true)).toEqual(['default', 'error', 'role-lan-chay-dau']);
    expect(isNoDataLoad([{ noDataLoad: true, noDataLoadReason: 'Biểu mẫu' }])).toBe(true);
    // Đánh dấu không có lý do thì không được bỏ trạng thái.
    expect(isNoDataLoad([{ noDataLoad: true, noDataLoadReason: '  ' }])).toBe(false);
    expect(isNoDataLoad([{ noDataLoad: false }])).toBe(false);
  });

  it('tách cột Quyền theo dấu chấm phẩy: thao tác, chỉ xem, mọi thao tác; không trùng trạng thái', () => {
    const l = roleLevels('Xem: Mọi quyền; Người ký chỉ xem; Người soạn;');
    expect(l).toEqual([
      { text: 'Xem: Mọi quyền', verbs: ['xem'], subject: 'Mọi quyền', state: 'role-moi-quyen' },
      {
        text: 'Người ký chỉ xem',
        verbs: [],
        subject: 'Người ký chỉ xem',
        state: 'role-nguoi-ky-chi-xem',
      },
      { text: 'Người soạn', verbs: ['*'], subject: 'Người soạn', state: 'role-nguoi-soan' },
    ]);
    expect(requiredStates([{ state: 'role-a' }, { state: 'role-a' }])).toHaveLength(5);
    expect(slug('Đơn vị nghiệp vụ, Trưởng thiết kế')).toBe('don-vi-nghiep-vu-truong-thiet-ke');
  });
});

describe('BR-S4-03: so tập trường với bảng trường của SRS', () => {
  it('so theo tên sau khi bỏ khoảng trắng đầu cuối, không phân biệt hoa thường', () => {
    expect(fieldDiff(['Họ tên', 'Thư điện tử'], [' họ TÊN ', 'Thư điện tử'])).toEqual({
      missing: [],
      extra: [],
    });
  });

  it('trả trường thiếu (A \\ B) và trường thừa (B \\ A), giữ tên gốc, không trùng', () => {
    expect(fieldDiff(['Họ tên', 'Thư điện tử'], ['Họ tên', 'Ghi chú', 'ghi chú'])).toEqual({
      missing: ['Thư điện tử'],
      extra: ['Ghi chú'],
    });
  });

  it('SCR không có bảng trường: mọi data-field là thừa', () => {
    expect(fieldDiff([], ['Tên'])).toEqual({ missing: [], extra: ['Tên'] });
  });
});

describe('đọc SRS', () => {
  const cat = readSrsCatalog([{ path: SRS_PATH, text: SRS, docId: 'SRS-MAU' }]);

  it('danh mục SCR với mức phân quyền, FR và pha (pha nhỏ nhất của FR)', () => {
    const s1 = cat.screens.get('SCR-01');
    expect(s1?.frCodes).toEqual(['FR-AB-01']);
    expect(s1?.phase).toBe(2);
    expect(s1?.levels.map((l) => l.state)).toEqual(['role-nguoi-soan', 'role-moi-quyen-chi-xem']);
    expect(cat.screens.get('SCR-02')?.phase).toBe(3);
  });

  it('bảng trường, bảng ERR, UC', () => {
    expect(srsFieldNames(cat, 'SCR-01')).toEqual(['Họ tên', 'Thư điện tử']);
    expect(srsFieldNames(cat, 'SCR-02')).toEqual([]);
    expect(srsErrorsOf(cat, 'SCR-01').map((e) => e.code)).toEqual(['ERR-AB-01']);
    expect(cat.errors.get('ERR-AB-01')?.message).toBe('Cần nhập họ tên, kèm tên trường');
    expect(cat.useCases.get('UC-1.1')).toMatchObject({ frCodes: ['FR-AB-01'], phase: 2 });
  });

  it('mở khoảng FR và bỏ đuôi ", kèm …" của thông báo lỗi', () => {
    expect(frCodesIn('FR-S4-02 đến 06, FR-S4-13')).toEqual([
      'FR-S4-02',
      'FR-S4-03',
      'FR-S4-04',
      'FR-S4-05',
      'FR-S4-06',
      'FR-S4-13',
    ]);
    expect(uiErrorMessage('Không mở được màn hình, kèm mã SCR')).toBe('Không mở được màn hình');
    expect(uiErrorMessage('Cần nhập nội dung nhận xét')).toBe('Cần nhập nội dung nhận xét');
  });

  it('đọc bộ SRS của SDLC Studio: 77 SCR, bảng trường của SCR-01, SCR-05 gộp từ SRS-00 và SRS-04', () => {
    const files = ['00-loi-va-nen-tang-web', '04-thiet-ke-ui-ux-va-prototype'].map((n) => {
      const path = `docs/SRS/SRS-${n}.vi.md`;
      return { path, text: readFileSync(`${ROOT}${path}`, 'utf8') };
    });
    const c = readSrsCatalog(files);
    expect(srsFieldNames(c, 'SCR-05')).toEqual(
      expect.arrayContaining(['Tên kích thước', 'Chiều rộng', 'Chiều cao']),
    );
    expect(srsFieldNames(c, 'SCR-01')).toContain('Thư điện tử');
    expect(c.screens.get('SCR-47')?.levels.map((l) => l.state)).toEqual([
      'role-nguoi-soan',
      'role-truong-thiet-ke',
    ]);
  });
});

describe('đọc tệp màn hình (mục 2.2 của DDD-04)', () => {
  const html = `<!doctype html><html><head><style>p { margin: 4px }</style>
<script>var s = '<a data-action="giả">';</script></head><body>
<!-- <main data-scr="SCR-99"> -->
<main class="x" data-state="error" data-scr="SCR-01">
<label data-field="Họ &amp; tên">Họ tên</label>
<a class="btn" data-action="Tra cứu &quot;nhanh&quot;" href="../SCR-02/default.html">Tra</a>
<div data-err="ERR-AB-01">Cần <b>nhập</b>
  họ tên<span>lồng</span></div><span>Họ tên</span>
<p style="color: var(--color-primary)">x</p>
<img src="https://cdn.example.invalid/a.png" alt="">
</main></body></html>`;
  const s = parseScreenHtml(html);

  it('main, data-field, data-action, data-err, CSS nội tuyến, tài nguyên từ mạng', () => {
    expect(s.main).toEqual({ scr: 'SCR-01', state: 'error', line: 4 });
    expect(s.fields.map((f) => f.name)).toEqual(['Họ & tên']);
    expect(s.actions).toEqual([
      { action: 'Tra cứu "nhanh"', href: '../SCR-02/default.html', line: 6 },
    ]);
    expect(s.errors).toEqual([{ code: 'ERR-AB-01', text: 'Cần nhập họ tênlồng', line: 7 }]);
    expect(s.styles.map((x) => [x.kind, x.css.trim(), x.line])).toEqual([
      ['element', 'p { margin: 4px }', 1],
      ['attribute', 'color: var(--color-primary)', 9],
    ]);
    expect(s.remote).toEqual([{ attr: 'src', url: 'https://cdn.example.invalid/a.png', line: 10 }]);
  });

  it('tệp màn hình: prototype/<SCR>/<trạng thái>.html, trừ assets và mục lục', () => {
    expect(isScreenFile('prototype/SCR-01/default.html')).toBe(true);
    expect(isScreenFile('prototype/assets/x.html')).toBe(false);
    expect(isScreenFile('prototype/index.html')).toBe(false);
    expect(unescapeHtml('&#x2192; &#39; &nbsp;')).toBe("→ '  ");
  });
});

describe('CSS: sinh tokens.css và giá trị ngoài bộ quy chuẩn (mục 5.5)', () => {
  it('tokens.css của SDLC Studio giống từng byte kết quả của tools/uiux/gen.py', () => {
    const json = readFileSync(`${ROOT}docs/UIUX/tokens.json`, 'utf8');
    const css = readFileSync(`${ROOT}docs/UIUX/prototype/assets/tokens.css`, 'utf8');
    const tokens = validateTokensFile(JSON.parse(json));
    if (!tokens.ok) throw new Error(tokens.error.code);
    expect(generateTokensCss(tokens.value)).toBe(css);
    expect(tokensCssMatches(css, tokens.value)).toBe(true);
    // Biến được khai báo trong tokens.css chính là tên của bộ quy chuẩn.
    const declared = new Set([...css.matchAll(/--([a-z0-9-]+):/g)].map((m) => m[1]));
    expect(tokenNames(tokens.value)).toEqual(declared);
  });

  it('tham chiếu {nhóm.tên} thành var(--nhóm-tên); nhóm typography bỏ tiền tố; so bỏ qua chú thích', () => {
    const css = generateTokensCss(TOKENS);
    expect(css).toContain('  --color-text: var(--color-primary);');
    expect(css).toContain('  --font-size-md: 1rem;');
    expect(css).toContain('  --font-weight-bold: 650;');
    expect(tokensCssMatches(`/* khác */\n${cssContent(css)}`, TOKENS)).toBe(true);
    expect(tokensCssMatches(css.replace('1rem', '2rem'), TOKENS)).toBe(false);
  });

  const names = tokenNames(TOKENS);

  it('nhóm thuộc tính: màu, cỡ chữ, khoảng cách', () => {
    expect(valueCategory('background-color')).toBe('color');
    expect(valueCategory('border-top')).toBe('color');
    expect(valueCategory('line-height')).toBe('font');
    expect(valueCategory('padding-inline')).toBe('spacing');
    expect(valueCategory('width')).toBeUndefined();
    expect(valueCategory('--x')).toBeUndefined();
    expect(stripVars('0 var(--a, var(--b)) 2px')).toBe('0   2px');
  });

  it('giá trị được phép: var(--tên có trong bộ quy chuẩn), 0, auto, inherit, transparent, currentColor', () => {
    for (const [p, val] of [
      ['color', 'var(--color-primary)'],
      ['color', 'currentColor'],
      ['background', 'transparent'],
      ['margin', '0 auto'],
      ['padding', 'var(--spacing-sm) 0'],
      ['font-size', 'inherit'],
      ['border', '1px solid var(--color-primary)'],
    ] as const)
      expect(checkDeclaration(p, val, names), `${p}: ${val}`).toEqual([]);
  });

  it('vi phạm: biến lạ, màu viết trực tiếp, số khác 0', () => {
    expect(checkDeclaration('color', 'var(--mau-la)', names)).toEqual([
      { problem: 'unknown-token', token: 'mau-la' },
    ]);
    expect(checkDeclaration('background', '#fff', names)).toEqual([{ problem: 'literal-color' }]);
    expect(checkDeclaration('border-color', 'rgb(0 0 0)', names)).toEqual([
      { problem: 'literal-color' },
    ]);
    expect(checkDeclaration('color', 'red', names)).toEqual([{ problem: 'literal-color' }]);
    expect(checkDeclaration('margin', '4px', names)).toEqual([{ problem: 'literal-value' }]);
    expect(checkDeclaration('font-size', '1.5rem', names)).toEqual([{ problem: 'literal-value' }]);
    // Thuộc tính ngoài ba nhóm không bị kiểm.
    expect(checkDeclaration('width', '12px', names)).toEqual([]);
  });

  it('quét bằng postcss: dòng của khai báo, CSS nội tuyến, CSS hỏng', () => {
    const v = scanCss('a {\n  color: #123456;\n  margin: 0;\n}\nb { padding: 3px }', names);
    expect(v.map((x) => [x.line, x.property, x.problem])).toEqual([
      [2, 'color', 'literal-color'],
      [5, 'padding', 'literal-value'],
    ]);
    expect(scanCss('color: red', names, { inline: true, line: 7 })).toMatchObject([
      { line: 7, property: 'color', problem: 'literal-color' },
    ]);
    expect(scanCss('a { color: ', names)[0]?.problem).toBe('syntax');
  });
});
