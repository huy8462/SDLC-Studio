/**
 * Đọc văn bản tài liệu cho quy tắc và CHK của giai đoạn 1 (mục 3.3 của DDD-01; TSK-077): bảng khai
 * báo BO, BRQ có số dòng, tham chiếu `[[SL-n]]`, `[[ND-n]]`, đoạn văn, chuỗi số có đơn vị. Số dòng
 * tính từ 1 trên cả tệp, kể cả phần đầu YAML, như số dòng của bộ phân tích tài liệu.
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

/** Một tham chiếu dữ liệu trong văn bản. */
export interface DataRef {
  readonly kind: 'SL' | 'ND';
  readonly n: number;
  readonly line: number;
}

/** Mọi `[[SL-n]]` và `[[ND-n]]` trong phần văn bản của tệp. */
export function dataRefs(text: string): DataRef[] {
  const lines = text.split('\n');
  const prose = proseMask(lines);
  const out: DataRef[] = [];
  lines.forEach((l, i) => {
    if (!prose[i]) return;
    for (const m of l.matchAll(/\[\[(SL|ND)-(\d+)\]\]/g)) {
      out.push({ kind: m[1] as 'SL' | 'ND', n: Number(m[2]), line: i + 1 });
    }
  });
  return out;
}

/** Một đoạn văn xuôi (không phải tiêu đề, bảng, danh sách, chú thích HTML, trích dẫn). */
export interface Paragraph {
  readonly line: number;
  readonly text: string;
}

const NON_PROSE = /^\s*(#|\||<!--|>|[-*+]\s|\d+\.\s|-->)/;

/** Các đoạn văn xuôi của tệp (dòng liền nhau, ngăn bởi dòng trống). */
export function paragraphs(text: string): Paragraph[] {
  const lines = text.split('\n');
  const prose = proseMask(lines);
  const out: Paragraph[] = [];
  let start = -1;
  let buf: string[] = [];
  const flush = () => {
    if (start >= 0 && buf.join('').trim() !== '')
      out.push({ line: start + 1, text: buf.join('\n') });
    start = -1;
    buf = [];
  };
  let comment = false;
  lines.forEach((l, i) => {
    if (comment) {
      if (l.includes('-->')) comment = false;
      flush();
      return;
    }
    if (l.trim().startsWith('<!--') && !l.includes('-->')) {
      comment = true;
      flush();
      return;
    }
    if (!prose[i] || l.trim() === '' || NON_PROSE.test(l)) {
      flush();
      return;
    }
    if (start < 0) start = i;
    buf.push(l);
  });
  flush();
  return out;
}

/** Đơn vị mặc định cho CHK-S1-01 khi gói miền chưa có danh mục đơn vị. */
export const DEFAULT_UNITS: readonly string[] = [
  '%',
  'phần trăm',
  'percent',
  'triệu',
  'tỷ',
  'nghìn',
  'ngàn',
  'USD',
  'VND',
  'đồng',
  'người',
  'doanh nghiệp',
  'công ty',
  'million',
  'billion',
  'thousand',
  'users',
  'people',
  'companies',
];

/** Một chuỗi số có đơn vị nằm ngoài `[[SL-n]]`. */
export interface UnitNumber {
  readonly line: number;
  readonly text: string;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Chuỗi số có đơn vị (`\d[\d.,]*\s?<đơn vị>`) ngoài `[[SL-n]]`, ngoài mã định danh, ngoài mã nguồn
 * trong dấu `` ` ``, trong phần văn bản và bảng của tệp (CHK-S1-01).
 */
export function unitNumbers(text: string, units: readonly string[] = DEFAULT_UNITS): UnitNumber[] {
  if (units.length === 0) return [];
  const alt = [...units]
    .sort((a, b) => b.length - a.length)
    .map(escape)
    .join('|');
  const re = new RegExp(`(?<![\\p{L}\\p{N}_-])\\d[\\d.,]*\\s?(?:${alt})(?![\\p{L}\\p{N}])`, 'giu');
  const lines = text.split('\n');
  const prose = proseMask(lines);
  const out: UnitNumber[] = [];
  lines.forEach((l, i) => {
    if (!prose[i] || l.trim().startsWith('<!--')) return;
    const clean = l.replace(/\[\[(SL|ND)-\d+\]\]/g, ' ').replace(/`[^`]*`/g, ' ');
    for (const m of clean.matchAll(re)) out.push({ line: i + 1, text: m[0] });
  });
  return out;
}

/** Số dòng danh sách hoặc dòng dữ liệu bảng trong khoảng dòng `[from, to]` (tính từ 1). */
export function contentItems(text: string, from: number, to: number): number {
  const lines = text.split('\n');
  let n = 0;
  let inTable = false;
  for (let i = from - 1; i < Math.min(to, lines.length); i++) {
    const l = (lines[i] ?? '').trim();
    if (/^([-*+]|\d+\.)\s+\S/.test(l)) n += 1;
    if (l.startsWith('|')) {
      if (!inTable) {
        // Dòng tiêu đề và dòng phân cách không tính.
        inTable = true;
        continue;
      }
      if (!SEPARATOR.test(l)) n += 1;
    } else {
      inTable = false;
    }
  }
  return n;
}
