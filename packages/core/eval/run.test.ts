import { cp, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { COR_CHECKS, createRegistry, readDomainData } from '../gate/index.js';
import { FakeClock, FakeIds, parseYamlValue } from '../kernel/index.js';
import type { Violation } from '../trace/index.js';
import { hashDir, matches, NO_CHECKS, NO_ENGINE, runEval, type EvalEngine } from './run.js';

const EVALS_DIR = fileURLToPath(new URL('../../../evals/', import.meta.url));
const PACK_DIR = fileURLToPath(new URL('../../../packs/default/', import.meta.url));

async function engine(): Promise<EvalEngine> {
  const domain = await readDomainData(PACK_DIR);
  if (!domain.ok) throw new Error(domain.error.code);
  return { registry: createRegistry(COR_CHECKS), domain: domain.value };
}

/** Kết quả CR mẫu `bo-01` của bộ đề: 8 trên 8 dòng, không dòng thừa. */
const BO01 = { impactExpected: 8, impactMatched: 8, impactPercent: '100.0', extraLines: 0 };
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

describe('runEval (mục 5.12 của DDD-00, API-05)', () => {
  it('bộ đề của repo với sổ CHK: mọi lỗi cài sẵn được phát hiện, CR mẫu 100.0 %; ghi results/<runId>.yaml', async () => {
    const r = await runEval(dir, {
      clock,
      ids: new FakeIds(),
      appVersion: '0.1.0',
      engine: await engine(),
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.run).toEqual({
      runId: '20261129T100000Z-000001',
      at: '2026-11-29T10:00:00Z',
      suiteVersion: '0.1.0',
      appVersion: '0.1.0',
      skillVersions: {},
      stages: [
        { stage: 0, seededTotal: 3, seededFound: 3, detectionPercent: '100.0' },
        { stage: 1, seededTotal: 1, seededFound: 1, detectionPercent: '100.0', ...BO01 },
        { stage: 2, seededTotal: 2, seededFound: 2, detectionPercent: '100.0' },
      ],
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

  it('không có sổ CHK: giai đoạn 1 đến 8 chỉ đếm lỗi kèm ghi chú; CR mẫu vẫn chấm; --stage lọc', async () => {
    const all = await runEval(dir, { clock, appVersion: '0.1.0', dryRun: true });
    expect(all.ok && all.value.run.stages).toEqual([
      { stage: 0, seededTotal: 3, seededFound: 3, detectionPercent: '100.0' },
      { stage: 1, seededTotal: 1, seededFound: 0, ...BO01, note: NO_ENGINE },
      { stage: 2, seededTotal: 2, seededFound: 0, note: NO_ENGINE },
    ]);
    const only2 = await runEval(dir, { clock, appVersion: '0.1.0', dryRun: true, stages: [2] });
    expect(only2.ok && only2.value.run.stages.map((s) => s.stage)).toEqual([0, 2]);
  });

  it('cổng không có CHK: ghi chú; CR mẫu lệch đáp án: tỷ lệ, dòng thừa, cổng khác đáp án', async () => {
    const exp = join(dir, 'library', 'expected.yaml');
    const text = await readFile(exp, 'utf8');
    await writeFile(
      exp,
      text
        // Bỏ dòng UC-1.1 khỏi đáp án: hệ thống liệt kê 1 dòng thừa.
        .replace('      - { docId: SRS-LIB, code: UC-1.1 }\n', '')
        // Thêm một dòng hệ thống không liệt kê: 7 trên 8.
        .replace(
          "      - { docId: SRS-LIB, sectionId: '2', code: BR-LIB-01 }\n",
          "      - { docId: SRS-LIB, sectionId: '2', code: BR-LIB-01 }\n      - { docId: SRS-LIB, code: BR-LIB-02 }\n",
        )
        .replace('gates: [1, 2]', 'gates: [1]')
        .replace('# CR mẫu', '  - stage: 3\n    check: CHK-COR-01\n    docId: TSD-LIB\n# CR mẫu'),
    );
    const registry = createRegistry(COR_CHECKS.map((c) => ({ ...c, gates: [0, 1, 2] })));
    const r = await runEval(dir, {
      clock,
      appVersion: '0.1.0',
      dryRun: true,
      engine: { ...(await engine()), registry },
    });
    expect(r.ok && r.value.run.stages.slice(1)).toEqual([
      {
        stage: 1,
        seededTotal: 1,
        seededFound: 1,
        detectionPercent: '100.0',
        impactExpected: 8,
        impactMatched: 7,
        impactPercent: '87.5',
        extraLines: 1,
        note: 'library/bo-01: cổng tác động 1, 2, đáp án 1',
      },
      { stage: 2, seededTotal: 2, seededFound: 2, detectionPercent: '100.0' },
      { stage: 3, seededTotal: 1, seededFound: 0, note: NO_CHECKS },
    ]);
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

describe('so sánh lần chạy (FR-EVL-03)', () => {
  it('lần trước theo thời điểm; ghép kết quả theo giai đoạn', async () => {
    const { compareRuns, getEvalRun, previousRun } = await import('./results.js');
    const a = await runEval(dir, { clock: new FakeClock('2026-11-29T10:00:00Z'), appVersion: '1' });
    const b = await runEval(dir, {
      clock: new FakeClock('2026-11-29T11:00:00Z'),
      appVersion: '1',
      stages: [2],
    });
    if (!a.ok || !b.ok) throw new Error('runEval');
    expect(previousRun([b.value.run, a.value.run], b.value.run)).toEqual(a.value.run);
    expect(previousRun([b.value.run, a.value.run], a.value.run)).toBeUndefined();
    expect(
      compareRuns(b.value.run, a.value.run).map((c) => [c.stage, !!c.current, !!c.previous]),
    ).toEqual([
      [0, true, true],
      [1, false, true],
      [2, true, true],
    ]);
    const got = await getEvalRun(dir, a.value.run.runId);
    expect(got.ok && got.value).toEqual(a.value.run);
    const none = await getEvalRun(dir, 'x');
    expect(!none.ok && none.error.code).toBe('SYS-03');
  });
});
