import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { checkTrace } from './check.js';
import { coverage, LAYER_PAIRS, truncate1 } from './coverage.js';
import { createFixtureRepo } from './fixture-repo.js';
import { buildIndex } from './index-build.js';
import type { CodeEntry, Index, IndexLink } from './model.js';

/** Chỉ mục giả: `total` mã BRQ còn hiệu lực, `covered` mã đầu có một FR liên kết tới. */
function fakeIndex(total: number, covered: number, retired = 0): Index {
  const entry = (code: string, status: CodeEntry['status'] = 'active'): CodeEntry => ({
    code,
    type: code.startsWith('BRQ') ? 'BRQ' : 'FR',
    docId: 'D',
    language: 'vi',
    sectionId: '1',
    line: 1,
    status,
  });
  const brq = (i: number): string => `BRQ-${String(i).padStart(2, '0')}`;
  const codes: CodeEntry[] = [];
  const links: IndexLink[] = [];
  for (let i = 1; i <= total + retired; i += 1) {
    codes.push(entry(brq(i), i > total ? 'not_applicable' : 'active'));
  }
  for (let i = 1; i <= covered; i += 1) {
    const fr = `FR-AA-${String(i).padStart(2, '0')}`;
    codes.push(entry(fr));
    links.push({ from: fr, to: brq(i), docId: 'D', line: 1, direction: 'up' });
  }
  return { commit: '0'.repeat(40), sourceLanguage: 'vi', codes, refs: [], links };
}

describe('BR-COR-21: tỷ lệ phủ giữa hai tầng', () => {
  it('BR-COR-21 ví dụ của SRS-00: 41 BRQ, 39 BRQ có FR cho 95,1 %', () => {
    expect(truncate1(39, 41)).toBe('95.1');
    expect(coverage(fakeIndex(41, 39), 'BRQ', ['FR', 'NFR'])).toEqual({
      upper: 'BRQ',
      lower: 'FR, NFR',
      total: 41,
      covered: 39,
      percent: '95.1',
    });
  });

  it('BR-COR-21 ví dụ biên của SRS-00: 1.999 trên 2.000 cho 99,9 %, không làm tròn lên 100 %', () => {
    expect(truncate1(1999, 2000)).toBe('99.9');
    const index = fakeIndex(2000, 0);
    const links: IndexLink[] = index.codes.slice(0, 1999).map((c, i) => ({
      from: `FR-AA-${String(i % 100).padStart(2, '0')}`,
      to: c.code,
      docId: 'D',
      line: 1,
      direction: 'up',
    }));
    const frs: CodeEntry[] = Array.from({ length: 100 }, (_, i) => ({
      ...(index.codes[0] as CodeEntry),
      code: `FR-AA-${String(i).padStart(2, '0')}`,
      type: 'FR',
    }));
    // BRQ-\d{2} chỉ có 99 mã hợp lệ; ở đây chỉ cần tiền tố loại nên dùng mã dài hơn 2 chữ số.
    const row = coverage({ ...index, codes: [...index.codes, ...frs], links }, 'BRQ', ['FR']);
    expect(row).toMatchObject({ total: 2000, covered: 1999, percent: '99.9' });
  });

  it('BR-COR-21: B = 0 thì không có tỷ lệ (hiển thị "Không áp dụng")', () => {
    expect(truncate1(0, 0)).toBeNull();
    const row = coverage(fakeIndex(0, 0), 'BRQ', ['FR']);
    expect(row).toEqual({ upper: 'BRQ', lower: 'FR', total: 0, covered: 0 });
  });

  it('BR-COR-21: mã ghi "Không áp dụng" không tính vào B', () => {
    expect(coverage(fakeIndex(4, 3, 2), 'BRQ', ['FR'])).toMatchObject({
      total: 4,
      covered: 3,
      percent: '75.0',
    });
  });

  it('BR-COR-21: phép cắt 1 chữ số thập phân không làm tròn và không có sai số dấu phẩy động', () => {
    expect(truncate1(2, 3)).toBe('66.6');
    expect(truncate1(1, 3)).toBe('33.3');
    expect(truncate1(3, 3)).toBe('100.0');
    expect(truncate1(0, 7)).toBe('0.0');
    expect(truncate1(11, 12)).toBe('91.6');
    expect(truncate1(29, 100)).toBe('29.0');
    expect(() => truncate1(-1, 2)).toThrow(RangeError);
  });

  it('BR-COR-21: phạm vi giới hạn các mã tầng trên được xét', async () => {
    const t = await createFixtureRepo('clean');
    try {
      const built = await buildIndex({ repo: t.repo, commit: t.head });
      if (!built.ok) throw new Error(built.error.code);
      expect(coverage(built.value, 'FR', ['BR'])).toMatchObject({ total: 3, covered: 2 });
      const phase0 = coverage(built.value, 'FR', ['BR'], (c) => (c.phase ?? 0) <= 0);
      expect(phase0).toMatchObject({ total: 2, covered: 2, percent: '100.0' });
    } finally {
      t.dispose();
    }
  });
});

describe('tỷ lệ phủ trong TraceReport', () => {
  let t: Awaited<ReturnType<typeof createFixtureRepo>>;
  beforeAll(async () => {
    t = await createFixtureRepo('clean');
  });
  afterAll(() => t.dispose());

  it('có một dòng cho mỗi cặp tầng của sơ đồ 6.2 trong BRD tổng quan, đúng thứ tự', async () => {
    const report = await checkTrace({ repo: t.repo, commit: t.head });
    if (!report.ok) throw new Error(report.error.code);
    expect(report.value.coverage.map((r) => `${r.upper}>${r.lower}`)).toEqual(
      LAYER_PAIRS.map((p) => `${p.upper}>${p.lower.join(', ')}`),
    );
    expect(report.value.coverage.slice(0, 4)).toEqual([
      { upper: 'BO', lower: 'BRQ', total: 2, covered: 2, percent: '100.0' },
      { upper: 'BRQ', lower: 'FR, NFR', total: 3, covered: 2, percent: '66.6' },
      { upper: 'FR', lower: 'BR', total: 3, covered: 2, percent: '66.6' },
      { upper: 'FR', lower: 'SCR', total: 3, covered: 0, percent: '0.0' },
    ]);
    expect(report.value.coverage[6]).toEqual({ upper: 'SCR', lower: 'TC', total: 0, covered: 0 });
  });
});
