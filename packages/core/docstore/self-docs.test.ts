/**
 * Chạy bộ đọc trên toàn bộ `docs/` của chính repo SDLC Studio (TSK-007 bước 4).
 *
 * Các tệp hiện có chưa mang phần đầu YAML và hậu tố ngôn ngữ (TR-01, TR-02), nên ở đây chúng được
 * đọc với `frontMatter: 'optional'`: cấu trúc mục, chỉ thị, bảng phải đọc được 100 %. Danh sách
 * tệp còn thiếu phần đầu YAML được ghi lại để `sdlc migrate` (TSK-012) xử lý.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { parseDocument } from './parse.js';

const root = fileURLToPath(new URL('../../../', import.meta.url));

function markdownFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => {
      const path = join(dir, e.name);
      if (e.isDirectory()) return markdownFiles(path);
      return e.name.endsWith('.md') ? [path] : [];
    })
    .sort();
}

describe('bộ đọc trên docs/ của repo SDLC Studio', () => {
  const files = markdownFiles(join(root, 'docs'));

  it('đọc được 100 % tệp .md mà không có ERR-TRC-01 về cấu trúc', () => {
    expect(files.length).toBeGreaterThan(40);
    const failed: string[] = [];
    const withoutFrontMatter: string[] = [];
    for (const file of files) {
      const path = relative(root, file).replaceAll('\\', '/');
      // Bản sao trên Windows có thể mang CRLF do cấu hình git của máy; bộ đọc chỉ nhận LF.
      const bytes = Buffer.from(readFileSync(file, 'utf8').replaceAll('\r\n', '\n'), 'utf8');
      const parsed = parseDocument(path, bytes, { frontMatter: 'optional' });
      if (!parsed.ok) {
        failed.push(
          `${path}:${String(parsed.error.params['line'])} ${String(parsed.error.params['reason'])}`,
        );
      } else if (!parsed.value.meta) {
        withoutFrontMatter.push(path);
      }
    }
    expect(failed).toEqual([]);
    // Ghi lại cho TSK-012: các tệp này cần `sdlc migrate` thêm phần đầu YAML.
    if (withoutFrontMatter.length > 0) {
      console.info(`Tệp chưa có phần đầu YAML (chờ sdlc migrate): ${withoutFrontMatter.length}`);
    }
  });
});
