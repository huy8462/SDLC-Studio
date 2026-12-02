import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { parseYamlValue } from '../kernel/index.js';
import { isUncodedKind } from './code-kinds.js';
import { parseDirective } from './directives.js';
import { DOC_TYPES } from './doc-types.js';
import { DOCUMENT_FIELDS, DOCUMENT_STATUSES, SECTION_FIELDS } from './model.js';
import { findCodeRefs, hashLines, parseDocument, slugify } from './parse.js';

const enc = (text: string): Uint8Array => new TextEncoder().encode(text);

const HEAD = `---
sdlc: 1
id: SRS-09
type: SRS
stage: 2
title: Tài liệu mẫu
language: vi
version: "0.2"
---
`;

/** Tệp mẫu 1: đúng định dạng, có đủ bốn chỉ thị. */
const GOOD = `${HEAD}# SRS-09. Tài liệu mẫu

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ | Lập bản đầu | Yêu cầu | 0.1 |
| 0.1 | 29/11/2026 | FR-PRJ-01 | Sửa | Yêu cầu | 0.2 |

## 1. Yêu cầu chức năng

Nội dung (đề xuất). Xem BRQ-COR-21 đến 23 và \`FR-PRJ-99\`.

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | Nguồn | Pha |
|---|---|---|---|
| FR-PRJ-01 | Tạo dự án, theo BR-COR-05 | BRQ-COR-21 | 0 |
| FR-PRJ-02 | Sửa dự án (chờ xác nhận, Open item 7) | BRQ-COR-22 | 1 |
| FR-PRJ-03 | Xóa dự án | BRQ-COR-23 | Không áp dụng: gộp vào FR-PRJ-02 |

### 1.1. Luồng

<!-- sdlc:diagram type=flow ref=Tạo dự án -->
\`\`\`mermaid
flowchart LR
  A --> B
\`\`\`

## 2. Use case

<!-- sdlc:item code=UC-1.1 -->
### UC-1.1. Tạo dự án

Thực hiện FR-PRJ-01.

<!-- sdlc:item code=UC-1.2 status=na reason="Không còn dùng" -->
### UC-1.2. Sao chép dự án

Thực hiện FR-PRJ-02.

## Phụ lục

Hết. Xem FR-PRJ-01.
`;

