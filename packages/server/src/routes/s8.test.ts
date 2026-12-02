/** Điểm cuối giai đoạn 8 (TSK-170 đến 174): đúng hợp đồng, kiểm tra lưu tài liệu vận hành, chụp ảnh. */
import { ok } from '@sdlc-studio/core/kernel';
import { ENVIRONMENTS_FILE } from '@sdlc-studio/core/project';
import type { TempRepo } from '@sdlc-studio/core/testing';
import { blankPng } from '@sdlc-studio/stage-s8';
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

const P = '/api/v1/projects/SDLC-STUDIO';
const front = (id: string, type: string) =>
  `---\nsdlc: 1\nid: ${id}\ntype: ${type}\nstage: 8\ntitle: ${id}\nlanguage: vi\nversion: "0.1"\n---\n`;

const OPS = `${front('OPS-VH', 'OPS')}# Vận hành

## 2. Khởi động và dừng

<!-- sdlc:item code=OPS-01 -->
### Khởi động

| Thuộc tính | Giá trị |
|---|---|
| Loại | Thao tác |

<!-- sdlc:steps -->
| STT | Thao tác hoặc lệnh | Kết quả mong đợi |
|---|---|---|
| 1 | Chạy \`sdlc serve\` | Chạy |

<!-- sdlc:rollback -->
| STT | Thao tác hoặc lệnh | Kết quả mong đợi |
|---|---|---|
| 1 | Chạy \`sdlc stop\` | Dừng |
`;

const UG = `${front('UG-HD', 'UG')}# Hướng dẫn

<!-- sdlc:item code=UG-01 -->
### Đăng nhập

| Thuộc tính | Giá trị |
|---|---|
| UC | UC-01 |
| Vai trò áp dụng | Người soạn |
| SCR và FR liên quan | SCR-01, FR-01 |

| STT | Thao tác | SCR | Ảnh |
|---|---|---|---|
| 1 | Bấm "Đăng nhập" | SCR-01 | images/REL-0.1.0/vi/UG-01-1.png |
`;

const ENVS = `environments:
  - name: SIT
    kind: sit
    address: http://127.0.0.1:4690
    isProduction: false
    usesSampleData: true
  - name: Production
    kind: production
    address: https://studio.example.vn
    isProduction: true
    usesSampleData: false
`;

const FILES = {
  [ENVIRONMENTS_FILE]: ENVS,
  'docs/OPS/van-hanh.vi.md': OPS,
  'docs/UG/huong-dan-nguoi-soan.vi.md': UG,
  'docs/UG/_data/capture/UG-01.yaml':
    'steps:\n  - action: click\n    selector: "#login"\n    capture: true\n',
};

async function call(
  op: string,
  method: 'GET' | 'POST' | 'PUT',
  url: string,
  payload?: object,
  status = 200,
): Promise<Record<string, unknown> & unknown[]> {
  const r = await server.call({ method, url: `${P}${url}`, ...(payload ? { payload } : {}) });
  const body: unknown = r.json();
  expect(r.statusCode, `${op}: ${r.body}`).toBe(status);
  expect(matchesContract(op, r.statusCode, body).errors, `${op}: ${r.body}`).toBe('');
  return body as never;
}

