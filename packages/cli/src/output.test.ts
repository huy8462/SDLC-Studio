import { describe, expect, it } from 'vitest';

import { formatPercent, renderTable, stableJson } from './output.js';

describe('đầu ra của lệnh sdlc', () => {
  it('stableJson sắp khóa theo thứ tự cố định, không phụ thuộc thứ tự chèn', () => {
    const a = stableJson({
      coverage: [{ percent: '95.1', covered: 39, total: 41, lower: 'FR', upper: 'BRQ' }],
      violations: [
        { message: 'm', line: 3, kind: 'orphan', code: 'FR-PRJ-01', check: 'CHK-COR-04' },
      ],
      commit: 'abc',
    });
    const b = stableJson({
      commit: 'abc',
      violations: [
        { kind: 'orphan', check: 'CHK-COR-04', code: 'FR-PRJ-01', line: 3, message: 'm' },
      ],
      coverage: [{ upper: 'BRQ', lower: 'FR', total: 41, covered: 39, percent: '95.1' }],
    });
    expect(a).toBe(b);
    expect(Object.keys(JSON.parse(a) as object)).toEqual(['commit', 'violations', 'coverage']);
    expect(a).toContain(
      '"kind": "orphan",\n      "check": "CHK-COR-04",\n      "code": "FR-PRJ-01"',
    );
    expect(a.endsWith('\n')).toBe(true);
  });

  it('stableJson bỏ khóa undefined và xếp khóa lạ theo bảng chữ cái ở cuối', () => {
    expect(stableJson({ zeta: 1, alpha: 2, commit: 'c', percent: undefined })).toBe(
      '{\n  "commit": "c",\n  "alpha": 2,\n  "zeta": 1\n}\n',
    );
  });

  it('renderTable canh cột theo số ký tự, kể cả chữ có dấu, không có khoảng trắng cuối dòng', () => {
    expect(
      renderTable(
        ['MÃ', 'NỘI DUNG'],
        [
          ['FR-PRJ-01', 'Tạo dự án'],
          ['BO-01', ''],
        ],
      ),
    ).toBe('MÃ         NỘI DUNG\nFR-PRJ-01  Tạo dự án\nBO-01\n');
  });

  it('formatPercent viết dấu phẩy thập phân; không có tỷ lệ thì "Không áp dụng"', () => {
    expect(formatPercent('95.1')).toBe('95,1 %');
    expect(formatPercent('100.0')).toBe('100,0 %');
    expect(formatPercent(undefined)).toBe('Không áp dụng');
  });
});
