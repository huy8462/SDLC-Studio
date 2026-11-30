import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { removeDir, tempDir } from '../git/temp-repo.js';
import { createDiskCache } from './cache.js';
import { checkTrace } from './check.js';
import { createFixtureRepo, type FixtureName } from './fixture-repo.js';
import { violationCounts } from './summary.js';

describe('tính tất định của kiểm tra truy vết (NFR-11)', () => {
  const repos = new Map<FixtureName, Awaited<ReturnType<typeof createFixtureRepo>>>();
  let data: string;
  beforeAll(async () => {
    repos.set('clean', await createFixtureRepo('clean'));
    repos.set('broken', await createFixtureRepo('broken'));
    data = tempDir('sdlc dữ liệu ');
  });
  afterAll(() => {
    for (const t of repos.values()) t.dispose();
    removeDir(data);
  });

  it.each(['clean', 'broken'] as const)(
    'hai lần chạy trên cùng commit của dự án %s cho hai chuỗi JSON giống từng byte',
    async (name) => {
      const t = repos.get(name);
      if (!t) throw new Error('thiếu repo mẫu');
      const snap = { repo: t.repo, commit: t.head };
      const a = await checkTrace(snap);
      const b = await checkTrace(snap);
      const cached = await checkTrace(snap, { cache: createDiskCache(data) });
      const warm = await checkTrace(snap, { cache: createDiskCache(data) });
      expect(a.ok).toBe(true);
      expect(JSON.stringify(b)).toBe(JSON.stringify(a));
      expect(JSON.stringify(cached)).toBe(JSON.stringify(a));
      expect(JSON.stringify(warm)).toBe(JSON.stringify(a));
    },
  );

  it('hai repo khác nhau có cùng nội dung cho cùng vi phạm và tỷ lệ phủ', async () => {
    const other = await createFixtureRepo('broken');
    try {
      const a = await checkTrace({ repo: other.repo, commit: other.head });
      const t = repos.get('broken');
      const b = await checkTrace({ repo: t?.repo ?? other.repo, commit: t?.head ?? '' });
      if (!a.ok || !b.ok) throw new Error('checkTrace lỗi');
      expect(JSON.stringify(a.value.violations)).toBe(JSON.stringify(b.value.violations));
      expect(JSON.stringify(a.value.coverage)).toBe(JSON.stringify(b.value.coverage));
      expect(violationCounts(a.value)).toEqual(violationCounts(b.value));
    } finally {
      other.dispose();
    }
  });
});
