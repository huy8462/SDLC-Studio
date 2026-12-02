// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { DocumentMeta, DocumentView } from '../../api/endpoints.js';
import type { Defect, TcResult, TestRun as Run, UatScript } from '../../api/s6.js';
import { renderScreen, SESSION, type Handlers } from '../../test/render.js';
import { Acceptance } from './Acceptance.js';
import { Defects } from './Defects.js';
import {
  acceptanceBody,
  acceptanceBuild,
  businessRoles,
  byRequirement,
  defectPrefill,
  defectTitle,
  inRange,
  REPRO_LEN,
  TITLE_LEN,
  filterDefects,
  leakedDefects,
  newDefectQuery,
  outcomeOf,
  reproOf,
  runSummary,
  stepProblem,
  stepResultsOf,
  uatState,
} from './exec-text.js';
import { ManualResult } from './ManualResult.js';
import { TestRun } from './TestRun.js';
import { Uat } from './Uat.js';

afterEach(cleanup);

const API = '/projects/SDLC-STUDIO';
const S6 = `${API}/s6`;
const P = '/p/SDLC-STUDIO/stage/6';
const B = '1.0.0-rc.2';

const res = (
  tc: string,
  outcome: TcResult['outcome'],
  extra: Partial<TcResult> = {},
): TcResult => ({
  tc,
  build: B,
  outcome,
  steps: [],
  manual: false,
  ...extra,
});
const run = (seq: number, results: TcResult[], build = B): Run => ({
  seq,
  build,
  environment: 'sit-local',
  runBy: 'minh-an',
  startedAt: '2026-12-02T01:00:00Z',
  endedAt: '2026-12-02T01:05:00Z',
  results: results.map((r) => ({ ...r, build })),
});

const ENVS = [
  {
    name: 'sit-cu',
    kind: 'sit',
    address: 'http://127.0.0.1:4300',
    isProduction: false,
    usesSampleData: true,
  },
  {
    name: 'sit-local',
    kind: 'sit',
    address: 'http://127.0.0.1:4318',
    isProduction: false,
    usesSampleData: true,
  },
  { name: 'Production', kind: 'production', isProduction: true, usesSampleData: false },
];

const RUNS: Run[] = [
  run(1, [res('TC-AB-001', 'pass'), res('TC-AB-002', 'fail')]),
  run(2, [
    res('TC-AB-001', 'pass', { evidence: ['.sdlc/stages/S6/evidence/SIT-002/TC-AB-001.log'] }),
    res('TC-AB-002', 'pass'),
    res('TC-AB-003', 'not_run', { manual: true }),
    res('TC-AB-004', 'fail'),
  ]),
];

/** DEF mẫu; `undefined` trong `extra` bỏ trường đó. */
const defect = (
  code: string,
  extra: { readonly [K in keyof Defect]?: Defect[K] | undefined } = {},
): Defect =>
  JSON.parse(
    JSON.stringify({
      code,
      tc: 'TC-AB-004',
      requirement: 'FR-AB-02',
      outOfScope: false,
      build: B,
      severity: 'medium',
      reproSteps: '1. Mở danh sách',
      status: 'new',
      source: 'sit',
      history: [{ at: '2026-12-02T01:10:00Z', by: 'minh-an', from: '', to: 'new' }],
      ...extra,
    }),
  ) as Defect;

const tcRow = (cells: readonly string[]) => `| ${cells.join(' | ')} |`;
const TC_SOURCE = `---
sdlc: 1
id: TEST-TC-AB
type: TEST
stage: 6
title: Test case nhóm AB
language: vi
version: "0.1"
template: test-cases@1
---

# Test case nhóm AB

<!-- sdlc:table declares=TC -->
| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |
|---|---|---|---|---|---|---|---|---|
${[
  [
    'TC-AB-001',
    'FR-AB-01',
    '',
    '',
    'Mở danh sách',
    'Hiện danh sách',
    'Thuận',
    'Tự động',
    'Bắt buộc',
  ],
  ['TC-AB-002', 'FR-AB-01', '', '', 'Mở danh sách', 'Hiện cờ', 'Biên', 'Tự động', 'Bắt buộc'],
  [
    'TC-AB-003',
    'FR-AB-02',
    '',
    '',
    '1. Mở nhận xét. 2. Chọn Không sửa',
    '1. Hiện ba cách. 2. Báo cần lý do',
    'Ngoại lệ',
    'Thủ công',
    'Bắt buộc',
  ],
  ['TC-AB-004', 'FR-AB-02', '', '', 'Lưu', 'Lưu được', 'Thuận', 'Tự động', 'Nên có'],
]
  .map(tcRow)
  .join('\n')}
`;

const ACC_SOURCE = `---
sdlc: 1
id: TEST-NGHIEM-THU
type: TEST
stage: 6
title: Biên bản nghiệm thu
language: vi
version: "0.2"
template: acceptance@1
build: 1.0.0-rc.3
---
# Biên bản nghiệm thu

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản | Ngày |
|---|---|
| 0.1 | 2026-12-02 |

## 1. Phạm vi

Pha 1.

## 5. Kết luận

Chấp nhận bản build.
`;

