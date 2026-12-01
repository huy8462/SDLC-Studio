/**
 * Điểm cuối giai đoạn 4 (TSK-102): 12 điểm cuối theo hợp đồng openapi.yaml và tệp ảnh chụp. Chụp ảnh
 * chạy Chromium thật trên prototype nhỏ (mục 5.3 của DDD-04).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { RunManager, type AgentRun } from '@sdlc-studio/core/agent';
import { fakeSpawn } from '@sdlc-studio/core/claude';
import { gitText } from '@sdlc-studio/core/git';
import { updateInstallConfig } from '@sdlc-studio/core/install';
import { ok, parseYamlValue, stringifyYaml } from '@sdlc-studio/core/kernel';
import type { TempRepo } from '@sdlc-studio/core/testing';
import {
  designArchive,
  generateTokensCss,
  tokensHash,
  type DesignTokensFile,
} from '@sdlc-studio/stage-s4';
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

const SRS = `${head('SRS-MAU', 'SRS', 2, 'SRS mẫu')}
## 1. Chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-AB-01 | Hệ thống lưu hồ sơ | BRQ-01 | Bắt buộc | 0 |

## 2. Màn hình

<!-- sdlc:table declares=SCR -->
| Mã | Tên | Mục đích và nội dung chính | FR | Quyền |
|---|---|---|---|---|
| SCR-01 | Hồ sơ | Nhập hồ sơ | FR-AB-01 | Mọi quyền |
| SCR-02 | Báo cáo | Xem báo cáo | FR-AB-01 | Mọi quyền |

SCR-01 Hồ sơ:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Họ tên | Văn bản | M | (trống) | 1 đến 100 ký tự |
`;

const TOKENS: DesignTokensFile = {
  color: { $type: 'color', primary: { $value: '#13699b' }, surface: { $value: '#ffffff' } },
  typography: { 'font-size': { md: { $value: '1rem' } } },
  spacing: { md: { $value: '1rem' } },
  components: ['Nút'],
};
const TOKENS_JSON = JSON.stringify(TOKENS, null, 2) + '\n';

const page = (state: string, extra = '') => `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<title>SCR-01 (${state})</title>
<link rel="stylesheet" href="../assets/tokens.css">
<link rel="stylesheet" href="../assets/proto.css">
</head>
<body>
<main data-scr="SCR-01" data-state="${state}">
<h1>Hồ sơ</h1>
<p data-field="Họ tên">Họ tên</p>
${extra}</main>
</body>
</html>
`;

const STATES = ['default', 'error'];

const FILES: Record<string, string> = {
  'docs/SRS/srs-mau.vi.md': SRS,
  'docs/UIUX/tokens.json': TOKENS_JSON,
  'docs/UIUX/flows.yaml':
    'flows:\n  - uc: UC-1.1\n    name: "Lập hồ sơ"\n    nodes: [SCR-01]\n    edges: []\n',
  'docs/UIUX/screens.yaml': `screens:\n${STATES.map(
    (s) =>
      `  - {scr: SCR-01, state: ${s}, file: prototype/SCR-01/${s}.html, fields: ["Họ tên"], noDataLoad: false}`,
  ).join('\n')}\n`,
  'docs/UIUX/prototype/index.html':
    '<!doctype html>\n<html lang="vi"><head><meta charset="utf-8"><title>Mục lục</title></head><body><main><a href="SCR-01/default.html">SCR-01</a></main></body></html>\n',
  'docs/UIUX/prototype/assets/tokens.css': generateTokensCss(TOKENS),
  'docs/UIUX/prototype/assets/proto.css':
    'body { color: var(--color-primary); background: var(--color-surface); margin: 0; }\n',
  ...Object.fromEntries(STATES.map((s) => [`docs/UIUX/prototype/SCR-01/${s}.html`, page(s)])),
};

const P = '/api/v1/projects/SDLC-STUDIO/s4';
const MODEL = 'claude-opus-5-5';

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

function multipart(fileName: string, data: Uint8Array) {
  const boundary = '----sdlc-s4-boundary';
  const payload = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${fileName}"\r\n` +
        'Content-Type: application/zip\r\n\r\n',
    ),
    Buffer.from(data),
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);
  return { payload, headers: { 'content-type': `multipart/form-data; boundary=${boundary}` } };
}

async function start(manager?: RunManager): Promise<TempRepo> {
  server = await createTestServer(
    manager
      ? {
          agents: { manager },
          claude: {
            env: {},
            sleep: () => Promise.resolve(),
            spawn: fakeSpawn(() => ({
              lines: [
                JSON.stringify({
                  type: 'result',
                  subtype: 'success',
                  is_error: false,
                  terminal_reason: 'completed',
                  usage: { input_tokens: 1, output_tokens: 1 },
                }),
              ],
            })),
          },
        }
      : {},
    ROUTES,
  );
  const t = await setupProject(server, FILES);
  repos.push(t);
  return t;
}

const OPS = [
  'getDesignTokens',
  'approveDesignTokens',
  'listScreenFlows',
  'listScreenDesigns',
  'reviseScreen',
  'captureScreens',
  'listScreenshots',
  'listA11yViolations',
  'listDesignComments',
  'addDesignComment',
  'resolveDesignComment',
  'importDesign',
];

describe('điểm cuối giai đoạn 4 (TSK-102)', () => {
  it('bộ quy chuẩn, luồng, thiết kế màn hình, nhập thiết kế', async () => {
    // Bảng `ROUTES` mà máy chủ thật (lệnh `serve`) nạp phải có đủ 12 điểm cuối giai đoạn 4.
    expect(Object.keys(ROUTES)).toEqual(expect.arrayContaining(OPS));
    const t = await start();

    // Bộ quy chuẩn chưa duyệt: không có `approval`; duyệt; đã duyệt.
    const tokens = await call('getDesignTokens', 'GET', `${P}/tokens`);
    expect(tokens).toEqual({
      tokens: {
        colors: TOKENS.color,
        typography: TOKENS.typography,
        spacing: TOKENS.spacing,
        components: ['Nút'],
      },
    });
    const approval = await call(
      'approveDesignTokens',
      'POST',
      `${P}/tokens/approve`,
      undefined,
      201,
    );
    expect(approval).toEqual({
      approvedBy: 'huy',
      approvedAt: '2026-11-29T12:00:00Z',
      tokensHash: tokensHash(TOKENS_JSON),
    });
    expect((await call('getDesignTokens', 'GET', `${P}/tokens`))['approval']).toEqual(approval);

    // Duyệt cần vai trò ký Trưởng thiết kế của cổng 4 (ERR-PRJ-05, 403).
    const path = '.sdlc/project/users.yaml';
    const users = parseYamlValue(readFileSync(join(t.repo.root, path), 'utf8'), path);
    if (!users.ok) throw new Error(users.error.code);
    const u = users.value as { roles: { signRoles: string[] }[] };
    for (const r of u.roles) r.signRoles = r.signRoles.filter((x) => x !== 'Trưởng thiết kế');
    await t.write({ [path]: stringifyYaml(u) });
    const denied = await call('approveDesignTokens', 'POST', `${P}/tokens/approve`, undefined, 403);
    expect(denied['code']).toBe('ERR-PRJ-05');

    const flows = await call('listScreenFlows', 'GET', `${P}/flows`);
    expect(flows).toEqual([{ uc: 'UC-1.1', name: 'Lập hồ sơ', nodes: ['SCR-01'], edges: [] }]);

    // Thiết kế: SCR-01 thiếu 3 trạng thái (BR-S4-21); SCR-02 chưa thiết kế.
    const designs = await call('listScreenDesigns', 'GET', `${P}/screens`);
    expect(designs.map((d) => [d['scr'], d['state'], d['designStatus']])).toEqual([
      ['SCR-01', 'default', 'missing_states'],
      ['SCR-01', 'error', 'missing_states'],
      ['SCR-02', 'default', 'not_designed'],
    ]);
    expect(designs[0]).toMatchObject({
      missingStates: ['loading', 'empty', 'role-moi-quyen'],
      missingFields: [],
      extraFields: [],
    });

    // Nhập thiết kế (FR-S4-11): thêm trạng thái loading của SCR-01, một commit.
    const screens = `screens:\n${['default', 'error', 'loading']
      .map(
        (s) =>
          `  - {scr: SCR-01, state: ${s}, file: prototype/SCR-01/${s}.html, fields: ["Họ tên"], noDataLoad: false}`,
      )
      .join('\n')}\n`;
    const zip = designArchive(
      new Map([
        ['screens.yaml', screens],
        ...['default', 'error', 'loading'].map(
          (s) => [`prototype/SCR-01/${s}.html`, page(s)] as [string, string],
        ),
      ]),
    );
    const imported = await server.call({
      method: 'POST',
      url: `${P}/import`,
      ...multipart('a.zip', zip),
    });
    const body: unknown = imported.json();
    expect(imported.statusCode, imported.body).toBe(201);
    expect(matchesContract('importDesign', 201, body).errors).toBe('');
    expect((body as { state: string }[]).map((s) => s.state)).toEqual([
      'default',
      'error',
      'loading',
    ]);
    const log = await gitText(t.repo.root, ['log', '-1', '--format=%B']);
    expect(log.ok && log.value).toContain('Sdlc-Action: s4.import');
    const bad = await server.call({
      method: 'POST',
      url: `${P}/import`,
      ...multipart('b.zip', new TextEncoder().encode('không phải zip')),
    });
    expect([bad.statusCode, (bad.json() as { code: string }).code]).toEqual([422, 'ERR-PUB-02']);
    expect(matchesContract('importDesign', 422, bad.json()).errors).toBe('');
    const after = await call('listScreenDesigns', 'GET', `${P}/screens`);
    expect(after[0]?.['missingStates']).toEqual(['empty', 'role-moi-quyen']);
  });

  it('nhận xét: ghi, lọc, xử lý; ERR-S4-02, ERR-S4-03 (BR-S4-23)', async () => {
    await start();
    expect(await call('listDesignComments', 'GET', `${P}/comments`)).toEqual([]);
    const short = await call(
      'addDesignComment',
      'POST',
      `${P}/comments`,
      { scr: 'SCR-01', content: ' ab ' },
      422,
    );
    expect(short['code']).toBe('ERR-S4-02');
    expect(short['message']).toBe('Cần nhập nội dung nhận xét');
    expect(
      await fails('POST', `${P}/comments`, { scr: 'scr-1', content: 'Nhận xét' }),
    ).toMatchObject({ status: 400, code: 'SYS-02' });
    const added = await call(
      'addDesignComment',
      'POST',
      `${P}/comments`,
      { scr: 'SCR-01', content: 'Nhãn nút lưu khó đọc' },
      201,
    );
    expect(added).toEqual({
      id: 1,
      scr: 'SCR-01',
      content: 'Nhãn nút lưu khó đọc',
      author: 'huy',
      at: '2026-11-29T12:00:00Z',
      status: 'new',
    });
    await call(
      'addDesignComment',
      'POST',
      `${P}/comments`,
      { scr: 'SCR-01', content: 'Thêm ô ngày' },
      201,
    );
    const url = (id: number) => `${P}/comments/${id}`;
    const noReason = await call(
      'resolveDesignComment',
      'PUT',
      url(1),
      { status: 'wont_fix', wontFixReason: 'ngắn' },
      422,
    );
    expect(noReason['code']).toBe('ERR-S4-03');
    const wont = await call('resolveDesignComment', 'PUT', url(1), {
      status: 'wont_fix',
      wontFixReason: 'Theo quy chuẩn màu đã duyệt',
    });
    expect(wont).toMatchObject({
      id: 1,
      status: 'wont_fix',
      wontFixReason: 'Theo quy chuẩn màu đã duyệt',
    });
    expect(await fails('PUT', url(2), { status: 'to_cr', crCode: 'CR-09' })).toMatchObject({
      status: 404,
      code: 'SYS-03',
    });
    expect(await fails('PUT', url(2), { status: 'new' })).toMatchObject({
      status: 400,
      code: 'SYS-02',
    });
    expect(await fails('PUT', url(9), { status: 'fixed' })).toMatchObject({
      status: 404,
      code: 'SYS-03',
    });
    await call('resolveDesignComment', 'PUT', url(2), { status: 'fixed' });
    const fresh = await call('listDesignComments', 'GET', `${P}/comments?status=new`);
    expect(fresh).toEqual([]);
    const all = await call('listDesignComments', 'GET', `${P}/comments?scr=SCR-01`);
    expect(all.map((c) => [c['id'], c['status']])).toEqual([
      [1, 'wont_fix'],
      [2, 'fixed'],
    ]);
    expect(await fails('GET', `${P}/comments?status=xong`)).toMatchObject({
      status: 400,
      code: 'SYS-02',
    });
  });

  it('chụp ảnh chạy nền với Prefer: respond-async: 202 kèm runId, tiến độ và kết quả qua sự kiện (TSK-114; Chromium thật)', async () => {
    const manager = new RunManager({ clock: { now: () => new Date('2026-11-29T12:00:00Z') } });
    await start(manager);
    const r = await server.call({
      method: 'POST',
      url: `${P}/capture`,
      payload: {},
      headers: { prefer: 'respond-async' },
    });
    expect(r.statusCode, r.body).toBe(202);
    const body = r.json() as { runId: string };
    expect(matchesContract('captureScreens', 202, body).errors).toBe('');
    // Việc cùng loại đang chạy: 409 kèm runId của việc đó.
    const again = await server.call({
      method: 'POST',
      url: `${P}/capture`,
      payload: {},
      headers: { prefer: 'respond-async' },
    });
    expect([again.statusCode, (again.json() as { code: string }).code]).toEqual([
      409,
      'ERR-AIC-06',
    ]);
    // Việc nền không phải lần chạy tác tử của giai đoạn.
    expect(manager.activeOn('SDLC-STUDIO', 4)).toBeUndefined();
    const ended = await new Promise<string>((resolve) => {
      const sub = manager.subscribe(body.runId, 0, (e) => {
        if (e.kind === 'ended') resolve(e.message ?? '');
      });
      const last = sub?.replay.find((e) => e.kind === 'ended');
      if (last) resolve(last.message ?? '');
    });
    const events = manager.subscribe(body.runId, 0, () => {})?.replay ?? [];
    expect(events.filter((e) => e.kind === 'step').at(-1)?.message).toMatch(/^(\d+)\/\1$/);
    const result = JSON.parse(ended) as { status: number; body: { screenshots: unknown[] } };
    expect(result.status).toBe(201);
    expect(result.body.screenshots).toHaveLength(4);
    expect(matchesContract('captureScreens', 201, result.body).errors).toBe('');
  });

  it('chụp ảnh, kiểm tra khả năng truy cập, thư viện ảnh, tệp ảnh (Chromium thật)', async () => {
    const t = await start();
    expect(await call('listA11yViolations', 'GET', `${P}/a11y`)).toEqual([]);
    expect(await fails('POST', `${P}/capture`, { screens: ['SCR-09'] })).toMatchObject({
      status: 400,
      code: 'SYS-02',
    });
    // SCR-49 đọc `capture=false`: không chụp lại ảnh trạng thái khác còn thiếu (BR-S4-22).
    expect(await call('listScreenshots', 'GET', `${P}/screenshots?capture=false`)).toEqual([]);
    const captured = await call('captureScreens', 'POST', `${P}/capture`, {}, 201);
    const shots = captured['screenshots'] as Record<string, unknown>[];
    // 2 trạng thái × 2 kích thước mặc định.
    expect(shots.map((s) => s['file'])).toEqual([
      'SCR-01/default@may-tinh.png',
      'SCR-01/default@dien-thoai.png',
      'SCR-01/error@may-tinh.png',
      'SCR-01/error@dien-thoai.png',
    ]);
    const log = await gitText(t.repo.root, ['log', '-1', '--format=%B']);
    expect(log.ok && log.value).toContain('Sdlc-Action: s4.capture');
    const violations = await call('listA11yViolations', 'GET', `${P}/a11y`);
    expect(violations).toEqual(captured['violations']);

    const list = await call('listScreenshots', 'GET', `${P}/screenshots?scr=SCR-01`);
    expect(list.map((s) => [s['state'], s['source'], s['current']])).toEqual([
      ['default', 'repo', true],
      ['default', 'repo', true],
      ['error', 'cache', true],
      ['error', 'cache', true],
    ]);
    for (const s of list) {
      const img = await server.call({ method: 'GET', url: String(s['url']) });
      expect(img.statusCode, String(s['url'])).toBe(200);
      expect(img.headers['content-type']).toBe('image/png');
      expect(img.rawPayload.subarray(1, 4).toString('latin1')).toBe('PNG');
    }
    const counted = await call('listScreenshots', 'GET', `${P}/screenshots?capture=false`);
    expect(counted.map((s) => [s['state'], s['source']])).toEqual(
      list.map((s) => [s['state'], s['source']]),
    );
    expect(await call('listScreenshots', 'GET', `${P}/screenshots?scr=SCR-02`)).toEqual([]);
    expect(await fails('GET', `${P}/screenshots?scr=x`)).toMatchObject({
      status: 400,
      code: 'SYS-02',
    });
    const missing = await server.call({
      method: 'GET',
      url: `${P}/screenshot-files/repo/SCR-01/default@x.png`,
    });
    expect([missing.statusCode, (missing.json() as { code: string }).code]).toEqual([
      404,
      'SYS-03',
    ]);
    const traversal = await server.call({
      method: 'GET',
      url: `${P}/screenshot-files/repo/SCR-01/%2e%2e%2f%2e%2e%2findex.yaml`,
    });
    expect(traversal.statusCode).toBe(404);
    // Tệp ảnh cần phiên như mọi đường dưới /api.
    const anonymous = await server.app.inject({
      method: 'GET',
      url: String(list[0]?.['url']),
      headers: { host: '127.0.0.1:4680' },
    });
    expect(anonymous.statusCode).toBe(401);
  }, 180_000);

  it('sửa một màn hình bằng lời: SYS-02, ERR-AIC-01, ERR-S4-01, rồi khởi chạy tác tử revise', async () => {
    const manager = new RunManager({ clock: { now: () => new Date('2026-11-29T12:00:00Z') } });
    const t = await start(manager);
    const url = `${P}/screens/SCR-01/revise`;
    expect(await fails('POST', url, { instruction: 'ngắn' })).toMatchObject({
      status: 400,
      code: 'SYS-02',
    });
    expect(
      await fails('POST', `${P}/screens/x/revise`, { instruction: 'Đổi nhãn nút lưu' }),
    ).toMatchObject({
      status: 400,
      code: 'SYS-02',
    });
    const noConnection = await call(
      'reviseScreen',
      'POST',
      url,
      { instruction: 'Đổi nhãn nút lưu' },
      422,
    );
    expect(noConnection['code']).toBe('ERR-AIC-01');

    await updateInstallConfig(server.paths, (c) =>
      ok({ ...c, connection: { mode: 'subscription', models: [MODEL], currency: 'USD' } }),
    );
    // Cổng 1 đến 3 không bắt buộc: giai đoạn 4 mở.
    const projectPath = '.sdlc/project/project.yaml';
    const project = parseYamlValue(
      readFileSync(join(t.repo.root, projectPath), 'utf8'),
      projectPath,
    );
    if (!project.ok) throw new Error(project.error.code);
    const pv = project.value as { gates: { gate: number; required: boolean }[] };
    pv.gates = pv.gates.map((g) => (g.gate < 4 ? { ...g, required: false } : g));
    await t.write({ [projectPath]: stringifyYaml(pv) });

    const unapproved = await call(
      'reviseScreen',
      'POST',
      url,
      { instruction: 'Đổi nhãn nút lưu' },
      422,
    );
    expect(unapproved['code']).toBe('ERR-S4-01');
    await call('approveDesignTokens', 'POST', `${P}/tokens/approve`, undefined, 201);
    const run = await call('reviseScreen', 'POST', url, { instruction: 'Đổi nhãn nút lưu' }, 201);
    expect(run).toMatchObject({
      stage: 4,
      agentType: 'revise',
      target: 'SCR-01',
      outcome: 'running',
    });
    const final = (await manager.done(String(run['runId']))) as AgentRun;
    expect(final.outcome).toBeDefined();
  });
});
