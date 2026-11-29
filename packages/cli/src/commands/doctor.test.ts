import { MemorySecretStore, type DoctorDeps } from '@sdlc-studio/core/install';
import { removeDir, tempDir } from '@sdlc-studio/core/testing';
import { afterAll, describe, expect, it } from 'vitest';

import { createProgram } from '../program.js';
import { checkLabel } from './doctor.js';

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
});