const doc = (docId: string, title: string, status: DocumentMeta['status'] = 'draft') =>
  ({
    docId,
    type: 'TEST',
    stage: 6,
    language: 'vi',
    title,
    version: docId === 'TEST-NGHIEM-THU' ? '0.2' : '0.1',
    status,
    contentCommit: 'c'.repeat(40),
  }) satisfies DocumentMeta;
const viewOf = (d: DocumentMeta, source: string): DocumentView => ({
  document: d,
  sections: [],
  blob: 'f'.repeat(40),
  violationCounts: {},
  openItems: [],
  source,
});
const TC_DOC = doc('TEST-TC-AB', 'Test case nhóm AB');
const ACC_DOC = doc('TEST-NGHIEM-THU', 'Biên bản nghiệm thu');

const USERS = (permissions: string[], signRoles: string[] = []) => ({
  status: 200,
  body: {
    users: [{ id: 'minh-an', displayName: 'Minh An' }],
    roles: [{ userId: 'minh-an', permissions, signRoles }],
  },
});
const PROJECT = {
  status: 200,
  body: {
    code: 'SDLC-STUDIO',
    name: 'SDLC Studio',
    currentPhase: 1,
    gates: [{ gate: 6, signRoles: ['Trưởng nhóm kiểm thử', 'Người dùng nghiệp vụ'] }],
  },
};

const SCRIPTS: UatScript[] = [
  {
    uc: 'UC-14.4',
    title: 'Dùng thử prototype và ghi nhận xét',
    steps: [
      { step: 1, description: 'Mở prototype', expected: 'Hiện màn hình', frs: ['FR-S4-09'] },
      { step: 2, description: 'Gửi nhận xét', expected: 'Nhận xét ở trạng thái Mới', frs: [] },
    ],
  },
  { uc: 'UC-14.5', title: 'Yêu cầu sửa một màn hình', steps: [] },
];

function open(
  ui: React.ReactNode,
  path: string,
  route: string,
  handlers: Handlers,
  users = USERS(['author', 'signer'], ['Trưởng nhóm kiểm thử', 'Người dùng nghiệp vụ']),
) {
  return renderScreen(ui, {
    path,
    route,
    handlers: {
      'GET /session': SESSION,
      [`GET ${API}`]: PROJECT,
      [`GET ${API}/users`]: users,
      [`GET ${API}/documents`]: { status: 200, body: [TC_DOC, ACC_DOC] },
      [`GET ${API}/documents/TEST-TC-AB`]: { status: 200, body: viewOf(TC_DOC, TC_SOURCE) },
      [`GET ${API}/documents/TEST-NGHIEM-THU`]: {
        status: 200,
        body: viewOf(ACC_DOC, ACC_SOURCE),
      },
      [`GET ${S6}/runs`]: { status: 200, body: RUNS },
      [`GET ${API}/s7/environments`]: { status: 200, body: ENVS },
      ...handlers,
    },
  });
}

const main = () => screen.getByRole('main');
const stateIs = (s: string) => waitFor(() => expect(main().getAttribute('data-state')).toBe(s));

// ---------------------------------------------------------------------------------------------