describe('parseDocument (mục 3.9 của DDD tổng quan, FR-DOC-01, FR-DOC-02)', () => {
  it('tệp mẫu 1, đúng định dạng: siêu dữ liệu, cây mục, khai báo, tham chiếu, sơ đồ', () => {
    const r = parseDocument('docs/SRS/srs-09.vi.md', enc(GOOD));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const d = r.value;
    expect(d.meta).toMatchObject({ id: 'SRS-09', type: 'SRS', stage: 2, version: '0.2' });
    expect(d.sections.map((s) => [s.id, s.level, s.lineStart, s.lineEnd])).toEqual([
      ['srs-09.-tai-lieu-mau', 1, 10, 51],
      ['1', 2, 18, 36],
      ['1.1', 3, 29, 36],
      ['2', 2, 37, 48],
      ['2/uc-1.1.-tao-du-an', 3, 39, 43],
      ['2/uc-1.2.-sao-chep-du-an', 3, 44, 48],
      ['phu-luc', 2, 49, 51],
    ]);
    expect(d.declarations.map((x) => [x.code, x.kind, x.via, x.line, x.status])).toEqual([
      ['FR-PRJ-01', 'FR', 'table', 25, 'active'],
      ['FR-PRJ-02', 'FR', 'table', 26, 'active'],
      ['FR-PRJ-03', 'FR', 'table', 27, 'not_applicable'],
      ['UC-1.1', 'UC', 'item', 39, 'active'],
      ['UC-1.2', 'UC', 'item', 44, 'not_applicable'],
    ]);
    expect(d.declarations[0]?.phase).toBe(0);
    expect(d.declarations[2]?.reason).toBe('gộp vào FR-PRJ-02');
    expect(d.declarations[3]).toMatchObject({ sectionId: '2/uc-1.1.-tao-du-an', regionEnd: 43 });
    expect(d.declarations[4]?.reason).toBe('Không còn dùng');
    // Tham chiếu: khoảng được mở, mã trong dấu huyền bị bỏ, mã trong vùng khai báo có `from`.
    expect(d.references.map((x) => [x.code, x.line, x.from ?? ''])).toEqual([
      ['FR-PRJ-01', 16, ''],
      ['BRQ-COR-21', 20, ''],
      ['BRQ-COR-22', 20, ''],
      ['BRQ-COR-23', 20, ''],
      ['BR-COR-05', 25, 'FR-PRJ-01'],
      ['BRQ-COR-21', 25, 'FR-PRJ-01'],
      ['BRQ-COR-22', 26, 'FR-PRJ-02'],
      ['BRQ-COR-23', 27, 'FR-PRJ-03'],
      ['FR-PRJ-02', 27, 'FR-PRJ-03'],
      ['FR-PRJ-01', 42, 'UC-1.1'],
      ['FR-PRJ-02', 47, 'UC-1.2'],
      ['FR-PRJ-01', 51, ''],
    ]);
    expect(d.diagrams).toEqual([{ type: 'flow', ref: 'Tạo dự án', sectionId: '1.1', line: 31 }]);
    expect(d.infoStates).toEqual([
      { state: 'proposed', sectionId: '1', line: 20 },
      { state: 'unconfirmed', openItem: 7, sectionId: '1', line: 26 },
    ]);
    expect(d.changelog.map((c) => c.newVersion)).toEqual(['0.1', '0.2']);
    expect(d.lineCount).toBe(51);
  });

  it('tệp mẫu 2, thiếu phần đầu YAML: ERR-TRC-01 kèm tên tệp', () => {
    const r = parseDocument('docs/SRS/a.vi.md', enc('# Tiêu đề\n\nNội dung.\n'));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.error.code).toBe('ERR-TRC-01');
    expect(r.error.params).toMatchObject({ file: 'docs/SRS/a.vi.md', line: 1 });
  });

  it('tệp mẫu 3, chỉ thị sai: ERR-TRC-01 kèm dòng', () => {
    const cases: [string, number][] = [
      [`${HEAD}## 1. A\n\n<!-- sdlc:bang declares=FR -->\n| Mã |\n|---|\n| FR-PRJ-01 |\n`, 12],
      [`${HEAD}## 1. A\n\n<!-- sdlc:table -->\n| Mã |\n|---|\n| FR-PRJ-01 |\n`, 12],
      [`${HEAD}## 1. A\n\n<!-- sdlc:table declares=FR -->\n\nKhông có bảng.\n`, 12],
      [`${HEAD}## 1. A\n\n<!-- sdlc:diagram type=flow ref=X -->\n\n## 2. B\n`, 12],
      [`${HEAD}## 1. A\n\n<!-- sdlc:item code=UC-1.1 status=na -->\n### B\n`, 12],
      [`${HEAD}## 1. A\n\n<!-- sdlc:item code=UC-1.1 -->\n`, 12],
      [`${HEAD}## 1. A\n\n- mục <!-- sdlc:item code=UC-1.1 -->\n`, 12],
    ];
    for (const [text, line] of cases) {
      const r = parseDocument('docs/SRS/b.vi.md', enc(text));
      expect(r.ok, text).toBe(false);
      if (!r.ok) expect(r.error.params, text).toMatchObject({ file: 'docs/SRS/b.vi.md', line });
    }
  });

  it('tệp mẫu 4, bảng khai báo lệch cột: ERR-TRC-01 kèm dòng của dòng lệch', () => {
    const text = `${HEAD}## 1. A\n\n<!-- sdlc:table declares=FR -->\n| Mã | Yêu cầu | Nguồn |\n|---|---|---|\n| FR-PRJ-01 | Tạo | BRQ-COR-21 |\n| FR-PRJ-02 | Sửa |\n`;
    const r = parseDocument('docs/SRS/c.vi.md', enc(text));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatchObject({ code: 'ERR-TRC-01', params: { line: 16 } });
  });

  it('tệp mẫu 5, mục lồng 4 cấp: khóa và khoảng dòng của từng mục', () => {
    const text = `${HEAD}# T\n\n## 1. A\n\n### 1.1. B\n\n#### 1.1.1. C\n\n##### Ghi chú\n\nx\n\n## 2. D\n\n### Ghi chú\n\ny\n`;
    const r = parseDocument('docs/SRS/d.vi.md', enc(text));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.sections.map((s) => [s.id, s.level, s.lineStart, s.lineEnd])).toEqual([
      ['t', 1, 10, 26],
      ['1', 2, 12, 21],
      ['1.1', 3, 14, 21],
      ['1.1.1', 4, 16, 21],
      ['1.1.1/ghi-chu', 5, 18, 21],
      ['2', 2, 22, 26],
      ['2/ghi-chu', 3, 24, 26],
    ]);
  });

  it('tệp mẫu 6, tệp rỗng: ERR-TRC-01', () => {
    const r = parseDocument('docs/SRS/e.vi.md', new Uint8Array());
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe('ERR-TRC-01');
  });

  it('BOM, ký tự CR, sai UTF-8, tệp quá 2 MB, phần đầu YAML sai kiểu, mục trùng khóa: ERR-TRC-01', () => {
    const bad: [Uint8Array, number, RegExp][] = [
      [new Uint8Array([0xef, 0xbb, 0xbf, ...enc(GOOD)]), 1, /BOM/],
      [enc(GOOD.replace('## 2. Use case\n', '## 2. Use case\r\n')), 37, /CR/],
      [new Uint8Array([...enc(HEAD), 0xff, 0xfe]), 10, /UTF-8/],
      [new Uint8Array(2 * 1024 * 1024 + 1), 1, /2 MB/],
      [enc(GOOD.replace('stage: 2', 'stage: 9')), 1, /stage/],
      [enc(GOOD.replace('version: "0.2"', 'version: 0.2')), 1, /version/],
      [enc(GOOD.replace('id: SRS-09\n', '')), 1, /id/],
      [enc(`${HEAD}## 1. A\n\n## 1. B\n`), 12, /trùng khóa/],
    ];
    for (const [bytes, line, reason] of bad) {
      const r = parseDocument('docs/SRS/f.vi.md', bytes);
      expect(r.ok).toBe(false);
      if (r.ok) continue;
      expect(r.error.code).toBe('ERR-TRC-01');
      expect(r.error.params['line']).toBe(line);
      expect(String(r.error.params['reason'])).toMatch(reason);
    }
  });

  it('cùng đầu vào cho cùng đầu ra (NFR-11)', () => {
    const a = parseDocument('docs/SRS/srs-09.vi.md', enc(GOOD));
    const b = parseDocument('docs/SRS/srs-09.vi.md', enc(GOOD));
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('chế độ frontMatter optional đọc được tệp chưa có phần đầu YAML', () => {
    const r = parseDocument('docs/SRS/g.md', enc('# T\n\n## 1. A\n'), { frontMatter: 'optional' });
    expect(r.ok && r.value.meta).toBeUndefined();
    expect(r.ok && r.value.sections.length).toBe(2);
  });
});

