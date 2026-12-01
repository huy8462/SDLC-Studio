import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { strFromU8, unzipSync } from 'fflate';
import { afterEach, describe, expect, it } from 'vitest';

import { parseDocument } from '../docstore/index.js';
import { findUp } from '../kernel/index.js';
import type { TraceMatrix } from '../trace/index.js';
import { toPubDoc } from './model.js';
import {
  columnName,
  exportTables,
  matrixSheet,
  renderTablesHtml,
  renderXlsx,
  sheetName,
  specTables,
} from './xlsx.js';

const root = findUp(import.meta.url, 'packs/default/pack.yaml');
if (root === undefined) throw new Error('Không thấy packs/default');
const REPO = join(root, '..', '..', '..');
const SRS_PATH = 'docs/SRS/SRS-00-loi-va-nen-tang-web.vi.md';
const SRS00 = readFileSync(join(REPO, SRS_PATH), 'utf8');
const parsed = parseDocument(SRS_PATH, new TextEncoder().encode(SRS00));
if (!parsed.ok || parsed.value.meta === undefined) throw new Error('SRS-00');
const META = toPubDoc(SRS00, {
  ...parsed.value.meta,
  status: 'draft',
  commit: 'abcdef0123456789',
  exportedAt: '2026-11-30T09:00:00Z',
  language: 'vi',
}).meta;

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

/** Đọc lại tệp XLSX: tên trang tính, và mỗi trang tính là lưới chữ theo dòng và cột. */
function readXlsx(bytes: Uint8Array) {
  const z = unzipSync(bytes);
  const text = (n: string) => strFromU8(z[n] ?? new Uint8Array());
  const names = [...text('xl/workbook.xml').matchAll(/<sheet name="([^"]*)"/g)].map((m) => m[1]);
  const sheets = names.map((_, i) => {
    const x = text(`xl/worksheets/sheet${i + 1}.xml`);
    const rows = [...x.matchAll(/<row r="(\d+)">(.*?)<\/row>/g)].map((r) => {
      const cells: string[] = [];
      for (const c of (r[2] ?? '').matchAll(/<c r="([A-Z]+)\d+"[^>]*><is><t[^>]*>(.*?)<\/t>/g)) {
        const col = [...(c[1] ?? '')].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
        cells[col] = (c[2] ?? '').replaceAll('&lt;', '<').replaceAll('&amp;', '&');
      }
      return cells;
    });
    return { xml: x, rows };
  });
  return { names, sheets, files: Object.keys(z) };
}