describe('quy tắc của SCR-60 đến SCR-64', () => {
  it('BR-S6-24: tóm tắt đợt theo kết quả gộp trên bản build; theo mã yêu cầu', () => {
    expect(outcomeOf([{ outcome: 'fail' }, { outcome: 'pass' }])).toBe('flaky');
    const s = runSummary(RUNS, RUNS[1] as Run);
    expect(s.rows.map((r) => [r.tc, r.outcome, r.pending])).toEqual([
      ['TC-AB-001', 'pass', false],
      ['TC-AB-002', 'flaky', false],
      ['TC-AB-003', 'not_run', true],
      ['TC-AB-004', 'fail', false],
    ]);
    expect([s.pass, s.fail, s.flaky, s.pending, s.executed, s.rate]).toEqual([1, 1, 1, 1, 3, 33.3]);
    const cases = [
      { code: 'TC-AB-001', sources: ['FR-AB-01'] },
      { code: 'TC-AB-002', sources: ['FR-AB-01'] },
      { code: 'TC-AB-003', sources: ['FR-AB-02'] },
    ];
    expect(byRequirement(s.rows, cases)).toEqual([
      { code: 'FR-AB-01', tcCount: 2, pass: 1, fail: 1, outcome: 'fail' },
      { code: 'FR-AB-02', tcCount: 1, pass: 0, fail: 0, outcome: 'not_run' },
    ]);
  });

  it('ERR-S6-06: bước Không đạt cần nhận xét 5 đến 2.000 ký tự', () => {
    expect(stepProblem({ message: '' })).toBe('outcome');
    expect(stepProblem({ outcome: 'pass', message: '' })).toBeUndefined();
    expect(stepProblem({ outcome: 'fail', message: 'lỗi' })).toBe('message');
    expect(stepProblem({ outcome: 'fail', message: 'sai cờ' })).toBeUndefined();
    expect(stepProblem({ outcome: 'pass', message: 'x'.repeat(2001) })).toBe('message');
    const steps = stepResultsOf(
      new Map([
        [2, { outcome: 'fail' as const, message: ' sai cờ ' }],
        [1, { outcome: 'pass' as const, message: '' }],
        [3, { message: 'chưa chọn' }],
      ]),
    );
    expect(steps).toEqual([
      { step: 1, outcome: 'pass' },
      { step: 2, outcome: 'fail', message: 'sai cờ' },
    ]);
    expect(reproOf([{ n: 2, action: 'Chọn Không sửa' }], steps)).toBe('2. Chọn Không sửa (sai cờ)');
  });

  it('sổ lỗi: lọc, lỗi lọt sau SIT (BR-S6-22), điền sẵn biểu mẫu', () => {
    const defs = [
      defect('DEF-001'),
      defect('DEF-002', { status: 'closed', severity: 'high' }),
      defect('DEF-003', {
        source: 'uat',
        tc: undefined,
        uatStep: 'UC-14.4#2',
        requirement: 'FR-AB-01',
      }),
    ];
    expect(
      filterDefects(defs, { status: 'open', severity: '', requirement: '' }).map((d) => d.code),
    ).toEqual(['DEF-001', 'DEF-003']);
    expect(
      filterDefects(defs, { status: '', severity: 'high', requirement: '' }).map((d) => d.code),
    ).toEqual(['DEF-002']);
    expect(
      filterDefects(defs, { status: '', severity: '', requirement: 'ab-01' }).map((d) => d.code),
    ).toEqual(['DEF-003']);
    // FR-AB-01 có TC-AB-001 Đạt trên bản build trong SIT.
    expect(leakedDefects(defs, RUNS, [{ code: 'TC-AB-001', sources: ['FR-AB-01'] }])).toEqual([
      'DEF-003',
    ]);
    const q = newDefectQuery({ uatStep: 'UC-14.4#2', build: B, requirement: 'FR-S4-09' });
    const pre = defectPrefill(new URLSearchParams(q));
    expect(pre).toEqual({
      tc: '',
      uatStep: 'UC-14.4#2',
      requirement: 'FR-S4-09',
      build: B,
      reproSteps: '',
      source: 'uat',
      evidence: [],
    });
    const withFiles = newDefectQuery({ tc: 'TC-AB-001', evidence: ['a.png', 'b.pdf'] });
    expect(defectPrefill(new URLSearchParams(withFiles)).evidence).toEqual(['a.png', 'b.pdf']);
  });

  it('DEF-P4-016: tiêu đề DEF 5 đến 150 ký tự, bước tái hiện 10 đến 5.000 ký tự', () => {
    expect(inRange('Lỗi', TITLE_LEN)).toBe(false);
    expect(inRange('Lỗi số dư', TITLE_LEN)).toBe(true);
    expect(inRange('a'.repeat(151), TITLE_LEN)).toBe(false);
    expect(inRange('Bấm Lưu', REPRO_LEN)).toBe(false);
    expect(inRange('1. Bấm Lưu ở SCR-01', REPRO_LEN)).toBe(true);
    expect(inRange('a'.repeat(5001), REPRO_LEN)).toBe(false);
  });

  it('tiêu đề DEF (FR-S6-10): dòng đầu không rỗng của Bước tái hiện, tối đa 80 ký tự', () => {
    expect(defectTitle('\n  \r\n  1. Mở danh sách  \n2. Lưu')).toBe('1. Mở danh sách');
    expect(defectTitle('')).toBe('');
    expect(defectTitle(' \n\t\n')).toBe('');
    const exact = 'ệ'.repeat(80);
    expect(defectTitle(exact)).toBe(exact);
    const title = defectTitle('ệ'.repeat(81));
    expect([...title]).toHaveLength(80);
    expect(title).toBe(`${'ệ'.repeat(79)}…`);
    // Chỗ cắt rơi vào dấu cách thì bỏ dấu cách trước dấu ba chấm.
    expect(defectTitle(`${'a'.repeat(78)} bcd`)).toBe(`${'a'.repeat(78)}…`);
  });

  it('UAT, biên bản: trạng thái UC, vai trò nghiệp vụ, bản build và 5 mục', () => {
    const script = SCRIPTS[0] as UatScript;
    const r = (steps: { step: number; outcome: 'pass' | 'fail' }[]) => ({
      uc: script.uc,
      build: B,
      steps,
      recordedBy: 'minh-an',
      recordedAt: '2026-12-02T01:00:00Z',
    });
    expect(uatState(script, undefined)).toBe('notStarted');
    expect(uatState(script, r([{ step: 1, outcome: 'pass' }]))).toBe('inProgress');
    expect(
      uatState(
        script,
        r([
          { step: 1, outcome: 'pass' },
          { step: 2, outcome: 'pass' },
        ]),
      ),
    ).toBe('passed');
    expect(uatState(script, r([{ step: 2, outcome: 'fail' }]))).toBe('failed');
    expect(
      businessRoles([{ gate: 6, signRoles: ['Trưởng nhóm kiểm thử', 'Business user'] }]),
    ).toEqual(['Business user']);
    expect(businessRoles([{ gate: 6, signRoles: ['A'] }])).toEqual(['A']);
    expect(acceptanceBuild(ACC_SOURCE)).toBe('1.0.0-rc.3');
    expect(acceptanceBuild('# Không có phần đầu')).toBeUndefined();
    const body = acceptanceBody(ACC_SOURCE);
    expect(body.startsWith('## 1. Phạm vi')).toBe(true);
    expect(body).not.toContain('Bảng ghi nhận thay đổi');
    expect(body).toContain('## 5. Kết luận');
  });
});

