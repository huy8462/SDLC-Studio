/**
 * Điểm cuối giai đoạn 6, phần SIT và UAT (TSK-138): 11 điểm cuối theo hợp đồng openapi.yaml, quyền
 * theo mục 5.7 của DDD-06 (Hoãn cần vai trò ký Trưởng nhóm kiểm thử, ghi UAT cần vai trò ký Người
 * dùng nghiệp vụ), phần SIT, UAT chỉ mở khi cổng 5 Đã ký hoặc không bắt buộc.
 */
import { readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';

import { gitText } from '@sdlc-studio/core/git';
import { parseYamlValue, stringifyYaml } from '@sdlc-studio/core/kernel';
import { ENVIRONMENTS_FILE } from '@sdlc-studio/core/project';
import type { TempRepo } from '@sdlc-studio/core/testing';
import { apiScriptPath } from '@sdlc-studio/stage-s6';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  createTestServer,
  matchesContract,
  setupProject,
  type TestServer,
} from '../__fixtures__/server.js';
import { ROUTES } from './index.js';

let server: TestServer;
let sut: Server;
let base: string;
let fixed = false;
const repos: TempRepo[] = [];

beforeEach(async () => {
  fixed = false;
  sut = createServer((req, res) => {
    req.resume();
    req.on('end', () => {
      if (req.url === '/') return res.writeHead(200).end('ok');
      if (req.url === '/api/items/2') return res.writeHead(fixed ? 200 : 500).end('{}');
      res.writeHead(404).end();
    });
  });
  await new Promise<void>((r) => sut.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(sut.address() as AddressInfo).port}`;
});
afterEach(async () => {
  await server.dispose();
  for (const r of repos.splice(0)) r.dispose();
  sut.closeAllConnections();
  await new Promise<void>((r) => sut.close(() => r()));
});

const head = (id: string, type: string, stage: number, title: string) => `---
sdlc: 1
id: ${id}
type: ${type}
stage: ${stage}
title: ${title}
language: vi
version: "0.1"
---
# ${title}

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 01/12/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |
`;

const FILES = (address: string) => ({
  'docs/SRS/srs-mau.vi.md': `${head('SRS-MAU', 'SRS', 2, 'SRS mẫu')}
## 1. Chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | Ưu tiên | Pha |
|---|---|---|---|
| FR-AB-01 | Hệ thống đọc mục | Bắt buộc | 1 |
`,
  'docs/TEST/test-case-mau.vi.md': `${head('TEST-MAU', 'TEST', 6, 'Test case mẫu')}
## 1. Test case

<!-- sdlc:table declares=TC -->
| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |
|---|---|---|---|---|---|---|---|---|
| TC-AB-001 | FR-AB-01 | Không | Mã 2 | Đọc | Mã 200 | API | Tự động | Bắt buộc |
| TC-AB-002 | FR-AB-01 | Không | Mã 2 | Xem | Thấy mục | Thuận | Thủ công | Nên có |
`,
  'docs/TEST/kich-ban-uat.vi.md': `${head('TEST-UAT', 'TEST', 6, 'Kịch bản UAT')}
## 1. UC-16.1 Đọc mục

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Người dùng mở mục 2 | Thấy mục 2 | FR-AB-01 |
`,
  [apiScriptPath('TC-AB-001')]: `tc: TC-AB-001
steps:
  - method: GET
    path: /api/items/2
    expect: {status: 200}
`,
  [ENVIRONMENTS_FILE]: `environments:
  - name: SIT
    kind: sit
    address: ${address}
    isProduction: false
    usesSampleData: true
`,
});

const P = '/api/v1/projects/SDLC-STUDIO/s6';
type Method = 'GET' | 'POST' | 'PUT';

async function call(op: string, method: Method, url: string, payload?: object, status = 200) {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  const body: unknown = r.body === '' ? undefined : r.json();
  expect(r.statusCode, `${op}: ${r.body}`).toBe(status);
  expect(matchesContract(op, r.statusCode, body).errors, `${op}: ${r.body}`).toBe('');
  return body as Record<string, unknown> & Record<string, unknown>[];
}

async function fails(method: Method, url: string, payload?: object) {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  const body = r.json() as { code: string; details?: Record<string, unknown> };
  return { status: r.statusCode, code: body.code, details: body.details };
}

/** Sửa một tệp YAML của `.sdlc/project` trong repo dự án. */
async function editYaml<T>(t: TempRepo, path: string, change: (v: T) => void) {
  const v = parseYamlValue(readFileSync(join(t.repo.root, path), 'utf8'), path);
  if (!v.ok) throw new Error(v.error.code);
  change(v.value as T);
  await t.write({ [path]: stringifyYaml(v.value) });
}

type Gates = { gates: { gate: number; required: boolean }[] };
type Roles = { roles: { signRoles?: string[] }[] };

async function start(): Promise<TempRepo> {
  server = await createTestServer({}, ROUTES);
  const t = await setupProject(server, FILES(base));
  repos.push(t);
  return t;
}

/** Cổng 1 đến 5 không bắt buộc: phần SIT, UAT mở (BR-COR-25). */
const openExecution = (t: TempRepo) =>
  editYaml<Gates>(t, '.sdlc/project/project.yaml', (p) => {
    for (const g of p.gates) if (g.gate < 6) g.required = false;
  });

const BUILD = 'b-1';

describe('điểm cuối giai đoạn 6, phần SIT và UAT (TSK-138)', () => {
  it('đợt SIT, kết quả thủ công, sổ lỗi, kiểm thử lại, UAT và biên bản theo hợp đồng', async () => {
    expect(Object.keys(ROUTES)).toEqual(
      expect.arrayContaining([
        'listTestRuns',
        'startTestRun',
        'getTestRun',
        'saveManualResult',
        'listDefects',
        'createDefect',
        'changeDefectStatus',
        'listUatResults',
        'startUat',
        'saveUatResult',
        'composeAcceptanceReport',
      ]),
    );
    const t = await start();
    // Cổng 5 bắt buộc, chưa ký: phần SIT chưa mở.
    expect(await fails('POST', `${P}/runs`, { build: BUILD, environment: 'SIT' })).toMatchObject({
      code: 'ERR-GAT-01',
    });
    await openExecution(t);

    expect(await fails('POST', `${P}/runs`, { build: BUILD, environment: 'Khác' })).toMatchObject({
      status: 422,
      code: 'ERR-S6-01',
    });
    const run = await call(
      'startTestRun',
      'POST',
      `${P}/runs`,
      { build: BUILD, environment: 'SIT' },
      201,
    );
    expect(run).toMatchObject({ seq: 1, build: BUILD });
    expect((run['results'] as { tc: string; outcome: string }[]).map((r) => r.outcome)).toEqual([
      'fail',
      'not_run',
    ]);
    expect(await call('listTestRuns', 'GET', `${P}/runs`)).toHaveLength(1);
    expect(await call('getTestRun', 'GET', `${P}/runs/SIT-001`)).toEqual(run);
    expect(await fails('GET', `${P}/runs/SIT-x`)).toMatchObject({ status: 400 });
    expect(
      await fails('PUT', `${P}/runs/1/results/TC-AB-002`, {
        steps: [{ step: 1, outcome: 'fail' }],
      }),
    ).toMatchObject({ status: 422, code: 'ERR-S6-06' });
    const manual = await call('saveManualResult', 'PUT', `${P}/runs/1/results/TC-AB-002`, {
      steps: [{ step: 1, outcome: 'pass' }],
    });
    expect(manual).toMatchObject({ tc: 'TC-AB-002', outcome: 'pass', manual: true });

    // Sổ lỗi: thiếu mã yêu cầu là ERR-S6-05; mức gợi ý khi không chọn.
    const bad = {
      title: 'Lỗi lấy mục',
      build: BUILD,
      reproSteps: 'Gọi GET /api/items/2',
      source: 'sit',
    };
    expect(await fails('POST', `${P}/defects`, bad)).toMatchObject({
      status: 422,
      code: 'ERR-S6-05',
    });
    const def = await call(
      'createDefect',
      'POST',
      `${P}/defects`,
      { ...bad, tc: 'TC-AB-001', requirement: 'FR-AB-01' },
      201,
    );
    expect(def).toMatchObject({ code: 'DEF-001', severity: 'high', status: 'new' });
    expect(await call('listDefects', 'GET', `${P}/defects?severity=high`)).toHaveLength(1);
    expect(await call('listDefects', 'GET', `${P}/defects?status=closed`)).toHaveLength(0);

    // UAT bị chặn khi còn DEF Cao chưa đóng (BR-S6-03).
    expect(await fails('POST', `${P}/uat/UC-16.1/start`, { build: BUILD })).toMatchObject({
      status: 422,
      code: 'ERR-S6-02',
      details: { defects: 'DEF-001' },
    });
    const STATUS = `${P}/defects/DEF-001/status`;
    expect(await fails('POST', STATUS, { to: 'closed' })).toMatchObject({ code: 'ERR-DOC-01' });
    await call('changeDefectStatus', 'POST', STATUS, { to: 'fixing' }, 201);
    fixed = true;
    const closed = await call(
      'changeDefectStatus',
      'POST',
      STATUS,
      { to: 'awaiting_retest', fixBuild: 'b-2' },
      201,
    );
    expect(closed).toMatchObject({ status: 'closed', fixBuild: 'b-2' });
    expect(await call('listTestRuns', 'GET', `${P}/runs`)).toHaveLength(2);

    // UAT trên bản build sửa.
    const started = await call('startUat', 'POST', `${P}/uat/UC-16.1/start`, { build: 'b-2' }, 201);
    expect(started).toMatchObject({ uc: 'UC-16.1', build: 'b-2', steps: [] });
    const saved = await call('saveUatResult', 'PUT', `${P}/uat/UC-16.1`, {
      build: 'b-2',
      steps: [{ step: 1, outcome: 'pass' }],
    });
    expect(saved).toMatchObject({ steps: [{ step: 1, outcome: 'pass' }] });
    const overview = await call('listUatResults', 'GET', `${P}/uat?build=b-2`);
    expect(overview['scripts']).toMatchObject([{ uc: 'UC-16.1' }]);
    expect(overview['results']).toHaveLength(1);

    const doc = await call(
      'composeAcceptanceReport',
      'POST',
      `${P}/acceptance`,
      { build: 'b-2' },
      201,
    );
    expect(doc).toMatchObject({ docId: 'TEST-NGHIEM-THU', type: 'TEST', stage: 6 });
    expect(
      readFileSync(join(t.repo.root, 'docs/TEST/bien-ban-nghiem-thu.vi.md'), 'utf8'),
    ).toContain('build: b-2');
  });

  it('quyền: Hoãn cần Trưởng nhóm kiểm thử, ghi UAT cần Người dùng nghiệp vụ; thao tác lâu chạy nền', async () => {
    const t = await start();
    await openExecution(t);
    await call(
      'createDefect',
      'POST',
      `${P}/defects`,
      {
        title: 'Lỗi trình bày',
        build: BUILD,
        reproSteps: 'Lỗi trình bày',
        source: 'sit',
        requirement: 'FR-AB-01',
        severity: 'low',
      },
      201,
    );
    await editYaml<Roles>(t, '.sdlc/project/users.yaml', (u) => {
      for (const r of u.roles)
        r.signRoles = (r.signRoles ?? []).filter(
          (x) => x !== 'Trưởng nhóm kiểm thử' && x !== 'Đơn vị nghiệp vụ',
        );
    });
    const reason = 'Chuyển sang đợt sau theo kế hoạch';
    expect(
      await fails('POST', `${P}/defects/DEF-001/status`, {
        to: 'deferred',
        decisionReason: reason,
      }),
    ).toMatchObject({ status: 403, code: 'ERR-PRJ-05' });
    expect(
      await fails('PUT', `${P}/uat/UC-16.1`, {
        build: BUILD,
        steps: [{ step: 1, outcome: 'pass' }],
      }),
    ).toMatchObject({ status: 403, code: 'ERR-PRJ-05' });
    await editYaml<Roles>(t, '.sdlc/project/users.yaml', (u) => {
      for (const r of u.roles)
        r.signRoles = [...(r.signRoles ?? []), 'Trưởng nhóm kiểm thử', 'Đơn vị nghiệp vụ'];
    });
    const deferred = await call(
      'changeDefectStatus',
      'POST',
      `${P}/defects/DEF-001/status`,
      { to: 'deferred', decisionReason: reason },
      201,
    );
    expect(deferred).toMatchObject({ status: 'deferred', decisionReason: reason });

    // `Prefer: respond-async`: đợt SIT là việc nền, trả 202 kèm runId.
    const r = await server.call({
      method: 'POST',
      url: `${P}/runs`,
      payload: { build: BUILD, environment: 'SIT' },
      headers: { prefer: 'respond-async' },
    });
    expect(r.statusCode).toBe(202);
    expect(r.json()).toMatchObject({ runId: expect.any(String) });
  });

  it('tệp bằng chứng: tải lên theo mã băm, gắn vào kết quả thủ công, DEF, UAT; tải về (TSK-146)', async () => {
    const t = await start();
    await openExecution(t);
    const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
    const upload = (name: string, data: Buffer) => {
      const boundary = '----sdlc-test-boundary';
      const payload = Buffer.concat([
        Buffer.from(
          `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${name}"\r\n` +
            'Content-Type: application/octet-stream\r\n\r\n',
        ),
        data,
        Buffer.from(`\r\n--${boundary}--\r\n`),
      ]);
      return server.call({
        method: 'POST',
        url: `${P}/evidence`,
        payload,
        headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
      });
    };
    const up = await upload('../../x.png', PNG);
    expect(up.statusCode, up.body).toBe(201);
    expect(matchesContract('uploadEvidence', 201, up.json()).errors).toBe('');
    const { path, sha256 } = up.json() as { path: string; sha256: string };
    expect(path).toBe(`.sdlc/stages/S6/evidence/files/${sha256}.png`);
    expect(readFileSync(join(t.repo.root, path))).toEqual(PNG);
    // Cùng nội dung tải lần hai: không thêm commit.
    const log = async () => {
      const r = await gitText(t.repo.root, ['rev-list', '--count', 'HEAD']);
      return r.ok ? r.value.trim() : r.error.code;
    };
    const before = await log();
    expect((await upload('khac.png', PNG)).json()).toEqual({ path, sha256 });
    expect(await log()).toBe(before);
    // Sai loại, sai chữ ký, quá cỡ: SYS-02.
    const code = async (name: string, data: Buffer) => {
      const r = await upload(name, data);
      return [r.statusCode, (r.json() as { details?: { reason?: string } }).details?.reason];
    };
    expect(await code('a.exe', PNG)).toEqual([400, 'type']);
    expect(await code('a.pdf', PNG)).toEqual([400, 'signature']);
    expect(await code('a.png', Buffer.concat([PNG, Buffer.alloc(10 * 1024 * 1024)]))).toEqual([
      400,
      'size',
    ]);

    // Gắn vào kết quả thủ công; đường dẫn không có trong repo: SYS-02.
    await call('startTestRun', 'POST', `${P}/runs`, { build: BUILD, environment: 'SIT' }, 201);
    expect(
      await fails('PUT', `${P}/runs/1/results/TC-AB-002`, {
        steps: [{ step: 1, outcome: 'pass' }],
        evidence: ['.sdlc/stages/S6/evidence/files/khong-co.png'],
      }),
    ).toMatchObject({ status: 400, code: 'SYS-02' });
    const manual = await call('saveManualResult', 'PUT', `${P}/runs/1/results/TC-AB-002`, {
      steps: [{ step: 1, outcome: 'pass' }],
      evidence: [path],
    });
    expect(manual['evidence']).toEqual([path]);
    const def = await call(
      'createDefect',
      'POST',
      `${P}/defects`,
      {
        title: 'Lỗi lấy mục',
        build: BUILD,
        requirement: 'FR-AB-01',
        reproSteps: 'Gọi GET /api/items/2',
        source: 'sit',
        severity: 'low',
        evidence: [path],
      },
      201,
    );
    expect(def['evidence']).toEqual([path]);

    // Tải về: đúng nội dung và kiểu; `..` bị từ chối; không có: SYS-03.
    const rel = encodeURIComponent(path.replace('.sdlc/stages/S6/evidence/', ''));
    const got = await server.call({ method: 'GET', url: `${P}/evidence/${rel}` });
    expect(got.statusCode).toBe(200);
    expect(got.headers['content-type']).toContain('image/png');
    expect(got.rawPayload).toEqual(PNG);
    expect(
      (await server.call({ method: 'GET', url: `${P}/evidence/${encodeURIComponent('../x')}` }))
        .statusCode,
    ).toBe(400);
    expect(
      (await server.call({ method: 'GET', url: `${P}/evidence/files%2Fkhong-co.png` })).statusCode,
    ).toBe(404);
  });
});
