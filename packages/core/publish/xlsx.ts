/**
 * Xuất bảng đặc tả và ma trận truy vết ra XLSX và HTML (mục 5.8 của DDD-00; FR-PUB-02, FR-PUB-03,
 * FR-PUB-04, FR-TRC-08; TSK-061).
 *
 * Mỗi bảng một trang tính, dòng tiêu đề cố định. Trang tính đầu ghi sáu thông tin của FR-PUB-03.
 * Tài liệu chưa ở Đã ký: dòng đầu của mọi trang tính là nhãn "Bản nháp" và đầu trang in cũng mang
 * nhãn đó (FR-PUB-04).
 *
 * Tệp XLSX được dựng trực tiếp theo SpreadsheetML (chuỗi nội tuyến, một bảng kiểu) và nén bằng
 * `fflate`, không dùng `exceljs`: `exceljs` kéo theo thư viện có giấy phép ngoài danh sách của
 * ADR-022 (ghi ở CR-013).
 */
import { strToU8, zipSync } from 'fflate';
import type { Root, RootContent, Table } from 'mdast';

import { parseDirective } from '../docstore/directives.js';
import type { TraceMatrix } from '../trace/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import { coverFields, escapeHtml, LABELS, PUB_CSS, writeAtomic } from './html.js';
import {
  bodyOf,
  docTitle,
  exportFileName,
  markdown,
  plainText,
  runsOfCells,
  type PubMeta,
} from './model.js';

