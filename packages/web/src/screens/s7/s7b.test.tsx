// @vitest-environment jsdom
/** SCR-65 phần mô tả hạ tầng, SCR-66 Quy trình triển khai, SCR-67 Hiệu năng theo NFR (TSK-162). */
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { DocumentMeta } from '../../api/endpoints.js';
import type { Environment, PerfResult, PerfScenario } from '../../api/s7.js';
import { renderScreen, SESSION, type Handlers } from '../../test/render.js';
import { defectPrefill } from '../s6/exec-text.js';
import { Environments } from './Environments.js';
import { Performance } from './Performance.js';
import { Pipeline } from './Pipeline.js';
import {
  decimalText,
  perfCrHref,
  perfDefectHref,
  perfRows,
  perfSummary,
  pipelineSteps,
  thresholdText,
} from './s7-text.js';

afterEach(cleanup);

const API = '/projects/SDLC-STUDIO';
const S7 = `${API}/s7`;
const P = '/p/SDLC-STUDIO/stage/7';

const STAGING: Environment = {
  name: 'staging',
  kind: 'performance',
  address: 'http://127.0.0.1:4700',
  isProduction: false,
  usesSampleData: true,
  sizing: '1 máy, 16 GB',
};
const PROD: Environment = {
  name: 'production',
  kind: 'production',
  address: 'https://vidu.test',
  isProduction: true,
  usesSampleData: false,
};

const USERS = (permissions: string[]) => ({
  status: 200,
  body: {
    users: [{ id: 'minh-an', displayName: 'Minh An', uiLanguage: 'vi' }],
    roles: [{ userId: 'minh-an', permissions, signRoles: [] }],
  },
});

const meta = (docId: string, title: string): DocumentMeta => ({
  docId,
  type: 'RELEASE',
  stage: 7,
  language: 'vi',
  version: '0.1',
  title,
  status: 'draft',
  contentCommit: 'abc1234',
});

const CICD = `---
sdlc: 1
id: REL-CICD
type: RELEASE
stage: 7
title: Quy trình CI/CD
language: vi
version: "0.1"
---
# Quy trình CI/CD

## 1. Các bước

| Thứ tự | Bước | Lệnh hoặc công việc | Điều kiện chạy | Kết quả khi lỗi |
|---|---|---|---|---|
| 1 | Build và unit test | \`npm run build && npm test\` | Mọi commit | Dừng |
| 2 | Triển khai production | \`sdlc deploy production\` | Vận hành duyệt | Quay lui |

## 2. Kích hoạt

| A | B |
|---|---|
| x | y |
`;

const SCEN: PerfScenario[] = [
  {
    nfr: 'NFR-09',
    script: 'NFR-09.js',
    targetLoad: 20,
    durationSeconds: 60,
    metric: 'http_req_duration.p(95)',
    comparator: 'lte',
    threshold: '2000',
    unit: 'ms',
  },
  {
    nfr: 'NFR-10',
    script: 'NFR-10.js',
    targetLoad: 5,
    durationSeconds: 30,
    metric: 'http_reqs.rate',
    comparator: 'gte',
    threshold: '50',
    unit: 'yêu cầu/giây',
  },
  {
    nfr: 'NFR-11',
    script: 'NFR-11.js',
    targetLoad: 1,
    durationSeconds: 30,
    metric: 'iteration_duration.avg',
    comparator: 'lt',
    threshold: '30000',
    unit: 'ms',
  },
];
const result = (nfr: string, measured: string, passed: boolean, at: string): PerfResult => {
  const s = SCEN.find((x) => x.nfr === nfr) as PerfScenario;
  return {
    nfr,
    scenario: `docs/RELEASE/perf/${s.script}`,
    build: 'd114372',
    environment: 'staging',
    sizing: '1 máy, 16 GB',
    metric: s.metric,
    comparator: s.comparator,
    threshold: s.threshold,
    measured,
    passed,
    at,
  };
};
const RESULTS = [
  result('NFR-09', '2400', false, '2026-12-02T09:00:00Z'),
  result('NFR-09', '1800.5', true, '2026-12-02T10:00:00Z'),
  result('NFR-10', '40.5', false, '2026-12-02T10:01:00Z'),
];

