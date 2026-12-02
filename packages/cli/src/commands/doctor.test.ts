import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import { audit, commitWithAudit } from '@sdlc-studio/core/audit';
import { MemorySecretStore, type DoctorDeps } from '@sdlc-studio/core/install';
import { FakeClock } from '@sdlc-studio/core/kernel';
import { createTempRepo, removeDir, TEST_AUTHOR, tempDir } from '@sdlc-studio/core/testing';
import { afterAll, describe, expect, it } from 'vitest';

import { createProgram } from '../program.js';
import { auditChecks, checkLabel, toolChecks } from './doctor.js';

const dir = tempDir('sdlc doctor cli ');
afterAll(() => removeDir(dir));

function deps(overrides: Partial<DoctorDeps> = {}): () => Promise<DoctorDeps> {
  return async () => ({
    dataDir: dir,
    secretStore: new MemorySecretStore(),
    nodeVersion: '24.21.0',
    runCommand: async () => ({ code: 0, stdout: '2.1.332 (Claude Code)' }),
    chromiumPath: async () => undefined,
    ...overrides,
  });
}

async function sdlc(d: () => Promise<DoctorDeps>, ...args: string[]) {
  let out = '';
  let err = '';
  let code: number | undefined;
  const program = createProgram({
    version: '0.0.0',
    io: { out: (s) => (out += s), err: (s) => (err += s) },
    exit: (c) => (code = c),
    doctorDeps: d,
  });
  await program.parseAsync(['node', 'sdlc', ...args]);
  return { code, out, err };
}

describe('sdlc doctor', () => {
  it('máy đủ điều kiện: bảng có 6 dòng, mã thoát 0', async () => {
    const run = await sdlc(deps(), 'doctor');
    expect(run.code).toBe(0);
    expect(run.err).toBe('');
    expect(run.out).toMatch(/^MỤC\s+THẤY\s+CẦN\s+BẮT BUỘC\s+KẾT QUẢ\s+GHI CHÚ$/m);
    expect(run.out).toMatch(/^Node\.js\s+24\.21\.0\s+24\.0 trở lên\s+Có\s+Đạt$/m);
    expect(run.out).toMatch(/^Claude Code\s+2\.1\.332\s+2\.1 trở lên\s+Có\s+Đạt$/m);
    expect(run.out).toMatch(/^Chromium của Playwright\s+Không\s+Không đạt\s+/m);
    expect(run.out).toContain('Mọi mục bắt buộc đều đạt.');
  });

  it('thiếu Claude Code: mã thoát 1', async () => {
    const run = await sdlc(deps({ runCommand: async () => undefined }), 'doctor');
    expect(run.code).toBe(1);
    expect(run.out).toContain('Có 1 mục bắt buộc không đạt (SYS-07).');
  });

  it('--format json: khóa theo thứ tự cố định, hai lần chạy giống nhau', async () => {
    const a = await sdlc(deps(), 'doctor', '--format', 'json');
    const b = await sdlc(deps(), 'doctor', '--format', 'json');
    expect(a.out).toBe(b.out);
    const parsed = JSON.parse(a.out) as { checks: Record<string, unknown>[] };
    expect(parsed.checks).toHaveLength(6);
    expect(Object.keys(parsed.checks[0] ?? {})).toEqual([
      'name',
      'found',
      'required',
      'mandatory',
      'ok',
    ]);
  });

  it('--format sai: mã thoát 2', async () => {
    const run = await sdlc(deps(), 'doctor', '--format', 'xml');
    expect(run.code).toBe(2);
    expect(run.err).toMatch(/^SYS-02/);
  });

  it('tên hiển thị của mục lưu vết theo dự án', () => {
    expect(checkLabel('audit:SDLC')).toBe('Lưu vết của SDLC');
    expect(checkLabel('git')).toBe('git');
  });

  it('lưu vết của dự án đã đăng ký: đạt, bị sửa, repo không còn', async () => {
    const t = await createTempRepo();
    try {
      await t.write({ 'README.md': 'x\n' });
      await commitWithAudit(
        t.repo,
        { files: [{ path: 'a.yaml', content: 'a: 1\n' }], message: 'a', author: TEST_AUTHOR },
        audit({ userId: 'huy' }, 'project_config', 'a', 'ok', {
          clock: new FakeClock('2026-11-29T08:00:00Z'),
        }),
      );
      const ref = { code: 'SDLC', repoPath: t.repo.root, addedAt: '2026-11-29T08:00:00Z' };
      const missing = { code: 'MAT', repoPath: join(dir, 'khong-co'), addedAt: ref.addedAt };
      const [good, gone] = await auditChecks([ref, missing]);
      expect(good).toMatchObject({ name: 'audit:SDLC', ok: true, mandatory: false });
      expect(gone).toMatchObject({ name: 'audit:MAT', ok: false });
      expect(gone?.detail).toMatch(/^ERR-PRJ-02/);

      const month = '2026-11';
      await t.write({ [`.sdlc/audit/${month}.jsonl`]: '{}\n' }, 'sửa tay lưu vết');
      const [bad] = await auditChecks([ref]);
      expect(bad).toMatchObject({ ok: false });
      expect(bad?.detail).toContain(`.sdlc/audit/${month}.jsonl`);
    } finally {
      t.dispose();
    }
  });
});

describe('sdlc doctor: công cụ của dự án (TSK-118)', () => {
  it('đọc tools.yaml của dự án đã đăng ký; tệp sai là một dòng không đạt; nhãn dễ đọc', async () => {
    const good = join(dir, 'du-an-tot');
    const bad = join(dir, 'du-an-sai');
    for (const [root, text] of [
      [
        good,
        `tools:\n  - checkType: build\n    command: ["${process.execPath.replaceAll('\\', '/')}", "-e", ""]\n    cwd: .\n    timeoutSeconds: 60\n    resultMode: exit_code\n  - checkType: sast\n    command: [khong-co-semgrep-xyz]\n    cwd: .\n    timeoutSeconds: 60\n    resultMode: exit_code\n`,
      ],
      [bad, 'tools: 1\n'],
    ] as const) {
      mkdirSync(join(root, '.sdlc/project'), { recursive: true });
      writeFileSync(join(root, '.sdlc/project/tools.yaml'), text);
    }
    const at = '2026-12-02T08:00:00Z';
    const checks = await toolChecks([
      { code: 'TOT', repoPath: good, addedAt: at },
      { code: 'SAI', repoPath: bad, addedAt: at },
      { code: 'TRONG', repoPath: join(dir, 'khong-co'), addedAt: at },
    ]);
    expect(checks.map((c) => [c.name, c.ok])).toEqual([
      [`tool:TOT:${basename(process.execPath).replace(/\.exe$/i, '')}`, true],
      ['tool:TOT:khong-co-semgrep-xyz', false],
      ['tools:SAI', false],
    ]);
    expect(checks[0]?.found).toBe(process.versions.node);
    expect(checks[1]?.detail).toBe(
      'Không tìm thấy lệnh khong-co-semgrep-xyz; loại kiểm tra không chạy được: sast',
    );
    expect(checkLabel('tool:TOT:semgrep')).toBe('Công cụ semgrep của TOT');
    expect(checkLabel('tools:SAI')).toBe('Cấu hình công cụ của SAI');
  });
});
