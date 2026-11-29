import { execFile } from 'node:child_process';
import { statSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { afterEach, describe, expect, it } from 'vitest';

import { removeDir, tempDir } from '../git/temp-repo.js';
import { FakeClock, ok } from '../kernel/index.js';
import {
  addProjectRef,
  DEFAULT_SERVER_PORT,
  defaultInstallConfig,
  readInstallConfig,
  repoPathKey,
  updateInstallConfig,
  validateInstallConfig,
} from './config.js';
import { installPaths, resolveDataDir } from './paths.js';

const run = promisify(execFile);
const dirs: string[] = [];
const home = (): string => {
  const d = tempDir('sdlc dữ liệu ');
  dirs.push(d);
  return d;
};
afterEach(() => {
  for (const d of dirs.splice(0)) removeDir(d);
});

describe('resolveDataDir (mục 2.3 của DDD tổng quan)', () => {
  it('Windows dùng %APPDATA%\\sdlc-studio', () => {
    expect(
      resolveDataDir({
        platform: 'win32',
        env: { APPDATA: 'C:\\Users\\Huy\\AppData\\Roaming' },
        homedir: 'C:\\Users\\Huy',
      }),
    ).toBe('C:\\Users\\Huy\\AppData\\Roaming\\sdlc-studio');
  });

  it('Windows thiếu APPDATA thì lấy AppData\\Roaming của thư mục nhà', () => {
    expect(resolveDataDir({ platform: 'win32', env: {}, homedir: 'C:\\Users\\Huy' })).toBe(
      'C:\\Users\\Huy\\AppData\\Roaming\\sdlc-studio',
    );
  });

  it('macOS dùng Library/Application Support', () => {
    expect(resolveDataDir({ platform: 'darwin', env: {}, homedir: '/Users/huy' })).toBe(
      '/Users/huy/Library/Application Support/sdlc-studio',
    );
  });

  it('Linux dùng $XDG_DATA_HOME, thiếu hoặc không tuyệt đối thì ~/.local/share', () => {
    expect(
      resolveDataDir({ platform: 'linux', env: { XDG_DATA_HOME: '/data' }, homedir: '/home/huy' }),
    ).toBe('/data/sdlc-studio');
    expect(resolveDataDir({ platform: 'linux', env: {}, homedir: '/home/huy' })).toBe(
      '/home/huy/.local/share/sdlc-studio',
    );
    expect(
      resolveDataDir({ platform: 'linux', env: { XDG_DATA_HOME: 'tuong-doi' }, homedir: '/h' }),
    ).toBe('/h/.local/share/sdlc-studio');
  });

  it('SDLC_HOME ghi đè trên mọi hệ điều hành', () => {
    expect(
      resolveDataDir({ platform: 'linux', env: { SDLC_HOME: '/tmp/sdlc' }, homedir: '/h' }),
    ).toBe('/tmp/sdlc');
    expect(
      resolveDataDir({
        platform: 'win32',
        env: { SDLC_HOME: 'D:\\sdlc', APPDATA: 'C:\\x' },
        homedir: 'C:\\h',
      }),
    ).toBe('D:\\sdlc');
  });

  it('installPaths đặt các tệp theo cây thư mục dữ liệu', () => {
    const root = home();
    const p = installPaths(root);
    expect(p.config).toBe(join(root, 'config.yaml'));
    expect(p.appLog).toBe(join(root, 'logs', 'app.log'));
    expect(p.modelCallLog).toBe(join(root, 'logs', 'model-calls.jsonl'));
    expect(p.auditLog).toBe(join(root, 'logs', 'audit.jsonl'));
    expect(p.serveLock).toBe(join(root, 'serve.lock'));
  });
});

describe('config.yaml (InstallConfig, ProjectRef)', () => {
  const clock = new FakeClock('2026-11-29T08:00:00Z');

  it('chưa có tệp thì trả cấu hình mặc định', async () => {
    const r = await readInstallConfig(installPaths(home()));
    expect(r).toEqual(ok(defaultInstallConfig()));
    expect(defaultInstallConfig()).toMatchObject({
      schemaVersion: 1,
      projects: [],
      serverHost: '127.0.0.1',
      serverPort: DEFAULT_SERVER_PORT,
    });
  });

  it('tạo, đọc lại đúng với SDLC_HOME trỏ tới thư mục tạm', async () => {
    const root = home();
    const paths = installPaths(resolveDataDir({ env: { SDLC_HOME: root } }));
    const written = await updateInstallConfig(paths, (c) =>
      ok({
        ...c,
        localUser: { id: 'huy', displayName: 'Huy', uiLanguage: 'vi' },
        claudePath: 'C:\\Tools\\claude.exe',
      }),
    );
    expect(written.ok).toBe(true);
    const added = await addProjectRef(paths, { code: 'SDLC', repoPath: join(root, 'repo') }, clock);
    expect(added.ok).toBe(true);
    const back = await readInstallConfig(paths);
    expect(back).toEqual(
      ok({
        schemaVersion: 1,
        localUser: { id: 'huy', displayName: 'Huy', uiLanguage: 'vi' },
        projects: [{ code: 'SDLC', repoPath: join(root, 'repo'), addedAt: '2026-11-29T08:00:00Z' }],
        serverHost: '127.0.0.1',
        serverPort: 4680,
        claudePath: 'C:\\Tools\\claude.exe',
      }),
    );
    const text = await readFile(paths.config, 'utf8');
    expect(text.startsWith('# Cấu hình bản cài đặt SDLC Studio')).toBe(true);
  });

  it.skipIf(process.platform === 'win32')('quyền tệp là 600 trên macOS và Linux', async () => {
    const paths = installPaths(home());
    await updateInstallConfig(paths, ok);
    expect(statSync(paths.config).mode & 0o777).toBe(0o600);
  });

  it('giữ nguyên dữ liệu kết nối Claude khi ghi lại', async () => {
    const paths = installPaths(home());
    const connection = { mode: 'api_key', secretRef: 'sdlc-studio/claude/api-key', last4: 'AbCd' };
    await updateInstallConfig(paths, (c) => ok({ ...c, connection }));
    await addProjectRef(paths, { code: 'ABC', repoPath: '/x/abc' }, clock);
    const back = await readInstallConfig(paths);
    expect(back.ok && back.value.connection).toEqual(connection);
  });

  it('mã dự án trùng: ERR-PRJ-01; repo đã gắn: ERR-PRJ-03; tệp không đổi', async () => {
    const paths = installPaths(home());
    await addProjectRef(paths, { code: 'ABC', repoPath: '/x/abc' }, clock);
    const before = await readFile(paths.config, 'utf8');
    const dupCode = await addProjectRef(paths, { code: 'ABC', repoPath: '/x/khac' }, clock);
    expect(dupCode.ok || dupCode.error.code).toBe('ERR-PRJ-01');
    const dupRepo = await addProjectRef(paths, { code: 'XYZ', repoPath: '/x/abc' }, clock);
    expect(dupRepo.ok || dupRepo.error.code).toBe('ERR-PRJ-03');
    expect(await readFile(paths.config, 'utf8')).toBe(before);
  });

  it('so sánh đường dẫn repo không phân biệt hoa thường trên Windows', () => {
    expect(repoPathKey('C:\\Repo\\SDLC', 'win32')).toBe(repoPathKey('c:\\repo\\sdlc', 'win32'));
    expect(repoPathKey('/Repo/SDLC', 'linux')).not.toBe(repoPathKey('/repo/sdlc', 'linux'));
  });

  it('lược đồ mới hơn bản cài đặt: SYS-08', async () => {
    const paths = installPaths(home());
    await updateInstallConfig(paths, ok);
    await writeFile(paths.config, 'schemaVersion: 2\nprojects: []\n');
    const r = await readInstallConfig(paths);
    expect(r.ok || r.error.code).toBe('SYS-08');
  });

  it('tệp hỏng hoặc sai lược đồ: SYS-01 kèm tên tệp', async () => {
    const paths = installPaths(home());
    await updateInstallConfig(paths, ok);
    await writeFile(paths.config, 'projects: [\n');
    const broken = await readInstallConfig(paths);
    expect(broken.ok || broken.error.code).toBe('SYS-01');
    await writeFile(
      paths.config,
      'schemaVersion: 1\nprojects: []\nserverHost: x\nserverPort: 80\n',
    );
    const bad = await readInstallConfig(paths);
    expect(bad.ok || bad.error).toMatchObject({ code: 'SYS-01', params: { file: paths.config } });
  });

  it('thay đổi sai lược đồ bị từ chối, tệp không đổi', async () => {
    const paths = installPaths(home());
    await updateInstallConfig(paths, ok);
    const before = await readFile(paths.config, 'utf8');
    const r = await updateInstallConfig(paths, (c) => ok({ ...c, serverPort: 70_000 }));
    expect(r.ok).toBe(false);
    expect(await readFile(paths.config, 'utf8')).toBe(before);
  });

  it('kiểm mã dự án trùng cả khi đọc tệp sửa tay', () => {
    const r = validateInstallConfig({
      ...defaultInstallConfig(),
      projects: [
        { code: 'ABC', repoPath: '/a', addedAt: '2026-11-29T08:00:00Z' },
        { code: 'ABC', repoPath: '/b', addedAt: '2026-11-29T08:00:00Z' },
      ],
    });
    expect(r.ok || r.error.code).toBe('ERR-PRJ-01');
  });

  it('nhiều lời gọi ghi đồng thời trong một tiến trình không mất thay đổi', async () => {
    const paths = installPaths(home());
    const results = await Promise.all(
      Array.from({ length: 12 }, (_, i) =>
        addProjectRef(paths, { code: `P-${i}${i}`, repoPath: `/r/${i}` }, clock, {
          lock: { pollMs: 5 },
        }),
      ),
    );
    expect(results.every((r) => r.ok)).toBe(true);
    const back = await readInstallConfig(paths);
    expect(back.ok && back.value.projects.length).toBe(12);
  });

  it('hai tiến trình ghi đồng thời không làm hỏng tệp', async () => {
    const root = home();
    // `--import` nhận địa chỉ URL; đường dẫn `C:\...` của Windows bị hiểu nhầm là giao thức `c:`.
    const register = new URL('../testing/ts-register.mjs', import.meta.url).href;
    const writer = fileURLToPath(new URL('./__fixtures__/config-writer.ts', import.meta.url));
    const child = (prefix: string): Promise<unknown> =>
      run(process.execPath, ['--import', register, writer, root, prefix, '8'], {
        timeout: 60_000,
      });
    await Promise.all([child('AAA'), child('BBB')]);
    const back = await readInstallConfig(installPaths(root));
    expect(back.ok).toBe(true);
    const codes = back.ok ? back.value.projects.map((p) => p.code).sort() : [];
    expect(codes).toHaveLength(16);
    expect(codes.filter((c) => c.startsWith('AAA'))).toHaveLength(8);
    expect(codes.filter((c) => c.startsWith('BBB'))).toHaveLength(8);
  }, 90_000);
});