const stateIs = (state: string) =>
  waitFor(() =>
    expect(document.querySelector('[data-state]')?.getAttribute('data-state')).toBe(state),
  );

describe('hàm thuần (TSK-162)', () => {
  it('dòng theo kịch bản kèm lần đo gần nhất; tóm tắt; ngưỡng; số thập phân', () => {
    const rows = perfRows(SCEN, RESULTS);
    expect(rows.map((r) => [r.nfr, r.latest?.measured])).toEqual([
      ['NFR-09', '1800.5'],
      ['NFR-10', '40.5'],
      ['NFR-11', undefined],
    ]);
    const s = perfSummary(rows);
    expect([s.nfrs, s.passed, s.measured, s.last?.nfr]).toEqual([3, 1, 2, 'NFR-10']);
    expect(thresholdText(SCEN[0] as PerfScenario)).toBe('http_req_duration.p(95) ≤ 2000 ms');
    expect(decimalText('1800.5', 'vi')).toBe('1800,5');
    expect(decimalText('1800.5', 'en')).toBe('1800.5');
    // Kết quả của NFR không còn kịch bản vẫn có dòng.
    expect(perfRows([], RESULTS).map((r) => r.nfr)).toEqual(['NFR-09', 'NFR-10']);
  });

  it('địa chỉ tạo DEF điền sẵn nguồn hiệu năng, mã NFR, bản build; tạo CR điền mã NFR', () => {
    const href = perfDefectHref('SDLC-STUDIO', RESULTS[2] as PerfResult);
    expect(href.startsWith('/p/SDLC-STUDIO/stage/6/defects?')).toBe(true);
    const pre = defectPrefill(new URLSearchParams(href.split('?')[1]));
    expect(pre).toMatchObject({ source: 'performance', requirement: 'NFR-10', build: 'd114372' });
    expect(pre.reproSteps).toContain('http_reqs.rate = 40.5');
    expect(perfCrHref('SDLC-STUDIO', RESULTS[2] as PerfResult, 'Đổi ngưỡng NFR-10')).toBe(
      '/p/SDLC-STUDIO/cr/new?code=NFR-10&title=%C4%90%E1%BB%95i+ng%C6%B0%E1%BB%A1ng+NFR-10',
    );
  });

  it('bảng các bước: bảng đầu tiên dưới tiêu đề "Các bước", bỏ dấu mã', () => {
    const steps = pipelineSteps(CICD);
    expect(steps?.header[1]).toBe('Bước');
    expect(steps?.rows.map((r) => r[2])).toEqual([
      'npm run build && npm test',
      'sdlc deploy production',
    ]);
    expect(pipelineSteps('# A\n\n| a |\n|---|\n| b |\n')).toBeUndefined();
  });
});