describe('các hàm phụ của bộ đọc', () => {
  it('slugify viết thường, bỏ dấu, thay khoảng trắng bằng dấu gạch', () => {
    expect(slugify('Bảng ghi nhận thay đổi')).toBe('bang-ghi-nhan-thay-doi');
    expect(slugify('Đăng ký dự án (`ProjectRef`)')).toBe('dang-ky-du-an-projectref');
  });

  it('hashLines bỏ khoảng trắng cuối dòng và dòng trống ở cuối', () => {
    expect(hashLines(['a  ', 'b', '', ''])).toBe(hashLines(['a', 'b']));
    expect(hashLines(['a', 'b'])).not.toBe(hashLines(['a', 'c']));
  });

  it('findCodeRefs mở khoảng dạng "đến" và "to", giữ nguyên chuỗi không phải khoảng', () => {
    const codes = (t: string): string[] => findCodeRefs(t).map((r) => r.code);
    expect(codes('FR-PRJ-01 đến 03')).toEqual(['FR-PRJ-01', 'FR-PRJ-02', 'FR-PRJ-03']);
    expect(codes('FR-PRJ-01 đến FR-PRJ-03')).toEqual(['FR-PRJ-01', 'FR-PRJ-02', 'FR-PRJ-03']);
    expect(codes('BO-01 to BO-02, UC-1.1 đến UC-1.3')).toEqual([
      'BO-01',
      'BO-02',
      'UC-1.1',
      'UC-1.2',
      'UC-1.3',
    ]);
    expect(codes('FR-PRJ-03 đến BR-COR-05')).toEqual(['FR-PRJ-03', 'BR-COR-05']);
    expect(codes('BRD-00, SRS-01 và CHK-COR-11.')).toEqual(['CHK-COR-11']);
  });

  it('findCodeRefs đánh dấu mã nằm giữa hai đầu của khoảng, hai đầu thì không', () => {
    expect(findCodeRefs('SCR-23 đến SCR-26')).toEqual([
      { code: 'SCR-23', index: 0 },
      { code: 'SCR-24', index: 0, ranged: true },
      { code: 'SCR-25', index: 0, ranged: true },
      { code: 'SCR-26', index: 0 },
    ]);
    expect(findCodeRefs('BO-01 đến 02')).toEqual([
      { code: 'BO-01', index: 0 },
      { code: 'BO-02', index: 0 },
    ]);
  });

  it('parseDirective nhận giá trị có khoảng trắng và giá trị trong dấu nháy', () => {
    expect(parseDirective('<!-- sdlc:diagram type=state ref=Hồ sơ ký -->')).toEqual({
      ok: true,
      directive: { name: 'diagram', type: 'state', ref: 'Hồ sơ ký' },
    });
    expect(
      parseDirective('<!-- sdlc:item code=FR-PRJ-01 status=na reason="bỏ, xem CR-07" -->'),
    ).toEqual({
      ok: true,
      directive: { name: 'item', code: 'FR-PRJ-01', na: { reason: 'bỏ, xem CR-07' } },
    });
    expect(parseDirective('<!-- sdlc:changelog -->').ok).toBe(true);
    expect(parseDirective('<!-- sdlc:diagram type=hinh ref=X -->').ok).toBe(false);
  });

  it('chỉ thị bước và bước quay lui của mục OPS: sau chỉ thị phải là bảng (TSK-170)', () => {
    expect(parseDirective('<!-- sdlc:steps -->')).toEqual({
      ok: true,
      directive: { name: 'steps' },
    });
    expect(parseDirective('<!-- sdlc:rollback -->')).toEqual({
      ok: true,
      directive: { name: 'rollback' },
    });
    expect(parseDirective('<!-- sdlc:steps x=1 -->').ok).toBe(false);
    const doc = (body: string) =>
      new TextEncoder().encode(
        `---\nsdlc: 1\nid: OPS-VH\ntype: OPS\nstage: 8\ntitle: VH\nlanguage: vi\nversion: "0.1"\n---\n# VH\n\n${body}`,
      );
    const good = parseDocument(
      'docs/OPS/a.vi.md',
      doc('<!-- sdlc:rollback -->\n| STT | Lệnh |\n|---|---|\n| 1 | `x` |\n'),
    );
    expect(good.ok).toBe(true);
    const bad = parseDocument('docs/OPS/a.vi.md', doc('<!-- sdlc:steps -->\nKhông có bảng.\n'));
    expect(!bad.ok && bad.error.code).toBe('ERR-TRC-01');
    expect(isUncodedKind('UGERR')).toBe(true);
  });
});

