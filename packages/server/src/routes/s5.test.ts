/** Điểm cuối giai đoạn 5: cấu hình công cụ kiểm tra (TSK-120; SCR-56), kế hoạch triển khai (TSK-124; SCR-53). */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { gitText } from '@sdlc-studio/core/git';
import { stringifyYaml } from '@sdlc-studio/core/kernel';
import type { TempRepo } from '@sdlc-studio/core/testing';
import { TOOLS_FILE } from '@sdlc-studio/core/tools';
import {
  defaultNodeTools,
  formatPlan,
  formatTask,
  planPath,
  taskPath,
  type Task,
  type WorkPlan,
} from '@sdlc-studio/stage-s5';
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

const P = '/api/v1/projects/SDLC-STUDIO/s5';
type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

async function call(op: string, method: Method, url: string, payload?: object, status = 200) {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  const body: unknown = r.body === '' ? undefined : r.json();
  expect(r.statusCode, `${op}: ${r.body}`).toBe(status);
  expect(matchesContract(op, r.statusCode, body).errors, `${op}: ${r.body}`).toBe('');
  return body as Record<string, unknown>;
}

async function fails(method: Method, url: string, payload?: object) {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  const body = r.json() as { code: string; details?: Record<string, unknown> };
  return { status: r.statusCode, code: body.code, details: body.details };
}

async function start(files: Record<string, string> = { 'README.md': '# Mẫu\n' }) {
  server = await createTestServer({}, ROUTES);
  const t = await setupProject(server, files);
  repos.push(t);
  return t;
}

const NODE = process.execPath;

describe('cấu hình công cụ kiểm tra (TSK-120)', () => {
  it('chưa có tệp: cấu hình mặc định; lưu 8 loại trong một commit; đọc lại', async () => {
    expect(Object.keys(ROUTES)).toEqual(
      expect.arrayContaining(['getToolConfig', 'saveToolConfig', 'testToolConfig']),
    );
    const t = await start();
    const first = await call('getToolConfig', 'GET', `${P}/tools`);
    expect(first).toEqual({
      tools: defaultNodeTools(),
      isDefault: true,
      missingBlocking: ['api_contract', 'migration'],
    });
    const before = await gitText(t.repo.root, ['rev-list', '--count', 'HEAD']);
    const tools = [
      ...defaultNodeTools(),
      {
        checkType: 'api_contract',
        command: ['vitest', 'run', 'packages/server/src/contract.test.ts'],
        cwd: '.',
        timeoutSeconds: 600,
        resultMode: 'exit_code',
      },
      {
        checkType: 'migration',
        command: ['vitest', 'run', 'packages/core/docstore/migrate.test.ts'],
        cwd: '.',
        timeoutSeconds: 600,
        resultMode: 'exit_code',
      },
    ];
    const saved = await call('saveToolConfig', 'PUT', `${P}/tools`, { tools });
    expect(saved['missingBlocking']).toEqual([]);
    const after = await gitText(t.repo.root, ['rev-list', '--count', 'HEAD']);
    expect(after.ok && before.ok && Number(after.value) - Number(before.value)).toBe(1);
    const msg = await gitText(t.repo.root, ['log', '-1', '--format=%B']);
    expect(msg.ok && msg.value).toContain('Sdlc-Action: s5.tools');
    expect(readFileSync(join(t.repo.root, TOOLS_FILE), 'utf8')).toContain('checkType: migration');
    const again = await call('getToolConfig', 'GET', `${P}/tools`);
    expect(again).toEqual({ tools, isDefault: false, missingBlocking: [] });
  });

  it('thiếu loại Chặn vẫn lưu, kèm cảnh báo; cwd thoát repo, lệnh rỗng, bí mật: SYS-02', async () => {
    await start();
    const lint = {
      checkType: 'lint',
      command: ['eslint', '.'],
      cwd: '.',
      timeoutSeconds: 60,
      resultMode: 'exit_code',
    };
    const saved = await call('saveToolConfig', 'PUT', `${P}/tools`, { tools: [lint] });
    expect(saved['missingBlocking']).toEqual([
      'build',
      'unit_test',
      'api_contract',
      'migration',
      'sast',
      'secrets',
      'dependencies',
    ]);
    for (const [bad, field] of [
      [{ ...lint, cwd: '../ngoai' }, 'tools/0/cwd'],
      [{ ...lint, command: [] }, 'tools/0/command'],
      [{ ...lint, command: ['  '] }, 'tools/0/command'],
      [{ ...lint, command: ['eslint', '--token=abcdef'] }, 'tools/0/command'],
      [
        { ...lint, checkType: 'sast', resultMode: 'sarif', reportPath: 'r.sarif' },
        'tools/0/highLevel',
      ],
    ] as const) {
      const r = await fails('PUT', `${P}/tools`, { tools: [bad] });
      expect(r, JSON.stringify(bad)).toMatchObject({ status: 400, code: 'SYS-02' });
      expect(r.details?.['field']).toBe(field);
    }
    const dup = await fails('PUT', `${P}/tools`, { tools: [lint, lint] });
    expect(dup.details?.['field']).toBe('tools/1/checkType');
  });

  it('chạy thử một cấu hình: đạt, không đạt, không chạy được', async () => {
    await start({
      'README.md': '# Mẫu\n',
      'ok.mjs': 'process.exit(0)\n',
      'no.mjs': 'process.exit(3)\n',
    });
    const base = { checkType: 'build', cwd: '.', timeoutSeconds: 60, resultMode: 'exit_code' };
    const pass = await call('testToolConfig', 'POST', `${P}/tools/test`, {
      tool: { ...base, command: [NODE, 'ok.mjs'] },
    });
    expect(pass).toMatchObject({ outcome: 'pass', exitCode: 0, findings: [] });
    const fail = await call('testToolConfig', 'POST', `${P}/tools/test`, {
      tool: { ...base, command: [NODE, 'no.mjs'] },
    });
    expect(fail).toMatchObject({ outcome: 'fail', exitCode: 3 });
    const missing = await call('testToolConfig', 'POST', `${P}/tools/test`, {
      tool: { ...base, command: ['khong-co-lenh-nay-xyz'] },
    });
    expect(missing).toMatchObject({ outcome: 'not_run' });
    const escape = await fails('POST', `${P}/tools/test`, {
      tool: { ...base, command: [NODE, 'ok.mjs'], cwd: '..' },
    });
    expect(escape).toMatchObject({ status: 400, code: 'SYS-02' });
  });
});

