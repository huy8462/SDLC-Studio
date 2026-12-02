import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  createTempRepo,
  fixtureFiles,
  removeDir,
  tempDir,
  type TempRepo,
} from '@sdlc-studio/core/testing';
import { gitText } from '@sdlc-studio/core/git';
import { installPaths } from '@sdlc-studio/core/install';
import { FakeClock, parseYamlValue, stringifyYaml } from '@sdlc-studio/core/kernel';
import { createProject, defaultGates } from '@sdlc-studio/core/project';
import { afterEach, describe, expect, it } from 'vitest';

import {
  createTestServer,
  matchesContract,
  setupProject,
  type TestServer,
} from '../__fixtures__/server.js';

let server: TestServer;
const repos: TempRepo[] = [];
const dirs: string[] = [];
afterEach(async () => {
  await server.dispose();
  for (const r of repos.splice(0)) r.dispose();
  for (const d of dirs.splice(0)) removeDir(d);
});

async function newRepo(): Promise<TempRepo> {
  const r = await createTempRepo();
  repos.push(r);
  return r;
}

const SETUP = { displayName: 'Huy', email: 'huy@example.invalid', uiLanguage: 'vi' };
const projectBody = (repoPath: string, code = 'SDLC-STUDIO') => ({
  code,
  name: 'SDLC Studio',
  description: 'Dự án mẫu',
  repoPath,
  riskLevel: 'medium',
  domainPack: 'default',
  sourceLanguage: 'vi',
});

/** Gọi và kiểm phản hồi theo hợp đồng; trả thân đã đọc. */
async function call(
  op: string,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH',
  url: string,
  expected: number,
  payload?: object,
): Promise<unknown> {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  expect(r.statusCode, `${op}: ${r.body}`).toBe(expected);
  const body = r.body === '' ? undefined : r.json();
  const contract = matchesContract(op, r.statusCode, body);
  expect(contract.errors, op).toBe('');
  expect(contract.ok, op).toBe(true);
  return body;
}

