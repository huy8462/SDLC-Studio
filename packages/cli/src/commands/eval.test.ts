import { cp, mkdtemp, readdir, rm } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createProgram } from '../program.js';
import { stageSkillDirs } from './eval.js';

const EVALS_DIR = fileURLToPath(new URL('../../../../evals/', import.meta.url));

async function sdlc(...args: string[]) {
  let out = '';
  let err = '';
  let code: number | undefined;
  const program = createProgram({
    version: '0.9.0-test',
    io: { out: (s) => (out += s), err: (s) => (err += s) },
    exit: (c) => (code = c),
  });
  await program.parseAsync(['node', 'sdlc', ...args]);
  return { code, out, err };
}

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'sdlc-eval-cli-'));
  await cp(EVALS_DIR, dir, { recursive: true, filter: (src) => !src.includes('results') });
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('sdlc eval (API-05)', () => {
  it('bộ đề của repo: mã thoát 0, tỷ lệ 100,0 %, CR mẫu 8/8; lần sau so với lần trước', async () => {
    const run = await sdlc('eval', dir);
    expect(run.err).toBe('');
    expect(run.code).toBe(0);
    expect(run.out).toMatch(/^0 \(lõi\)\s+3\s+3\s+100,0 %/m);
    expect(run.out).toMatch(/^1\s+1\s+1\s+100,0 %\s+8\/8 100,0 %\s+0/m);
    expect(run.out).toMatch(/^2\s+2\s+2\s+100,0 %/m);
    const results = await readdir(join(dir, 'results'));
    expect(results).toHaveLength(1);
    expect(run.out).toContain(results[0]);
    expect(run.out).not.toContain('So với lần chạy');
    const again = await sdlc('eval', dir);
    expect(again.out).toContain(`So với lần chạy ${results[0]?.replace('.yaml', '')}`);
  });

  it('--format json chỉ in kết quả theo giai đoạn', async () => {
    const run = await sdlc('eval', dir, '--format', 'json');
    const out = JSON.parse(run.out) as { stages: { stage: number; detectionPercent: string }[] };
    expect(out.stages.map((s) => [s.stage, s.detectionPercent])).toEqual([
      [0, '100.0'],
      [1, '100.0'],
      [2, '100.0'],
    ]);
  });

  it('không chạy được: mã thoát 2', async () => {
    expect((await sdlc('eval', join(dir, 'khong-co'))).code).toBe(2);
    expect((await sdlc('eval', dir, '--stage', '9')).code).toBe(2);
    expect((await sdlc('eval', dir, '--format', 'xml')).code).toBe(2);
  });

  it('tìm thư mục skill của các gói giai đoạn', () => {
    const dirs = stageSkillDirs();
    expect(dirs['s2']).toMatch(/skills$/);
    for (const p of Object.values(dirs)) expect(p).toMatch(/skills$/);
  });

  it('tìm thư mục skill trong bố cục của gói npm đã đóng', () => {
    const scope = join(dir, 'node_modules', '@sdlc-studio');
    mkdirSync(join(scope, 'stage-s2', 'skills'), { recursive: true });
    mkdirSync(join(scope, 'stage-s3'), { recursive: true });
    mkdirSync(join(scope, 'cli'), { recursive: true });
    expect(stageSkillDirs(scope)).toEqual({ s2: join(scope, 'stage-s2', 'skills') });
  });
});
