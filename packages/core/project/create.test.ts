import { afterEach, describe, expect, it } from 'vitest';

import { gitText } from '../git/index.js';
import { readInstallConfig, updateInstallConfig } from '../install/index.js';
import { ok } from '../kernel/index.js';
import {
  commitCount,
  createTestEnv,
  headFiles,
  LOCAL_USER,
  projectInput,
  type TestEnv,
} from './__fixtures__/env.js';
import { createProject, PROJECT_TREE_DIRS } from './create.js';
import { PERMISSIONS, projectSignRoles } from './model.js';
import { readProject, readUsers } from './store.js';

let env: TestEnv;
afterEach(() => env.dispose());

describe('createProject (UC-1.1, FR-PRJ-01 đến 03)', () => {
  it('repo trống sau khi tạo có đủ cây thư mục mục 2.2 và đúng 1 commit', async () => {
    env = createTestEnv();
    const t = await env.newRepo();
    const r = await createProject(env.ctx, LOCAL_USER, projectInput(t.repo.root));
    expect(r.ok).toBe(true);
    expect(await commitCount(t)).toBe(1);
    const files = await headFiles(t);
    for (const dir of PROJECT_TREE_DIRS) expect(files).toContain(`${dir}/.gitkeep`);
    expect(files).toEqual(
      expect.arrayContaining([
        '.sdlc/project/project.yaml',
        '.sdlc/project/users.yaml',
        '.sdlc/counters.yaml',
        '.sdlc/.gitattributes',
        '.gitleaks.toml',
      ]),
    );
    const attrs = await gitText(t.repo.root, ['show', 'HEAD:.sdlc/.gitattributes']);
    expect(attrs.ok && attrs.value).toContain('*.png binary');
    const leaks = await gitText(t.repo.root, ['show', 'HEAD:.gitleaks.toml']);
    expect(leaks.ok && leaks.value).toContain('tokens-approval');
    const msg = await gitText(t.repo.root, ['log', '-1', '--format=%an <%ae>%n%B']);
    expect(msg.ok && msg.value).toContain('Huy <huy@example.invalid>');
    expect(msg.ok && msg.value).toContain('Sdlc-Action: project.create');
    const longpaths = await gitText(t.repo.root, ['config', '--local', 'core.longpaths']);
    expect(longpaths.ok && longpaths.value).toBe('true');

    const project = await readProject(t.repo);
    expect(project.ok && project.value.value).toMatchObject({
      code: 'SDLC-STUDIO',
      mainBranch: 'main',
      currentPhase: 0,
      createdAt: '2026-11-29T12:00:00Z',
      domainPackVersion: '0.1',
    });
    const users = await readUsers(t.repo);
    expect(users.ok && users.value.value.roles).toEqual([
      {
        userId: 'huy',
        permissions: [...PERMISSIONS],
        signRoles: project.ok ? projectSignRoles(project.value.value) : [],
      },
    ]);
    const config = await readInstallConfig(env.paths);
    expect(config.ok && config.value.projects).toEqual([
      { code: 'SDLC-STUDIO', repoPath: t.repo.root, addedAt: '2026-11-29T12:00:00Z' },
    ]);
  });

  it('BR-COR-09: tạo dự án thứ hai trên cùng repo trả ERR-PRJ-03', async () => {
    env = createTestEnv();
    const t = await env.newRepo();
    expect((await createProject(env.ctx, LOCAL_USER, projectInput(t.repo.root))).ok).toBe(true);
    const second = await createProject(
      env.ctx,
      LOCAL_USER,
      projectInput(t.repo.root, { code: 'KHAC' }),
    );
    expect(!second.ok && second.error.code).toBe('ERR-PRJ-03');
    expect(await commitCount(t)).toBe(1);
  });

  it('BR-COR-09: repo đã có .sdlc của dự án khác (bản cài đặt khác) trả ERR-PRJ-03', async () => {
    env = createTestEnv();
    const t = await env.newRepo();
    await createProject(env.ctx, LOCAL_USER, projectInput(t.repo.root));
    const other = { ...env.ctx, paths: env.newHome() };
    const r = await createProject(other, LOCAL_USER, projectInput(t.repo.root, { code: 'KHAC' }));
    expect(!r.ok && r.error).toMatchObject({
      code: 'ERR-PRJ-03',
      params: { project: 'SDLC-STUDIO' },
    });
  });

  it('BR-COR-09: trên Windows so đường dẫn repo không phân biệt hoa thường', async () => {
    env = createTestEnv();
    const t = await env.newRepo();
    await updateInstallConfig(env.paths, (c) =>
      ok({
        ...c,
        projects: [
          { code: 'CU-01', repoPath: t.repo.root.toUpperCase(), addedAt: '2026-11-01T00:00:00Z' },
        ],
      }),
    );
    const r = await createProject(
      { ...env.ctx, platform: 'win32' },
      LOCAL_USER,
      projectInput(t.repo.root),
    );
    expect(!r.ok && r.error.code).toBe('ERR-PRJ-03');
  });

  it('repo đã có .sdlc với cùng mã: chỉ đăng ký lại, không ghi (chuyển máy)', async () => {
    env = createTestEnv();
    const t = await env.newRepo();
    await createProject(env.ctx, LOCAL_USER, projectInput(t.repo.root));
    const other = { ...env.ctx, paths: env.newHome() };
    const r = await createProject(other, LOCAL_USER, projectInput(t.repo.root));
    expect(r.ok).toBe(true);
    expect(await commitCount(t)).toBe(1);
    const config = await readInstallConfig(other.paths);
    expect(config.ok && config.value.projects.map((p) => p.code)).toEqual(['SDLC-STUDIO']);
  });

  it('mã đã có trong sổ đăng ký: ERR-PRJ-01; mã sai mẫu: SYS-02', async () => {
    env = createTestEnv();
    const a = await env.newRepo();
    const b = await env.newRepo();
    await createProject(env.ctx, LOCAL_USER, projectInput(a.repo.root));
    const dup = await createProject(env.ctx, LOCAL_USER, projectInput(b.repo.root));
    expect(!dup.ok && dup.error.code).toBe('ERR-PRJ-01');
    const bad = await createProject(env.ctx, LOCAL_USER, projectInput(b.repo.root, { code: 'ab' }));
    expect(!bad.ok && bad.error).toEqual({ code: 'SYS-02', params: { field: 'code' } });
    expect(await commitCount(b)).toBe(0);
  });

  it('thư mục không phải repo git: ERR-PRJ-02', async () => {
    env = createTestEnv();
    const r = await createProject(env.ctx, LOCAL_USER, projectInput(env.newHome().root));
    expect(!r.ok && r.error.code).toBe('ERR-PRJ-02');
  });

  it('repo đã có tài liệu: không thêm .gitkeep vào thư mục đã có tệp, giữ counters.yaml', async () => {
    env = createTestEnv();
    const t = await env.newRepo();
    await t.write({ 'docs/BRD/brd.vi.md': '# BRD\n', '.sdlc/counters.yaml': 'FR-PRJ: 9\n' });
    const r = await createProject(env.ctx, LOCAL_USER, projectInput(t.repo.root));
    expect(r.ok).toBe(true);
    expect(await commitCount(t)).toBe(2);
    const files = await headFiles(t);
    expect(files).not.toContain('docs/BRD/.gitkeep');
    expect(files).toContain('docs/SRS/.gitkeep');
    const counters = await gitText(t.repo.root, ['show', 'HEAD:.sdlc/counters.yaml']);
    expect(counters.ok && counters.value).toBe('FR-PRJ: 9');
  });
});
