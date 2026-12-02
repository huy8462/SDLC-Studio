/**
 * Câu chữ của danh mục lỗi và nhãn trong hai tệp ngôn ngữ của giao diện so với SRS đã ký.
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

type Tree = { readonly [k: string]: string | Tree };

const load = (name: string): Tree =>
  JSON.parse(readFileSync(new URL(`./${name}.json`, import.meta.url), 'utf8')) as Tree;
const vi = load('vi');
const en = load('en');

/** Giá trị theo đường dẫn "a.b.c". */
function at(tree: Tree, path: string): string | undefined {
  let cur: string | Tree | undefined = tree;
  for (const k of path.split('.')) {
    if (cur === undefined || typeof cur === 'string') return undefined;
    cur = cur[k];
  }
  return typeof cur === 'string' ? cur : undefined;
}

/** Bảng mã lỗi của một SRS: mã → [thông báo bỏ đuôi ", kèm …"/", with …", hành động]. */
function srsErrors(file: string, tail: RegExp): Map<string, [string, string]> {
  const text = readFileSync(new URL(`../../../../docs/SRS/${file}`, import.meta.url), 'utf8');
  const map = new Map<string, [string, string]>();
  for (const line of text.split(/\r?\n/)) {
    const m = /^\| (ERR-S[56]-\d{2}) \|/.exec(line);
    if (!m?.[1]) continue;
    const cells = line.split('|').map((c) => c.trim());
    map.set(m[1], [(cells[3] ?? '').replace(tail, ''), cells[5] ?? '']);
  }
  return map;
}

describe('tệp ngôn ngữ của giao diện', () => {
  it('DEF-P4-001: khối errors có đủ ERR-S5-01..10, ERR-S6-01..07 đúng câu của SRS-05, SRS-06', () => {
    const cases: [Tree, string, string, RegExp][] = [
      [vi, 'SRS-05-lap-trinh.vi.md', 'SRS-06-kiem-thu-sit-uat.vi.md', /, kèm .*$/],
      [en, 'SRS-05-lap-trinh.en.md', 'SRS-06-kiem-thu-sit-uat.en.md', /, with .*$/],
    ];
    for (const [tree, f5, f6, tail] of cases) {
      const srs = new Map([...srsErrors(f5, tail), ...srsErrors(f6, tail)]);
      expect(srs.size).toBe(17);
      for (const [code, [message, action]] of srs) {
        expect(at(tree, `errors.${code}.message`), code).toBe(message);
        // Hành động khuyến nghị: ERR-S5-05 giữ câu cũ đã có trước (thêm chữ "công cụ").
        if (code !== 'ERR-S5-05') expect(at(tree, `errors.${code}.action`), code).toBe(action);
      }
    }
  });

  it('DEF-P4-026: cảnh báo sửa tài liệu đã ký dùng câu ERR-DOC-03', () => {
    expect(at(vi, 'doc.unsignedTitle')).toBe(at(vi, 'errors.ERR-DOC-03.message'));
    expect(at(en, 'doc.unsignedTitle')).toBe(at(en, 'errors.ERR-DOC-03.message'));
  });

  it('DEF-P4-041: nhãn trạng thái ADR "Đã chọn" / "Chosen" theo SRS-03', () => {
    expect(at(vi, 's3a.adrs.statuses.chosen')).toBe('Đã chọn');
    expect(at(en, 's3a.adrs.statuses.chosen')).toBe('Chosen');
  });

  it('DEF-P4-045: SCR-45 dùng câu ERR-S3-03 "Đặc tả API không hợp lệ"', () => {
    expect(at(vi, 's3b.api.specError')).toBe(at(vi, 'errors.ERR-S3-03.message'));
    expect(at(en, 's3b.api.specError')).toBe(at(en, 'errors.ERR-S3-03.message'));
  });

  it('DEF-P4-038: câu thiếu thông tin của SCR-37 mở đầu bằng câu ERR-S2-02', () => {
    expect(
      at(vi, 's2.quality.missing')?.startsWith(at(vi, 'errors.ERR-S2-02.message') ?? '?'),
    ).toBe(true);
    expect(
      at(en, 's2.quality.missing')?.startsWith(at(en, 'errors.ERR-S2-02.message') ?? '?'),
    ).toBe(true);
    expect(at(vi, 's2.quality.missingParts.rounding')).toBe('quy tắc làm tròn');
  });
});