describe('SCR-65 phần mô tả hạ tầng', () => {
  function open(handlers: Handlers, permissions = ['author']) {
    return renderScreen(<Environments />, {
      path: `${P}/environments`,
      route: '/p/:projectId/stage/7/environments',
      handlers: {
        'GET /session': SESSION,
        [`GET ${API}/users`]: USERS(permissions),
        [`GET ${S7}/environments`]: { status: 200, body: [STAGING, PROD] },
        [`GET ${API}/documents`]: { status: 200, body: [meta('REL-HT', 'Mô tả hạ tầng')] },
        ...handlers,
      },
      extraRoutes: { '/p/:projectId/runs/:runId': <p>lần chạy</p> },
    });
  }

  it('hiện khác biệt với TSD; Soạn bằng tác tử chạy compose giai đoạn 7 rồi mở lần chạy', async () => {
    const r = open({
      [`GET ${S7}/infra-check`]: {
        status: 200,
        body: {
          violations: [
            {
              kind: 'rule',
              check: 'CHK-S7-09',
              code: 'CMP-02',
              docId: 'REL-HT',
              message: 'CMP-02 (Máy chủ) chưa có dòng "Triển khai tại" trong mô tả hạ tầng',
            },
          ],
        },
      },
      [`POST ${API}/runs`]: { status: 201, body: { runId: 'r-001' } },
    });
    await stateIs('default');
    const diff = await screen.findByTestId('infra-diff');
    expect(within(diff).getByText('CMP-02')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Mở REL-HT · 0.1' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/doc/REL-HT',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Soạn bằng tác tử' }));
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe('/p/SDLC-STUDIO/runs/r-001'),
    );
    expect(r.server.calls.find((c) => c.method === 'POST')?.body).toEqual({
      stage: 7,
      agentType: 'compose',
    });
  });

  it('cột Bản build đang chạy: production lấy REL Đã triển khai mới nhất, môi trường khác "—" (TSK-168)', async () => {
    open({
      [`GET ${S7}/infra-check`]: { status: 200, body: { violations: [] } },
      [`GET ${S7}/releases`]: {
        status: 200,
        body: [
          {
            code: 'REL-0.9.0',
            build: '0.9.0',
            frCodes: [],
            status: 'deployed',
            deployedAt: '2026-11-10T09:00:00Z',
          },
          {
            code: 'REL-0.9.1',
            build: '0.9.1',
            frCodes: [],
            status: 'deployed',
            deployedAt: '2026-11-20T09:00:00Z',
          },
          { code: 'REL-1.0.0', build: '1.0.0-rc.3', frCodes: [], status: 'planned' },
        ],
      },
    });
    await stateIs('default');
    expect(screen.getByRole('columnheader', { name: 'Bản build đang chạy' })).toBeTruthy();
    const prod = document.querySelector('tr[data-env="production"]') as HTMLElement;
    await waitFor(() =>
      expect(within(prod).getByTestId('running-build').textContent).toBe('0.9.1'),
    );
    const staging = document.querySelector('tr[data-env="staging"]') as HTMLElement;
    expect(within(staging).getByTestId('running-build').textContent).toBe('—');
  });

  it('mô tả có bí mật: ERR-S7-09 kèm tệp và dòng; không phải Người soạn thì khóa nút soạn', async () => {
    open(
      {
        [`GET ${S7}/infra-check`]: {
          status: 422,
          body: {
            code: 'ERR-S7-09',
            message: 'Mô tả hạ tầng có thể chứa thông tin bí mật',
            details: { file: 'docs/RELEASE/infra/local/compose.yaml', line: 3 },
          },
        },
      },
      ['viewer'],
    );
    await stateIs('default');
    const alert = await screen.findByText('Mô tả hạ tầng có thể chứa thông tin bí mật');
    expect(alert).toBeTruthy();
    expect(screen.getByTestId('err-details').textContent).toContain('compose.yaml');
    await screen.findByTestId('role-notice');
    expect(
      (screen.getByRole('button', { name: 'Soạn bằng tác tử' }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });
});

describe('SCR-66 Quy trình triển khai', () => {
  const open = (handlers: Handlers) =>
    renderScreen(<Pipeline />, {
      path: `${P}/pipeline`,
      route: '/p/:projectId/stage/7/pipeline',
      handlers: {
        'GET /session': SESSION,
        [`GET ${S7}/infra-check`]: { status: 200, body: { violations: [] } },
        ...handlers,
      },
    });

  it('bảng các bước từ tài liệu CI/CD và kết quả đối chiếu hạ tầng', async () => {
    open({
      [`GET ${API}/documents`]: { status: 200, body: [meta('REL-CICD', 'Quy trình CI/CD')] },
      [`GET ${API}/documents/REL-CICD`]: {
        status: 200,
        body: {
          document: meta('REL-CICD', 'Quy trình CI/CD'),
          sections: [],
          blob: 'b',
          violationCounts: {},
          openItems: [],
          source: CICD,
        },
      },
    });
    await stateIs('default');
    const steps = await screen.findByTestId('pipeline-steps');
    expect(within(steps).getAllByRole('row')).toHaveLength(3);
    expect(within(steps).getByText('sdlc deploy production')).toBeTruthy();
    expect(await screen.findByTestId('infra-match')).toBeTruthy();
  });

  it('chưa có tài liệu CI/CD: trạng thái rỗng', async () => {
    open({ [`GET ${API}/documents`]: { status: 200, body: [] } });
    await stateIs('empty');
    expect(screen.getByText('Chưa có quy trình CI/CD')).toBeTruthy();
  });
});

describe('SCR-67 Hiệu năng theo NFR', () => {
  const open = (handlers: Handlers, permissions = ['author']) =>
    renderScreen(<Performance />, {
      path: `${P}/performance`,
      route: '/p/:projectId/stage/7/performance',
      handlers: {
        'GET /session': SESSION,
        [`GET ${API}/users`]: USERS(permissions),
        [`GET ${S7}/perf/scenarios`]: { status: 200, body: SCEN },
        [`GET ${S7}/perf`]: { status: 200, body: RESULTS },
        [`GET ${S7}/environments`]: { status: 200, body: [STAGING, PROD] },
        ...handlers,
      },
    });

  it('bảng NFR: ngưỡng, giá trị đo, đạt hay không; dòng không đạt có Tạo DEF và Tạo CR', async () => {
    open({});
    await stateIs('default');
    expect(screen.getByTestId('stat-passed').textContent).toContain('1 / 2');
    const ok = document.querySelector('tr[data-nfr="NFR-09"]') as HTMLElement;
    expect(within(ok).getByText('Đạt')).toBeTruthy();
    expect(within(ok).getByText('1800,5 ms')).toBeTruthy();
    expect(within(ok).getByText('http_req_duration.p(95) ≤ 2000 ms')).toBeTruthy();
    expect(within(ok).queryByText('Tạo DEF')).toBeNull();
    const bad = document.querySelector('tr[data-nfr="NFR-10"]') as HTMLElement;
    expect(within(bad).getByText('Không đạt')).toBeTruthy();
    expect(within(bad).getByText('staging (1 máy, 16 GB)')).toBeTruthy();
    const def = within(bad).getByRole('link', { name: 'Tạo DEF cho NFR-10' });
    expect(def.getAttribute('href')).toContain('source=performance');
    expect(def.getAttribute('href')).toContain('requirement=NFR-10');
    expect(within(bad).getByRole('link', { name: 'Tạo CR cho NFR-10' })).toBeTruthy();
    const none = document.querySelector('tr[data-nfr="NFR-11"]') as HTMLElement;
    expect(within(none).getByText('Chưa đo')).toBeTruthy();
    // Liên kết sang SCR-68 (TSK-168).
    expect(
      screen.getByRole('link', { name: 'Sang văn bản cho phép pentest' }).getAttribute('href'),
    ).toBe(`${P}/permits`);
  });

  it('chạy kiểm thử: chỉ môi trường không phải production, gửi bản build và môi trường', async () => {
    const r = open({
      [`POST ${S7}/perf`]: (body: unknown) => ({
        status: 200,
        body: [result('NFR-09', '1500', true, '2026-12-02T11:00:00Z')].map((x) => ({
          ...x,
          build: (body as { build: string }).build,
        })),
      }),
    });
    await stateIs('default');
    fireEvent.click(screen.getByRole('button', { name: 'Chạy kiểm thử hiệu năng' }));
    const select = (await screen.findByLabelText(/^Môi trường/)) as HTMLSelectElement;
    await waitFor(() => expect([...select.options].map((o) => o.value)).toEqual(['staging']));
    fireEvent.click(screen.getByRole('button', { name: 'Chạy' }));
    expect(await screen.findByText('Mã bản build không hợp lệ.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Bản build/), { target: { value: '1.0.0-rc.4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Chạy' }));
    await screen.findByText('Đã đo và ghi 1 kịch bản.');
    expect(r.server.calls.find((c) => c.method === 'POST')?.body).toEqual({
      build: '1.0.0-rc.4',
      environment: 'staging',
    });
  });

  it('chưa có kịch bản: rỗng; không phải Người soạn thì khóa nút chạy', async () => {
    open(
      {
        [`GET ${S7}/perf/scenarios`]: { status: 200, body: [] },
        [`GET ${S7}/perf`]: { status: 200, body: [] },
      },
      ['viewer'],
    );
    await stateIs('empty');
    expect(screen.getByText('Chưa có kịch bản tải')).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Chạy kiểm thử hiệu năng' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });
});
