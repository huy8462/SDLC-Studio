/**
 * Sổ lỗi, kiểm thử lại, UAT và biên bản nghiệm thu với máy chủ thử cục bộ (TSK-137; mục 5.5, 5.6 của
 * DDD-06; FR-S6-10 đến FR-S6-16, FR-S6-20; BR-S6-03, BR-S6-06, BR-S6-07, BR-S6-22, BR-S6-25).
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { loadDocumentFiles } from '@sdlc-studio/core/docstore';
import { readFileAt } from '@sdlc-studio/core/git';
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
import { createTempRepo } from '@sdlc-studio/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { acceptancePath, composeAcceptanceReport, sectionFilled } from './acceptance.js';
import { apiScriptPath } from './api-script.js';
import {
  changeDefectStatus,
  closeProblem,
  createDefect,
  isLeak,
  perfPassedAt,
  perfResultsPath,
  listDefects,
  parseUatStep,
  retestScope,
  suggestSeverity,
} from './defects.js';
import type { TestRun } from './exec-model.js';
import { readS6Exec } from './exec-store.js';
import { startTestRun } from './sit.js';
import { readUatScripts, saveUatResult, startUat, listUatResults } from './uat.js';

const BUILD = '3716475a1b2c';

const front = (id: string, type: string, stage: number, title: string) => `---
sdlc: 1
id: ${id}
type: ${type}
stage: ${stage}
title: ${title}
language: vi
version: "0.1"
---
# ${title}
`;

const SRS = `${front('SRS-MAU', 'SRS', 2, 'SRS mẫu')}
## 1. Chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | Ưu tiên | Pha |
|---|---|---|---|
| FR-AB-01 | Hệ thống tạo mục | Bắt buộc | 3 |
| FR-AB-02 | Hệ thống xem mục | Nên có | 3 |
`;

const TESTS = `${front('TEST-MAU', 'TEST', 6, 'Test case mẫu')}
## 1. Test case

<!-- sdlc:table declares=TC -->
| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |
|---|---|---|---|---|---|---|---|---|
| TC-AB-001 | FR-AB-01 | Không | Tên A | Tạo | Mã 201 | API | Tự động | Bắt buộc |
| TC-AB-002 | FR-AB-01 | Không | Mã 2 | Đọc | Mã 200 | API | Tự động | Bắt buộc |
| TC-AB-004 | FR-AB-02 | Không | Không | Xem | Đúng | Thuận | Thủ công | Nên có |
| TC-AB-005 | FR-AB-02 | Không | Không | Xem | Đúng | Thuận | Tự động | Nên có |
`;

const UAT_DOC = `${front('TEST-UAT', 'TEST', 6, 'Kịch bản UAT')}
## 1. UC-16.1 Tạo mục

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Người dùng mở danh sách mục | Thấy danh sách | FR-AB-02 |
| 2 | Người dùng tạo mục tên A | Mục A có trong danh sách | FR-AB-01 |

## 2. UC-16.2 Xem mục

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Người dùng mở mục A | Thấy tên A | FR-AB-02 |
`;

const API_PASS = `tc: TC-AB-001
steps:
  - method: POST
    path: /api/items
    body: {name: A}
    expect: {status: 201}
`;
const API_TWO = `tc: TC-AB-002
steps:
  - method: GET
    path: /api/items/2
    expect: {status: 200}
`;

const ENVS = (address: string) => `environments:
  - name: SIT cục bộ
    kind: sit
    address: ${address}
    isProduction: false
    usesSampleData: true
`;

const PROJECT: Project = {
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
  gates: defaultGates().map((g) => (g.gate < 6 ? { ...g, required: false } : g)),
  agentModels: [],
  params: defaultParams(),
};

const person = (userId: string, roles: Actor['roles'], signRoles: string[] = []): Actor => ({
  userId,
  displayName: userId,
  email: `${userId}@example.invalid`,
  roles,
  signRoles,
});
const writer = person('huy', ['author']);
const lead = person('lan', ['signer'], ['Trưởng nhóm kiểm thử']);
const business = person('minh', ['signer'], ['Đơn vị nghiệp vụ']);
const viewer = person('xem', ['viewer']);

let server: Server;
let base: string;
/** Bản sửa đã vào môi trường: `GET /api/items/2` trả 200. */
let fixed = false;
const cleanup: (() => void)[] = [];