describe('điểm cuối giai đoạn 8', () => {
  it('mục OPS, cảnh báo, chạy thử, mục UG, độ phủ đúng hợp đồng', async () => {
    server = await createTestServer({}, ROUTES);
    repos.push(await setupProject(server, FILES));
    const items = await call('listOpsItems', 'GET', '/s8/ops-items');
    expect(items).toMatchObject([{ code: 'OPS-01', kind: 'operation', trialState: 'not_run' }]);
    expect(await call('checkOpsDocs', 'GET', '/s8/ops-check')).toEqual({ violations: [] });
    const alert = {
      name: 'Máy chủ dừng',
      meaning: 'Không trả lời',
      level: 'critical',
      emitter: 'Giám sát',
      ops: 'OPS-01',
    };
    await call('addAlert', 'POST', '/s8/alerts', alert, 201);
    const dup = await call('addAlert', 'POST', '/s8/alerts', alert, 422);
    expect(dup['code']).toBe('ERR-S8-01');
    await call('saveAlert', 'PUT', `/s8/alerts/${encodeURIComponent(alert.name)}`, {
      ...alert,
      level: 'warning',
    });
    expect(await call('listAlerts', 'GET', '/s8/alerts')).toMatchObject([{ level: 'warning' }]);
    const run = {
      ops: 'OPS-01',
      environment: 'SIT',
      build: 'b1',
      date: '2026-12-01',
      passed: true,
    };
    expect(await call('addTrialRun', 'POST', '/s8/trials', run, 201)).toMatchObject({
      seq: 1,
      stale: false,
    });
    const prod = await call(
      'addTrialRun',
      'POST',
      '/s8/trials',
      { ...run, environment: 'Production' },
      422,
    );
    expect(prod['code']).toBe('ERR-S8-02');
    expect(await call('listTrialRuns', 'GET', '/s8/trials?opsCode=OPS-01')).toHaveLength(1);
    expect(await call('listUgItems', 'GET', '/s8/ug-items')).toMatchObject([{ code: 'UG-01' }]);
    expect(await call('getUgCoverage', 'GET', '/s8/ug-coverage')).toMatchObject({
      missingScreens: [],
    });
  });

  it('lưu mục OPS thao tác mất bước quay lui bị từ chối ERR-S8-08, không commit', async () => {
    server = await createTestServer({}, ROUTES);
    repos.push(await setupProject(server, FILES));
    const r = await server.call({ method: 'GET', url: `${P}/documents/OPS-VH` });
    const view = r.json<{
      sections: { id: string; hash: string; lineStart: number; lineEnd: number }[];
      source: string;
    }>();
    const sec = view.sections.find(
      (s) => s.lineStart > 1 && view.source.split('\n')[s.lineStart - 1]?.startsWith('## 2'),
    );
    if (!sec) throw new Error('mục 2');
    const text = view.source
      .split('\n')
      .slice(sec.lineStart - 1, sec.lineEnd)
      .join('\n');
    const cut = text.slice(0, text.indexOf('<!-- sdlc:rollback -->'));
    const saved = await call(
      'saveSection',
      'PUT',
      `/documents/OPS-VH/sections/${sec.id}`,
      { content: cut, baseHash: sec.hash, language: 'vi' },
      422,
    );
    expect(saved['code']).toBe('ERR-S8-08');
  });

  it('release notes chưa có REL: ERR-S8-07; chụp ảnh trên production bị từ chối; chụp trên SIT ghi ảnh', async () => {
    let browsed = 0;
    server = await createTestServer(
      {
        s8: {
          fetchVersion: async () => ok('b1'),
          languages: ['vi'],
          runBrowser: async (job) => {
            browsed += 1;
            return ok({
              images: [{ path: 'a.png', hash: 'h', step: 0, data: blankPng(40, 30) }],
              a11yViolations: [],
              steps: (job.steps ?? []).map((s, index) => ({
                index,
                action: s.action,
                pass: true,
                url: job.url,
              })),
              blocked: [],
            });
          },
        },
      },
      ROUTES,
    );
    const t = await setupProject(server, FILES);
    repos.push(t);
    const none = await call(
      'composeReleaseNotes',
      'POST',
      '/s8/release-notes/REL-0.1.0',
      undefined,
      422,
    );
    expect(none['code']).toBe('ERR-S8-07');
    await t.write({
      '.sdlc/stages/S7/releases/REL-0.1.0.yaml':
        'code: REL-0.1.0\nbuild: b1\nfrCodes:\n  - FR-01\nstatus: planned\n',
    });
    const prod = await call(
      'captureGuideScreens',
      'POST',
      '/s8/capture',
      { rel: 'REL-0.1.0', environment: 'Production' },
      422,
    );
    expect(prod['code']).toBe('ERR-S8-03');
    expect(browsed).toBe(0);
    const shot = await call(
      'captureGuideScreens',
      'POST',
      '/s8/capture',
      { rel: 'REL-0.1.0', environment: 'SIT' },
      201,
    );
    expect(shot['screenshots']).toMatchObject([
      { ug: 'UG-01', step: 1, uiLanguage: 'vi', rel: 'REL-0.1.0' },
    ]);
    const listed = await call('listGuideScreenshots', 'GET', '/s8/screenshots?rel=REL-0.1.0');
    expect(listed['screenshots']).toHaveLength(1);
    // CR-016: SCR-78 hiện ảnh qua downloadGuideScreenshot; đường dẫn ngoài thư viện ảnh: SYS-02 (400).
    const file = (listed['screenshots'] as { file: string }[])[0]?.file ?? '';
    const img = await server.call({
      method: 'GET',
      url: `${P}/s8/screenshots/file?path=${encodeURIComponent(file)}`,
    });
    expect(img.statusCode).toBe(200);
    expect(img.headers['content-type']).toBe('image/png');
    expect(img.rawPayload.subarray(1, 4).toString()).toBe('PNG');
    const bad = await server.call({
      method: 'GET',
      url: `${P}/s8/screenshots/file?path=${encodeURIComponent('docs/SRS/SRS-01.vi.md')}`,
    });
    expect(bad.statusCode).toBe(400);
    expect(await call('listUpdateItems', 'GET', '/s8/updates/REL-0.1.0')).toEqual([]);
    // Tạo REL ở giai đoạn 7 lập luôn danh sách mục cần cập nhật (FR-S8-11): UG-01 dẫn tới SCR-01 của FR-01.
    await t.write({
      'docs/SRS/SRS-01.vi.md': `${front('SRS-01', 'SRS')}# SRS\n\n<!-- sdlc:table declares=SCR -->\n| Mã | Tên | FR |\n|---|---|---|\n| SCR-01 | Đăng nhập | FR-01 |\n`,
    });
    await call(
      'createRelease',
      'POST',
      '/s7/releases',
      { version: '0.2.0', build: 'b2', frCodes: ['FR-01'] },
      201,
    );
    expect(await call('listUpdateItems', 'GET', '/s8/updates/REL-0.2.0')).toMatchObject([
      { target: 'UG-01', cause: ['SCR-01', 'FR-01'], status: 'pending' },
    ]);
    const rn = await call(
      'getReleaseNotes',
      'GET',
      '/s8/release-notes/REL-0.1.0?language=vi',
      undefined,
      404,
    );
    expect(rn['code']).toBe('SYS-03');
  });
});