describe('xuất bảng đặc tả và ma trận ra XLSX, HTML (TSK-061)', () => {
  it('bảng FR của SRS-00 gộp thành một trang tính, đủ dòng và cột', () => {
    const sheets = specTables(SRS00);
    const fr = sheets.find((s) => s.name === 'FR');
    expect(fr?.header).toEqual(['Mã', 'Yêu cầu', 'BRQ nguồn', 'Ưu tiên', 'Pha']);
    const expected = SRS00.split('\n').filter((l) => /^\| FR-[A-Z]+-\d+ \|/.test(l)).length;
    expect(fr?.rows).toHaveLength(expected);
    expect(fr?.rows[0]?.[0]).toBe('FR-PRJ-01');
    expect(fr?.rows.every((r) => r.length === 5)).toBe(true);
    expect(sheets.map((s) => s.name)).toContain('BR');
  });

  it('đọc lại tệp XLSX ra đúng số dòng và cột; dòng tiêu đề cố định; nhãn Bản nháp ở dòng đầu', () => {
    const fr = specTables(SRS00).find((s) => s.name === 'FR');
    if (!fr) throw new Error('FR');
    const book = readXlsx(renderXlsx([fr], 'Bản nháp'));
    expect(book.names).toEqual(['FR']);
    const sheet = book.sheets[0];
    expect(sheet?.rows).toHaveLength(fr.rows.length + 2);
    expect(sheet?.rows[0]).toEqual(['Bản nháp']);
    expect(sheet?.rows[1]).toEqual(fr.header);
    expect(sheet?.rows[2]).toEqual(fr.rows[0]?.map((v) => (v === '' ? undefined : v)));
    expect(sheet?.xml).toContain('<pane ySplit="2" topLeftCell="A3"');
    expect(sheet?.xml).toContain('<mergeCell ref="A1:E1"/>');
    expect(sheet?.xml).toContain('Bản nháp</oddHeader>');
    expect(book.files).toContain('xl/styles.xml');

    const signed = readXlsx(renderXlsx([fr]));
    expect(signed.sheets[0]?.rows[0]).toEqual(fr.header);
    expect(signed.sheets[0]?.xml).toContain('<pane ySplit="1" topLeftCell="A2"');
    expect(signed.sheets[0]?.xml).not.toContain('oddHeader');
  });

  it('ma trận truy vết thành trang tính: cột mã, tài liệu, từng tầng', () => {
    const m: TraceMatrix = {
      layers: [['BRQ'], ['FR', 'NFR'], ['TC']],
      rows: [
        {
          code: 'BRQ-COR-01',
          docId: 'BRD-00',
          sectionId: 's',
          cells: [['FR-PRJ-01', 'FR-PRJ-02'], []],
        },
        { code: 'BRQ-COR-02', docId: 'BRD-00', sectionId: 's', cells: [['NFR-01'], ['TC-01']] },
      ],
      coverage: [],
    };
    const s = matrixSheet(m);
    expect(s.header).toEqual(['BRQ', 'Tài liệu', 'FR+NFR', 'TC']);
    const book = readXlsx(renderXlsx([s]));
    expect(book.sheets[0]?.rows).toEqual([
      ['BRQ', 'Tài liệu', 'FR+NFR', 'TC'],
      ['BRQ-COR-01', 'BRD-00', 'FR-PRJ-01, FR-PRJ-02'],
      ['BRQ-COR-02', 'BRD-00', 'NFR-01', 'TC-01'],
    ]);
  });

  it('tên trang tính hợp lệ, cột kiểu Excel, HTML có dòng tiêu đề dính và nhãn Bản nháp', () => {
    const used = new Set<string>();
    expect(sheetName('FR', used)).toBe('FR');
    expect(sheetName('fr', used)).toBe('fr (2)');
    expect(sheetName('a/b'.repeat(20), used)).toHaveLength(31);
    expect([0, 25, 26, 51, 52, 701, 702].map(columnName)).toEqual([
      'A',
      'Z',
      'AA',
      'AZ',
      'BA',
      'ZZ',
      'AAA',
    ]);
    const html = renderTablesHtml(META, [{ name: 'FR', header: ['Mã'], rows: [['<x>']] }]);
    expect(html).toContain('position:sticky');
    expect(html).toContain('<div class="draft" role="note">Bản nháp</div>');
    expect(html).toContain('<td>&lt;x&gt;</td>');
  });

  it('exportTables ghi XLSX có trang tính Thông tin, hoặc HTML; tên tệp theo FR-PUB-04', () => {
    const out = mkdtempSync(join(tmpdir(), 'sdlc xlsx '));
    dirs.push(out);
    const r = exportTables(META, specTables(SRS00), out, 'xlsx');
    if (!r.ok) throw new Error(r.error.code);
    expect(r.value.path).toBe(join(out, `SRS-00-${META.version}.vi-draft.xlsx`));
    const h = exportTables(META, specTables(SRS00), out, 'html');
    expect(h.ok && h.value.fileName).toBe(`SRS-00-${META.version}.vi-draft.tables.html`);
    const book = readXlsx(readFileSync(r.value.path));
    expect(book.names[0]).toBe('Thông tin');
    expect(book.sheets[0]?.rows.map((row) => row[0])).toEqual([
      'Bản nháp',
      'Thông tin',
      'Tài liệu',
      'Mã tài liệu',
      'Phiên bản',
      'Trạng thái',
      'Ngôn ngữ',
      'Commit nguồn',
      'Thời điểm xuất',
    ]);
    expect(book.names).toContain('FR');
    const empty = exportTables(META, [], out, 'xlsx');
    expect(empty.ok ? '' : empty.error.code).toBe('ERR-PUB-02');
  });
});
