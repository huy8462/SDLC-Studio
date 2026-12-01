import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { loadDocumentFiles, type LoadStats } from '../docstore/index.js';
import { withTimings } from '../kernel/index.js';
import { removeDir, tempDir } from '../git/temp-repo.js';
import { cacheDirFor, createDiskCache } from './cache.js';
import { createFixtureRepo, fixtureFiles } from './fixture-repo.js';
import { buildIndex } from './index-build.js';

describe('bộ đệm phân tích theo mã băm blob (mục 4.7 của DDD tổng quan)', () => {
  let t: Awaited<ReturnType<typeof createFixtureRepo>>;
  let data: string;
  let dir: string;
  const run = async (commit: string, useCache = true): Promise<[string, LoadStats]> => {
    const stats: LoadStats = { parsed: 0, cached: 0 };
    const built = await buildIndex(
      { repo: t.repo, commit },
      useCache ? { cache: createDiskCache(dir), stats } : { stats },
    );
    if (!built.ok) throw new Error(built.error.code);
    return [JSON.stringify(built.value), stats];
  };

  beforeEach(async () => {
    t = await createFixtureRepo('clean');
    data = tempDir('sdlc dữ liệu ');
    dir = cacheDirFor(data, 'du-an-mau');
  });
  afterEach(() => {
    t.dispose();
    removeDir(data);
  });

  it('lần chạy thứ hai chỉ phân tích lại tệp vừa đổi', async () => {
    const [, first] = await run(t.head);
    expect(first).toEqual({ parsed: 2, cached: 0 });
    const [, again] = await run(t.head);
    expect(again).toEqual({ parsed: 0, cached: 2 });

    const srs = fixtureFiles('clean')['docs/SRS/srs-01.vi.md'] ?? '';
    const next = await t.write({
      'docs/SRS/srs-01.vi.md': srs.replace('Tạo dự án | BRQ', 'Tạo dự án mới | BRQ'),
    });
    const [, afterSave] = await run(next);
    expect(afterSave).toEqual({ parsed: 1, cached: 1 });
  });

  it('hai lần đọc cùng lúc trên cùng commit dùng chung một lần phân tích (TSK-114)', async () => {
    const a: LoadStats = { parsed: 0, cached: 0 };
    const b: LoadStats = { parsed: 0, cached: 0 };
    const snap = { repo: t.repo, commit: t.head };
    const [x, y] = await Promise.all([
      loadDocumentFiles(snap, { cache: createDiskCache(dir), stats: a }),
      withTimings(() => loadDocumentFiles(snap, { cache: createDiskCache(dir), stats: b })),
    ]);
    expect(x.ok && y.value.ok && x.value === y.value.value).toBe(true);
    expect(a.parsed + b.parsed).toBe(2);
    expect([...y.timings.keys()]).toEqual(['wait']);
  });

  it('kết quả có và không có bộ đệm giống nhau từng byte', async () => {
    const [plain] = await run(t.head, false);
    const [cold] = await run(t.head);
    const [warm] = await run(t.head);
    expect(cold).toBe(plain);
    expect(warm).toBe(plain);
  });

  it('xóa bộ đệm, hoặc tệp bộ đệm hỏng, thì dựng lại được', async () => {
    const [expected] = await run(t.head);
    for (const name of readdirSync(dir)) writeFileSync(join(dir, name), '{hỏng');
    const [broken, brokenStats] = await run(t.head);
    expect(broken).toBe(expected);
    expect(brokenStats.parsed).toBe(2);

    await createDiskCache(dir).clear();
    expect(existsSync(dir)).toBe(false);
    const [rebuilt, stats] = await run(t.head);
    expect(rebuilt).toBe(expected);
    expect(stats).toEqual({ parsed: 2, cached: 0 });
  });
});
