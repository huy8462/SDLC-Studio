/** Điểm cuối giai đoạn 7, phần môi trường (TSK-144): `listEnvironments`, `saveEnvironments`. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { parseYamlValue, stringifyYaml } from '@sdlc-studio/core/kernel';
import { ENVIRONMENTS_FILE } from '@sdlc-studio/core/project';
import type { TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import {
  createTestServer,
  matchesContract,
  setupProject,
  type TestServer,
} from '../__fixtures__/server.js';
import { ROUTES } from './index.js';

let server: TestServer;
const repos: TempRepo[] = [];
afterEach(async () => {
  await server.dispose();
  for (const r of repos.splice(0)) r.dispose();
});

const URL = '/api/v1/projects/SDLC-STUDIO/s7/environments';

const SIT = {
  name: 'sit-studio',
  kind: 'sit',
  address: 'http://127.0.0.1:4690',
  isProduction: false,
  usesSampleData: true,
  secretRef: 'sit-studio',
};
const PROD = { name: 'Production', kind: 'production', isProduction: true, usesSampleData: false };

async function start(files: Record<string, string> = {}): Promise<TempRepo> {
  server = await createTestServer({}, ROUTES);
  const t = await setupProject(server, files);
  repos.push(t);
  return t;
}

async function call(op: string, method: 'GET' | 'PUT', payload?: object, status = 200) {
  const r = await server.call({ method, url: URL, ...(payload ? { payload } : {}) });
  const body: unknown = r.json();
  expect(r.statusCode, `${op}: ${r.body}`).toBe(status);
  expect(matchesContract(op, r.statusCode, body).errors, `${op}: ${r.body}`).toBe('');
  return body;
}

describe('điểm cuối môi trường (TSK-144)', () => {
  it('chưa có tệp: rỗng; lưu rồi đọc lại; tệp Pha 3 viết tay đọc nguyên trạng', async () => {
    const t = await start();
    expect(await call('listEnvironments', 'GET')).toEqual([]);
    expect(await call('saveEnvironments', 'PUT', { environments: [SIT, PROD] })).toEqual({
      environments: [SIT, PROD],
    });
    expect(await call('listEnvironments', 'GET')).toEqual([SIT, PROD]);
    const saved = parseYamlValue(readFileSync(join(t.repo.root, ENVIRONMENTS_FILE), 'utf8'), '');
    expect(saved.ok && saved.value).toEqual({ environments: [SIT, PROD] });

    // Tệp viết tay của Pha 3 (khác thứ tự trường) vẫn đọc được.
    await t.write({
      [ENVIRONMENTS_FILE]:
        'environments:\n  - {usesSampleData: false, isProduction: false, kind: dev, name: Dev}\n',
    });
    expect(await call('listEnvironments', 'GET')).toEqual([
      { name: 'Dev', kind: 'dev', isProduction: false, usesSampleData: false },
    ]);
  });

  it('SYS-02 kèm trường: hai production, trường lạ (thông tin xác thực), địa chỉ có mật khẩu', async () => {
    await start();
    const bad = async (environments: object[]) => {
      const r = await server.call({ method: 'PUT', url: URL, payload: { environments } });
      const body = r.json() as { code: string; details?: Record<string, unknown> };
      expect(matchesContract('saveEnvironments', r.statusCode, body).errors).toBe('');
      return { status: r.statusCode, code: body.code, field: body.details?.['field'] };
    };
    expect(await bad([PROD, { ...PROD, name: 'P2' }])).toEqual({
      status: 400,
      code: 'SYS-02',
      field: 'environments/1/kind',
    });
    expect(await bad([{ ...SIT, password: 'x' }])).toMatchObject({ status: 400, code: 'SYS-02' });
    expect(await bad([{ ...SIT, address: 'http://u:p@127.0.0.1' }])).toMatchObject({
      field: 'environments/0/address',
    });
    expect(await bad([{ ...SIT, kind: 'production' }])).toMatchObject({
      field: 'environments/0/isProduction',
    });
    expect(await bad([SIT, SIT])).toMatchObject({ field: 'environments/1/name' });
  });

  it('chỉ Người soạn được lưu (ERR-PRJ-05)', async () => {
    const t = await start();
    const path = '.sdlc/project/users.yaml';
    const users = parseYamlValue(readFileSync(join(t.repo.root, path), 'utf8'), path);
    if (!users.ok) throw new Error(users.error.code);
    const u = users.value as { roles: { permissions: string[] }[] };
    for (const r of u.roles) r.permissions = r.permissions.filter((p) => p !== 'author');
    await t.write({ [path]: stringifyYaml(u) });
    const r = await server.call({ method: 'PUT', url: URL, payload: { environments: [SIT] } });
    expect(r.statusCode).toBe(403);
    expect(await call('listEnvironments', 'GET')).toEqual([]);
  });
});
