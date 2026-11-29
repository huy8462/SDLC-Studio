/**
 * Cắt nội dung tệp nguồn của `DocumentView` theo mục (mục 3.2 của DDD-00: `Section.lineStart`,
 * `lineEnd` đếm từ 1; mục cha bao cả mục con). Hàm thuần để kiểm thử được.
 */

export interface SectionLike {
  readonly id: string;
  readonly level: number;
  readonly lineStart: number;
  readonly lineEnd: number;
}

/** Các dòng của tệp nguồn (bỏ dòng trống cuối do dấu xuống dòng cuối tệp). */
export function sourceLines(source: string): string[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

/** Dòng cuối của phần đầu YAML (0 khi không có). */
export function frontMatterEnd(lines: readonly string[]): number {
  if (lines[0] !== '---') return 0;
  const end = lines.indexOf('---', 1);
  return end === -1 ? 0 : end + 1;
}

/** Toàn văn một mục, gồm cả mục con: dòng `lineStart` tới `lineEnd`. Đây là nội dung khi sửa. */
export function sectionText(lines: readonly string[], s: SectionLike): string {
  return lines.slice(s.lineStart - 1, s.lineEnd).join('\n');
}

/** Phần riêng của mục `i` để hiển thị: tới trước mục kế tiếp (không lặp lại mục con). */
export function ownText(
  lines: readonly string[],
  sections: readonly SectionLike[],
  i: number,
): string {
  const s = sections[i];
  if (s === undefined) return '';
  const next = sections[i + 1];
  const end = next ? Math.min(s.lineEnd, next.lineStart - 1) : s.lineEnd;
  return lines.slice(s.lineStart - 1, end).join('\n');
}

/** Nội dung nằm giữa phần đầu YAML và mục đầu tiên. */
export function preamble(lines: readonly string[], sections: readonly SectionLike[]): string {
  const first = sections[0]?.lineStart ?? lines.length + 1;
  return lines
    .slice(frontMatterEnd(lines), first - 1)
    .join('\n')
    .trim();
}

/** Mỏ neo của một mục trong địa chỉ trang: chỉ chữ thường, số, dấu chấm, gạch nối. */
export function anchorOf(sectionId: string): string {
  return `s-${sectionId
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, '-')
    .replace(/^-+|-+$/g, '')}`;
}

/** Mẫu mã định danh, như lược đồ `allocateCode` trong openapi.yaml. */
export const CODE_PATTERN = /\b[A-Z]{2,4}(?:-[A-Z0-9]+)?-[0-9]+(?:\.[0-9]+)?\b/g;

/** Các mã xuất hiện ở đầu một dòng bảng hoặc chỉ thị `sdlc:item` của đoạn văn bản, không lặp. */
export function declaredCodesIn(text: string): string[] {
  const out = new Set<string>();
  for (const line of text.split('\n')) {
    const row = /^\|\s*([A-Z]{2,4}(?:-[A-Z0-9]+)?-[0-9]+(?:\.[0-9]+)?)\s*\|/.exec(line);
    if (row?.[1]) out.add(row[1]);
    const item = /<!--\s*sdlc:item\s+code=([A-Z0-9.-]+)/.exec(line);
    if (item?.[1]) out.add(item[1]);
  }
  return [...out];
}

/** Chèn `insert` vào `text` tại vị trí con trỏ; trả nội dung mới và vị trí con trỏ sau chèn. */
export function insertAt(
  text: string,
  start: number,
  end: number,
  insert: string,
): { text: string; caret: number } {
  const a = Math.max(0, Math.min(start, text.length));
  const b = Math.max(a, Math.min(end, text.length));
  return { text: text.slice(0, a) + insert + text.slice(b), caret: a + insert.length };
}
