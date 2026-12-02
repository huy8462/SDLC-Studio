/**
 * Điểm cuối giai đoạn 7, phần bảo mật và go-live (TSK-163 đến 166): văn bản cho phép, quét chủ động,
 * nhập báo cáo pentest, phát hiện, REL, checklist, diễn tập rollback, gói bằng chứng.
 */
import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { parseYamlValue, stringifyYaml } from '@sdlc-studio/core/kernel';
import { ENVIRONMENTS_FILE } from '@sdlc-studio/core/project';
import type { TempRepo } from '@sdlc-studio/core/testing';
import { TOOLS_FILE, type ActiveScanInput, type runActiveScan } from '@sdlc-studio/core/tools';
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

const P = '/api/v1/projects/SDLC-STUDIO/s7';

const ENVS = `environments:
  - name: SIT
    kind: sit
    address: http://sit.example.vn:4700
    isProduction: false
    usesSampleData: true
  - name: Production
    kind: production
    address: https://studio.example.vn
    isProduction: true
    usesSampleData: false
`;

const TOOLS = `tools:
  - checkType: active_scan
    tool: zap
    command: [zap.sh, -cmd, -autorun, '{plan}']
    cwd: .
    timeoutSeconds: 3600
    resultMode: exit_code
`;

// Đồng hồ của máy chủ thử: 2026-11-29T12:00:00Z.
const META = {
  targetSystem: 'SDLC-STUDIO',
  addresses: ['sit.example.vn'],
  includesProduction: false,
  startsAt: '2026-11-29T08:00:00Z',
  endsAt: '2026-11-29T18:00:00Z',
  grantedBy: 'Huy',
};

const SARIF = JSON.stringify({
  version: '2.1.0',
  runs: [
    {
      results: [
        {
          ruleId: '10038',
          level: 'error',
          message: { text: 'Thiếu CSP' },
          locations: [{ physicalLocation: { artifactLocation: { uri: '/' } } }],
        },
      ],
    },
  ],
});

const calls: ActiveScanInput[] = [];
const fakeScan: typeof runActiveScan = async (_c, input) => {
  calls.push(input);
  return {
    tool: 'zap',
    outcome: 'completed',
    sarif: SARIF,
    startedAt: '2026-11-29T12:00:00.000Z',
    endedAt: '2026-11-29T12:00:00.000Z',
  };
};

async function start(): Promise<TempRepo> {
  calls.length = 0;
  server = await createTestServer(
    { s7: { runActiveScan: fakeScan, resolveHost: async () => ['10.0.0.9'] } },
    ROUTES,
  );
  const t = await setupProject(server, { [ENVIRONMENTS_FILE]: ENVS, [TOOLS_FILE]: TOOLS });
  repos.push(t);
  return t;
}

function multipart(meta: object, fileName: string, data: Buffer) {
  const boundary = '----sdlc-test-boundary';
  const payload = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="meta"\r\n\r\n${JSON.stringify(meta)}\r\n` +
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${fileName}"\r\n` +
        'Content-Type: application/octet-stream\r\n\r\n',
    ),
    data,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);
  return { payload, headers: { 'content-type': `multipart/form-data; boundary=${boundary}` } };
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH';

async function call(
  op: string,
  method: Method,
  url: string,
  payload?: object,
  status = 200,
  extra: { payload?: Buffer; headers?: Record<string, string> } = {},
) {
  const r = await server.call({
    method,
    url: `${P}${url}`,
    ...(payload ? { payload } : {}),
    ...extra,
  });
  const body: unknown = r.json();
  expect(r.statusCode, `${op}: ${r.body}`).toBe(status);
  expect(matchesContract(op, r.statusCode, body).errors, `${op}: ${r.body}`).toBe('');
  return body as Record<string, unknown> & Record<number, unknown>;
}

/** Bỏ mọi vai trò ký của người dùng trong `users.yaml` của dự án. */
async function stripSignRoles(t: TempRepo) {
  const path = '.sdlc/project/users.yaml';
  const users = parseYamlValue(readFileSync(join(t.repo.root, path), 'utf8'), path);
  if (!users.ok) throw new Error(users.error.code);
  const u = users.value as { roles: { signRoles?: string[] }[] };
  for (const r of u.roles) r.signRoles = [];
  await t.write({ [path]: stringifyYaml(u) });
}