// ---------------------------------------------------------------------------------------------
// Kế hoạch triển khai (TSK-124)

const head = (id: string, type: string, stage: number) => `---
sdlc: 1
id: ${id}
type: ${type}
stage: ${stage}
title: ${id}
language: vi
version: "0.1"
---
# ${id}
`;
const SRS = `${head('SRS-MAU', 'SRS', 2)}
## 1. Chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | Ưu tiên | Pha |
|---|---|---|---|
| FR-A-01 | Hệ thống lưu mục | Bắt buộc | 1 |
| FR-A-02 | Hệ thống hiện danh sách mục | Bắt buộc | 1 |
`;
const TSD = `${head('TSD-MAU', 'TSD', 3)}
## 1. Thành phần

<!-- sdlc:table declares=CMP -->
| Mã | Tên | FR |
|---|---|---|
| CMP-01 | Lõi | FR-A-01, FR-A-02 |
`;
const APPROACH = 'Làm từ dữ liệu ra giao diện: thực thể, điểm cuối rồi màn hình, mỗi bước có test.';
const PLAN: WorkPlan = {
  batch: 'P1',
  frCodes: ['FR-A-01', 'FR-A-02'],
  version: 1,
  status: 'draft',
  approach: APPROACH,
  buildOrder: ['backend', 'frontend'],
  milestones: ['M1. Dữ liệu', 'M2. Giao diện'],
  baselineCommit: 'a'.repeat(40),
};
const step = {
  order: 1,
  action: 'Viết mã nguồn của bước',
  files: ['src/a.ts'],
  verify: 'Test đạt',
};
const TSK1: Task = {
  code: 'TSK-001',
  batch: 'P1',
  description: 'Lưu mục',
  layer: 'backend',
  milestone: 'M1. Dữ liệu',
  cmp: 'CMP-01',
  frCodes: ['FR-A-01'],
  designRefs: ['Item', 'getItem'],
  steps: [step],
  doneCriteria: 'Test đạt',
  needsReview: false,
  status: 'new',
  returnCount: 0,
};
const NEW_TASK = {
  batch: 'P1',
  description: 'Danh sách mục',
  layer: 'frontend',
  milestone: 'M2. Giao diện',
  cmp: 'CMP-01',
  frCodes: ['FR-A-02'],
  dependsOn: ['TSK-001'],
  steps: [step],
  doneCriteria: 'Test đạt',
  needsReview: false,
  returnCount: 0,
};

