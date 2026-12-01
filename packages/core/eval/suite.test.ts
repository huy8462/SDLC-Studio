import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { loadSuite } from './suite.js';

export const EVALS_DIR = fileURLToPath(new URL('../../../evals/', import.meta.url));

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'sdlc-suite-'));
  await cp(EVALS_DIR, dir, { recursive: true, filter: (src) => !src.includes('results') });
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('bộ nạp bộ đề (mục 5.12 của DDD-00)', () => {
  it('nạp bộ đề của repo: dự án mẫu library có 3 lỗi truy vết, 3 lỗi của cổng, 1 CR mẫu', async () => {
    const r = await loadSuite(dir);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.suite.projects).toEqual(['library']);
    const lib = r.value.projects[0];
    expect(lib?.expected.seeded.map((s) => [s.stage, s.check, s.code])).toEqual([
      [0, 'duplicate', 'FR-LIB-02'],
      [0, 'orphan', 'FR-LIB-05'],
      [0, 'dangling', 'BRQ-LIB-09'],
      [1, 'CHK-COR-10', undefined],
      [2, 'CHK-COR-02', 'FR-LIB-02'],
      [2, 'CHK-COR-09', 'FR-LIB-04'],
    ]);
    expect(lib?.expected.crs?.map((c) => [c.id, c.changedCodes, c.impact.length])).toEqual([
      ['bo-01', ['BO-01'], 8],
    ]);
  });

  it('thiếu expected.yaml: SYS-03 kèm tên dự án mẫu', async () => {
    await rm(join(dir, 'library', 'expected.yaml'));
    const r = await loadSuite(dir);
    expect(!r.ok && [r.error.code, r.error.params['project']]).toEqual(['SYS-03', 'library']);
  });

  it('thiếu repo của dự án mẫu, thiếu suite.yaml: SYS-03', async () => {
    await rm(join(dir, 'library', 'repo'), { recursive: true });
    const r = await loadSuite(dir);
    expect(!r.ok && [r.error.code, r.error.params['project']]).toEqual(['SYS-03', 'library']);
    await rm(join(dir, 'suite.yaml'));
    const s = await loadSuite(dir);
    expect(!s.ok && s.error.code).toBe('SYS-03');
  });

  it('expected.yaml sai lược đồ hoặc sai tên dự án: SYS-02', async () => {
    await writeFile(
      join(dir, 'library', 'expected.yaml'),
      'schemaVersion: 1\nproject: library\nseeded:\n  - stage: 9\n    check: x\n    docId: D\n',
    );
    const r = await loadSuite(dir);
    expect(!r.ok && [r.error.code, r.error.params['project']]).toEqual(['SYS-02', 'library']);
    await writeFile(
      join(dir, 'library', 'expected.yaml'),
      'schemaVersion: 1\nproject: khac\nseeded: []\n',
    );
    const s = await loadSuite(dir);
    expect(!s.ok && s.error.params['field']).toBe('project');
  });
});
