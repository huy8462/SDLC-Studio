import { chmodSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { removeDir, tempDir } from '../git/temp-repo.js';
import type { ToolConfig } from '../tools/index.js';
import {
  checkProjectTools,
  CLAUDE_CODE_MIN_VERSION,
  doctorPassed,
  parseVersion,
  runDoctor,
  versionAtLeast,
  type DoctorDeps,
  type RunCommand,
} from './doctor.js';
import { MemorySecretStore } from './secret-store.js';

const dirs: string[] = [];
const dir = (): string => {
  const d = tempDir('sdlc doctor ');
  dirs.push(d);
  return d;
};
afterEach(() => {
  for (const d of dirs.splice(0)) removeDir(d);
});

const claudeOk: RunCommand = async () => ({ code: 0, stdout: '2.1.332 (Claude Code)\n' });

function deps(overrides: Partial<DoctorDeps> = {}): DoctorDeps {
  return {
    dataDir: join(dir(), 'dữ liệu'),
    secretStore: new MemorySecretStore(),
    nodeVersion: '24.21.0',
    runCommand: claudeOk,
    chromiumPath: async () => undefined,
    ...overrides,
  };
}

/** Tạo tệp git giả in một phiên bản cố định (chạy được trên Windows lẫn Unix qua Node). */
function fakeGit(version: string): string {
  const d = dir();
  if (process.platform === 'win32') {
    const file = join(d, 'git.cmd');
    writeFileSync(file, `@echo git version ${version}\r\n`);
    return file;
  }
  const file = join(d, 'git');
  writeFileSync(file, `#!/bin/sh\necho "git version ${version}"\n`);
  chmodSync(file, 0o755);
  return file;
}

describe('runDoctor (mục 5.13 của DDD-00)', () => {
  it('đọc phiên bản và so với phiên bản cần', () => {
    expect(parseVersion('v24.21.0')).toEqual([24, 21, 0]);
    expect(parseVersion('2.1.332 (Claude Code)')).toEqual([2, 1, 332]);
    expect(parseVersion('không có số')).toBeUndefined();
    expect(versionAtLeast([2, 40, 0], '2.40')).toBe(true);
    expect(versionAtLeast([2, 30, 9], '2.40')).toBe(false);
    expect(versionAtLeast([3, 0, 0], '2.40')).toBe(true);
    expect(versionAtLeast([2, 0, 99], CLAUDE_CODE_MIN_VERSION)).toBe(false);
  });

  it('máy đủ điều kiện: mọi dòng bắt buộc đạt, đúng thứ tự cố định', async () => {
    const report = await runDoctor(deps());
    expect(report.checks.map((c) => c.name)).toEqual([
      'node',
      'git',
      'claude_code',
      'chromium',
      'data_dir',
      'secret_store',
    ]);
    const byName = Object.fromEntries(report.checks.map((c) => [c.name, c]));
    expect(byName['node']).toMatchObject({ found: '24.21.0', required: '24.0', ok: true });
    expect(byName['git']).toMatchObject({ required: '2.40', mandatory: true, ok: true });
    expect(byName['claude_code']).toMatchObject({ found: '2.1.332', ok: true, mandatory: true });
    expect(byName['chromium']).toMatchObject({ ok: false, mandatory: false });
    expect(byName['data_dir']).toMatchObject({ ok: true, mandatory: true });
    expect(byName['secret_store']).toMatchObject({ ok: true, mandatory: false });
    expect(doctorPassed(report)).toBe(true);
  });

  it.skipIf(process.platform === 'win32')('git giả phiên bản 2.30 báo không đạt', async () => {
    const report = await runDoctor(deps({ gitBinary: fakeGit('2.30.1') }));
    const git = report.checks.find((c) => c.name === 'git');
    expect(git).toMatchObject({ found: '2.30.1', required: '2.40', ok: false, mandatory: true });
    expect(doctorPassed(report)).toBe(false);
  });

  it('không có git: không đạt, có lý do', async () => {
    const report = await runDoctor(deps({ gitBinary: join(dir(), 'khong-co-git') }));
    const git = report.checks.find((c) => c.name === 'git');
    expect(git?.ok).toBe(false);
    expect(git?.detail).toMatch(/git/);
  });

  it('Node.js 22 không đạt', async () => {
    const report = await runDoctor(deps({ nodeVersion: '22.23.5' }));
    expect(report.checks[0]).toMatchObject({ name: 'node', found: '22.23.5', ok: false });
    expect(doctorPassed(report)).toBe(false);
  });

  it('không tìm thấy Claude Code hoặc phiên bản thấp: không đạt', async () => {
    const missing = await runDoctor(deps({ runCommand: async () => undefined }));
    expect(missing.checks[2]).toMatchObject({ name: 'claude_code', ok: false });
    expect(missing.checks[2]?.detail).toMatch(/claudePath/);
    const old = await runDoctor(
      deps({ runCommand: async () => ({ code: 0, stdout: '1.0.80 (Claude Code)' }) }),
    );
    expect(old.checks[2]).toMatchObject({ found: '1.0.80', ok: false });
  });

  it('dùng claudePath của cấu hình khi có', async () => {
    const calls: string[] = [];
    await runDoctor(
      deps({
        claudePath: 'C:\\Tools\\claude.exe',
        runCommand: async (file, args) => {
          calls.push([file, ...args].join(' '));
          return { code: 0, stdout: '2.1.0' };
        },
      }),
    );
    expect(calls).toEqual(['C:\\Tools\\claude.exe --version']);
  });

  it('thư mục dữ liệu không ghi được: không đạt', async () => {
    const blocker = join(dir(), 'tep-thuong');
    writeFileSync(blocker, 'x');
    const report = await runDoctor(deps({ dataDir: join(blocker, 'con') }));
    expect(report.checks[4]).toMatchObject({ name: 'data_dir', ok: false });
    expect(doctorPassed(report)).toBe(false);
  });

  it('kho bí mật không dùng được: báo không đạt nhưng không bắt buộc', async () => {
    const report = await runDoctor(
      deps({ secretStore: new MemorySecretStore({ unavailable: true }) }),
    );
    expect(report.checks[5]).toMatchObject({ name: 'secret_store', ok: false, mandatory: false });
    expect(report.checks[5]?.detail).toMatch(/khóa API/);
    expect(doctorPassed(report)).toBe(true);
  });

  it('kiểm thêm được nối vào cuối bảng', async () => {
    const report = await runDoctor(
      deps({ extraChecks: async () => [{ name: 'audit:SDLC', mandatory: false, ok: true }] }),
    );
    expect(report.checks.at(-1)?.name).toBe('audit:SDLC');
  });
});

describe('checkProjectTools: công cụ trong tools.yaml của dự án (TSK-118)', () => {
  const tool = (checkType: ToolConfig['checkType'], command: string[]): ToolConfig => ({
    checkType,
    command,
    cwd: '.',
    timeoutSeconds: 60,
    resultMode: 'exit_code',
  });

  it('thiếu Semgrep thì báo tên công cụ và loại kiểm tra bị ảnh hưởng; có lệnh thì đọc phiên bản', async () => {
    const calls: string[][] = [];
    const checks = await checkProjectTools(
      'SDLC',
      '/repo',
      [
        tool('build', ['npm', 'run', 'build']),
        tool('api_contract', ['npm', 'run', 'test:contract']),
        tool('sast', ['semgrep', 'scan', '--sarif']),
      ],
      {
        platform: 'linux',
        env: { PATH: '/usr/bin' },
        exists: (f) => f === '/usr/bin/npm',
        runCommand: async (file, args) => {
          calls.push([file, ...args]);
          return { code: 0, stdout: '10.9.2\n' };
        },
      },
    );
    expect(checks).toEqual([
      {
        name: 'tool:SDLC:npm',
        mandatory: false,
        ok: true,
        found: '10.9.2',
        detail: 'Dùng cho: build, api_contract',
      },
      {
        name: 'tool:SDLC:semgrep',
        mandatory: false,
        ok: false,
        detail: 'Không tìm thấy lệnh semgrep; loại kiểm tra không chạy được: sast',
      },
    ]);
    expect(calls).toEqual([['/usr/bin/npm', '--version']]);
  });

  it('công cụ cài trong node_modules/.bin của repo được tìm trước PATH', async () => {
    const [vitest] = await checkProjectTools(
      'SDLC',
      '/repo',
      [tool('unit_test', ['vitest', 'run'])],
      {
        platform: 'linux',
        env: { PATH: '/usr/bin' },
        exists: (f) => f.replaceAll('\\', '/') === '/repo/node_modules/.bin/vitest',
        runCommand: async () => ({ code: 0, stdout: 'vitest/5.1.2 linux-x64 node-v24.2.0' }),
      },
    );
    expect(vitest).toMatchObject({ name: 'tool:SDLC:vitest', ok: true, found: '5.1.2' });
  });
});
