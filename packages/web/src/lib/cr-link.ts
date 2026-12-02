/**
 * Quy ước tham số truy vấn chung để mở SCR-16 ở chế độ tạo CR với ngữ cảnh điền sẵn (DEF-P4-021):
 * `codes` (các mã bị thay đổi, ngăn bằng dấu phẩy; `code` một mã giữ cho liên kết cũ), `title`,
 * `description`, `fromComment` (số nhận xét thiết kế của SCR-50; tạo CR xong thì nhận xét sang
 * "Chuyển thành CR", DEF-P4-022).
 */

export interface CrPrefillQuery {
  readonly codes?: readonly string[];
  readonly title?: string;
  readonly description?: string;
  readonly fromComment?: number;
}

const enc = encodeURIComponent;

/** Đường dẫn SCR-16 tạo CR kèm ngữ cảnh điền sẵn; bỏ qua trường trống. */
export function crNewLink(projectId: string, p: CrPrefillQuery = {}): string {
  const q = new URLSearchParams();
  const codes = [...new Set((p.codes ?? []).map((c) => c.trim()).filter((c) => c !== ''))];
  if (codes.length > 0) q.set('codes', codes.join(','));
  if (p.title?.trim()) q.set('title', p.title.trim());
  if (p.description?.trim()) q.set('description', p.description.trim());
  if (p.fromComment !== undefined) q.set('fromComment', String(p.fromComment));
  const s = q.toString();
  return `/p/${enc(projectId)}/cr/new${s ? `?${s}` : ''}`;
}

/** Đọc ngữ cảnh điền sẵn từ tham số truy vấn của SCR-16 (ngược của `crNewLink`). */
export function crPrefillOf(params: URLSearchParams): CrPrefillQuery {
  const codes = [...(params.get('codes') ?? '').split(','), params.get('code') ?? '']
    .map((c) => c.trim().toUpperCase())
    .filter((c) => c !== '');
  const comment = Number(params.get('fromComment'));
  const title = params.get('title');
  const description = params.get('description');
  return {
    codes: [...new Set(codes)],
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
    ...(Number.isInteger(comment) && comment > 0 ? { fromComment: comment } : {}),
  };
}

const CODE_IN_TEXT = /\b[A-Z]{2,4}(?:-[A-Z0-9]+)?-[0-9]+(?:\.[0-9]+)?\b/g;

/**
 * Mã BO, BRQ trên các dòng của tài liệu nhắc tới "Open item n" (đoạn chờ xác nhận của điểm mở),
 * dùng làm mã liên quan khi tạo CR từ SCR-29 (DEF-P4-021, TC-S1-041).
 */
export function openItemCodes(source: string, n: number): string[] {
  const mark = new RegExp(`Open item ${n}(?![0-9])`);
  const out = new Set<string>();
  for (const line of source.split('\n')) {
    if (!mark.test(line)) continue;
    for (const m of line.matchAll(CODE_IN_TEXT)) {
      if (/^(BO|BRQ)-/.test(m[0])) out.add(m[0]);
    }
  }
  return [...out];
}