beforeEach(async () => {
  fixed = false;
  server = createServer((req, res) => {
    req.resume();
    req.on('end', () => {
      if (req.url === '/') return res.writeHead(200).end('ok');
      if (req.method === 'POST' && req.url === '/api/items') return res.writeHead(201).end('{}');
      if (req.url === '/api/items/2') return res.writeHead(fixed ? 200 : 500).end('{}');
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

async function fixture() {
  const t = await createTempRepo();
  const root = mkdtempSync(join(tmpdir(), 'sdlc s6 exec '));
  cleanup.push(() => {
    t.dispose();
    rmSync(root, { recursive: true, force: true });
  });
  await t.write({
    'docs/SRS/SRS-MAU.vi.md': SRS,
    'docs/TEST/test-case-mau.vi.md': TESTS,
    'docs/TEST/kich-ban-uat.vi.md': UAT_DOC,
    [ENVIRONMENTS_FILE]: ENVS(base),
    [apiScriptPath('TC-AB-001')]: API_PASS,
    [apiScriptPath('TC-AB-002')]: API_TWO,
  });
  const clock = new FakeClock('2026-12-02T01:00:00Z');
  const ctx = { paths: installPaths(root), clock, commitOptions: {} } as never;
  const opened = {
    ref: { code: 'DEMO' },
    repo: t.repo,
    project: { value: PROJECT },
  } as unknown as OpenedProject;
  const deps = { secrets: new MemorySecretStore(), timeoutMs: 2000 };
  const sit = (build = BUILD, testCases?: string[]) =>
    startTestRun(
      ctx,
      opened,
      writer,
      { build, environment: 'SIT cục bộ', ...(testCases ? { testCases } : {}) },
      deps,
    );
  const def = (input: Record<string, unknown>, actor: Actor = writer) =>
    createDefect(ctx, opened, actor, {
      title: 'Lỗi lấy mục',
      build: BUILD,
      reproSteps: 'Gọi GET /api/items/2',
      source: 'sit',
      ...input,
    });
  const move = (code: string, input: Record<string, unknown>, actor: Actor = writer) =>
    changeDefectStatus(ctx, opened, actor, code, input, deps);
  return { t, ctx, opened, deps, sit, def, move };
}

const code = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? 'ok' : r.error?.code);

describe('sổ lỗi (TSK-137)', () => {
  it('ERR-S6-05 (BR-S6-02): cần mã yêu cầu đang có hoặc ngoài yêu cầu kèm CR; mức gợi ý theo BR-S6-25', async () => {
    const f = await fixture();
    expect(code(await f.def({}))).toBe('ERR-S6-05');
    expect(code(await f.def({ requirement: 'FR-AB-99' }))).toBe('ERR-S6-05');
    expect(code(await f.def({ outOfScope: true, crCode: 'CR-01' }))).toBe('ERR-S6-05');
    expect(code(await f.def({ requirement: 'FR-AB-01' }, viewer))).toBe('ERR-PRJ-05');
    expect(code(await f.def({ requirement: 'FR-AB-01', tc: 'TC-XX-001' }))).toBe('SYS-02');

    // DEF-P4-016: tiêu đề 5 đến 150 ký tự, bước tái hiện 10 đến 5.000 ký tự.
    const sys = async (input: Record<string, unknown>) => {
      const r = await f.def({ requirement: 'FR-AB-01', ...input });
      return r.ok ? 'ok' : `${r.error.code} ${String(r.error.params['field'])}`;
    };
    expect(await sys({ title: 'Lỗi' })).toBe('SYS-02 title');
    expect(await sys({ title: undefined })).toBe('SYS-02 title');
    expect(await sys({ reproSteps: 'Bấm Lưu' })).toBe('SYS-02 reproSteps');
    expect(await sys({ reproSteps: 'a'.repeat(5001) })).toBe('SYS-02 reproSteps');
    const one = await f.def({ tc: 'TC-AB-002', requirement: 'FR-AB-01' });
    expect(one.ok && one.value).toMatchObject({
      code: 'DEF-001',
      title: 'Lỗi lấy mục',
      severity: 'high',
      status: 'new',
      outOfScope: false,
      history: [{ by: 'huy', from: '', to: 'new' }],
    });
    const two = await f.def({ tc: 'TC-AB-004', requirement: 'FR-AB-02' });
    expect(two.ok && two.value).toMatchObject({ code: 'DEF-002', severity: 'medium' });
    const three = await f.def({ requirement: 'FR-AB-02', severity: 'low' });
    expect(three.ok && three.value).toMatchObject({ code: 'DEF-003', severity: 'low' });
    const counters = await readFileAt(f.t.repo, 'HEAD', '.sdlc/counters.yaml');
    expect(counters.ok && counters.value.content).toContain('DEF: 3');

    const high = await listDefects(f.opened, writer, { severity: 'high' });
    expect(high.ok && high.value.map((d) => d.code)).toEqual(['DEF-001']);
    expect(code(await listDefects(f.opened, writer, { status: 'mở' }))).toBe('SYS-02');
    expect(suggestSeverity('must')).toBe('high');
    expect(suggestSeverity(undefined)).toBe('medium');
  });

  it('chuyển theo sơ đồ (ERR-DOC-01); Hoãn cần người ký cổng 6 và lý do (ERR-S6-03)', async () => {
    const f = await fixture();
    await f.def({ tc: 'TC-AB-002', requirement: 'FR-AB-01' });
    await f.def({ tc: 'TC-AB-004', requirement: 'FR-AB-02' });
    expect(code(await f.move('DEF-001', { to: 'closed' }))).toBe('ERR-DOC-01');
    expect(code(await f.move('DEF-001', { to: 'deferred', decisionReason: 'Để đợt sau' }))).toBe(
      'ERR-PRJ-05',
    );
    expect(code(await f.move('DEF-001', { to: 'deferred' }, lead))).toBe('ERR-S6-03');
    const deferred = await f.move(
      'DEF-001',
      { to: 'deferred', decisionReason: 'Chuyển sang đợt sau theo kế hoạch' },
      lead,
    );
    expect(deferred.ok && deferred.value.defect).toMatchObject({
      status: 'deferred',
      decidedBy: 'lan',
      decisionReason: 'Chuyển sang đợt sau theo kế hoạch',
    });
    const reopened = await f.move('DEF-001', { to: 'fixing' });
    expect(reopened.ok && reopened.value.defect.status).toBe('fixing');
    expect(reopened.ok && reopened.value.defect.decidedBy).toBeUndefined();
    expect(code(await f.move('DEF-002', { to: 'not_a_defect', decisionReason: 'ngắn' }))).toBe(
      'ERR-S6-03',
    );
    const nad = await f.move('DEF-002', {
      to: 'not_a_defect',
      decisionReason: 'Đúng như đặc tả SRS-06',
    });
    expect(nad.ok && nad.value.defect).toMatchObject({ status: 'not_a_defect', decidedBy: 'huy' });
    expect(code(await f.move('DEF-009', { to: 'fixing' }))).toBe('SYS-03');
  });

  it('FR-S6-12: kiểm thử lại TC phát hiện lỗi và TC cùng yêu cầu; ví dụ SRS-06: đóng khi TC chưa đạt là ERR-S6-04', async () => {
    const f = await fixture();
    expect(code(await f.sit())).toBe('ok');
    await f.def({ tc: 'TC-AB-002', requirement: 'FR-AB-01' });
    await f.move('DEF-001', { to: 'fixing' });
    expect(code(await f.move('DEF-001', { to: 'awaiting_retest' }))).toBe('SYS-02');

    // Bản sửa chưa vào môi trường: TC vẫn Không đạt, DEF về Đang sửa.
    const again = await f.move('DEF-001', { to: 'awaiting_retest', fixBuild: 'fix-1' });
    expect(again.ok && again.value).toMatchObject({
      retestRun: 2,
      defect: { status: 'fixing', fixBuild: 'fix-1' },
    });
    const exec = await readS6Exec(f.t.repo, 'HEAD');
    const run2 = exec.ok ? exec.value.data.runs.find((r) => r.seq === 2) : undefined;
    expect(run2?.build).toBe('fix-1');
    expect(run2?.results.map((r) => r.tc)).toEqual(['TC-AB-001', 'TC-AB-002']);

    fixed = true;
    const closed = await f.move('DEF-001', { to: 'awaiting_retest', fixBuild: 'fix-2' });
    expect(closed.ok && closed.value).toMatchObject({
      retestRun: 3,
      defect: { status: 'closed', fixBuild: 'fix-2' },
    });
    expect(closed.ok && closed.value.defect.history.map((h) => h.to)).toEqual([
      'new',
      'fixing',
      'awaiting_retest',
      'fixing',
      'awaiting_retest',
      'closed',
    ]);

    // TC-AB-005 chưa có kịch bản: kết quả Chưa chạy, DEF ở Chờ kiểm thử lại; đóng tay bị từ chối.
    await f.def({ tc: 'TC-AB-005', requirement: 'FR-AB-02' });
    await f.move('DEF-002', { to: 'fixing' });
    const waiting = await f.move('DEF-002', { to: 'awaiting_retest', fixBuild: 'fix-2' });
    expect(waiting.ok && waiting.value.defect.status).toBe('awaiting_retest');
    expect(code(await f.move('DEF-002', { to: 'closed' }))).toBe('ERR-S6-04');
  });

  it('phạm vi kiểm thử lại, bước UAT và lỗi lọt (BR-S6-22) là hàm thuần', () => {
    const tcs = [
      { code: 'TC-AB-001', sources: ['FR-AB-01'] },
      { code: 'TC-AB-002', sources: ['FR-AB-01', 'BR-AB-01'] },
      { code: 'TC-AB-004', sources: ['FR-AB-02'] },
    ];
    expect(retestScope({ tc: 'TC-AB-004', requirement: 'FR-AB-01' }, tcs)).toEqual([
      'TC-AB-001',
      'TC-AB-002',
      'TC-AB-004',
    ]);
    expect(parseUatStep('UC-16.1#2')).toEqual({ uc: 'UC-16.1', step: 2 });
    expect(parseUatStep('UC-16.1')).toBeUndefined();
    const runs: TestRun[] = [
      {
        seq: 1,
        build: BUILD,
        environment: 'SIT',
        runBy: 'huy',
        startedAt: '2026-12-02T01:00:00Z',
        results: [
          { tc: 'TC-AB-001', build: BUILD, outcome: 'pass', steps: [], manual: false },
          { tc: 'TC-AB-004', build: BUILD, outcome: 'fail', steps: [], manual: true },
        ],
      },
    ];
    const uat = { source: 'uat' as const, build: BUILD };
    expect(isLeak({ ...uat, requirement: 'FR-AB-01' }, runs, tcs)).toBe(true);
    expect(isLeak({ ...uat, requirement: 'FR-AB-02' }, runs, tcs)).toBe(false);
    expect(isLeak({ ...uat, requirement: 'FR-AB-01', build: 'khac' }, runs, tcs)).toBe(false);
    expect(isLeak({ source: 'sit', build: BUILD, requirement: 'FR-AB-01' }, runs, tcs)).toBe(false);
  });
});

describe('UAT và biên bản nghiệm thu (TSK-137)', () => {
  it('đọc kịch bản UAT theo UC', () => {
    const scripts = readUatScripts(UAT_DOC);
    expect(scripts.map((s) => [s.uc, s.steps.length])).toEqual([
      ['UC-16.1', 2],
      ['UC-16.2', 1],
    ]);
    expect(scripts[0]?.steps[1]).toMatchObject({ step: 2, frs: ['FR-AB-01'] });
  });

  it('tiêu chí chấp nhận 7: còn 1 DEF mức Cao ở Đang sửa thì UAT và biên bản bị từ chối (ERR-S6-02)', async () => {
    const f = await fixture();
    await f.def({ tc: 'TC-AB-002', requirement: 'FR-AB-01' });
    await f.move('DEF-001', { to: 'fixing' });
    const blocked = await startUat(f.ctx, f.opened, business, 'UC-16.1', BUILD);
    expect(code(blocked)).toBe('ERR-S6-02');
    expect(!blocked.ok && blocked.error.params).toMatchObject({ defects: 'DEF-001' });
    expect(code(await composeAcceptanceReport(f.ctx, f.opened, writer, BUILD))).toBe('ERR-S6-02');
    expect(code(await startUat(f.ctx, f.opened, writer, 'UC-16.1', BUILD))).toBe('ERR-PRJ-05');
    fixed = true;
    await f.move('DEF-001', { to: 'awaiting_retest', fixBuild: 'fix-1' });
    const started = await startUat(f.ctx, f.opened, business, 'UC-16.1', BUILD);
    expect(started.ok && started.value).toMatchObject({ uc: 'UC-16.1', build: BUILD, steps: [] });
    expect(code(await startUat(f.ctx, f.opened, business, 'UC-99.1', BUILD))).toBe('SYS-03');
  });

  it('DEF-P4-015: DEF Cao đã Hoãn có quyết định không chặn biên bản, được liệt kê kèm quyết định', async () => {
    const f = await fixture();
    await f.def({ tc: 'TC-AB-002', requirement: 'FR-AB-01' });
    expect(code(await composeAcceptanceReport(f.ctx, f.opened, writer, BUILD))).toBe('ERR-S6-02');
    const moved = await f.move(
      'DEF-001',
      { to: 'deferred', decisionReason: 'Chuyển sang đợt sau theo kế hoạch' },
      lead,
    );
    expect(code(moved)).toBe('ok');
    expect(code(await composeAcceptanceReport(f.ctx, f.opened, writer, BUILD))).toBe('ok');
    const file = await readFileAt(f.t.repo, 'HEAD', acceptancePath('vi'));
    expect(file.ok ? file.value.content : '').toContain('Chuyển sang đợt sau theo kế hoạch (lan)');
  });

  it('FR-S6-14, FR-S6-15: ghi kết quả UAT, DEF từ bước UAT, lỗi lọt và biên bản 5 mục', async () => {
    const f = await fixture();
    expect(code(await f.sit(BUILD, ['TC-AB-001']))).toBe('ok');
    const save = (steps: unknown, build = BUILD) =>
      saveUatResult(f.ctx, f.opened, business, 'UC-16.1', build, steps);
    expect(code(await save([{ step: 1, outcome: 'fail' }]))).toBe('ERR-S6-06');
    expect(code(await save([{ step: 9, outcome: 'pass' }]))).toBe('SYS-02');
    const first = await save([
      { step: 1, outcome: 'pass' },
      { step: 2, outcome: 'fail', message: 'Không thấy mục A' },
    ]);
    expect(first.ok && first.value.steps.map((s) => s.outcome)).toEqual(['pass', 'fail']);
    // DEF-P4-014: người dùng nghiệp vụ (vai trò ký của cổng 6) ghi được DEF nguồn UAT, không ghi được
    // DEF nguồn SIT.
    expect(code(await f.def({ requirement: 'FR-AB-01' }, business))).toBe('ERR-PRJ-05');
    const def = await f.def(
      {
        source: 'uat',
        uatStep: 'UC-16.1#2',
        requirement: 'FR-AB-01',
        severity: 'medium',
      },
      business,
    );
    expect(def.ok && def.value.code).toBe('DEF-001');

    const report = await composeAcceptanceReport(f.ctx, f.opened, writer, BUILD);
    expect(report.ok && report.value).toMatchObject({
      docId: 'TEST-NGHIEM-THU',
      type: 'TEST',
      language: 'vi',
      version: '0.1',
    });
    const file = await readFileAt(f.t.repo, 'HEAD', acceptancePath('vi'));
    const text = file.ok ? file.value.content : '';
    expect(text).toContain('build: 3716475a1b2c');
    expect(text).toContain('template: acceptance@1');
    for (const s of ['## 1. Phạm vi', '## 2. Bản build', '## 3. Kết quả theo UC'])
      expect(text).toContain(s);
    expect(text).toContain('Tỷ lệ đạt SIT trên bản build: 100,0 % (1 trên 1 TC đã chạy).');
    expect(text).toContain('Số lỗi lọt từ SIT sang UAT: 1 (DEF-001).');
    expect(text).toContain('| UC-16.1 | 1. UC-16.1 Tạo mục | 2 | 1 | 1 | 0 | minh |');
    expect(text).toContain('| DEF-001 | medium | new | FR-AB-01 |  |');
    expect(sectionFilled(text.slice(text.indexOf('## 5. Kết luận') + 15))).toBe(false);
    const docs = await loadDocumentFiles({ repo: f.t.repo, commit: 'HEAD' });
    expect(docs.ok && docs.value.find((d) => d.path === acceptancePath('vi'))?.meta).toMatchObject({
      id: 'TEST-NGHIEM-THU',
      build: BUILD,
    });

    // DEF từ UAT không có TC: đóng khi bước UAT đó Đạt trên bản build chứa bản sửa.
    await f.move('DEF-001', { to: 'fixing' });
    const waiting = await f.move('DEF-001', { to: 'awaiting_retest', fixBuild: 'fix-9' });
    expect(waiting.ok && waiting.value).toEqual({
      defect: expect.objectContaining({ status: 'awaiting_retest' }),
    });
    expect(code(await f.move('DEF-001', { to: 'closed' }))).toBe('ERR-S6-04');
    expect(code(await save([{ step: 2, outcome: 'pass' }], 'fix-9'))).toBe('ok');
    const closed = await f.move('DEF-001', { to: 'closed' });
    expect(closed.ok && closed.value.defect.status).toBe('closed');
    const all = await listUatResults(f.ctx, f.opened, viewer, 'fix-9');
    expect(all.ok && all.value.results.map((r) => r.steps)).toEqual([
      [{ step: 2, outcome: 'pass' }],
    ]);
  });
});

describe('DEF từ NFR hiệu năng không đạt (TSK-161, FR-S7-17)', () => {
  it('đóng khi kết quả đo gần nhất của NFR trên bản build sửa đạt', async () => {
    const t = await createTempRepo();
    cleanup.push(() => t.dispose());
    const row = (at: string, passed: boolean) =>
      `  - nfr: NFR-09\n    scenario: docs/RELEASE/perf/NFR-09.js\n    build: b2\n    environment: Hiệu năng\n    sizing: ''\n    metric: http_req_duration.p(95)\n    comparator: lte\n    threshold: '2000'\n    measured: '1800'\n    passed: ${passed}\n    at: ${at}\n`;
    const head = await t.write({
      [perfResultsPath('b2')]:
        `results:\n${row('2026-12-02T10:00:00Z', false)}${row('2026-12-02T11:00:00Z', true)}`,
    });
    expect(await perfPassedAt(t.repo, head, 'b2', 'NFR-09')).toBe(true);
    expect(await perfPassedAt(t.repo, head, 'b2', 'NFR-10')).toBe(false);
    expect(await perfPassedAt(t.repo, head, 'b3', 'NFR-09')).toBe(false);
    const def = { code: 'DEF-009', source: 'performance' as const };
    expect(closeProblem(def, 'b2', [], [], true).ok).toBe(true);
    expect(closeProblem(def, 'b2', [], [], false).ok).toBe(false);
    expect(closeProblem({ code: 'DEF-010' }, 'b2', [], [], true).ok).toBe(false);
  });
});
