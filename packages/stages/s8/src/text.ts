/**
 * Đọc mục OPS, mục UG trong văn bản (mục 3.3 của DDD-08; TSK-169, TSK-170, TSK-171): vùng của một
 * mục là từ chỉ thị `sdlc:item code=<MÃ>` tới trước chỉ thị `sdlc:item` kế tiếp hoặc tiêu đề cùng cấp
 * hay cao hơn (như vùng khai báo của bộ đọc tệp nguồn). Mã băm nội dung (FR-S8-15): SHA-256 của văn
 * bản vùng sau khi bỏ khoảng trắng cuối dòng và dòng trống cuối vùng. Hàm thuần.
 */
import { createHash } from 'node:crypto';

import { allTables, proseMask, type PlainTable } from '@sdlc-studio/core/docstore';

export interface TextItem {
  readonly code: string;
  readonly title: string;
  /** Cấp tiêu đề của mục (2..6). */
  readonly depth: number;
  /** Dòng của chỉ thị (đếm từ 1). */
  readonly line: number;
  /** Dòng cuối của vùng (đếm từ 1). */
  readonly end: number;
  /** Tiêu đề cấp 2 chứa mục (đã bỏ số thứ tự), và thứ tự của nó trong tài liệu (từ 1). */
  readonly part?: { readonly title: string; readonly index: number };
  /** Văn bản của vùng. */
  readonly text: string;
}

const ITEM = /^<!--\s*sdlc:item\s+code=([A-Z]+-[0-9]+)\b[^>]*-->\s*$/;
const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/;

/** Bỏ số thứ tự đầu tiêu đề (`3.`, `3.1.`, `III.`). */
export const stripNumber = (title: string): string =>
  title.replace(/^(\d+(\.\d+)*\.?|[IVX]+\.)\s+/, '').trim();

/** Mã băm nội dung của một vùng văn bản (FR-S8-15). */
export function contentHash(text: string): string {
  const lines = text.split('\n').map((l) => l.replace(/\s+$/, ''));
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return createHash('sha256').update(lines.join('\n'), 'utf8').digest('hex');
}

/** Tiêu đề cấp 2 (đã bỏ số) theo thứ tự, kèm dòng. */
export function partHeadings(text: string): { title: string; line: number }[] {
  const lines = text.split('\n');
  const prose = proseMask(lines);
  const out: { title: string; line: number }[] = [];
  lines.forEach((l, i) => {
    const m = prose[i] ? HEADING.exec(l) : null;
    if (m?.[1]?.length === 2) out.push({ title: stripNumber(m[2] ?? ''), line: i + 1 });
  });
  return out;
}

/** Các mục có mã thuộc tiền tố `prefix` (OPS, UG) trong văn bản. */
export function readItems(text: string, prefix: string): TextItem[] {
  const lines = text.split('\n');
  const prose = proseMask(lines);
  const marks: { code: string; i: number }[] = [];
  lines.forEach((l, i) => {
    const m = prose[i] ? ITEM.exec(l.trim()) : null;
    if (m?.[1]) marks.push({ code: m[1], i });
  });
  const parts = partHeadings(text);
  const out: TextItem[] = [];
  for (const [k, mark] of marks.entries()) {
    if (!mark.code.startsWith(`${prefix}-`)) continue;
    let h = mark.i + 1;
    while (
      h < lines.length &&
      ((lines[h] ?? '').trim() === '' || /^<!--(?!\s*sdlc:)/.test((lines[h] ?? '').trim()))
    )
      h += 1;
    const hm = HEADING.exec(lines[h] ?? '');
    const depth = hm?.[1]?.length ?? 6;
    const title = hm ? stripNumber(hm[2] ?? '') : '';
    const nextMark = marks[k + 1]?.i ?? lines.length;
    let end = lines.length;
    for (let j = h + 1; j < lines.length; j += 1) {
      if (j >= nextMark) {
        end = j;
        break;
      }
      const m = prose[j] ? HEADING.exec(lines[j] ?? '') : null;
      if (m && (m[1]?.length ?? 7) <= depth) {
        end = j;
        break;
      }
    }
    const partIndex = parts.filter((p) => p.line <= mark.i + 1).length;
    const part = parts[partIndex - 1];
    out.push({
      code: mark.code,
      title,
      depth,
      line: mark.i + 1,
      end,
      ...(part === undefined ? {} : { part: { title: part.title, index: partIndex } }),
      text: lines.slice(mark.i, end).join('\n'),
    });
  }
  return out;
}

/** Bảng ngay sau dòng chỉ thị `<!-- sdlc:<name> -->` trong vùng; không có thì `undefined`. */
export function tableAfterMarker(text: string, name: string): PlainTable | undefined {
  const lines = text.split('\n');
  const at = lines.findIndex((l) => new RegExp(`^<!--\\s*sdlc:${name}\\s*-->$`).test(l.trim()));
  if (at < 0) return undefined;
  return allTables(text).find(
    (t) => t.line > at + 1 && lines.slice(at + 1, t.line - 1).every((l) => l.trim() === ''),
  );
}

/** Bảng thuộc tính hai cột (thuộc tính, giá trị) đầu tiên của vùng, theo tên thuộc tính đã chuẩn hóa. */
export function attributeTable(text: string): Map<string, string> {
  const out = new Map<string, string>();
  const t = allTables(text).find((x) => x.header.length === 2);
  if (t === undefined) return out;
  for (const r of t.rows)
    out.set(
      (r.cells[0] ?? '').replace(/\*/g, '').trim().toLocaleLowerCase('vi'),
      (r.cells[1] ?? '').trim(),
    );
  return out;
}

/** Giá trị đầu tiên trong `attrs` có tên khớp `pattern`. */
export function attr(attrs: ReadonlyMap<string, string>, pattern: RegExp): string | undefined {
  for (const [k, v] of attrs) if (pattern.test(k)) return v;
  return undefined;
}

/** Các mã có tiền tố `prefix` trong một chuỗi, theo thứ tự xuất hiện, không lặp. */
export function codesIn(cell: string | undefined, prefix: string): string[] {
  const re = new RegExp(`\\b${prefix}-[A-Z0-9]*-?\\d+(?:\\.\\d+)?\\b`, 'g');
  return [...new Set((cell ?? '').match(re) ?? [])];
}
