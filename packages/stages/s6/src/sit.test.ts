/**
 * Chạy đợt SIT với máy chủ thử cục bộ (TSK-135; mục 5.3 của DDD-06; BR-S6-04, BR-S6-24).
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { gitText } from '@sdlc-studio/core/git';
import { installPaths, MemorySecretStore } from '@sdlc-studio/core/install';
import { FakeClock } from '@sdlc-studio/core/kernel';
import {
  defaultGates,
  defaultParams,
  ENVIRONMENTS_FILE,
  type Actor,
  type OpenedProject,
  type Project,
} from '@sdlc-studio/core/project';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { apiScriptPath, bodyProblem, valueAt } from './api-script.js';
import { readS6Exec } from './exec-store.js';
import { passRate, tcOutcome } from './outcome.js';
import { getTestRun, listTestRuns, saveManualResult, scriptKind, startTestRun } from './sit.js';

const TEST_PATH = 'docs/TEST/test-case-mau.vi.md';
const BUILD = '3716475a1b2c';
const TOKEN = 'Bearer sit-token-abcdef123456';

const DOC = `---
sdlc: 1
id: TEST-MAU
type: TEST
stage: 6
title: Test case mẫu
language: vi
version: "0.1"
---
# Test case mẫu

## 1. Test case

<!-- sdlc:table declares=TC -->
| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |
|---|---|---|---|---|---|---|---|---|
| TC-AB-001 | FR-AB-01 | Không | Tên A | Tạo | Mã 201 | API | Tự động | Bắt buộc |
| TC-AB-002 | FR-AB-01 | Không | Mã 2 | Đọc | Mã 200 | API | Tự động | Bắt buộc |
| TC-AB-003 | SCR-01 | Không | Không | Mở trang | Thấy tiêu đề | Giao diện | Tự động | Bắt buộc |
| TC-AB-004 | FR-AB-02 | Không | Không | Xem | Đúng | Thuận | Thủ công | Nên có |
| TC-AB-005 | FR-AB-02 | Không | Không | Xem | Đúng | Thuận | Tự động | Nên có |
`;

const API_PASS = `tc: TC-AB-001
steps:
  - method: POST
    path: /api/items
    body: {name: A}
    expect:
      status: 201
      body:
        - {path: $.name, equals: A}
        - {path: '$.tags[0]', contains: mới}
`;
const API_FAIL = `tc: TC-AB-002
steps:
  - method: GET
    path: /api/items/1
    expect: {status: 200}
  - method: GET
    path: /api/items/2
    expect: {status: 200}
  - method: GET
    path: /api/items/3
`;

let server: Server;
let base: string;
let auths: string[];
const cleanup: (() => void)[] = [];

let dropAfterProbe = false;
beforeEach(async () => {
  auths = [];
  dropAfterProbe = false;
  server = createServer((req, res) => {
    let body = '';
    req.on('data', (c: Buffer) => (body += c.toString('utf8')));
    req.on('end', () => {
      auths.push(req.headers.authorization ?? '');
      if (req.url === '/') return res.writeHead(200).end('ok');
      // Môi trường mất kết nối sau lần gọi thử (DEF-P4-019).
      if (dropAfterProbe) return req.socket.destroy();
      if (req.method === 'POST' && req.url === '/api/items') {
        const name = (JSON.parse(body) as { name: string }).name;
        res.writeHead(201, { 'Content-Type': 'application/json' });
        return res.end(
          JSON.stringify({ id: 9, name, tags: ['mới'], auth: req.headers.authorization }),
        );
      }
      if (req.url === '/api/items/1') return res.writeHead(200).end('{}');
      res.writeHead(404).end();
    });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterEach(async () => {
  server.closeAllConnections();
  await new Promise<void>((r) => server.close(() => r()));
  for (const f of cleanup.splice(0)) f();
});

const writer: Actor = {
  userId: 'huy',
  displayName: 'Huy',
  email: 'huy@example.invalid',
  roles: ['author'],
  signRoles: [],
};

const environments = (address: string) => `environments:
  - name: SIT cục bộ
    kind: sit
    address: ${address}
    isProduction: false
    usesSampleData: true
    secretRef: sit-local
  - name: Dev
    kind: dev
    address: ${address}
    isProduction: false
    usesSampleData: true
`;

const projectOf = (gate5Required = false): Project => ({
  schemaVersion: 1,
  code: 'DEMO',
  name: 'Dự án thử',
  riskLevel: 'medium',
  domainPack: 'default',
  domainPackVersion: '0.1',
  sourceLanguage: 'vi',
  mainBranch: 'main',
  currentPhase: 3,
  createdAt: '2026-12-01T00:00:00Z',
  // Cổng 1 đến 5 không bắt buộc: phần thực hiện của giai đoạn 6 mở (BR-COR-25).
  gates: defaultGates().map((g) =>
    g.gate < 5 || (g.gate === 5 && !gate5Required) ? { ...g, required: false } : g,
  ),
  agentModels: [],
  params: defaultParams(),
});

async function fixture(address = base, gate5Required = false) {
  const t: TempRepo = await createTempRepo();
  const root = mkdtempSync(join(tmpdir(), 'sdlc sit '));
  cleanup.push(() => {
    t.dispose();
    rmSync(root, { recursive: true, force: true });
  });
  await t.write({
    [TEST_PATH]: DOC,
    [ENVIRONMENTS_FILE]: environments(address),
    [apiScriptPath('TC-AB-001')]: API_PASS,
    [apiScriptPath('TC-AB-002')]: API_FAIL,
    'docs/TEST/scripts/ui/TC-AB-003.spec.ts': "import { test } from '@playwright/test';\n",
  });
  const ctx = {
    paths: installPaths(root),
    clock: new FakeClock('2026-12-02T01:00:00Z'),
    commitOptions: {},
  } as never;
  const opened = {
    ref: { code: 'DEMO' },
    repo: t.repo,
    project: { value: projectOf(gate5Required) },
  } as unknown as OpenedProject;
  const secrets = new MemorySecretStore();
  await secrets.set('sdlc-studio/environment/sit-local', TOKEN);
  const shot = join(root, 'shot.png');
  writeFileSync(shot, Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  const uiCalls: string[] = [];
  const uiHeaders: (Readonly<Record<string, string>> | undefined)[] = [];
  const deps = {
    secrets,
    timeoutMs: 2000,
    runUi: async (o: {
      spec: string;
      baseUrl: string;
      headers?: Readonly<Record<string, string>>;
    }) => {
      uiCalls.push(`${o.spec} ${o.baseUrl}`);
      uiHeaders.push(o.headers);
      return {
        outcome: 'fail' as const,
        message: 'Không thấy tiêu đề',
        screenshots: [shot],
        durationMs: 5,
      };
    },
  };
  return { t, ctx, opened, deps, uiCalls, uiHeaders };
}

const code = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? 'ok' : r.error?.code);

describe('đợt chạy SIT (TSK-135)', () => {
  it('BR-S6-04: 1 TC API đạt, 1 TC API không đạt có bằng chứng; mọi kết quả ghi bản build', async () => {
    const f = await fixture();
    const progress: string[] = [];
    const r = await startTestRun(
      f.ctx,
      f.opened,
      writer,
      { build: BUILD, environment: 'SIT cục bộ' },
      f.deps,
      (m) => progress.push(m),
    );
    expect(code(r)).toBe('ok');
    if (!r.ok) return;
    const by = Object.fromEntries(r.value.results.map((x) => [x.tc, x]));
    expect(r.value.seq).toBe(1);
    expect(by['TC-AB-001']).toMatchObject({ outcome: 'pass', manual: false });
    expect(by['TC-AB-001']?.steps).toEqual([{ step: 1, outcome: 'pass' }]);
    expect(by['TC-AB-002']).toMatchObject({ outcome: 'fail' });
    // Bước 2 không đạt; bước 3 không chạy.
    expect(by['TC-AB-002']?.steps).toEqual([
      { step: 1, outcome: 'pass' },
      { step: 2, outcome: 'fail', message: 'Mã phản hồi 404, mong đợi 200' },
    ]);
    expect(by['TC-AB-002']?.evidence).toEqual([
      '.sdlc/stages/S6/evidence/SIT-001/TC-AB-002/step-1.json',
      '.sdlc/stages/S6/evidence/SIT-001/TC-AB-002/step-2.json',
    ]);
    expect(by['TC-AB-003']).toMatchObject({
      outcome: 'fail',
      steps: [{ step: 1, outcome: 'fail', message: 'Không thấy tiêu đề' }],
      evidence: ['.sdlc/stages/S6/evidence/SIT-001/TC-AB-003/screenshot-1.png'],
    });
    expect(f.uiCalls).toEqual([`docs/TEST/scripts/ui/TC-AB-003.spec.ts ${base}`]);
    // Kịch bản giao diện nhận thông tin xác thực của môi trường (L14 của test Windows Pha 3).
    expect(f.uiHeaders).toEqual([{ authorization: TOKEN }]);
    expect(by['TC-AB-004']).toMatchObject({ outcome: 'not_run', manual: true });
    expect(by['TC-AB-005']).toMatchObject({ outcome: 'not_run', manual: false });
    expect(r.value.results.every((x) => x.build === BUILD)).toBe(true);
    expect(progress).toHaveLength(5);

    // Thông tin xác thực đi tới hệ thống, không vào bằng chứng (NFR-13).
    expect(auths.filter((a) => a === TOKEN).length).toBeGreaterThan(0);
    const log = await gitText(f.t.repo.root, ['show', '--format=%s%n%b', 'HEAD']);
    expect(log.ok && log.value).toContain('Sdlc-Action: s6.sit.run');
    expect(log.ok && log.value).not.toContain('sit-token');
    const read = await readS6Exec(f.t.repo, 'HEAD');
    expect(read.ok && read.value.data.runs).toEqual([r.value]);
  });

  it('BR-S6-24: tỷ lệ đạt và TC không ổn định qua hai đợt trên cùng bản build', async () => {
    const f = await fixture();
    const first = await startTestRun(
      f.ctx,
      f.opened,
      writer,
      {
        build: BUILD,
        environment: 'SIT cục bộ',
        testCases: ['TC-AB-001', 'TC-AB-002'],
      },
      f.deps,
    );
    expect(first.ok && first.value.results.map((x) => x.tc)).toEqual(['TC-AB-001', 'TC-AB-002']);
    await f.t.write({
      [apiScriptPath('TC-AB-002')]:
        'tc: TC-AB-002\nsteps:\n  - {method: GET, path: /api/items/1, expect: {status: 200}}\n',
    });
    const second = await startTestRun(
      f.ctx,
      f.opened,
      writer,
      {
        build: BUILD,
        environment: 'SIT cục bộ',
        testCases: ['TC-AB-002'],
      },
      f.deps,
    );
    expect(second.ok && second.value.seq).toBe(2);
    const runs = await listTestRuns(f.opened, writer);
    expect(runs.ok && runs.value.map((x) => x.seq)).toEqual([2, 1]);
    if (!runs.ok) return;
    expect(tcOutcome(runs.value, 'TC-AB-002', BUILD)).toBe('flaky');
    expect(passRate(runs.value, BUILD)).toMatchObject({ pass: 1, flaky: 1, rate: 50 });
  });

  it('ERR-S6-01: thiếu bản build, môi trường lạ hoặc không phải SIT; ERR-S6-07: không kết nối được', async () => {
    const f = await fixture();
    const run = (input: Record<string, unknown>) =>
      startTestRun(f.ctx, f.opened, writer, input, f.deps);
    expect(code(await run({ environment: 'SIT cục bộ' }))).toBe('ERR-S6-01');
    expect(code(await run({ build: 'có dấu cách', environment: 'SIT cục bộ' }))).toBe('ERR-S6-01');
    expect(code(await run({ build: BUILD, environment: 'Không có' }))).toBe('ERR-S6-01');
    expect(code(await run({ build: BUILD, environment: 'Dev' }))).toBe('ERR-S6-01');
    expect(
      code(await run({ build: BUILD, environment: 'SIT cục bộ', testCases: ['TC-XX-001'] })),
    ).toBe('SYS-02');
    const down = await fixture('http://127.0.0.1:1');
    expect(
      code(
        await startTestRun(
          down.ctx,
          down.opened,
          writer,
          { build: BUILD, environment: 'SIT cục bộ' },
          down.deps,
        ),
      ),
    ).toBe('ERR-S6-07');
    const viewer = { ...writer, roles: ['viewer' as const] };
    expect(
      code(
        await startTestRun(f.ctx, f.opened, viewer, { build: BUILD, environment: 'SIT cục bộ' }),
      ),
    ).toBe('ERR-PRJ-05');
    // BR-COR-25: cổng 5 bắt buộc mà chưa ký thì phần thực hiện chưa mở.
    const closed = await fixture(base, true);
    expect(
      code(
        await startTestRun(
          closed.ctx,
          closed.opened,
          writer,
          { build: BUILD, environment: 'SIT cục bộ' },
          closed.deps,
        ),
      ),
    ).toBe('ERR-GAT-01');
  });

  it('DEF-P4-020: tệp dữ liệu kiểm thử sửa tay có dữ liệu thật thì đợt chạy bị từ chối', async () => {
    const f = await fixture();
    const run = () =>
      startTestRun(f.ctx, f.opened, writer, { build: BUILD, environment: 'SIT cục bộ' }, f.deps);
    await f.t.write({
      'docs/TEST/_data/test-data/khach-hang.yaml': 'sample: true\nkhach:\n  - ten: Mẫu A\n',
    });
    expect(code(await run())).toBe('ok');
    await f.t.write({
      'docs/TEST/_data/test-data/khach-hang.yaml': 'khach:\n  - ten: Mẫu A\n',
    });
    const r = await run();
    expect(!r.ok && [r.error.code, r.error.params['field']]).toEqual(['SYS-02', 'testData']);
    expect(!r.ok && String(r.error.params['reason'])).toContain('sample: true');
  });

  it('DEF-P4-019: môi trường mất kết nối giữa đợt: đợt dừng, giữ kết quả, ghi ERR-S6-07', async () => {
    const f = await fixture();
    dropAfterProbe = true;
    const r = await startTestRun(
      f.ctx,
      f.opened,
      writer,
      { build: BUILD, environment: 'SIT cục bộ' },
      f.deps,
    );
    expect(code(r)).toBe('ok');
    expect(r.ok && r.value.stoppedBy).toBe('ERR-S6-07');
    expect(r.ok && r.value.results.map((x) => x.tc)).toEqual(['TC-AB-001']);
    const read = await readS6Exec(f.t.repo, 'HEAD');
    expect(read.ok && read.value.data.runs[0]?.stoppedBy).toBe('ERR-S6-07');
  });

  it('FR-S6-09: nhập kết quả thủ công từng bước; bước Không đạt cần nhận xét (ERR-S6-06)', async () => {
    const f = await fixture();
    const r = await startTestRun(
      f.ctx,
      f.opened,
      writer,
      {
        build: BUILD,
        environment: 'SIT cục bộ',
        testCases: ['TC-AB-004'],
      },
      f.deps,
    );
    expect(r.ok).toBe(true);
    const bad = await saveManualResult(f.ctx, f.opened, writer, 1, 'TC-AB-004', [
      { step: 1, outcome: 'fail' },
    ]);
    expect(code(bad)).toBe('ERR-S6-06');
    const saved = await saveManualResult(f.ctx, f.opened, writer, 1, 'TC-AB-004', [
      { step: 1, outcome: 'pass' },
      { step: 2, outcome: 'fail', message: 'Số dư hiện sai' },
    ]);
    expect(saved.ok && saved.value).toMatchObject({ outcome: 'fail', manual: true, build: BUILD });
    const run = await getTestRun(f.opened, writer, 1);
    expect(run.ok && run.value.results[0]?.outcome).toBe('fail');
    expect(code(await getTestRun(f.opened, writer, 9))).toBe('SYS-03');
    expect(
      code(
        await saveManualResult(f.ctx, f.opened, writer, 1, 'TC-AB-001', [
          { step: 1, outcome: 'pass' },
        ]),
      ),
    ).toBe('SYS-03');
  });
});

describe('kịch bản API và cách chạy TC', () => {
  it('đường dẫn JSON và phép so trên thân phản hồi', () => {
    const body = { a: { b: [{ c: 1 }, { c: 'xin chào' }] }, 'k.x': 2 };
    expect(valueAt(body, '$.a.b[1].c')).toBe('xin chào');
    expect(valueAt(body, '$["k.x"]')).toBe(2);
    expect(bodyProblem(body, { path: '$.a.b[0].c', equals: 1 })).toBeUndefined();
    expect(bodyProblem(body, { path: '$.a.b[0].c', equals: 2 })).toBe(
      '$.a.b[0].c: mong đợi 2, nhận 1',
    );
    expect(bodyProblem(body, { path: '$.a.b[1].c', contains: 'chào' })).toBeUndefined();
    expect(bodyProblem(body, { path: '$.a.z', exists: false })).toBeUndefined();
    expect(bodyProblem(body, { path: '$.a.z', exists: true })).toBe(
      '$.a.z: phải có, nhận (không có)',
    );
  });

  it('chọn kịch bản theo loại TC và tệp có trong repo', () => {
    const files = new Set([apiScriptPath('TC-A-001'), 'docs/TEST/scripts/ui/TC-A-002.spec.ts']);
    expect(scriptKind({ code: 'TC-A-001', kind: 'positive', run: 'auto' }, files)).toBe('api');
    expect(scriptKind({ code: 'TC-A-002', kind: 'boundary', run: 'auto' }, files)).toBe('ui');
    expect(scriptKind({ code: 'TC-A-002', kind: 'api', run: 'auto' }, files)).toBe('none');
    expect(scriptKind({ code: 'TC-A-001', kind: 'api', run: 'manual' }, files)).toBe('manual');
  });
});
