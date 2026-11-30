import { checkTrace } from '@sdlc-studio/core/trace';
import { createFixtureRepo, createTempRepo, removeDir, tempDir } from '@sdlc-studio/core/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { stableJson } from '../output.js';
import { createProgram } from '../program.js';

interface Run {
  readonly code: number | undefined;
  readonly out: string;
  readonly err: string;
}

/** Chạy lệnh `sdlc` trong tiến trình kiểm thử, thu đầu ra và mã thoát. */
async function sdlc(...args: string[]): Promise<Run> {
  let out = '';
  let err = '';
  let code: number | undefined;
  const program = createProgram({
    version: '0.0.0',
    io: { out: (s) => (out += s), err: (s) => (err += s) },
    exit: (c) => (code = c),
  });
  await program.parseAsync(['node', 'sdlc', ...args]);
  return { code, out, err };
}

describe('sdlc check (API-03, FR-TRC-04)', () => {
  let clean: Awaited<ReturnType<typeof createFixtureRepo>>;
  let broken: Awaited<ReturnType<typeof createFixtureRepo>>;
  beforeAll(async () => {
    clean = await createFixtureRepo('clean');
    broken = await createFixtureRepo('broken');
  });
  afterAll(() => {
    clean.dispose();
    broken.dispose();
  });

  it('dự án sạch: mã thoát 0, báo không có vi phạm và bảng tỷ lệ phủ', async () => {
    const run = await sdlc('check', clean.repo.root);
    expect(run.code).toBe(0);
    expect(run.err).toBe('');
    expect(run.out).toContain('Không có vi phạm.');
    expect(run.out).toMatch(/^BO\s+BRQ\s+2\s+2\s+100,0 %$/m);
    expect(run.out).toMatch(/^SCR\s+TC\s+0\s+0\s+Không áp dụng$/m);
  });

  it('dự án cài 3 lỗi: mã thoát 1, đầu ra có đúng 3 dòng vi phạm', async () => {
    const run = await sdlc('check', broken.repo.root);
    expect(run.code).toBe(1);
    expect(run.out).toContain('Vi phạm: 3');
    const lines = run.out.split('\n').filter((l) => /CHK-COR-0\d/.test(l));
    expect(lines).toHaveLength(3);
    expect(lines[0]).toMatch(/^Mã trùng\s+CHK-COR-02\s+FR-PRJ-01\s+SRS-01\s+1\s+23\s+/);
    expect(lines[1]).toMatch(
      /^Tham chiếu tới mã không tồn tại\s+CHK-COR-03\s+FR-PRJ-99\s+SRS-01\s+1\s+15\s+/,
    );
    expect(lines[2]).toMatch(/^Mã mồ côi\s+CHK-COR-04\s+FR-PRJ-04\s+SRS-01\s+1\s+24\s+/);
  });

  it('--format json: đúng đối tượng TraceReport của checkTrace, giống từng byte', async () => {
    const run = await sdlc('check', broken.repo.root, '--format', 'json');
    const report = await checkTrace({ repo: broken.repo, commit: broken.head });
    if (!report.ok) throw new Error(report.error.code);
    expect(run.code).toBe(1);
    expect(run.out).toBe(stableJson(report.value));
    const parsed = JSON.parse(run.out) as Record<string, unknown>;
    expect(Object.keys(parsed)).toEqual(['commit', 'violations', 'coverage']);
    expect(parsed['commit']).toBe(broken.head);
  });

  it('đầu ra JSON của hai lần chạy giống từng byte (NFR-11)', async () => {
    const a = await sdlc('check', broken.repo.root, '--format', 'json');
    const b = await sdlc('check', broken.repo.root, '--format', 'json');
    expect(b.out).toBe(a.out);
    expect(a.out.endsWith('}\n')).toBe(true);
  });

  it('--commit kiểm đúng commit được chỉ định', async () => {
    const fixed = await broken.write({
      'docs/SRS/srs-01.vi.md': (await import('@sdlc-studio/core/testing')).fixtureFiles('clean')[
        'docs/SRS/srs-01.vi.md'
      ] as string,
    });
    const now = await sdlc('check', broken.repo.root, '--format', 'json');
    expect(now.code).toBe(0);
    expect((JSON.parse(now.out) as { commit: string }).commit).toBe(fixed);
    const before = await sdlc('check', broken.repo.root, '--commit', broken.head);
    expect(before.code).toBe(1);
  });

  it('chạy được khi không có config.yaml và không có máy chủ web (NFR-19)', async () => {
    const home = tempDir('sdlc home trống ');
    const saved = process.env['SDLC_HOME'];
    process.env['SDLC_HOME'] = home;
    try {
      const run = await sdlc('check', clean.repo.root);
      expect(run.code).toBe(0);
    } finally {
      if (saved === undefined) delete process.env['SDLC_HOME'];
      else process.env['SDLC_HOME'] = saved;
      removeDir(home);
    }
  });

  it('không chạy được: mã thoát 2 và thông báo ở đầu ra lỗi', async () => {
    const dir = tempDir('sdlc không phải repo ');
    const t = await createTempRepo();
    try {
      const notRepo = await sdlc('check', dir);
      expect(notRepo.code).toBe(2);
      expect(notRepo.out).toBe('');
      expect(notRepo.err).toMatch(/^ERR-PRJ-02: /);

      await t.write({ 'docs/SRS/a.vi.md': '# Thiếu phần đầu YAML\n' });
      const badFile = await sdlc('check', t.repo.root);
      expect(badFile.code).toBe(2);
      expect(badFile.err).toBe(
        'ERR-TRC-01: Không đọc được tệp nguồn (docs/SRS/a.vi.md:1 thiếu phần đầu YAML)\n',
      );

      const badFormat = await sdlc('check', t.repo.root, '--format', 'xml');
      expect(badFormat.code).toBe(2);
      const badCommit = await sdlc('check', t.repo.root, '--commit', 'khong-co');
      expect(badCommit.code).toBe(2);
      expect(badCommit.err).toMatch(/^SYS-03: /);
    } finally {
      t.dispose();
      removeDir(dir);
    }
  });
});
