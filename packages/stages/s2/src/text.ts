/**
 * Đọc văn bản SRS cho quy tắc và CHK của giai đoạn 2 (mục 3.3 của DDD-02; TSK-083): bảng khai báo có
 * số dòng, bảng bất kỳ (bảng trường của SCR), khối mã `sdlc-example`. Số dòng tính từ 1 trên cả tệp,
 * kể cả phần đầu YAML, như bộ phân tích tài liệu của lõi. Phần bảng giống gói giai đoạn 1 (gói giai
 * đoạn không phụ thuộc lẫn nhau).
 */

/** Một dòng dữ liệu của bảng. */
export interface TableRow {
  readonly cells: readonly string[];
  readonly line: number;
}

/** Một bảng Markdown đứng sau chỉ thị `sdlc:table declares=<LOẠI>`. */
export interface DeclaredTable {
  readonly kind: string;
  readonly header: readonly string[];
  readonly line: number;
  readonly rows: readonly TableRow[];
}

/** Tách một dòng bảng thành các ô (bỏ `|` hai đầu, giữ `\|` trong ô). */
export function splitRow(line: string): string[] {
  const body = line
    .trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '');
  return body.split(/(?<!\\)\|/).map((c) => c.trim().replaceAll('\\|', '|'));
}

const SEPARATOR = /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?$/;
const FENCE = /^\s*(```|~~~)/;

/** Dòng nằm trong phần đầu YAML hoặc khối mã: không tính là văn bản. */
export function proseMask(lines: readonly string[]): boolean[] {
  const mask = lines.map(() => true);
  let i = 0;
  if (lines[0] === '---') {
    mask[0] = false;
    for (i = 1; i < lines.length; i++) {
      mask[i] = false;
      if (lines[i] === '---') {
        i += 1;
        break;
      }
    }
  }
  let fenced = false;
  for (; i < lines.length; i++) {
    const l = lines[i] ?? '';
    if (FENCE.test(l)) {
      mask[i] = false;
      fenced = !fenced;
      continue;
    }
    if (fenced) mask[i] = false;
  }
  return mask;
}

/** Các bảng khai báo của tệp, theo thứ tự xuất hiện. */
export function declaredTables(text: string): DeclaredTable[] {
  const lines = text.split('\n');
  const prose = proseMask(lines);
  const out: DeclaredTable[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (!prose[i]) continue;
    const m = /^<!--\s*sdlc:table\s+declares=([A-Z][A-Z0-9]*)\b/.exec(lines[i] ?? '');
    if (!m?.[1]) continue;
    let h = i + 1;
    while (h < lines.length && (lines[h] ?? '').trim() === '') h += 1;
    const headLine = lines[h] ?? '';
    if (!headLine.trim().startsWith('|') || !SEPARATOR.test((lines[h + 1] ?? '').trim())) continue;
    const rows: TableRow[] = [];
    let r = h + 2;
    for (; r < lines.length && (lines[r] ?? '').trim().startsWith('|'); r++) {
      rows.push({ cells: splitRow(lines[r] ?? ''), line: r + 1 });
    }
    out.push({ kind: m[1], header: splitRow(headLine), line: h + 1, rows });
    i = r - 1;
  }
  return out;
}

/** Chỉ số cột có tiêu đề khớp mẫu; không có thì -1. */
export function columnOf(header: readonly string[], pattern: RegExp): number {
  return header.findIndex((h) => pattern.test(h.replace(/\*/g, '').trim()));
}

/** Ô coi là trống: rỗng, gạch ngang, "(trống)". */
export function isBlankCell(cell: string | undefined): boolean {
  const c = (cell ?? '').trim();
  return c === '' || /^[-–—]+$/.test(c) || /^\((trống|empty|none)\)$/i.test(c);
}

/** Một bảng Markdown bất kỳ (không cần chỉ thị), ví dụ bảng trường của SCR. */
export interface PlainTable {
  readonly header: readonly string[];
  readonly line: number;
  readonly rows: readonly TableRow[];
}

/** Mọi bảng Markdown của tệp ngoài khối mã. */
export function allTables(text: string): PlainTable[] {
  const lines = text.split('\n');
  const prose = proseMask(lines);
  const out: PlainTable[] = [];
  for (let i = 0; i < lines.length; i++) {
    const head = lines[i] ?? '';
    if (!prose[i] || !head.trim().startsWith('|')) continue;
    if (!SEPARATOR.test((lines[i + 1] ?? '').trim())) continue;
    const rows: TableRow[] = [];
    let r = i + 2;
    for (; r < lines.length && (lines[r] ?? '').trim().startsWith('|'); r++) {
      rows.push({ cells: splitRow(lines[r] ?? ''), line: r + 1 });
    }
    out.push({ header: splitRow(head), line: i + 1, rows });
    i = r - 1;
  }
  return out;
}

/** Một khối mã có ngôn ngữ `lang`: nội dung và dòng của hàng rào mở. */
export interface FencedBlock {
  readonly content: string;
  readonly line: number;
}

export function fencedBlocks(text: string, lang: string): FencedBlock[] {
  const lines = text.split('\n');
  const out: FencedBlock[] = [];
  for (let i = 0; i < lines.length; i++) {
    const m = /^\s*(```|~~~)\s*([\w-]+)?\s*$/.exec(lines[i] ?? '');
    if (!m) continue;
    let j = i + 1;
    while (j < lines.length && !(lines[j] ?? '').trim().startsWith(m[1] ?? '```')) j++;
    if (m[2] === lang) out.push({ content: lines.slice(i + 1, j).join('\n'), line: i + 1 });
    i = j;
  }
  return out;
}