describe('kế hoạch triển khai (TSK-124)', () => {
  it('xem, sửa, tách TSK, duyệt; sau duyệt chỉ sửa qua bản sửa đổi; lọc bảng TSK', async () => {
    expect(Object.keys(ROUTES)).toEqual(
      expect.arrayContaining([
        'listWorkPlans',
        'getWorkPlan',
        'saveWorkPlan',
        'approveWorkPlan',
        'openPlanRevision',
        'cancelPlanRevision',
        'listTasks',
        'saveTasks',
      ]),
    );
    const t = await start({
      'README.md': '# Mẫu\n',
      'docs/SRS/srs-mau.vi.md': SRS,
      'docs/TSD/tsd-mau.vi.md': TSD,
      'docs/DDD/_data/entities.yaml': stringifyYaml({ entities: [{ name: 'Item', fields: [] }] }),
      'docs/DDD/_data/endpoints.yaml': stringifyYaml({
        endpoints: [{ operation: 'getItem', fr: 'FR-A-01', output: 'Item' }],
      }),
      [planPath('P1')]: formatPlan(PLAN),
      [taskPath('TSK-001')]: formatTask(TSK1),
    });
    const plans = (await call('listWorkPlans', 'GET', `${P}/plans`)) as unknown as WorkPlan[];
    expect(plans.map((p) => [p.batch, p.status])).toEqual([['P1', 'draft']]);
    const view = await call('getWorkPlan', 'GET', `${P}/plans/P1`);
    expect(view['coveragePercent']).toBe('100');
    expect(await fails('GET', `${P}/plans/P9`)).toMatchObject({ code: 'SYS-03' });

    const plan = await call('saveWorkPlan', 'PUT', `${P}/plans/P1`, {
      approach: APPROACH,
      buildOrder: ['backend', 'frontend'],
      milestones: PLAN.milestones,
      risks: 'Thiếu dữ liệu mẫu',
    });
    expect(plan['risks']).toBe('Thiếu dữ liệu mẫu');

    // Chưa có TSK cho FR-A-02: duyệt bị từ chối.
    expect(await fails('POST', `${P}/plans/P1/approve`)).toMatchObject({ code: 'ERR-S5-07' });
    const saved = await call('saveTasks', 'PUT', `${P}/tasks`, {
      planId: 'P1',
      tasks: [TSK1, NEW_TASK],
    });
    expect(saved['created']).toEqual(['TSK-002']);
    expect(readFileSync(join(t.repo.root, '.sdlc/counters.yaml'), 'utf8')).toContain('TSK: 2');

    const approved = await call('approveWorkPlan', 'POST', `${P}/plans/P1/approve`, undefined, 201);
    expect(approved['status']).toBe('approved');
    const ready = (await call(
      'listTasks',
      'GET',
      `${P}/tasks?planId=P1&status=ready`,
    )) as unknown as Task[];
    expect(ready.map((x) => x.code)).toEqual(['TSK-001', 'TSK-002']);
    const none = (await call('listTasks', 'GET', `${P}/tasks?status=new`)) as unknown as Task[];
    expect(none).toEqual([]);
    expect(await fails('PUT', `${P}/tasks`, { planId: 'P1', tasks: [TSK1] })).toMatchObject({
      code: 'ERR-S5-10',
    });

    // Bản sửa đổi: lý do quá ngắn bị từ chối; mở, xem, hủy.
    expect(await fails('POST', `${P}/plans/P1/revisions`, { reason: 'ngắn' })).toMatchObject({
      code: 'ERR-S5-10',
    });
    const opened = await call(
      'openPlanRevision',
      'POST',
      `${P}/plans/P1/revisions`,
      { reason: 'Đổi thứ tự xây theo lớp' },
      201,
    );
    expect(opened['status']).toBe('revising');
    const revising = await call('getWorkPlan', 'GET', `${P}/plans/P1`);
    expect(revising['revision']).toMatchObject({ number: 2, reason: 'Đổi thứ tự xây theo lớp' });
    const cancelled = await call('cancelPlanRevision', 'DELETE', `${P}/plans/P1/revisions/current`);
    expect([cancelled['status'], cancelled['version']]).toEqual(['approved', 1]);
  }, 60_000);
});

// ---------------------------------------------------------------------------------------------
// TSK: chi tiết, kiểm tra, nhận, trả lại, truy vết (TSK-131)

