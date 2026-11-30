import { describe, expect, it } from 'vitest';

import {
  anchorOf,
  declaredCodesIn,
  insertAt,
  ownText,
  preamble,
  sectionText,
  sourceLines,
} from './doc-source.js';

const SRC = [
  '---',
  'id: SRS-01',
  '---',
  '# SRS-01. Tiêu đề',
  'Mở đầu',
  '## 1. Chức năng',
  '| FR-PRJ-01 | Tạo |',
  '### 1.1. Con',
  'Nội dung con',
  '## 2. Quy tắc',
  '<!-- sdlc:item code=UC-1.1 -->',
  'Cuối',
  '',
].join('\n');
const SECTIONS: { id: string; level: number; lineStart: number; lineEnd: number }[] = [
  { id: 'srs-01.-tieu-de', level: 1, lineStart: 4, lineEnd: 12 },
  { id: '1', level: 2, lineStart: 6, lineEnd: 9 },
  { id: '1.1', level: 3, lineStart: 8, lineEnd: 9 },
  { id: '2', level: 2, lineStart: 10, lineEnd: 12 },
];

describe('cắt tệp nguồn theo mục', () => {
  const lines = sourceLines(SRC);
  const s1 = { id: '1', level: 2, lineStart: 6, lineEnd: 9 };
  it('mục cha khi sửa gồm cả mục con, khi hiển thị chỉ phần riêng', () => {
    expect(sectionText(lines, s1)).toBe(
      '## 1. Chức năng\n| FR-PRJ-01 | Tạo |\n### 1.1. Con\nNội dung con',
    );
    expect(ownText(lines, SECTIONS, 1)).toBe('## 1. Chức năng\n| FR-PRJ-01 | Tạo |');
    expect(ownText(lines, SECTIONS, 0)).toBe('# SRS-01. Tiêu đề\nMở đầu');
    expect(preamble(lines, SECTIONS)).toBe('');
  });
  it('mỏ neo, mã khai báo, chèn tại con trỏ', () => {
    expect(anchorOf('3/uc-1.1.-tao-du-an')).toBe('s-3-uc-1.1.-tao-du-an');
    expect(declaredCodesIn(sectionText(lines, s1) + '\n' + lines[10])).toEqual([
      'FR-PRJ-01',
      'UC-1.1',
    ]);
    expect(insertAt('ab', 1, 1, 'FR-1')).toEqual({ text: 'aFR-1b', caret: 5 });
  });
});
