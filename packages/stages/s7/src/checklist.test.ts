/** Checklist go-live (TSK-165; mục 5.5 của DDD-07; BR-S7-25). */
import { ok } from '@sdlc-studio/core/kernel';
import type { TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { author, ops, s7Fixture, viewer } from './__fixtures__/repo.js';
import { checklistOf, getChecklist, saveChecklistItem } from './checklist.js';
import { CHECKLIST_KEYS } from './model.js';
import { formatS7, s7Path } from './store.js';

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

const REL = {
  [s7Path.release('REL-0.1.0')]: formatS7.release({
    code: 'REL-0.1.0',
    build: 'b1',
    frCodes: ['FR-S7-1'],
    status: 'planned',
  }),
};
const g8 = (status: 'signed' | 'drafting') => ({ gateStatus: async () => ok(status) });

describe('checklist go-live (FR-S7-10; BR-S7-25)', () => {
  it('8 mục cố định cộng mục dự án; ops_docs Hoàn thành khi cổng 8 Đã ký', async () => {
    const { ctx, opened } = await s7Fixture(repos, REL);
    const first = await getChecklist(opened, viewer, 'REL-0.1.0', g8('drafting'));
    expect(first.ok && first.value.map((i) => i.key)).toEqual([...CHECKLIST_KEYS]);
    expect(first.ok && first.value.every((i) => !i.done)).toBe(true);
    const saved = await saveChecklistItem(ctx, opened, ops, 'REL-0.1.0', 'backup', {
      done: true,
      owner: 'Vận',
      note: 'Sao lưu lúc 08:00',
    });
    expect(saved.ok && saved.value).toEqual({
      key: 'backup',
      owner: 'Vận',
      done: true,
      note: 'Sao lưu lúc 08:00',
    });
    await saveChecklistItem(ctx, opened, ops, 'REL-0.1.0', 'dns_switch', { done: false });
    const after = await getChecklist(opened, viewer, 'REL-0.1.0', g8('signed'));
    expect(after.ok && after.value.map((i) => [i.key, i.done])).toEqual([
      ['build', false],
      ['config', false],
      ['data', false],
      ['backup', true],
      ['monitoring', false],
      ['communication', false],
      ['rollback', false],
      ['ops_docs', true],
      ['dns_switch', false],
    ]);
  });

  it('sửa mục ops_docs bị từ chối; khóa sai SYS-02; REL không có SYS-03; quyền Vận hành', async () => {
    const { ctx, opened } = await s7Fixture(repos, REL);
    const opsDocs = await saveChecklistItem(ctx, opened, ops, 'REL-0.1.0', 'ops_docs', {
      done: true,
    });
    expect(!opsDocs.ok && opsDocs.error).toMatchObject({
      code: 'SYS-02',
      params: { field: 'item' },
    });
    const bad = await saveChecklistItem(ctx, opened, ops, 'REL-0.1.0', 'Bad Key', { done: true });
    expect(!bad.ok && bad.error.code).toBe('SYS-02');
    const none = await saveChecklistItem(ctx, opened, ops, 'REL-9.0.0', 'data', { done: true });
    expect(!none.ok && none.error.code).toBe('SYS-03');
    const denied = await saveChecklistItem(ctx, opened, author, 'REL-0.1.0', 'data', {
      done: true,
    });
    expect(!denied.ok && denied.error.code).toBe('ERR-PRJ-05');
    // Giá trị ops_docs đã lưu (tệp viết tay) không được dùng.
    expect(
      checklistOf([{ key: 'ops_docs', owner: '', done: true }], false).find(
        (i) => i.key === 'ops_docs',
      )?.done,
    ).toBe(false);
  });
});
