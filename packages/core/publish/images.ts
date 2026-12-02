/**
 * Ảnh trong tài liệu khi xuất bản (mục 5.7 của DDD-08; FR-S8-12; TSK-171): HTML nhúng ảnh dạng dữ
 * liệu nội tuyến để một tệp tự đủ; DOCX nhúng PNG với chiều rộng tối đa bằng vùng in. Ảnh lấy theo
 * ngôn ngữ của bản xuất: đường dẫn `.../images/<REL>/<vi|en>/...` được đổi sang thư mục của ngôn ngữ
 * bản xuất khi tệp đó có. Ảnh ghi bằng cú pháp `![chú thích](đường dẫn)` hoặc là cả ô bảng chỉ gồm
 * đường dẫn tương đối tới tệp `.png` (cột ảnh của bước UG).
 */
import { posix } from 'node:path';

/** Đường dẫn ảnh trong văn bản nguồn (Markdown), theo thứ tự, không lặp. Hàm thuần. */
export function imageRefs(source: string): string[] {
  const out = new Set<string>();
  for (const m of source.matchAll(/!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g))
    if (m[1]) out.add(m[1]);
  for (const line of source.split('\n')) {
    if (!line.trim().startsWith('|')) continue;
    for (const cell of line.split('|')) {
      const c = cell.trim().replace(/^`|`$/g, '');
      if (isPngPath(c)) out.add(c);
    }
  }
  return [...out].filter((s) => !/^[a-z][a-z0-9+.-]*:/i.test(s));
}

/** Ô chỉ gồm một đường dẫn tương đối tới tệp PNG. */
export const isPngPath = (cell: string): boolean =>
  /^[^\s|()<>]+\.png$/i.test(cell) && !/^[a-z][a-z0-9+.-]*:/i.test(cell);

/** Đổi thư mục ngôn ngữ của ảnh hướng dẫn sang `language`. Hàm thuần. */
export function localizeImage(src: string, language: string): string {
  return src.replace(/(^|\/)(images\/[^/]+\/)(vi|en)\//, `$1$2${language}/`);
}

/** Đường dẫn tệp trong repo của ảnh `src` nằm trong tài liệu `docPath`. */
export function repoPathOf(docPath: string, src: string): string {
  return posix.normalize(posix.join(posix.dirname(docPath), src)).replace(/^\.\//, '');
}

/** Ảnh dạng dữ liệu nội tuyến của HTML. */
export const dataUri = (png: Uint8Array): string =>
  `data:image/png;base64,${Buffer.from(png).toString('base64')}`;
