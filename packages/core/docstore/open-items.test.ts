import { afterEach, describe, expect, it } from 'vitest';

import { createTempRepo, type TempRepo } from '../git/temp-repo.js';
import {
  isOpenItemPending,
  loadOpenItems,
  openItemsPath,
  OPEN_ITEM_FIELDS,
  parseOpenItems,
} from './open-items.js';

const FILE = `items:
  - no: 25
    content: Ngưỡng hiệu năng
    options: [2 giây, 3 giây]
    recommendation: 2 giây
    blocking: before_milestone
  - no: 26
    content: Máy tham chiếu
    options: [Máy chủ sản phẩm, Máy CI]
    blocking: none
    decision: Máy chủ sản phẩm
    decidedOn: 2026-11-30
`;

describe('điểm mở (FR-DOC-09)', () => {
  const temps: TempRepo[] = [];
  afterEach(() => {
    for (const t of temps.splice(0)) t.dispose();
  });

  it('đọc tệp hợp lệ; chưa có quyết định là điểm còn mở', () => {
    const items = parseOpenItems(FILE, 'f');
    if (!items.ok) throw new Error(JSON.stringify(items.error));
    expect(items.value.map((i) => i.no)).toEqual([25, 26]);
    expect(items.value.map(isOpenItemPending)).toEqual([true, false]);
  });

  it('sai lược đồ hoặc số lặp: ERR-TRC-01 kèm tên tệp', () => {
    const bad = parseOpenItems(
      'items:\n  - no: 1\n    content: x\n    options: [a]\n    blocking: none\n',
      'a.yaml',
    );
    expect(bad.ok ? 'ok' : [bad.error.code, bad.error.params['file']]).toEqual([
      'ERR-TRC-01',
      'a.yaml',
    ]);
    const dup = parseOpenItems(FILE.replace('no: 26', 'no: 25'), 'b.yaml');
    expect(dup.ok ? 'ok' : dup.error.code).toBe('ERR-TRC-01');
  });

  it('đọc tệp của từng loại tài liệu tại một commit', async () => {
    const t = await createTempRepo();
    temps.push(t);
    const commit = await t.write({
      [openItemsPath('SRS') ?? '']: FILE,
      'docs/BRD/_data/open-items.yaml': 'items: []\n',
    });
    const files = await loadOpenItems({ repo: t.repo, commit });
    if (!files.ok) throw new Error('load');
    expect(files.value.map((f) => [f.type, f.items.length])).toEqual([
      ['BRD', 0],
      ['SRS', 2],
    ]);
  });

  it('tên thuộc tính khớp lược đồ OpenItem', () => {
    expect(OPEN_ITEM_FIELDS).toEqual([
      'no',
      'content',
      'options',
      'recommendation',
      'blocking',
      'decision',
      'decidedOn',
      'history',
    ]);
  });
});
