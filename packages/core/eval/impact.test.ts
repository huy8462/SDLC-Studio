import { describe, expect, it } from 'vitest';

import type { ImpactLine } from '../change/model.js';
import { lineMatches, scoreImpact } from './impact.js';
import type { ExpectedImpactLine } from './model.js';

const sys = (n: number, extra: Partial<ImpactLine> = {}): ImpactLine => ({
  stage: 2,
  docId: 'SRS-01',
  sectionId: '1',
  code: `FR-X-${String(n).padStart(2, '0')}`,
  gate: 2,
  source: 'system',
  ...extra,
});
const exp = (n: number): ExpectedImpactLine => ({
  docId: 'SRS-01',
  code: `FR-X-${String(n).padStart(2, '0')}`,
});

describe('scoreImpact theo BR-COR-24 (TSK-073)', () => {
  it('ví dụ của BR-COR-24: đáp án 12 dòng, hệ thống 13 dòng, 11 trùng: 91.6 %, 2 dòng thừa', () => {
    const expected = Array.from({ length: 12 }, (_, i) => exp(i + 1));
    // Hệ thống trùng FR-X-01 đến 11, bỏ sót FR-X-12, thừa FR-X-13 và FR-X-14.
    const system = [...Array.from({ length: 11 }, (_, i) => sys(i + 1)), sys(13), sys(14)];
    const s = scoreImpact(expected, system);
    expect([s.expected, s.matched, s.percent, s.extra]).toEqual([12, 11, '91.6', 2]);
    expect(s.missing).toEqual([exp(12)]);
    expect(s.extraLines.map((l) => l.code)).toEqual(['FR-X-13', 'FR-X-14']);
  });

  it('đáp án rỗng không có tỷ lệ; mục chỉ so khi đáp án ghi mục', () => {
    expect(scoreImpact([], [sys(1)])).toMatchObject({ percent: null, extra: 1 });
    expect(lineMatches(exp(1), sys(1))).toBe(true);
    expect(lineMatches({ ...exp(1), sectionId: '1' }, sys(1))).toBe(true);
    expect(lineMatches({ ...exp(1), sectionId: '2' }, sys(1))).toBe(false);
    expect(lineMatches({ ...exp(1), docId: 'SRS-02' }, sys(1))).toBe(false);
  });
});