describe('điểm cuối TSK (TSK-131)', () => {
  it('xem TSK kèm gói ngữ cảnh, kết quả kiểm tra và review; trạng thái sai bị từ chối', async () => {
    expect(Object.keys(ROUTES)).toEqual(
      expect.arrayContaining([
        'getTask',
        'editContextPack',
        'assignTask',
        'runTaskChecks',
        'acceptTask',
        'returnTask',
        'confirmTaskReview',
        'getCodeTrace',
      ]),
    );
    const sha = 'b'.repeat(40);
    await start({
      'README.md': '# Mẫu\n',
      'docs/SRS/srs-mau.vi.md': SRS,
      'docs/TSD/tsd-mau.vi.md': TSD,
      'docs/DDD/_data/entities.yaml': stringifyYaml({ entities: [{ name: 'Item', fields: [] }] }),
      'docs/DDD/_data/endpoints.yaml': stringifyYaml({
        endpoints: [{ operation: 'getItem', fr: 'FR-A-01', output: 'Item' }],
      }),
      [planPath('P1')]: formatPlan({
        ...PLAN,
        status: 'approved',
        approvedBy: 'Lan',
        approvedAt: '2026-12-01T00:00:00Z',
      }),
      [taskPath('TSK-001')]: formatTask({
        ...TSK1,
        status: 'ready',
        needsReview: true,
        reviewCauses: ['Item đổi'],
      }),
      '.sdlc/stages/S5/checks/TSK-001/1.yaml': stringifyYaml({
        task: 'TSK-001',
        commit: sha,
        checkType: 'build',
        tool: 'npm run build',
        outcome: 'pass',
        findings: [],
      }),
      '.sdlc/stages/S5/reviews/TSK-001.yaml': stringifyYaml({
        task: 'TSK-001',
        commit: sha,
        runId: 'r1',
        flags: [{ check: 'CHK-S5-11', file: 'src/b.ts', content: 'Tệp ngoài phạm vi TSK' }],
      }),
    });
    const view = await call('getTask', 'GET', `${P}/tasks/TSK-001`);
    expect((view['task'] as Task).code).toBe('TSK-001');
    expect((view['context'] as { task: string }).task).toBe('TSK-001');
    expect((view['checks'] as { checkType: string }[]).map((c) => c.checkType)).toEqual(['build']);
    expect(view['review']).toMatchObject({ runId: 'r1', flags: [{ check: 'CHK-S5-11' }] });
    expect(view['changes']).toEqual([]);
    expect(await fails('GET', `${P}/tasks/TSK-404`)).toMatchObject({ status: 404, code: 'SYS-03' });
    const pack = await call('editContextPack', 'PUT', `${P}/tasks/TSK-001/context`, {
      add: [{ docId: 'TSD-MAU', sectionId: '*' }],
    });
    expect((pack['items'] as { docId: string; source: string }[]).at(-1)).toMatchObject({
      docId: 'TSD-MAU',
      source: 'user_add',
    });

    // TSK Sẵn sàng: chưa chạy kiểm tra, nhận, trả lại được.
    expect(await fails('POST', `${P}/tasks/TSK-001/checks`)).toMatchObject({ code: 'SYS-02' });
    expect(await fails('POST', `${P}/tasks/TSK-001/accept`)).toMatchObject({ code: 'ERR-DOC-01' });
    expect(await fails('POST', `${P}/tasks/TSK-001/return`, { reason: 'ngắn' })).toMatchObject({
      code: 'ERR-S5-03',
    });
    expect(
      await fails('POST', `${P}/tasks/TSK-001/return`, { reason: 'Thiếu test cho BR-A-01' }),
    ).toMatchObject({ code: 'ERR-DOC-01' });

    const confirmed = await call(
      'confirmTaskReview',
      'POST',
      `${P}/tasks/TSK-001/confirm-review`,
      undefined,
      201,
    );
    expect(confirmed['needsReview']).toBe(false);

    const trace = await call('getCodeTrace', 'GET', `${P}/trace?phase=1`);
    expect(trace['rows']).toEqual([
      {
        fr: 'FR-A-01',
        tasks: [{ code: 'TSK-001', status: 'ready' }],
        files: [],
        tests: [],
        accepted: false,
        brs: [],
      },
      { fr: 'FR-A-02', tasks: [], files: [], tests: [], accepted: false, brs: [] },
    ]);
    expect(await fails('GET', `${P}/trace?phase=x`)).toMatchObject({ code: 'SYS-02' });
  }, 60_000);
});