describe('SCR-60 Đợt chạy SIT', () => {
  it('mở đợt mới nhất: tóm tắt, bảng theo TC, liên kết nhập kết quả và Ghi DEF', async () => {
    open(<TestRun />, `${P}/runs`, '/p/:projectId/stage/6/runs/:seq?', {});
    await stateIs('default');
    expect(screen.getByText('Đợt chạy #2 · 1.0.0-rc.2 · sit-local')).toBeTruthy();
    expect(within(screen.getByTestId('stat-rate')).getByText('33,3 %')).toBeTruthy();
    expect(within(screen.getByTestId('stat-pending')).getByText('1')).toBeTruthy();
    const manual = main().querySelector('tr[data-tc="TC-AB-003"]') as HTMLElement;
    expect(within(manual).getByText('Chờ nhập')).toBeTruthy();
    expect(within(manual).getByRole('link', { name: 'Nhập kết quả' }).getAttribute('href')).toBe(
      `${P}/runs/2/results/TC-AB-003`,
    );
    const failed = main().querySelector('tr[data-tc="TC-AB-004"]') as HTMLElement;
    expect(within(failed).getByRole('link', { name: 'Ghi DEF' }).getAttribute('href')).toBe(
      // DEF-P4-017: kèm bước tái hiện là các bước của TC.
      `${P}/defects?new=1&tc=TC-AB-004&requirement=FR-AB-02&build=1.0.0-rc.2&repro=L%C6%B0u&source=sit`,
    );
    const flaky = main().querySelector('tr[data-tc="TC-AB-002"]') as HTMLElement;
    expect(within(flaky).getByText('2 lần: Không đạt, Đạt')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'TC-AB-001.log' }).getAttribute('href')).toBe(
      '/api/v1/projects/SDLC-STUDIO/s6/evidence/SIT-002%2FTC-AB-001.log',
    );
    // Bảng theo FR.
    fireEvent.click(screen.getByRole('tab', { name: 'Theo FR' }));
    const fr = await waitFor(() => main().querySelector('tr[data-code="FR-AB-02"]') as HTMLElement);
    expect(within(fr).getByText('Không đạt')).toBeTruthy();
  });

  it('DEF-P4-017: Ghi DEF điền sẵn mã yêu cầu, bước tái hiện và bằng chứng của TC không đạt', async () => {
    open(<TestRun />, `${P}/runs/3`, '/p/:projectId/stage/6/runs/:seq?', {
      [`GET ${S6}/runs`]: {
        status: 200,
        body: [
          ...RUNS,
          run(
            3,
            [res('TC-AB-004', 'fail', { evidence: ['.sdlc/stages/S6/evidence/SIT-003/a.png'] })],
            '1.0.0-rc.3',
          ),
        ],
      },
    });
    await stateIs('default');
    const failed = main().querySelector('tr[data-tc="TC-AB-004"]') as HTMLElement;
    const href = within(failed).getByRole('link', { name: 'Ghi DEF' }).getAttribute('href') ?? '';
    const q = new URL(href, 'http://x').searchParams;
    expect(q.get('requirement')).toBe('FR-AB-02');
    expect(q.get('repro')).toBe('Lưu');
    expect(q.getAll('evidence')).toEqual(['.sdlc/stages/S6/evidence/SIT-003/a.png']);
  });

  it('DEF-P4-018: chọn bản build thì mọi TC hiện kết quả trên bản build đó, TC chưa chạy là Chưa chạy', async () => {
    open(<TestRun />, `${P}/runs?build=1.0.0-rc.3`, '/p/:projectId/stage/6/runs/:seq?', {
      [`GET ${S6}/runs`]: {
        status: 200,
        body: [...RUNS, run(3, [res('TC-AB-001', 'pass')], '1.0.0-rc.3')],
      },
    });
    await stateIs('default');
    const select = screen.getByLabelText('Xem kết quả trên bản build') as HTMLSelectElement;
    expect(select.value).toBe('1.0.0-rc.3');
    await waitFor(() =>
      expect(main().querySelector('tr[data-build-tc="TC-AB-003"]')?.textContent).toContain(
        'Chưa chạy',
      ),
    );
    expect(main().querySelector('tr[data-build-tc="TC-AB-001"]')?.textContent).toContain('Đạt');
    expect(screen.getByTestId('build-counts').textContent).toContain('Trên 1.0.0-rc.3: 1 Đạt');
  });

  it('DEF-P4-023: bản build trống thì nút Bắt đầu vẫn bấm được và báo ERR-S6-01 tại trường, không gọi máy chủ', async () => {
    const r = open(<TestRun />, `${P}/runs`, '/p/:projectId/stage/6/runs/:seq?', {});
    await stateIs('default');
    fireEvent.change(screen.getByLabelText(/Bản build/), { target: { value: '' } });
    const start = screen.getByRole('button', { name: 'Bắt đầu đợt chạy' }) as HTMLButtonElement;
    expect(start.disabled).toBe(false);
    fireEvent.click(start);
    expect(await screen.findByText('Cần chọn bản build và môi trường (ERR-S6-01)')).toBeTruthy();
    expect(r.server.calls.some((c) => c.method === 'POST')).toBe(false);
  });

  it('bắt đầu đợt chạy gửi bản build và môi trường rồi mở đợt mới', async () => {
    const created = run(3, [res('TC-AB-001', 'pass')], '1.0.0-rc.3');
    const r = open(<TestRun />, `${P}/runs/1`, '/p/:projectId/stage/6/runs/:seq?', {
      [`POST ${S6}/runs`]: { status: 201, body: created },
    });
    await stateIs('default');
    expect(screen.getByText('Đợt chạy #1 · 1.0.0-rc.2 · sit-local')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Bản build/), { target: { value: '1.0.0-rc.3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu đợt chạy' }));
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(`${P}/runs/3`));
    expect(r.server.calls.find((c) => c.method === 'POST')?.body).toEqual({
      build: '1.0.0-rc.3',
      environment: 'sit-local',
    });
  });

  it('ô môi trường chọn từ danh sách SCR-65: chỉ môi trường có địa chỉ, môi trường vừa dùng lên đầu', async () => {
    open(<TestRun />, `${P}/runs`, '/p/:projectId/stage/6/runs/:seq?', {});
    await stateIs('default');
    const select = (await screen.findByLabelText(/Môi trường/)) as HTMLSelectElement;
    await waitFor(() => expect(select.options.length).toBe(2));
    expect([...select.options].map((o) => o.value)).toEqual(['sit-local', 'sit-cu']);
    expect(select.value).toBe('sit-local');
  });

  it('chưa có đợt nào: trạng thái rỗng; không phải Người soạn thì khóa nút', async () => {
    open(
      <TestRun />,
      `${P}/runs`,
      '/p/:projectId/stage/6/runs/:seq?',
      { [`GET ${S6}/runs`]: { status: 200, body: [] } },
      USERS([]),
    );
    await stateIs('empty');
    expect(screen.getByText('Chưa có đợt chạy SIT nào')).toBeTruthy();
    await screen.findByTestId('role-notice');
    expect(
      (screen.getByRole('button', { name: 'Bắt đầu đợt chạy' }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });
});

describe('SCR-61 Nhập kết quả thủ công', () => {
  it('chọn tệp bằng chứng: tải lên, thấy tên tệp và liên kết tải về, gửi cùng lần lưu (TSK-146)', async () => {
    const path = `.sdlc/stages/S6/evidence/files/${'a'.repeat(64)}.png`;
    const r = open(
      <ManualResult />,
      `${P}/runs/2/results/TC-AB-003`,
      '/p/:projectId/stage/6/runs/:seq/results/:tc',
      {
        [`POST ${S6}/evidence`]: { status: 201, body: { path, sha256: 'a'.repeat(64) } },
        [`PUT ${S6}/runs/2/results/TC-AB-003`]: (body: unknown) => ({
          status: 200,
          body: res('TC-AB-003', 'pass', {
            manual: true,
            steps: (body as { steps: TcResult['steps'] }).steps,
            evidence: (body as { evidence: string[] }).evidence,
          }),
        }),
      },
    );
    await stateIs('default');
    const input = main().querySelector('input[type="file"]') as HTMLInputElement;
    // Loại không nhận: báo lỗi, không gọi máy chủ.
    fireEvent.change(input, { target: { files: [new File(['MZ'], 'chay.exe')] } });
    await screen.findByRole('alert');
    expect(r.server.calls.some((c) => c.method === 'POST')).toBe(false);
    fireEvent.change(input, {
      target: { files: [new File([new Uint8Array([0x89, 0x50])], 'man-hinh.png')] },
    });
    const link = await screen.findByRole('link', { name: `${'a'.repeat(64)}.png` });
    expect(link.getAttribute('href')).toBe(
      `/api/v1/projects/SDLC-STUDIO/s6/evidence/files%2F${'a'.repeat(64)}.png`,
    );
    const steps = main().querySelectorAll('[data-step]');
    for (const st of steps) fireEvent.click(within(st as HTMLElement).getByLabelText('Đạt'));
    fireEvent.click(screen.getByRole('button', { name: 'Lưu kết quả' }));
    await screen.findByText('Đã lưu kết quả. Kết quả TC: Đạt.');
    expect(r.server.calls.find((c) => c.method === 'PUT')?.body).toMatchObject({
      evidence: [path],
    });
    // Bỏ tệp khỏi danh sách.
    fireEvent.click(screen.getByRole('button', { name: `Bỏ tệp ${'a'.repeat(64)}.png` }));
    expect(screen.queryByRole('link', { name: `${'a'.repeat(64)}.png` })).toBeNull();
  });

  it('DEF-P4-052: bước Không đạt cần nhận xét (câu ERR-S6-06); lưu gửi từng bước; mở Ghi DEF điền sẵn', async () => {
    const r = open(
      <ManualResult />,
      `${P}/runs/2/results/TC-AB-003`,
      '/p/:projectId/stage/6/runs/:seq/results/:tc',
      {
        [`PUT ${S6}/runs/2/results/TC-AB-003`]: (body: unknown) => ({
          status: 200,
          body: res('TC-AB-003', 'fail', {
            manual: true,
            steps: (body as { steps: TcResult['steps'] }).steps,
          }),
        }),
      },
    );
    await stateIs('default');
    const step1 = main().querySelector('[data-step="1"]') as HTMLElement;
    const step2 = main().querySelector('[data-step="2"]') as HTMLElement;
    expect(within(step2).getByText('Chọn Không sửa')).toBeTruthy();
    fireEvent.click(within(step1).getByLabelText('Đạt'));
    fireEvent.click(within(step2).getByLabelText('Không đạt'));
    fireEvent.click(screen.getByRole('button', { name: 'Lưu kết quả' }));
    // DEF-P4-052: nhận xét trống báo câu ERR-S6-06; sai độ dài báo cỡ kèm mã
    await screen.findByText('Cần nhập nhận xét cho bước không đạt (ERR-S6-06)');
    expect(r.server.calls.some((c) => c.method === 'PUT')).toBe(false);
    fireEvent.change(within(step2).getByLabelText('Nhận xét'), { target: { value: 'lỗi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu kết quả' }));
    await screen.findByText('Nhận xét cần 5 đến 2.000 ký tự (đang có 3). (ERR-S6-06)');
    expect(r.server.calls.some((c) => c.method === 'PUT')).toBe(false);
    fireEvent.change(within(step2).getByLabelText('Nhận xét'), {
      target: { value: 'Không báo cần lý do' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu kết quả' }));
    await screen.findByText('Đã lưu kết quả. Kết quả TC: Không đạt.');
    expect(r.server.calls.find((c) => c.method === 'PUT')?.body).toEqual({
      steps: [
        { step: 1, outcome: 'pass' },
        { step: 2, outcome: 'fail', message: 'Không báo cần lý do' },
      ],
      evidence: [],
    });
    const link = screen.getByRole('link', { name: 'Ghi DEF từ bước không đạt' });
    const q = new URLSearchParams(link.getAttribute('href')?.split('?')[1]);
    expect([q.get('tc'), q.get('requirement'), q.get('build'), q.get('repro')]).toEqual([
      'TC-AB-003',
      'FR-AB-02',
      B,
      '2. Chọn Không sửa (Không báo cần lý do)',
    ]);
  });
});

describe('SCR-62 Sổ lỗi và chi tiết DEF', () => {
  const DEFS = [
    defect('DEF-001'),
    defect('DEF-002', { status: 'closed', severity: 'high' }),
    defect('DEF-003', {
      source: 'uat',
      tc: undefined,
      uatStep: 'UC-14.4#2',
      requirement: 'FR-AB-01',
    }),
  ];

  it('lọc theo trạng thái, đếm lỗi lọt, mở chi tiết và hoãn kèm lý do', async () => {
    const r = open(
      <Defects />,
      `${P}/defects/DEF-001?st=open`,
      '/p/:projectId/stage/6/defects/:def?',
      {
        [`GET ${S6}/defects`]: { status: 200, body: DEFS },
        [`POST ${S6}/defects/DEF-001/status`]: {
          status: 201,
          body: defect('DEF-001', { status: 'deferred' }),
        },
      },
    );
    await stateIs('default');
    expect(screen.getByText('Hiện 2 trên 3 DEF')).toBeTruthy();
    // Cột Tiêu đề ngay sau cột Mã như prototype SCR-62 (FR-S6-10).
    const heads = [...main().querySelectorAll('table.tbl thead th')].map((th) => th.textContent);
    expect(heads.slice(0, 2)).toEqual(['Mã', 'Tiêu đề']);
    const row = main().querySelector('tr[data-def="DEF-001"]') as HTMLElement;
    expect(row.querySelectorAll('td')[1]?.textContent).toBe('1. Mở danh sách');
    await screen.findByText('Lỗi lọt sau SIT: 1');
    const detail = screen.getByTestId('defect-detail');
    fireEvent.change(within(detail).getByLabelText('Chuyển sang'), {
      target: { value: 'deferred' },
    });
    const apply = within(detail).getByRole('button', { name: 'Áp dụng' }) as HTMLButtonElement;
    expect(apply.disabled).toBe(true);
    fireEvent.change(within(detail).getByLabelText(/Lý do/), {
      target: { value: 'Sửa ở bản 1.0.1 theo kế hoạch' },
    });
    expect(apply.disabled).toBe(false);
    fireEvent.click(apply);
    await waitFor(() =>
      expect(r.server.calls.find((c) => c.method === 'POST')?.body).toEqual({
        to: 'deferred',
        decisionReason: 'Sửa ở bản 1.0.1 theo kế hoạch',
      }),
    );
  });

  it('DEF-P4-013: người chỉ có quyền ký cổng 6 chuyển được DEF sang Hoãn (chỉ lựa chọn Hoãn)', async () => {
    const r = open(
      <Defects />,
      `${P}/defects/DEF-001?st=open`,
      '/p/:projectId/stage/6/defects/:def?',
      {
        [`GET ${S6}/defects`]: { status: 200, body: DEFS },
        [`POST ${S6}/defects/DEF-001/status`]: {
          status: 201,
          body: defect('DEF-001', { status: 'deferred' }),
        },
      },
      USERS(['signer'], ['Trưởng nhóm kiểm thử']),
    );
    await stateIs('default');
    const detail = screen.getByTestId('defect-detail');
    await within(detail).findByTestId('sign-only');
    const select = within(detail).getByLabelText('Chuyển sang') as HTMLSelectElement;
    expect(select.disabled).toBe(false);
    expect([...select.options].map((o) => o.value)).toEqual(['', 'deferred']);
    fireEvent.change(select, { target: { value: 'deferred' } });
    fireEvent.change(within(detail).getByLabelText(/Lý do/), {
      target: { value: 'Sửa ở bản 1.0.1 theo kế hoạch' },
    });
    fireEvent.click(within(detail).getByRole('button', { name: 'Áp dụng' }));
    await waitFor(() =>
      expect(r.server.calls.find((c) => c.method === 'POST')?.body).toMatchObject({
        to: 'deferred',
      }),
    );
  });

  it('Ghi DEF từ địa chỉ điền sẵn rồi mở DEF mới', async () => {
    const r = open(
      <Defects />,
      `${P}/defects${newDefectQuery({ tc: 'TC-AB-004', requirement: 'FR-AB-02', build: B, reproSteps: '1. Lưu ở SCR-01' })}`,
      '/p/:projectId/stage/6/defects/:def?',
      {
        [`GET ${S6}/defects`]: { status: 200, body: [] },
        [`POST ${S6}/defects`]: { status: 201, body: defect('DEF-004') },
      },
    );
    await stateIs('default');
    // DEF-P4-016: tiêu đề bắt buộc.
    fireEvent.change(screen.getByLabelText(/^Tiêu đề/), { target: { value: 'Lưu không được' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu DEF' }));
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe(`${P}/defects/DEF-004`),
    );
    expect(r.server.calls.find((c) => c.method === 'POST')?.body).toEqual({
      title: 'Lưu không được',
      build: B,
      reproSteps: '1. Lưu ở SCR-01',
      source: 'sit',
      outOfScope: false,
      tc: 'TC-AB-004',
      requirement: 'FR-AB-02',
    });
  });

  it('DEF-P4-056: Lưu DEF bấm được; thiếu mã yêu cầu báo ERR-S6-05, tiêu đề và bước tái hiện sai độ dài báo tại trường, không gọi máy chủ', async () => {
    const r = open(
      <Defects />,
      `${P}/defects${newDefectQuery({ tc: 'TC-AB-004', requirement: '', build: B, reproSteps: 'Mở màn' })}`,
      '/p/:projectId/stage/6/defects/:def?',
      {
        [`GET ${S6}/defects`]: { status: 200, body: [] },
        [`POST ${S6}/defects`]: { status: 201, body: defect('DEF-004') },
      },
    );
    await stateIs('default');
    fireEvent.change(screen.getByLabelText(/^Tiêu đề/), { target: { value: 'Lỗi.' } });
    const save = screen.getByRole('button', { name: 'Lưu DEF' }) as HTMLButtonElement;
    expect(save.disabled).toBe(false);
    fireEvent.click(save);
    await screen.findByText('Cần ghi mã yêu cầu hoặc tạo CR (ERR-S6-05)');
    expect(screen.getByText('Tiêu đề cần 5 đến 150 ký tự (đang có 4).')).toBeTruthy();
    expect(screen.getByText('Bước tái hiện cần 10 đến 5.000 ký tự (đang có 6).')).toBeTruthy();
    expect(r.server.calls.some((c) => c.method === 'POST')).toBe(false);
    // Ngoài yêu cầu mà không có mã CR: câu ERR-S6-05 ở ô Mã CR
    fireEvent.click(screen.getByLabelText(/^Ngoài yêu cầu/));
    fireEvent.click(save);
    expect(
      within(screen.getByLabelText(/^Mã CR/).closest('.field') as HTMLElement).getByText(
        'Cần ghi mã yêu cầu hoặc tạo CR (ERR-S6-05)',
      ),
    ).toBeTruthy();
    expect(r.server.calls.some((c) => c.method === 'POST')).toBe(false);
  });

  it('sổ lỗi trống', async () => {
    open(<Defects />, `${P}/defects`, '/p/:projectId/stage/6/defects/:def?', {
      [`GET ${S6}/defects`]: { status: 200, body: [] },
    });
    await stateIs('empty');
    expect(screen.getByText('Sổ lỗi đang trống')).toBeTruthy();
  });
});

describe('SCR-63 Phiên UAT', () => {
  it('ERR-S6-02 khi còn DEF chặn; ghi kết quả từng bước và Ghi DEF bước không đạt', async () => {
    let blocked = true;
    const r = open(<Uat />, `${P}/uat/UC-14.4?build=${B}`, '/p/:projectId/stage/6/uat/:uc?', {
      [`GET ${S6}/uat`]: { status: 200, body: { scripts: SCRIPTS, results: [] } },
      [`POST ${S6}/uat/UC-14.4/start`]: () =>
        blocked
          ? {
              status: 422,
              body: {
                code: 'ERR-S6-02',
                message: 'Còn DEF mức Nghiêm trọng hoặc Cao: DEF-002',
                details: { defects: 'DEF-002' },
              },
            }
          : {
              status: 201,
              body: {
                uc: 'UC-14.4',
                build: B,
                steps: [],
                recordedBy: 'minh-an',
                recordedAt: '2026-12-02T01:00:00Z',
              },
            },
      [`PUT ${S6}/uat/UC-14.4`]: (body: unknown) => ({
        status: 200,
        body: {
          uc: 'UC-14.4',
          build: B,
          steps: (body as { steps: unknown }).steps,
          recordedBy: 'minh-an',
          recordedAt: '2026-12-02T01:00:00Z',
        },
      }),
    });
    await stateIs('default');
    const row = main().querySelector('tr[data-uc="UC-14.4"]') as HTMLElement;
    expect(within(row).getByText('Chưa làm')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu phiên UAT' }));
    // DEF-P4-001, DEF-P4-002: câu ERR-S6-02 của danh mục kèm danh sách mã DEF từ `details`.
    await screen.findByText('Còn lỗi mức Nghiêm trọng hoặc Cao chưa đóng');
    expect(screen.getByTestId('err-details').textContent).toBe('Lỗi: DEF-002');
    blocked = false;
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu phiên UAT' }));
    const session = await screen.findByTestId('uat-session');
    await within(session).findByText('Bước 1 · FR-S4-09');
    const step2 = session.querySelector('[data-step="2"]') as HTMLElement;
    fireEvent.click(within(step2).getByLabelText('Không đạt'));
    fireEvent.change(within(step2).getByLabelText('Nhận xét'), {
      target: { value: 'Nhận xét không hiện' },
    });
    fireEvent.click(within(session).getByRole('button', { name: 'Lưu kết quả' }));
    await screen.findByText('Đã lưu kết quả: 1 / 2 bước.');
    expect(r.server.calls.find((c) => c.method === 'PUT')?.body).toEqual({
      build: B,
      steps: [{ step: 2, outcome: 'fail', message: 'Nhận xét không hiện' }],
      evidence: [],
    });
    const link = within(session).getByRole('link', { name: 'Ghi DEF từ bước 2' });
    const q = new URLSearchParams(link.getAttribute('href')?.split('?')[1]);
    expect([q.get('uatStep'), q.get('source'), q.get('build')]).toEqual(['UC-14.4#2', 'uat', B]);
  });

  it('chưa có kịch bản UAT', async () => {
    open(<Uat />, `${P}/uat`, '/p/:projectId/stage/6/uat/:uc?', {
      [`GET ${S6}/uat`]: { status: 200, body: { scripts: [], results: [] } },
    });
    await stateIs('empty');
    expect(screen.getByText('Chưa có kịch bản UAT')).toBeTruthy();
  });
});

describe('SCR-64 Biên bản nghiệm thu', () => {
  it('hiện 5 mục, lập lại cho bản build, xuất DOCX, nộp vào cổng 6', async () => {
    const r = open(<Acceptance />, `${P}/acceptance`, '/p/:projectId/stage/6/acceptance', {
      [`POST ${S6}/acceptance`]: { status: 201, body: { ...ACC_DOC, version: '0.2' } },
      [`POST ${API}/exports`]: {
        status: 201,
        body: { id: 'exp-1', fileName: 'TEST-NGHIEM-THU.docx' },
      },
    });
    await stateIs('default');
    expect(screen.getByText('Chấp nhận bản build.')).toBeTruthy();
    expect(screen.queryByText('Bảng ghi nhận thay đổi')).toBeNull();
    expect(screen.getByText('Phiên bản 0.2 · bản build 1.0.0-rc.3')).toBeTruthy();
    expect((screen.getByLabelText(/Bản build UAT/) as HTMLInputElement).value).toBe('1.0.0-rc.3');
    fireEvent.click(screen.getByRole('button', { name: 'Lập lại biên bản' }));
    await screen.findByText('Đã lập biên bản, phiên bản 0.2.');
    expect(r.server.calls.find((c) => c.path === `${S6}/acceptance`)?.body).toEqual({
      build: '1.0.0-rc.3',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Xuất DOCX' }));
    await waitFor(() =>
      expect(r.server.calls.find((c) => c.path === `${API}/exports`)?.body).toEqual({
        kind: 'document',
        docId: 'TEST-NGHIEM-THU',
        format: 'docx',
        language: 'vi',
      }),
    );
    expect(screen.getByRole('link', { name: 'Nộp vào cổng 6' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/gate/6/checks',
    );
  });

  it('chưa lập biên bản', async () => {
    open(<Acceptance />, `${P}/acceptance`, '/p/:projectId/stage/6/acceptance', {
      [`GET ${API}/documents`]: { status: 200, body: [TC_DOC] },
    });
    await stateIs('empty');
    expect(screen.getByText('Chưa lập biên bản nghiệm thu')).toBeTruthy();
  });
});