describe('điểm cuối nhóm dự án, người dùng, lưu vết, tổng quan (TSK-018)', () => {
  it('test hợp đồng cho 10 điểm cuối', async () => {
    server = await createTestServer();
    await server.login();
    expect(await call('listProjects', 'GET', '/api/v1/projects', 200)).toEqual([]);
    await call('completeSetup', 'POST', '/api/v1/setup', 201, SETUP);
    const t = await newRepo();

    const project = await call(
      'createProject',
      'POST',
      '/api/v1/projects',
      201,
      projectBody(t.repo.root),
    );
    expect(project).toMatchObject({ code: 'SDLC-STUDIO', mainBranch: 'main', currentPhase: 0 });

    expect(await call('listProjects', 'GET', '/api/v1/projects', 200)).toEqual([
      { code: 'SDLC-STUDIO', name: 'SDLC Studio', activeStage: 1, gateStatus: 'drafting' },
    ]);
    const base = '/api/v1/projects/SDLC-STUDIO';
    await call('getProject', 'GET', base, 200);
    const updated = await call('updateProject', 'PATCH', base, 200, { name: 'SDLC Studio 2' });
    expect(updated).toMatchObject({ name: 'SDLC Studio 2' });

    const gates = defaultGates().map((g) =>
      g.gate === 1 ? { ...g, signRoles: ['Chủ sản phẩm', 'Trưởng nhóm BA'] } : g,
    );
    await call('saveGateConfig', 'PUT', `${base}/gate-config`, 200, { gates });

    const overview = (await call('getProjectOverview', 'GET', `${base}/overview`, 200)) as {
      gates: unknown[];
      coverage: unknown[];
    };
    expect(overview.gates).toHaveLength(8);
    expect(overview.coverage.length).toBeGreaterThan(0);

    const users = (await call('listUsers', 'GET', `${base}/users`, 200)) as {
      users: { id: string }[];
    };
    expect(users.users.map((u) => u.id)).toEqual(['huy']);
    const lan = (await call('addUser', 'POST', `${base}/users`, 201, {
      displayName: 'Trần Lan',
      email: 'lan@example.invalid',
    })) as { id: string };
    expect(lan.id).toBe('tran-lan');
    const role = await call('assignRoles', 'PUT', `${base}/users/tran-lan/roles`, 200, {
      roles: ['signer'],
      signRoles: ['Trưởng nhóm BA'],
    });
    expect(role).toEqual({
      userId: 'tran-lan',
      permissions: ['signer'],
      signRoles: ['Trưởng nhóm BA'],
    });

    const audit = (await call(
      'listAudit',
      'GET',
      `${base}/audit?from=2026-11-01&to=2026-11-30`,
      200,
    )) as {
      action: string;
      target: string;
    }[];
    expect(audit.map((a) => [a.action, a.target])).toEqual([
      ['project_config', 'name'],
      ['project_config', 'gates'],
      ['roles', 'tran-lan'],
      ['roles', 'tran-lan'],
    ]);
    const onlyRoles = (await call(
      'listAudit',
      'GET',
      `${base}/audit?action=roles`,
      200,
    )) as unknown[];
    expect(onlyRoles).toHaveLength(2);
  });

  it('tạo dự án trùng mã nhận 422 ERR-PRJ-01; repo đã có dự án nhận 422 ERR-PRJ-03', async () => {
    server = await createTestServer();
    await server.login();
    await call('completeSetup', 'POST', '/api/v1/setup', 201, SETUP);
    const a = await newRepo();
    const b = await newRepo();
    await call('createProject', 'POST', '/api/v1/projects', 201, projectBody(a.repo.root));
    const dup = (await call(
      'createProject',
      'POST',
      '/api/v1/projects',
      422,
      projectBody(b.repo.root),
    )) as {
      code: string;
      message: string;
    };
    expect(dup).toMatchObject({ code: 'ERR-PRJ-01', message: 'Mã dự án đã được dùng' });
    const same = (await call(
      'createProject',
      'POST',
      '/api/v1/projects',
      422,
      projectBody(a.repo.root, 'KHAC'),
    )) as { code: string };
    expect(same.code).toBe('ERR-PRJ-03');
    const notRepo = (await call(
      'createProject',
      'POST',
      '/api/v1/projects',
      422,
      projectBody(tempDir('x '), 'KHAC'),
    )) as {
      code: string;
    };
    expect(notRepo.code).toBe('ERR-PRJ-02');
  });

  it('tạo dự án qua HTTP cho cùng kết quả với gọi hàm lõi', async () => {
    server = await createTestServer();
    await server.login();
    await call('completeSetup', 'POST', '/api/v1/setup', 201, SETUP);
    const viaHttp = await newRepo();
    const viaCore = await newRepo();
    await call('createProject', 'POST', '/api/v1/projects', 201, projectBody(viaHttp.repo.root));
    const home = tempDir('sdlc lõi ');
    dirs.push(home);
    const core = await createProject(
      { paths: installPaths(home), clock: new FakeClock(new Date('2026-11-29T12:00:00Z')) },
      { id: 'huy', displayName: 'Huy', email: 'huy@example.invalid', uiLanguage: 'vi' },
      { ...projectBody(viaCore.repo.root), riskLevel: 'medium', sourceLanguage: 'vi' },
    );
    expect(core.ok).toBe(true);
    const tree = async (t: TempRepo) => gitText(t.repo.root, ['ls-tree', '-r', 'HEAD']);
    expect(await tree(viaHttp)).toEqual(await tree(viaCore));
  });

  it('dự án không có trong sổ đăng ký: 404 SYS-03; chưa thiết lập: 403', async () => {
    server = await createTestServer();
    await server.login();
    const before = await server.call({ method: 'GET', url: '/api/v1/projects/KHONG-CO' });
    expect(before.statusCode).toBe(403);
    await call('completeSetup', 'POST', '/api/v1/setup', 201, SETUP);
    const r = await server.call({ method: 'GET', url: '/api/v1/projects/KHONG-CO' });
    expect(r.statusCode).toBe(404);
    expect(r.json<{ code: string }>().code).toBe('SYS-03');
  });

  it('sửa mã dự án qua PATCH bị từ chối 400 SYS-02', async () => {
    server = await createTestServer();
    await server.login();
    await call('completeSetup', 'POST', '/api/v1/setup', 201, SETUP);
    const t = await newRepo();
    await call('createProject', 'POST', '/api/v1/projects', 201, projectBody(t.repo.root));
    const r = await server.call({
      method: 'PATCH',
      url: '/api/v1/projects/SDLC-STUDIO',
      payload: { code: 'KHAC' },
    });
    expect(r.statusCode).toBe(400);
    expect(r.json<{ code: string }>().code).toBe('SYS-02');
  });

  it('mức rủi ro: tạo dự án mức Thấp có 3 cổng bắt buộc; PATCH sang Cao bật lại đủ 8 cổng (TSK-158)', async () => {
    server = await createTestServer();
    await server.login();
    await call('completeSetup', 'POST', '/api/v1/setup', 201, SETUP);
    const t = await newRepo();
    const created = await call('createProject', 'POST', '/api/v1/projects', 201, {
      ...projectBody(t.repo.root),
      riskLevel: 'low',
    });
    const required = (b: unknown) =>
      (b as { gates: { gate: number; required: boolean }[] }).gates
        .filter((g) => g.required)
        .map((g) => g.gate);
    expect(required(created)).toEqual([2, 5, 6]);
    const r = await server.call({
      method: 'PATCH',
      url: '/api/v1/projects/SDLC-STUDIO',
      payload: { riskLevel: 'high' },
    });
    expect(r.statusCode).toBe(200);
    expect(required(r.json())).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('tổng quan ghi bộ đệm phân tích tệp nguồn của dự án, lần mở sau không phân tích lại (NFR-09)', async () => {
    server = await createTestServer();
    repos.push(await setupProject(server, fixtureFiles('clean')));
    const cache = join(server.paths.cacheDir, 'SDLC-STUDIO');
    expect(existsSync(cache)).toBe(false);
    await call('getProjectOverview', 'GET', '/api/v1/projects/SDLC-STUDIO/overview', 200);
    expect(readdirSync(cache).length).toBeGreaterThan(0);
  });
});

/** Đổi quyền của người dùng cục bộ `huy` trong `users.yaml` của dự án (ghi một commit). */
async function rolesOfHuy(t: TempRepo, permissions: string[]) {
  const path = '.sdlc/project/users.yaml';
  const users = parseYamlValue(readFileSync(join(t.repo.root, path), 'utf8'), path);
  if (!users.ok) throw new Error(users.error.code);
  const u = users.value as { roles: { userId: string; permissions: string[] }[] };
  for (const r of u.roles) if (r.userId === 'huy') r.permissions = permissions;
  await t.write({ [path]: stringifyYaml(u) });
}

describe('quyền theo SRS-00 mục 4.9 (DEF-P4-011, DEF-P4-012)', () => {
  it('DEF-P4-011: người chỉ giữ Người soạn không tạo được dự án, không đổi được kết nối Claude (ERR-PRJ-05)', async () => {
    server = await createTestServer();
    const t = await setupProject(server, fixtureFiles('clean'));
    repos.push(t);
    await rolesOfHuy(t, ['author']);
    const other = await newRepo();
    const created = await server.call({
      method: 'POST',
      url: '/api/v1/projects',
      payload: projectBody(other.repo.root, 'DA-B'),
    });
    expect([created.statusCode, created.json<{ code: string }>().code]).toEqual([
      403,
      'ERR-PRJ-05',
    ]);
    const list = await server.call({ method: 'GET', url: '/api/v1/projects' });
    expect(list.json<{ code: string }[]>().map((p) => p.code)).toEqual(['SDLC-STUDIO']);
    const saved = await server.call({
      method: 'PUT',
      url: '/api/v1/connection',
      payload: { mode: 'subscription', models: ['m'] },
    });
    expect([saved.statusCode, saved.json<{ code: string }>().code]).toEqual([403, 'ERR-PRJ-05']);
    // Giữ Quản trị dự án ở một dự án thì tạo được.
    await rolesOfHuy(t, ['admin', 'author']);
    const ok = await server.call({
      method: 'POST',
      url: '/api/v1/projects',
      payload: projectBody(other.repo.root, 'DA-B'),
    });
    expect(ok.statusCode, ok.body).toBe(201);
  });

  it('DEF-P4-012: người chỉ giữ Người ký không chạy được kiểm tra truy vết nhưng xem được kết quả', async () => {
    server = await createTestServer();
    const t = await setupProject(server, fixtureFiles('clean'));
    repos.push(t);
    const base = '/api/v1/projects/SDLC-STUDIO/trace';
    expect(
      (await server.call({ method: 'POST', url: `${base}/check`, payload: {} })).statusCode,
    ).toBe(200);
    await rolesOfHuy(t, ['signer']);
    const denied = await server.call({ method: 'POST', url: `${base}/check`, payload: {} });
    expect([denied.statusCode, denied.json<{ code: string }>().code]).toEqual([403, 'ERR-PRJ-05']);
    const report = await server.call({ method: 'GET', url: `${base}/report` });
    expect(report.statusCode).toBe(200);
    expect(matchesContract('getTraceReport', 200, report.json()).errors).toBe('');
    expect(report.json<{ violations: unknown[] }>().violations).toEqual([]);
  });
});
