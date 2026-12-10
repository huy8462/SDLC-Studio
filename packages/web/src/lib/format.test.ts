import { describe, expect, it } from 'vitest';

import { formatDecimal, formatNumberString, formatPercent } from './format.js';

describe('định dạng số dùng chung', () => {
  it('DEF-P4-003: tỷ lệ 1 chữ số thập phân, dấu phẩy tiếng Việt, cắt không làm tròn', () => {
    expect(formatPercent(75, 'vi')).toBe('75,0 %');
    expect(formatPercent(100, 'vi')).toBe('100,0 %');
    expect(formatPercent(94, 'en')).toBe('94.0%');
    expect(formatPercent(94.1, 'vi')).toBe('94,1 %');
    expect(formatPercent(99.95, 'vi')).toBe('99,9 %');
    expect(formatPercent(33.33, 'vi')).toBe('33,3 %');
  });

  it('DEF-P4-003: không có giá trị (mẫu số bằng 0) thì "Không áp dụng" / "Not applicable"', () => {
    expect(formatPercent(undefined, 'vi')).toBe('Không áp dụng');
    expect(formatPercent(null, 'en')).toBe('Not applicable');
    expect(formatPercent(Number.NaN, 'vi')).toBe('Không áp dụng');
  });

  it('DEF-P4-003: số thập phân và chuỗi số của máy chủ theo ngôn ngữ', () => {
    expect(formatDecimal(1234.56, 'vi', 1)).toBe('1.234,5');
    expect(formatNumberString('95.1', 'vi')).toBe('95,1');
    expect(formatNumberString('95.1', 'en')).toBe('95.1');
    expect(formatNumberString('6', 'vi')).toBe('6');
    expect(formatNumberString('không số', 'vi')).toBe('không số');
  });
});