describe('kiểu Document, Section khớp lược đồ trong openapi.yaml (điều kiện hoàn thành chung số 5)', () => {
  const openapi = parseYamlValue(
    readFileSync(new URL('../../../docs/DDD/api/openapi.yaml', import.meta.url), 'utf8'),
  );
  interface Schema {
    properties: Record<string, { enum?: string[] }>;
  }
  const schemas = (
    openapi.ok ? (openapi.value as { components: { schemas: Record<string, Schema> } }) : undefined
  )?.components.schemas;

  it('tên thuộc tính của Document và Section trùng lược đồ', () => {
    expect([...DOCUMENT_FIELDS].sort()).toEqual(
      Object.keys(schemas?.['Document']?.properties ?? {}).sort(),
    );
    expect([...SECTION_FIELDS].sort()).toEqual(
      Object.keys(schemas?.['Section']?.properties ?? {}).sort(),
    );
  });

  it('loại tài liệu và trạng thái trùng enum của lược đồ', () => {
    expect([...DOC_TYPES]).toEqual(schemas?.['Document']?.properties['type']?.enum);
    expect([...DOCUMENT_STATUSES]).toEqual(schemas?.['Document']?.properties['status']?.enum);
  });
});

describe('loại không mã THREAT, TECH (CR số 14 điểm 17; TSK-115)', () => {
  it('bảng declares=THREAT không khai báo mã; tham chiếu trong ô vẫn được đọc', () => {
    const text = `${HEAD}# SRS-09. Tài liệu mẫu

## 1. Mối đe dọa

<!-- sdlc:table declares=THREAT -->
| Số | Mối đe dọa | Biện pháp |
|---|---|---|
| 1 | Lộ khóa API | Ống số 3, xem NFR-09 |

<!-- sdlc:table declares=TECH -->
| Tên | Phiên bản | Giấy phép | ADR |
|---|---|---|---|
| Node.js | 24 | MIT | ADR-001 |
`;
    const r = parseDocument('docs/SRS/srs-09.vi.md', enc(text));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.declarations).toEqual([]);
    expect(r.value.references.map((x) => x.code).sort()).toEqual(['ADR-001', 'NFR-09']);
    expect(r.value.references.every((x) => x.from === undefined)).toBe(true);
  });

  it('isUncodedKind: THREAT, TECH là loại không mã; FR không', () => {
    expect(isUncodedKind('THREAT')).toBe(true);
    expect(isUncodedKind('TECH')).toBe(true);
    expect(isUncodedKind('FR')).toBe(false);
  });
});
