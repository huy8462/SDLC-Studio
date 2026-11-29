import { cp, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { FakeClock, FakeIds, parseYamlValue } from '../kernel/index.js';
import type { Violation } from '../trace/index.js';
import { hashDir, matches, runEval } from './run.js';

const EVALS_DIR = fileURLToPath(new URL('../../../evals/', import.meta.url));
const clock = new FakeClock('2026-11-29T10:00:00Z');

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'sdlc-eval-run-'));
  await cp(EVALS_DIR, dir, { recursive: true, filter: (src) => !src.includes('results') });
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

const SRS = join('library', 'repo', 'docs', 'SRS', 'srs-library.vi.md');

describe('runEval phần truy vết (mục 5.12 của DDD-00, API-05)', () => {
  it('bộ đề của repo: phát hiện 3 trên 3 lỗi cài sẵn, 100.0 %; ghi results/<runId>.yaml', async () => {
    const r = await runEval(dir, { clock, ids: new FakeIds(), appVersion: '0.1.0' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.run).toEqual({
      runId: '20261129T100000Z-000001',
      at: '2026-11-29T10:00:00Z',
      suiteVersion: '0.1.0',
      appVersion: '0.1.0',
      skillVersions: {},
      stages: [{ stage: 0, seededTotal: 3, seededFound: 3, detectionPercent: '100.0' }],
    });
    expect(await readdir(join(dir, 'results'))).toEqual(['20261129T100000Z-000001.yaml']);
    const saved = parseYamlValue(await readFile(r.value.file ?? '', 'utf8'));
    expect(saved.ok && saved.value).toEqual(r.value.run);
  });

  it('gỡ một lỗi cài sẵn khỏi dự án mẫu làm tỷ lệ còn 66.6 %', async () => {
    const file = join(dir, SRS);
    const text = await readFile(file, 'utf8');
    await writeFile(
      file,
      text.replace('| FR-LIB-02 | Học sinh gia hạn', '| FR-LIB-06 | Học sinh gia hạn'),
    );
    const r = await runEval(dir, { clock, appVersion: '0.1.0', dryRun: true });
    expect(r.ok && r.value.run.stages[0]).toEqual({
      stage: 0,
      seededTotal: 3,
      seededFound: 2,
      detectionPercent: '66.6',
    });
    expect(await readdir(dir)).not.toContain('results');
  });

  it('lỗi cài sẵn của giai đoạn 1 đến 8: ghi số lỗi kèm ghi chú, không có tỷ lệ; --stage lọc', async () => {
    const exp = join(dir, 'library', 'expected.yaml');
    await writeFile(
      exp,
      (await readFile(exp, 'utf8')) + '  - stage: 2\n    check: CHK-S2-01\n    docId: SRS-LIB\n',
    );
    const all = await runEval(dir, { clock, appVersion: '0.1.0', dryRun: true });
    expect(
      all.ok && all.value.run.stages.map((s) => [s.stage, s.seededTotal, s.detectionPercent]),
    ).toEqual([
      [0, 3, '100.0'],
      [2, 1, undefined],
    ]);
    const only1 = await runEval(dir, { clock, appVersion: '0.1.0', dryRun: true, stages: [1] });
    expect(only1.ok && only1.value.run.stages.map((s) => s.stage)).toEqual([0]);
  });

  it('skillVersions là mã băm của thư mục skill, đổi khi nội dung đổi', async () => {
    const skills = join(dir, 'skills');
    await cp(join(dir, 'library'), skills, { recursive: true });
    const a = await hashDir(skills);
    await writeFile(join(skills, 'x.md'), 'x');
    expect(await hashDir(skills)).not.toBe(a);
    const r = await runEval(dir, {
      clock,
      appVersion: '0.1.0',
      dryRun: true,
      skillDirs: { s2: skills },
    });
    expect(r.ok && r.value.run.skillVersions['s2']).toMatch(/^[0-9a-f]{12}$/);
  });

  it('khớp theo loại hoặc mã CHK, docId, dòng lệch không quá 2', () => {
    const v: Violation = {
      kind: 'duplicate',
      check: 'CHK-COR-02',
      docId: 'D',
      line: 10,
      message: '',
    };
    expect(matches({ stage: 0, check: 'duplicate', docId: 'D', line: 12 }, v)).toBe(true);
    expect(matches({ stage: 0, check: 'CHK-COR-02', docId: 'D', line: 8 }, v)).toBe(true);
    expect(matches({ stage: 0, check: 'duplicate', docId: 'D', line: 13 }, v)).toBe(false);
    expect(matches({ stage: 0, check: 'orphan', docId: 'D', line: 10 }, v)).toBe(false);
    expect(matches({ stage: 0, check: 'duplicate', docId: 'E' }, v)).toBe(false);
    expect(matches({ stage: 0, check: 'duplicate', docId: 'D' }, v)).toBe(true);
  });
});