describe('điểm cuối pentest giai đoạn 7 (TSK-163, 164)', () => {
  it('văn bản cho phép, quét ngoài phạm vi bị từ chối có bản ghi, quét trong phạm vi tạo phát hiện', async () => {
    expect(Object.keys(ROUTES)).toEqual(
      expect.arrayContaining([
        'listPermits',
        'addPermit',
        'listScans',
        'requestScan',
        'importPentestReport',
        'listFindings',
        'changeFindingStatus',
      ]),
    );
    await start();
    const permit = await call(
      'addPermit',
      'POST',
      '/permits',
      undefined,
      201,
      multipart(META, 'cho-phep.pdf', Buffer.from('%PDF-1.7\n')),
    );
    expect(permit).toMatchObject({ id: 1, addresses: ['sit.example.vn'] });
    expect(await call('listPermits', 'GET', '/permits')).toHaveLength(1);

    // Ngoài phạm vi: 422 kèm bản ghi từ chối; công cụ không được gọi.
    const refused = await server.call({
      method: 'POST',
      url: `${P}/scans`,
      payload: { address: 'http://other.example.vn', tool: 'zap', build: 'b7' },
    });
    const rb = refused.json<{ code: string }>();
    expect(matchesContract('requestScan', refused.statusCode, rb).errors).toBe('');
    expect(rb.code).toMatch(/^ERR-S7-0[1-4]$/);
    expect(calls).toHaveLength(0);

    const done = await call(
      'requestScan',
      'POST',
      '/scans',
      { address: 'http://sit.example.vn:4700', tool: 'zap', build: 'b7' },
      201,
    );
    expect(calls).toHaveLength(1);
    expect(done).toMatchObject({ outcome: 'completed', resolvedAddresses: ['10.0.0.9'] });
    const scans = (await call('listScans', 'GET', '/scans')) as unknown as { outcome: string }[];
    expect(scans.map((s) => s.outcome)).toEqual(['refused', 'completed']);

    const findings = (await call('listFindings', 'GET', '/findings')) as unknown as {
      id: number;
      level: string;
      source: string;
    }[];
    expect(findings).toMatchObject([{ id: 1, level: 'high', source: 'tool' }]);
    await call('changeFindingStatus', 'POST', '/findings/1/status', { to: 'in_progress' }, 201);

    const csv = 'Mô tả,Mức,Vị trí\nLộ phiên bản,Low,/api\nThiếu mức,,/x\n';
    const imported = await call(
      'importPentestReport',
      'POST',
      '/pentest-reports',
      undefined,
      201,
      multipart({ build: 'b7' }, 'pentest.csv', Buffer.from(csv)),
    );
    expect(imported).toMatchObject({
      skippedRows: 1,
      findings: [{ id: 2, source: 'external_report' }],
    });
  });

  it('không giữ vai trò ký của cổng 7 thì 403 ERR-PRJ-05', async () => {
    const t = await start();
    await stripSignRoles(t);
    const r = await server.call({
      method: 'POST',
      url: `${P}/permits`,
      ...multipart(META, 'cho-phep.pdf', Buffer.from('%PDF-1.7\n')),
    });
    expect(r.statusCode, r.body).toBe(403);
    expect(r.json<{ code: string }>().code).toBe('ERR-PRJ-05');
  });
});

describe('điểm cuối go-live giai đoạn 7 (TSK-165, 166)', () => {
  it('REL, checklist, diễn tập, gói bằng chứng; ghi triển khai khi cổng 7 chưa ký thì ERR-S7-08', async () => {
    expect(Object.keys(ROUTES)).toEqual(
      expect.arrayContaining([
        'getChecklist',
        'saveChecklistItem',
        'listRollbackDrills',
        'addRollbackDrill',
        'getEvidencePack',
        'buildEvidencePack',
        'downloadEvidencePack',
        'listReleases',
        'createRelease',
        'recordDeployment',
      ]),
    );
    await start();
    const rel = await call(
      'createRelease',
      'POST',
      '/releases',
      { version: '0.1.0', build: 'b7', frCodes: [] },
      201,
    );
    expect(rel).toMatchObject({ code: 'REL-0.1.0', status: 'planned' });
    expect(await call('listReleases', 'GET', '/releases')).toHaveLength(1);

    const cl = await call('getChecklist', 'GET', '/checklist/REL-0.1.0');
    expect(JSON.stringify(cl)).toContain('ops_docs');
    await call(
      'saveChecklistItem',
      'PUT',
      '/checklist/REL-0.1.0/build',
      { done: true, owner: 'Huy' },
      200,
    );

    await call(
      'addRollbackDrill',
      'POST',
      '/drills',
      {
        build: 'b7',
        environment: 'SIT',
        performedBy: 'Huy',
        date: '2026-11-29',
        actualMinutes: 12,
        passed: true,
      },
      201,
    );
    expect(await call('listRollbackDrills', 'GET', '/drills')).toHaveLength(1);

    const missing = await server.call({ method: 'GET', url: `${P}/evidence/REL-0.1.0` });
    expect(missing.statusCode).toBe(404);
    const pack = await call('buildEvidencePack', 'POST', '/evidence/REL-0.1.0', undefined, 201);
    expect((pack['components'] as unknown[]).length).toBe(9);
    expect(await call('getEvidencePack', 'GET', '/evidence/REL-0.1.0')).toEqual(pack);
    const zip = await server.call({ method: 'GET', url: `${P}/evidence/REL-0.1.0/file` });
    expect(zip.statusCode).toBe(200);
    expect(zip.rawPayload.subarray(0, 2).toString()).toBe('PK');

    const dep = await server.call({
      method: 'POST',
      url: `${P}/releases/REL-0.1.0/deployment`,
      payload: {
        success: true,
        rolledBack: false,
        deployedAt: '2026-11-29T12:00:00Z',
        result: 'ok',
      },
    });
    expect(dep.statusCode, dep.body).toBe(422);
    expect(dep.json<{ code: string }>().code).toBe('ERR-S7-08');
  });
});
