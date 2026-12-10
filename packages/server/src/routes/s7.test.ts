/** Điểm cuối giai đoạn 7: môi trường (TSK-144), hiệu năng (TSK-161), đối chiếu hạ tầng (TSK-160). */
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

describe('điểm cuối hiệu năng (TSK-161; API-11)', () => {
  const P = '/api/v1/projects/SDLC-STUDIO/s7/perf';
  const FILES = {
    [ENVIRONMENTS_FILE]: `environments:
  - name: Hiệu năng
    kind: performance
    address: http://127.0.0.1:4700
    isProduction: false
    usesSampleData: true
  - name: Production
    kind: production
    isProduction: true
    usesSampleData: false
`,
    '.sdlc/project/tools.yaml': `tools:
  - checkType: load_test
    command: [k6, run, --summary-export, '{report}', '{script}']
    cwd: .
    timeoutSeconds: 600
    resultMode: exit_code
`,
    'docs/RELEASE/perf/scenarios.yaml': `scenarios:
  - nfr: NFR-09
    script: NFR-09.js
    targetLoad: 20
    durationSeconds: 60
    metric: http_req_duration.p(95)
    comparator: lte
    threshold: '2000'
    unit: ms
`,
  };

  it('chạy, liệt kê theo bản build, kịch bản; production nhận 422 ERR-S7-06', async () => {
    server = await createTestServer(
      {
        s7: {
          runLoad: async () => ({
            tool: 'k6',
            outcome: 'measured',
            measured: '1800',
            summary: '{}',
            durationMs: 1,
          }),
        },
      },
      ROUTES,
    );
    repos.push(await setupProject(server, FILES));
    const req = async (op: string, method: 'GET' | 'POST', url: string, payload?: object) => {
      const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
      const body: unknown = r.json();
      expect(matchesContract(op, r.statusCode, body).errors, `${op}: ${r.body}`).toBe('');
      return { status: r.statusCode, body: body as Record<string, unknown>[] };
    };
    const ran = await req('runPerfTest', 'POST', P, { build: 'd114372', environment: 'Hiệu năng' });
    expect(ran.status).toBe(200);
    expect(ran.body.map((x) => [x['nfr'], x['passed']])).toEqual([['NFR-09', true]]);
    const listed = await req('listPerfResults', 'GET', `${P}?build=d114372`);
    expect(listed.body).toHaveLength(1);
    const scenarios = await req('listPerfScenarios', 'GET', `${P}/scenarios`);
    expect(scenarios.body.map((s) => s['nfr'])).toEqual(['NFR-09']);
    const prod = await req('runPerfTest', 'POST', P, {
      build: 'd114372',
      environment: 'Production',
    });
    expect(prod.status).toBe(422);
    expect((prod.body as unknown as { code: string }).code).toBe('ERR-S7-06');
  });
});

describe('điểm cuối đối chiếu hạ tầng (TSK-160)', () => {
  const P = '/api/v1/projects/SDLC-STUDIO/s7/infra-check';

  it('có bí mật: 422 ERR-S7-09 kèm tệp, dòng, không kèm giá trị; không có: danh sách khác biệt', async () => {
    server = await createTestServer({}, ROUTES);
    const t = await setupProject(server, {
      'docs/RELEASE/infra/local/compose.yaml': 'services:\n  db:\n    password: abc123\n',
    });
    repos.push(t);
    const leak = await server.call({ method: 'GET', url: P });
    expect(leak.statusCode).toBe(422);
    expect(matchesContract('checkInfra', 422, leak.json()).errors, leak.body).toBe('');
    expect(leak.json()).toMatchObject({
      code: 'ERR-S7-09',
      details: { file: 'docs/RELEASE/infra/local/compose.yaml', line: 3 },
    });
    expect(leak.body).not.toContain('abc123');

    await t.write({
      'docs/RELEASE/infra/local/compose.yaml': 'services:\n  db:\n    image: node:24\n',
    });
    const clean = await server.call({ method: 'GET', url: P });
    expect(clean.statusCode, clean.body).toBe(200);
    expect(matchesContract('checkInfra', 200, clean.json()).errors, clean.body).toBe('');
    const body = clean.json() as { violations: { check: string }[] };
    expect(body.violations.length).toBeGreaterThan(0);
    expect(body.violations.every((v) => v.check === 'CHK-S7-09')).toBe(true);
  });
});