/** Một trang tính. */
export interface Sheet {
  readonly name: string;
  readonly header: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

/** Tên trang tính hợp lệ: tối đa 31 ký tự, không có `[]:*?/\`, không trùng. */
export function sheetName(name: string, used: Set<string>): string {
  const base = name.replace(/[[\]:*?/\\]/g, '-').slice(0, 31) || 'Sheet';
  let candidate = base;
  for (let i = 2; used.has(candidate.toLowerCase()); i++) {
    const suffix = ` (${i})`;
    candidate = `${base.slice(0, 31 - suffix.length)}${suffix}`;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

/**
 * Bảng đặc tả của tài liệu: bảng đứng ngay sau chỉ thị `sdlc:table declares=<LOẠI>`. Các bảng cùng
 * loại và cùng dòng tiêu đề gộp thành một trang tính.
 */
export function specTables(source: string): Sheet[] {
  const tree = markdown.parse(bodyOf(source)) as Root;
  const out: { kind: string; header: string[]; rows: string[][] }[] = [];
  let pending: string | undefined;
  const visit = (nodes: readonly RootContent[]) => {
    for (const n of nodes) {
      if (n.type === 'html') {
        const d = parseDirective(n.value);
        pending = d.ok && d.directive.name === 'table' ? d.directive.declares : undefined;
        continue;
      }
      if (n.type === 'table' && pending !== undefined) {
        const [head, ...rest] = (n as Table).children;
        const header = runsOfCells(head?.children ?? []).map(plainText);
        const rows = rest.map((r) => runsOfCells(r.children).map(plainText));
        const same = out.find(
          (t) => t.kind === pending && t.header.join('\u0000') === header.join('\u0000'),
        );
        if (same) same.rows.push(...rows);
        else out.push({ kind: pending, header, rows });
      }
      pending = undefined;
      if ('children' in n && n.type !== 'table') visit(n.children as RootContent[]);
    }
  };
  visit(tree.children);
  return out.map((t) => ({ name: t.kind, header: t.header, rows: t.rows }));
}

/**
 * Ma trận truy vết thành một trang tính: cột đầu là mã, các cột sau là từng tầng; cùng các cột và
 * nhãn cột như SCR-13 đang hiển thị (FR-TRC-08: tầng gộp ghi "FR, NFR", không thêm cột tài liệu; DEF-P4-064).
 */
export function matrixSheet(m: TraceMatrix, name = 'Ma trận'): Sheet {
  return {
    name,
    header: m.layers.map((l) => l.join(', ')),
    rows: m.rows.map((r) => [r.code, ...r.cells.map((c) => c.join(', '))]),
  };
}

/** Thông tin chung của bản xuất (trang tính đầu): tên tài liệu và sáu thông tin của FR-PUB-03. */
export function infoSheet(meta: PubMeta): Sheet {
  const vi = meta.language === 'vi';
  return {
    name: vi ? 'Thông tin' : 'Info',
    header: [vi ? 'Thông tin' : 'Field', vi ? 'Giá trị' : 'Value'],
    rows: [[vi ? 'Tài liệu' : 'Document', docTitle(meta)], ...coverFields(meta)],
  };
}

const xml = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    // Ký tự điều khiển không hợp lệ trong XML 1.0.
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');

/** Tên cột kiểu Excel: 0 → A, 26 → AA. */
export function columnName(i: number): string {
  let n = i + 1;
  let s = '';
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

const cell = (ref: string, text: string, style: number) =>
  `<c r="${ref}" t="inlineStr"${style ? ` s="${style}"` : ''}><is><t xml:space="preserve">${xml(text)}</t></is></c>`;

function sheetXml(s: Sheet, draftLabel: string | undefined): string {
  const width = Math.max(1, s.header.length);
  const lines: string[] = [];
  let r = 0;
  if (draftLabel !== undefined) {
    r += 1;
    lines.push(`<row r="${r}">${cell(`A${r}`, draftLabel, 3)}</row>`);
  }
  r += 1;
  const headRow = r;
  lines.push(
    `<row r="${r}">${s.header.map((h, i) => cell(`${columnName(i)}${r}`, h, 1)).join('')}</row>`,
  );
  for (const row of s.rows) {
    r += 1;
    lines.push(
      `<row r="${r}">${row.map((v, i) => (v === '' ? '' : cell(`${columnName(i)}${r}`, v, 2))).join('')}</row>`,
    );
  }
  const cols = Array.from({ length: width }, (_, i) => {
    const longest = Math.max(
      (s.header[i] ?? '').length,
      ...s.rows.map((row) => Math.max(...(row[i] ?? '').split('\n').map((x) => x.length))),
    );
    const w = Math.min(60, Math.max(8, longest + 2));
    return `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`;
  }).join('');
  const top = `A${headRow + 1}`;
  const merge =
    draftLabel !== undefined && width > 1
      ? `<mergeCells count="1"><mergeCell ref="A1:${columnName(width - 1)}1"/></mergeCells>`
      : '';
  const head =
    draftLabel !== undefined
      ? `<headerFooter><oddHeader>&amp;C&amp;B${xml(draftLabel)}</oddHeader></headerFooter>`
      : '';
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${headRow}" topLeftCell="${top}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="${top}" sqref="${top}"/></sheetView></sheetViews>` +
    `<cols>${cols}</cols>` +
    `<sheetData>${lines.join('')}</sheetData>` +
    merge +
    head +
    '</worksheet>'
  );
}

const STYLES =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<fonts count="3"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font><font><b/><sz val="12"/><color rgb="FF8A5A00"/><name val="Arial"/></font></fonts>' +
  '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEEF1F4"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF6E0"/></patternFill></fill></fills>' +
  '<borders count="2"><border/><border><left style="thin"><color rgb="FFB4BCC6"/></left><right style="thin"><color rgb="FFB4BCC6"/></right><top style="thin"><color rgb="FFB4BCC6"/></top><bottom style="thin"><color rgb="FFB4BCC6"/></bottom></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="4">' +
  '<xf/>' +
  '<xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1"><alignment vertical="top" wrapText="1"/></xf>' +
  '<xf borderId="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
  '<xf fontId="2" fillId="3" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center"/></xf>' +
  '</cellXfs>' +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
  '</styleSheet>';

/** Dựng tệp XLSX (byte) từ các trang tính. `draftLabel` có thì mọi trang tính mang nhãn đó. */
export function renderXlsx(sheets: readonly Sheet[], draftLabel?: string): Uint8Array {
  const used = new Set<string>();
  const named = sheets.map((s) => ({ ...s, name: sheetName(s.name, used) }));
  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        named
          .map(
            (_, i) =>
              `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
          )
          .join('') +
        '</Types>',
    ),
    '_rels/.rels': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>',
    ),
    'xl/workbook.xml': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
        named
          .map((s, i) => `<sheet name="${xml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
          .join('') +
        '</sheets></workbook>',
    ),
    'xl/_rels/workbook.xml.rels': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        named
          .map(
            (_, i) =>
              `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
          )
          .join('') +
        `<Relationship Id="rId${named.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
        '</Relationships>',
    ),
    'xl/styles.xml': strToU8(STYLES),
  };
  named.forEach((s, i) => {
    files[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(sheetXml(s, draftLabel));
  });
  return zipSync(files, { level: 6, mtime: new Date('2026-01-01T00:00:00Z') });
}

/** Cùng các bảng ở dạng HTML một tệp: mỗi bảng một mục, dòng tiêu đề dính khi cuộn. */
export function renderTablesHtml(meta: PubMeta, sheets: readonly Sheet[]): string {
  const l = LABELS[meta.language];
  const fields = coverFields(meta);
  const tables = sheets
    .map(
      (s) =>
        `<section><h2>${escapeHtml(s.name)}</h2><table><thead><tr>${s.header
          .map((h) => `<th scope="col">${escapeHtml(h)}</th>`)
          .join('')}</tr></thead><tbody>${s.rows
          .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></section>`,
    )
    .join('\n');
  return [
    '<!doctype html>',
    `<html lang="${meta.language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">`,
    `<title>${escapeHtml(docTitle(meta))}</title>`,
    `<style>${PUB_CSS}thead th{position:sticky;top:0}body.is-draft thead th{top:2rem}</style></head>`,
    `<body class="${meta.draft ? 'is-draft' : ''}">`,
    meta.draft ? `<div class="draft" role="note">${escapeHtml(l.draft)}</div>` : '',
    `<header class="cover"><h1>${escapeHtml(docTitle(meta))}</h1><dl>${fields
      .map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd>`)
      .join('')}</dl></header>`,
    `<main>${tables}</main>`,
    '</body></html>',
  ].join('\n');
}

/**
 * Xuất các bảng ra thư mục `outDir`: `xlsx` (trang tính đầu là thông tin chung) hoặc `html`
 * (`<tên>.tables.html`). Không có bảng nào thì ERR-PUB-02. Trả tên tệp và đường dẫn.
 */
export function exportTables(
  meta: PubMeta,
  sheets: readonly Sheet[],
  outDir: string,
  format: 'xlsx' | 'html',
): Result<{ fileName: string; path: string }> {
  if (sheets.length === 0) return err('ERR-PUB-02', { file: meta.docId, reason: 'no_tables' });
  const fileName = exportFileName(meta, format === 'xlsx' ? 'xlsx' : 'tables.html');
  const data =
    format === 'xlsx'
      ? renderXlsx(
          [infoSheet(meta), ...sheets],
          meta.draft ? LABELS[meta.language].draft : undefined,
        )
      : renderTablesHtml(meta, sheets);
  const written = writeAtomic(outDir, fileName, data);
  return written.ok ? ok({ fileName, path: written.value }) : written;
}
