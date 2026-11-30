import { fileURLToPath } from 'node:url';

import { beforeAll, describe, expect, it } from 'vitest';

import { openRepo } from '../git/index.js';
import { buildIndex } from './index-build.js';
import { SAMPLE } from './sample-index.js';
import type { Index } from './model.js';
import { closure, declarationTexts, foldText, neighbors, searchCodes } from './neighbors.js';

describe('mã lân cận, bao đóng, tìm mã (FR-TRC-07, FR-CHG-02)', () => {
  it('neighbors trả tầng trên và tầng dưới trực tiếp; mã không có là SYS-03', () => {
    const n = neighbors(SAMPLE, 'FR-AA-01');
    if (!n.ok) throw new Error('neighbors');
    expect(n.value.entry.code).toBe('FR-AA-01');
    expect(n.value.entry.language).toBe('vi');
    expect(n.value.upper.map((c) => c.code)).toEqual(['BRQ-01']);
    expect(n.value.lower.map((c) => c.code)).toEqual(['BR-AA-01', 'SCR-01']);
    const missing = neighbors(SAMPLE, 'FR-AA-99');
    expect(missing.ok ? 'ok' : missing.error.code).toBe('SYS-03');
  });

  it('closure đi xuống hết, lên một bước, không lan sang nhánh khác', () => {
    // FR-AA-02 cùng cha BRQ-01 với FR-AA-01 nhưng không thuộc bao đóng của FR-AA-01.
    expect(closure(SAMPLE, ['FR-AA-01'])).toEqual(['BR-AA-01', 'BRQ-01', 'FR-AA-01', 'SCR-01']);
    expect(closure(SAMPLE, ['BRQ-01'])).toEqual([
      'BO-01',
      'BR-AA-01',
      'BRQ-01',
      'FR-AA-01',
      'FR-AA-02',
      'SCR-01',
    ]);
  });

  it('tìm theo tiền tố mã, rồi theo cụm từ trong vùng khai báo, không phân biệt dấu', () => {
    const texts = new Map([
      ['SCR-01', '| SCR-01 | Tạo dự án | FR-AA-01 |'],
      ['BR-AA-01', '| BR-AA-01 | Mã dự án là duy nhất |'],
    ]);
    expect(searchCodes(SAMPLE, 'fr-aa').map((c) => c.code)).toEqual(['FR-AA-01', 'FR-AA-02']);
    expect(searchCodes(SAMPLE, 'tao du an', texts).map((c) => c.code)).toEqual(['SCR-01']);
    expect(searchCodes(SAMPLE, 'DỰ ÁN', texts).map((c) => c.code)).toEqual(['BR-AA-01', 'SCR-01']);
    expect(searchCodes(SAMPLE, '  ')).toEqual([]);
    expect(foldText('Đường dẫn')).toBe('duong dan');
  });
});

describe('trên repo SDLC Studio', () => {
  let index: Index;
  let texts: Map<string, string>;
  beforeAll(async () => {
    const repo = await openRepo(fileURLToPath(new URL('../../../', import.meta.url)));
    if (!repo.ok) throw new Error('repo');
    const built = await buildIndex({ repo: repo.value, commit: 'HEAD' });
    if (!built.ok) throw new Error(JSON.stringify(built.error));
    index = built.value;
    const t = await declarationTexts({ repo: repo.value, commit: 'HEAD' }, 'vi');
    if (!t.ok) throw new Error('texts');
    texts = t.value;
  }, 60_000);

  it('FR-PRJ-01 cho BRQ phía trên và SCR, UC phía dưới', () => {
    const n = neighbors(index, 'FR-PRJ-01');
    if (!n.ok) throw new Error('neighbors');
    expect(n.value.upper.map((c) => c.code)).toContain('BRQ-COR-21');
    const lower = n.value.lower.map((c) => c.code);
    expect(lower).toContain('SCR-03');
    expect(lower).toContain('UC-1.1');
  });

  it('tìm "tạo dự án" ra FR-PRJ-01 và SCR-03', () => {
    const found = searchCodes(index, 'tạo dự án', texts).map((c) => c.code);
    expect(found).toContain('FR-PRJ-01');
    expect(found).toContain('SCR-03');
  });
});
