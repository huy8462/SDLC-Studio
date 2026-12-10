import { describe, expect, it } from 'vitest';

import { compareCodes, parseLayers, traceMatrix } from './matrix.js';
import type { Index } from './model.js';
import { SAMPLE } from './sample-index.js';

describe('ma trận truy vết theo tầng (FR-TRC-06)', () => {
  it('đọc chuỗi tầng; loại ngoài chuỗi hoặc dưới hai tầng là SYS-02', () => {
    expect(parseLayers('bo, BRQ ,FR+NFR')).toEqual({
      ok: true,
      value: [['BO'], ['BRQ'], ['FR', 'NFR']],
    });
    const bad = parseLayers('BO,CHK');
    expect(bad.ok ? 'ok' : bad.error.code).toBe('SYS-02');
    expect(parseLayers('BO').ok).toBe(false);
  });

  it('mỗi dòng từ một mã tầng đầu; cột là mã đạt tới được qua liên kết xuống', () => {
    const m = traceMatrix(SAMPLE, { layers: 'BO,BRQ,FR+NFR,BR,SCR' });
    if (!m.ok) throw new Error('matrix');
    expect(m.value.rows.map((r) => [r.code, r.cells])).toEqual([
      ['BO-01', [['BRQ-01'], ['FR-AA-01', 'FR-AA-02'], ['BR-AA-01'], ['SCR-01']]],
      ['BO-02', [['BRQ-02'], ['NFR-01'], [], []]],
      ['BO-03', [[], [], [], []]],
    ]);
  });

  it('lọc pha giữ FR, NFR có pha nhỏ hơn hoặc bằng; chỗ thiếu giữ dòng có cột rỗng', () => {
    const p0 = traceMatrix(SAMPLE, { layers: 'BO,BRQ,FR+NFR', phase: 0 });
    if (!p0.ok) throw new Error('matrix');
    expect(p0.value.rows.map((r) => r.cells[1])).toEqual([['FR-AA-01'], [], []]);
    const gaps = traceMatrix(SAMPLE, { layers: 'BO,BRQ,FR+NFR', phase: 0, onlyGaps: true });
    if (!gaps.ok) throw new Error('matrix');
    expect(gaps.value.rows.map((r) => r.code)).toEqual(['BO-02', 'BO-03']);
  });

  it('DEF-P4-028: lọc pha bỏ cả dòng có mã tầng bắt đầu thuộc pha sau (BRQ có cột Pha)', () => {
    const phased: Index = {
      ...SAMPLE,
      codes: SAMPLE.codes.map((c) =>
        c.code === 'BRQ-02' && c.language === 'vi' ? { ...c, phase: 2 } : c,
      ),
    };
    const p1 = traceMatrix(phased, { layers: 'BRQ,FR+NFR', phase: 1 });
    if (!p1.ok) throw new Error('matrix');
    expect(p1.value.rows.map((r) => r.code)).toEqual(['BRQ-01']);
    const gaps = traceMatrix(phased, { layers: 'BRQ,FR+NFR', phase: 1, onlyGaps: true });
    if (!gaps.ok) throw new Error('matrix');
    expect(gaps.value.rows.map((r) => r.code)).toEqual([]);
    // Không lọc pha thì BRQ-02 vẫn có dòng.
    const all = traceMatrix(phased, { layers: 'BRQ,FR+NFR' });
    expect(all.ok && all.value.rows.map((r) => r.code)).toEqual(['BRQ-01', 'BRQ-02']);
  });

  it('tỷ lệ phủ từng cặp tầng theo BR-COR-21, cùng bộ lọc pha', () => {
    const m = traceMatrix(SAMPLE, { layers: 'BO,BRQ,FR+NFR', phase: 0 });
    if (!m.ok) throw new Error('matrix');
    expect(m.value.coverage).toEqual([
      { upper: 'BO', lower: 'BRQ', total: 3, covered: 2, percent: '66.6' },
      { upper: 'BRQ', lower: 'FR, NFR', total: 2, covered: 1, percent: '50.0' },
    ]);
  });

  it('so mã theo số thứ tự', () => {
    expect(['FR-AA-10', 'FR-AA-2', 'BO-01'].sort(compareCodes)).toEqual([
      'BO-01',
      'FR-AA-2',
      'FR-AA-10',
    ]);
  });
});
