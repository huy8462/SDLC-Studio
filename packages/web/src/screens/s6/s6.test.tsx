// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';

import { createApiClient } from '../../api/client.js';
import type { DocumentMeta, DocumentView } from '../../api/endpoints.js';
import { createQueryClient, Providers } from '../../App.js';
import { createI18n, type Language } from '../../i18n.js';
import { fakeServer, installDomShims, SESSION, type Handlers } from '../../test/render.js';
import { Coverage, coverageEmpty } from './Coverage.js';
import {
  allTestCases,
  approvalStates,
  cellDisplay,
  coverageRowsOf,
  coverageStats,
  expectedEditProblem,
  filterTestCases,
  lastResultOf,
  numberedParts,
  planContentOf,
  planViewOf,
  reasonLength,
  reasonValid,
  stepsOf,
  templateOf,
  testCasesOf,
  testLeadRoles,
  type TestCaseRow,
} from './s6-text.js';
import { TestCases } from './TestCases.js';
import { TestPlan } from './TestPlan.js';

afterEach(cleanup);

const API = '/projects/SDLC-STUDIO';
const S6 = `${API}/s6`;
const P = '/p/SDLC-STUDIO/stage/6';
const COMMIT_A = 'a'.repeat(40);
const COMMIT_B = 'b'.repeat(40);
const COMMIT_C = 'c'.repeat(40);

/** Phần tử thứ `i`; không có thì test hỏng ngay. */
function nth<T>(xs: readonly T[], i: number): T {
  const x = xs[i];
  if (x === undefined) throw new Error(`thiếu phần tử ${i}`);
  return x;
}

/** Mục lục của một tệp nguồn như máy chủ tính (tiêu đề `#`, mục cha bao mục con). */
function sectionsOf(source: string) {
  const lines = source.split('\n');
  const heads = lines.flatMap((l, i) => {
    const m = /^(#{1,6})\s+(.*)$/.exec(l);
    return m ? [{ level: (m[1] ?? '').length, title: m[2] ?? '', line: i + 1 }] : [];
  });
  return heads.map((h, i) => {
    const next = heads.slice(i + 1).find((x) => x.level <= h.level);
    return {
      id: `${i}/${h.title.toLowerCase().replace(/\s+/g, '-')}`,
      title: h.title,
      level: h.level,
      lineStart: h.line,
      lineEnd: next ? next.line - 1 : lines.length,
      hash: 'h'.repeat(64),
    };
  });
}

const PLAN = `---
sdlc: 1
id: TEST-KH
type: TEST
stage: 6
title: Kế hoạch kiểm thử
language: vi
version: "0.1"
template: test-plan@1
---

# Kế hoạch kiểm thử

## 1. Phạm vi

FR-AB-01, BR-AB-21 của Pha 1; hiệu năng thuộc giai đoạn 7.

## 2. Môi trường

| Môi trường | Dùng cho | Dữ liệu |
|---|---|---|
| sit-local | SIT | Dữ liệu mẫu |

## 3. Tiêu chí vào

- Cổng 5 đã ký

## 4. Tiêu chí ra

- 100 % TC Bắt buộc có kết quả

## 5. Điểm mở

Không có điểm mở.
`;

const tcRow = (cells: readonly string[]) => `| ${cells.join(' | ')} |`;
const TC_HEADER =
  '| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |\n|---|---|---|---|---|---|---|---|---|';
const TC1 = [
  'TC-AB-001',
  'FR-AB-01, BR-AB-21',
  'Có điểm mở',
  'Tuổi = 89',
  '1. Mở danh sách. 2. Xem cột cờ',
  'Không gắn cờ',
  'Thuận',
  'Tự động',
  'Bắt buộc',
];
const TC2 = [
  'TC-AB-002',
  'BR-AB-21',
  'Có điểm mở',
  'Tuổi = 90',
  '1. Mở danh sách. 2. Xem cột cờ',
  '1. Danh sách hiện. 2. Không gắn cờ',
  'Biên',
  'Tự động',
  'Bắt buộc',
];
const TC3 = [
  'TC-AB-003',
  'BR-AB-21, ERR-AB-01',
  'Có điểm mở',
  'Tuổi = 91',
  'Mở danh sách',
  'Gắn cờ<br>kèm ERR-AB-01',
  'Biên',
  'Thủ công',
  'Nên có',
];

const tcDoc = (rows: readonly (readonly string[])[]) => `---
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

## 1. Bảng TC

<!-- sdlc:table declares=TC -->
${TC_HEADER}
${rows.map(tcRow).join('\n')}
`;

/** Bộ test case hiện tại: TC-AB-001 đã sửa kết quả mong đợi sau khi duyệt, TC-AB-003 mới thêm. */
const TC_SOURCE = tcDoc([TC1.map((c, i) => (i === 5 ? 'Không gắn cờ đỏ' : c)), TC2, TC3]);
/** Bộ test case tại commit duyệt. */
const TC_BASELINE = tcDoc([TC1, TC2]);

const doc = (
  docId: string,
  title: string,
  status: DocumentMeta['status'] = 'draft',
): DocumentMeta => ({
  docId,
  type: 'TEST',
  stage: 6,
  language: 'vi',
  title,
  version: '0.1',
  status,
  contentCommit: COMMIT_C,
});
const PLAN_DOC = doc('TEST-KH', 'Kế hoạch kiểm thử', 'awaiting_sign');
const TC_DOC = doc('TEST-TC-AB', 'Test case nhóm AB');
const viewOf = (d: DocumentMeta, source: string): DocumentView => ({
  document: d,
  sections: sectionsOf(source),
  blob: 'f'.repeat(40),
  violationCounts: {},
  openItems: [],
  source,
});

const APPROVAL = {
  approvedBy: 'quoc-bao',
  approvedAt: '2026-11-26T09:15:00Z',
  commit: COMMIT_A,
  expectedEdits: [
    { tc: 'TC-AB-001', commit: COMMIT_B, oldValue: 'Không gắn cờ', newValue: 'Không gắn cờ đỏ' },
  ],
};

const USERS = (permissions: string[], signRoles: string[] = []) => ({
  status: 200,
  body: {
    users: [
      { id: 'minh-an', displayName: 'Minh An' },
      { id: 'quoc-bao', displayName: 'Quốc Bảo' },
    ],
    roles: [{ userId: 'minh-an', permissions, signRoles }],
  },
});
const PROJECT = {
  status: 200,
  body: {
    code: 'SDLC-STUDIO',
    name: 'SDLC Studio',
    currentPhase: 1,
    gates: [{ gate: 6, signRoles: ['Trưởng nhóm kiểm thử', 'Đơn vị nghiệp vụ'] }],
  },
};
const NEVER = () => new Promise<Response>(() => undefined);

const DOC_HANDLERS: Handlers = {
  [`GET ${API}/documents`]: { status: 200, body: [PLAN_DOC, TC_DOC] },
  [`GET ${API}/documents/TEST-KH`]: { status: 200, body: viewOf(PLAN_DOC, PLAN) },
  [`GET ${API}/documents/TEST-TC-AB`]: { status: 200, body: viewOf(TC_DOC, TC_SOURCE) },
};

function Probe() {
  return <div data-testid="location">{useLocation().pathname + useLocation().search}</div>;
}

interface OpenOptions {
  readonly path: string;
  readonly route: string;
  readonly handlers: Handlers;
  /** Trả lời `getDocument` có `commit` (bộ test case tại commit duyệt). */
  readonly atCommit?: (docId: string, commit: string) => { status: number; body?: unknown };
  readonly lang?: Language;
}

/** Như `renderScreen`, thêm trả lời riêng cho `getDocument` đọc tại một commit. */
function open(ui: ReactNode, o: OpenOptions) {
  installDomShims();
  const server = fakeServer({
    'GET /session': SESSION,
    [`GET ${API}`]: PROJECT,
    [`GET ${API}/users`]: USERS(['author', 'signer'], ['Trưởng nhóm kiểm thử']),
    [`GET ${API}/documents/TEST-KH/versions`]: {
      status: 200,
      body: {
        versions: [
          { version: '0.1', commit: COMMIT_C, at: '2026-11-25T08:00:00Z', authorName: 'Thu Hà' },
        ],
      },
    },
    ...o.handlers,
  });
  const atCommit: { docId: string; commit: string }[] = [];
  const fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://127.0.0.1');
    const commit = url.searchParams.get('commit');
    const m = /\/documents\/([^/]+)$/.exec(url.pathname);
    if (commit !== null && m?.[1] && o.atCommit) {
      atCommit.push({ docId: decodeURIComponent(m[1]), commit });
      const r = o.atCommit(decodeURIComponent(m[1]), commit);
      return new Response(r.body === undefined ? null : JSON.stringify(r.body), {
        status: r.status,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return server.fetch(input, init);
  }) as typeof globalThis.fetch;
  const api = createApiClient({ fetch, timeoutMs: 1000 });
  render(
    <Providers api={api} i18n={createI18n(o.lang ?? 'vi')} queryClient={createQueryClient()}>
      <MemoryRouter initialEntries={[o.path]}>
        <Routes>
          <Route path={o.route} element={ui} />
          <Route path="*" element={null} />
        </Routes>
        <Probe />
      </MemoryRouter>
    </Providers>,
  );
  return { calls: server.calls, atCommit };
}

const main = () => screen.getByRole('main');
const stateIs = (s: string) => waitFor(() => expect(main().getAttribute('data-state')).toBe(s));
const posts = (calls: readonly { method: string; path: string; body: unknown }[]) =>
  calls.filter((c) => c.method === 'POST');

// ---------------------------------------------------------------------------------------------

describe('quy tắc của SCR-57 đến SCR-59', () => {
  it('bảng TC: 9 cột, phân loại tiếng Việt, ô <br>, mã đầu tiên gặp', () => {
    const tcs = testCasesOf('TEST-TC-AB', TC_SOURCE);
    expect(tcs.map((c) => [c.code, c.kind, c.run, c.priority])).toEqual([
      ['TC-AB-001', 'positive', 'auto', 'must'],
      ['TC-AB-002', 'boundary', 'auto', 'must'],
      ['TC-AB-003', 'boundary', 'manual', 'should'],
    ]);
    expect(nth(tcs, 2).sources).toEqual(['BR-AB-21']);
    expect(nth(tcs, 2).sourcesText).toBe('BR-AB-21, ERR-AB-01');
    expect(cellDisplay(nth(tcs, 2).expected)).toBe('Gắn cờ\nkèm ERR-AB-01');
    const dup = {
      ...viewOf(doc('TEST-TC-ZZ', 'Trùng'), tcDoc([TC1])),
    };
    const all = allTestCases([viewOf(TC_DOC, TC_SOURCE), dup]);
    expect(all.map((c) => `${c.docId}:${c.code}`)).toEqual([
      'TEST-TC-AB:TC-AB-001',
      'TEST-TC-AB:TC-AB-002',
      'TEST-TC-AB:TC-AB-003',
    ]);
    // Bảng không khai báo TC thì không đọc.
    expect(testCasesOf('X', `${TC_HEADER}\n${tcRow(TC1)}`)).toEqual([]);
  });

  it('bảng bước: tách "1. ... 2. ...", kết quả mong đợi theo bước hoặc ở bước cuối', () => {
    expect(numberedParts('1. Mở danh sách. 2. Xem cột cờ')).toEqual([
      { n: 1, text: 'Mở danh sách.' },
      { n: 2, text: 'Xem cột cờ' },
    ]);
    expect(numberedParts('Tuổi = 90. Xem')).toEqual([{ n: 1, text: 'Tuổi = 90. Xem' }]);
    expect(numberedParts('')).toEqual([]);
    const [one, two, three] = testCasesOf('T', TC_SOURCE) as [
      TestCaseRow,
      TestCaseRow,
      TestCaseRow,
    ];
    expect(stepsOf(one)).toEqual([
      { n: 1, action: 'Mở danh sách.', expected: '' },
      { n: 2, action: 'Xem cột cờ', expected: 'Không gắn cờ đỏ' },
    ]);
    expect(stepsOf(two).map((s) => s.expected)).toEqual(['Danh sách hiện.', 'Không gắn cờ']);
    expect(stepsOf(three)).toEqual([
      { n: 1, action: 'Mở danh sách', expected: 'Gắn cờ\nkèm ERR-AB-01' },
    ]);
  });

  it('bộ lọc theo mã yêu cầu, loại, cách chạy', () => {
    const tcs = testCasesOf('T', TC_SOURCE);
    const codes = (f: Parameters<typeof filterTestCases>[1]) =>
      filterTestCases(tcs, f).map((c) => c.code);
    expect(codes({ requirement: 'fr-ab-01', kind: '', run: '' })).toEqual(['TC-AB-001']);
    expect(codes({ requirement: 'ERR-AB', kind: '', run: '' })).toEqual(['TC-AB-003']);
    expect(codes({ requirement: '', kind: 'boundary', run: 'auto' })).toEqual(['TC-AB-002']);
    expect(codes({ requirement: ' ', kind: '', run: 'manual' })).toEqual(['TC-AB-003']);
  });

  it('trạng thái duyệt từng TC so với commit duyệt; sửa có ghi lịch sử vẫn là Đã duyệt (BR-S6-05)', () => {
    const current = testCasesOf('T', TC_SOURCE);
    const baseline = testCasesOf('T', TC_BASELINE);
    const states = approvalStates(current, baseline, APPROVAL.expectedEdits);
    expect([...states]).toEqual([
      ['TC-AB-001', 'approved'],
      ['TC-AB-002', 'approved'],
      ['TC-AB-003', 'pending'],
    ]);
    // Sửa kết quả mong đợi không qua editExpectedResult: chờ duyệt (CHK-S6-08 cũng gắn cờ).
    expect(approvalStates(current, baseline, []).get('TC-AB-001')).toBe('pending');
    // Sửa cột khác sau khi duyệt: chờ duyệt.
    const changed = testCasesOf('T', tcDoc([TC1.map((c, i) => (i === 3 ? 'Tuổi = 88' : c))]));
    expect(approvalStates(changed, baseline).get('TC-AB-001')).toBe('pending');
    // Chưa duyệt lần nào: mọi TC chờ duyệt.
    expect([...approvalStates(current, undefined).values()]).toEqual([
      'pending',
      'pending',
      'pending',
    ]);
  });

  it('lý do sửa kết quả mong đợi 10 đến 2.000 ký tự như máy chủ đếm (BR-S6-05)', () => {
    expect(reasonValid('x'.repeat(9))).toBe(false);
    expect(reasonValid('x'.repeat(10))).toBe(true);
    expect(reasonValid('x'.repeat(2000))).toBe(true);
    expect(reasonValid('x'.repeat(2001))).toBe(false);
    // Ngắt dòng thành một dấu cách, khoảng trắng hai đầu không tính, đếm theo ký tự.
    expect(reasonLength('  ab\r\ncd  ')).toBe(5);
    expect(reasonLength('😀'.repeat(10))).toBe(10);
    expect(expectedEditProblem('Gắn cờ<br>kèm', ' ', 'x'.repeat(10))).toBe('empty');
    expect(expectedEditProblem('Gắn cờ<br>kèm', 'Gắn cờ\nkèm', 'x'.repeat(10))).toBe('unchanged');
    expect(expectedEditProblem('A', 'B', 'ngắn')).toBe('reason');
    expect(expectedEditProblem('A', 'B', 'Khớp bảng ERR của SRS')).toBeUndefined();
  });

  it('vai trò duyệt: vai trò ký "kiểm thử" của cổng 6, không có thì mọi vai trò ký của cổng 6', () => {
    expect(testLeadRoles(PROJECT.body.gates)).toEqual(['Trưởng nhóm kiểm thử']);
    expect(testLeadRoles([{ gate: 6, signRoles: ['QA lead', 'Business'] }])).toEqual([
      'QA lead',
      'Business',
    ]);
    expect(testLeadRoles([{ gate: 5, signRoles: ['Test'] }])).toEqual([]);
  });

  it('kế hoạch kiểm thử: nhận theo template, chia mục phạm vi, môi trường, tiêu chí vào và ra', () => {
    expect(templateOf(PLAN)).toBe('test-plan@1');
    expect(templateOf('# Không có phần đầu')).toBeUndefined();
    const plan = viewOf(PLAN_DOC, PLAN);
    const tcs = viewOf(TC_DOC, TC_SOURCE);
    expect(planViewOf([tcs, plan])?.document.docId).toBe('TEST-KH');
    expect(planViewOf([tcs])).toBeUndefined();
    const c = planContentOf(plan);
    expect(c.parts.scope?.markdown).toBe(
      'FR-AB-01, BR-AB-21 của Pha 1; hiệu năng thuộc giai đoạn 7.',
    );
    expect(c.parts.environment?.markdown).toContain('| sit-local | SIT | Dữ liệu mẫu |');
    expect(c.parts.entry?.title).toBe('Tiêu chí vào');
    expect(c.parts.exit?.markdown).toBe('- 100 % TC Bắt buộc có kết quả');
    expect(c.others.map((o) => o.title)).toEqual(['Điểm mở']);
  });

  it('ma trận độ phủ: đọc dòng, số mã có TC theo loại, kết quả lần chạy (BR-S6-21: BR một ngưỡng cần 3 TC)', () => {
    const rows = coverageRowsOf([
      {
        code: 'FR-AB-01',
        kind: 'FR',
        docId: 'SRS',
        tcCount: 1,
        tcs: ['TC-AB-001'],
        missing: false,
        belowMinimum: false,
      },
      // 1 + 2 × G + N với G = 1, N = 0: 3 TC.
      {
        code: 'BR-AB-21',
        kind: 'BR',
        docId: 'SRS',
        tcCount: 2,
        tcs: ['TC-AB-001', 'TC-AB-002'],
        minimum: 3,
        missing: false,
        belowMinimum: true,
      },
      { code: 'BR-AB-22', kind: 'BR', docId: 'SRS', tcCount: 0, tcs: [], minimum: 1 },
      { code: 'NFR-01', kind: 'NFR', tcCount: 0 },
      'rác',
    ]);
    expect(
      rows.map((r) => [r.code, r.tcCount, r.minimum ?? null, r.missing, r.belowMinimum]),
    ).toEqual([
      ['FR-AB-01', 1, null, false, false],
      ['BR-AB-21', 2, 3, false, true],
      ['BR-AB-22', 0, 1, true, true],
    ]);
    expect(coverageStats(rows)).toEqual([
      { kind: 'FR', covered: 1, total: 1 },
      { kind: 'BR', covered: 1, total: 2 },
      { kind: 'SCR', covered: 0, total: 0 },
      { kind: 'API', covered: 0, total: 0 },
    ]);
    expect(lastResultOf(nth(rows, 2))).toBe('noTc');
    expect(lastResultOf(nth(rows, 0))).toBe('notRun');
    expect(lastResultOf({ missing: false, lastResult: 'passed' })).toBe('passed');
    expect(lastResultOf({ missing: false, lastResult: 'Không đạt' })).toBe('failed');
    expect(coverageEmpty([])).toBe(true);
    expect(coverageEmpty([nth(rows, 2)])).toBe(true);
    expect(coverageEmpty(rows)).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------

const openPlan = (handlers: Handlers, lang?: Language) =>
  open(<TestPlan />, {
    path: `${P}/test-plan`,
    route: '/p/:projectId/stage/6/test-plan',
    handlers,
    ...(lang ? { lang } : {}),
  });

describe('SCR-57 Kế hoạch kiểm thử', () => {
  it('có dữ liệu: phạm vi, môi trường, tiêu chí vào và ra, trạng thái duyệt; nút sửa mở SCR-07', async () => {
    openPlan(DOC_HANDLERS);
    await stateIs('default');
    expect(main().getAttribute('data-scr')).toBe('SCR-57');
    expect(screen.getByRole('heading', { level: 1, name: 'Kế hoạch kiểm thử' })).toBeTruthy();
    const scope = screen.getByRole('region', { name: 'Phạm vi' });
    expect(within(scope).getByText(/hiệu năng thuộc giai đoạn 7/)).toBeTruthy();
    const env = screen.getByRole('region', { name: 'Môi trường' });
    expect(within(env).getByText('sit-local')).toBeTruthy();
    const criteria = screen.getByRole('region', { name: 'Tiêu chí vào và ra' });
    expect(within(criteria).getByRole('heading', { name: 'Tiêu chí vào' })).toBeTruthy();
    expect(within(criteria).getByText('100 % TC Bắt buộc có kết quả')).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Điểm mở' })).toBeTruthy();
    const approval = screen.getByRole('region', { name: 'Trạng thái duyệt' });
    expect(within(approval).getByText('Chờ ký')).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByTestId('plan-last-change').textContent).toMatch(/^Thu Hà · /),
    );
    expect(screen.getByRole('link', { name: 'Sửa kế hoạch' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/doc/TEST-KH',
    );
    expect(screen.getByRole('link', { name: 'Sang bảng test case' }).getAttribute('href')).toBe(
      `${P}/test-cases`,
    );
  });

  it('rỗng: chưa có kế hoạch, nút về không gian giai đoạn', async () => {
    openPlan({
      [`GET ${API}/documents`]: { status: 200, body: [TC_DOC] },
      [`GET ${API}/documents/TEST-TC-AB`]: { status: 200, body: viewOf(TC_DOC, TC_SOURCE) },
    });
    await stateIs('empty');
    expect(screen.getByRole('heading', { name: 'Chưa có kế hoạch kiểm thử' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Về không gian giai đoạn' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/stage/6',
    );
  });

  it('đang tải và lỗi tải (ERR-PRJ-06, thử lại)', async () => {
    openPlan({ [`GET ${API}/documents`]: NEVER });
    await stateIs('loading');
    expect(screen.getByRole('status').textContent).toBe('Đang tải dữ liệu');
    cleanup();
    const { calls } = openPlan({ [`GET ${API}/documents`]: { status: 500 } });
    await stateIs('error');
    const alert = screen.getByRole('alert');
    expect(alert.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-PRJ-06');
    fireEvent.click(within(alert).getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(calls.filter((c) => c.path === `${API}/documents`).length).toBe(2));
  });

  it('tiếng Anh', async () => {
    openPlan(DOC_HANDLERS, 'en');
    await stateIs('default');
    expect(screen.getByRole('heading', { level: 1, name: 'Test plan' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Entry and exit criteria' })).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------------------------

const openCases = (
  handlers: Handlers,
  path = `${P}/test-cases`,
  atCommit: OpenOptions['atCommit'] = (docId) =>
    docId === 'TEST-TC-AB'
      ? { status: 200, body: viewOf(TC_DOC, TC_BASELINE) }
      : { status: 404, body: { code: 'SYS-03', message: 'không có' } },
) =>
  open(<TestCases />, {
    path,
    route: '/p/:projectId/stage/6/test-cases/:tc?',
    handlers: {
      ...DOC_HANDLERS,
      [`GET ${S6}/test-cases/approval`]: { status: 200, body: APPROVAL },
      ...handlers,
    },
    atCommit,
  });

const row = (code: string) => {
  const el = document.querySelector(`tr[data-tc="${code}"]`);
  if (!(el instanceof HTMLElement)) throw new Error(`không thấy ${code}`);
  return el;
};
const detail = () => {
  const el = document.querySelector('section[data-tc]');
  if (!(el instanceof HTMLElement)) throw new Error('không thấy chi tiết TC');
  return el;
};

describe('SCR-58 Bảng test case', () => {
  it('bảng TC với mã yêu cầu, loại, cách chạy, ưu tiên, trạng thái duyệt so với commit duyệt', async () => {
    const { atCommit } = openCases({});
    await stateIs('default');
    expect(main().getAttribute('data-scr')).toBe('SCR-58');
    expect(atCommit).toEqual([
      { docId: 'TEST-KH', commit: COMMIT_A },
      { docId: 'TEST-TC-AB', commit: COMMIT_A },
    ]);
    expect(screen.getByText('Hiện 3 trên 3 TC')).toBeTruthy();
    expect(within(row('TC-AB-001')).getByText('Đã duyệt')).toBeTruthy();
    expect(within(row('TC-AB-003')).getByText('Chờ duyệt')).toBeTruthy();
    expect(within(row('TC-AB-003')).getByText('Thủ công')).toBeTruthy();
    expect(within(row('TC-AB-003')).getByText('Nên có')).toBeTruthy();
    expect(
      within(row('TC-AB-003')).getByRole('link', { name: 'ERR-AB-01' }).getAttribute('href'),
    ).toBe('/p/SDLC-STUDIO/trace/codes/ERR-AB-01');
    expect(screen.getByText('1 TC chờ duyệt')).toBeTruthy();
    expect(screen.getByTestId('approval-line').textContent).toContain('Quốc Bảo');
    expect(screen.getByTestId('approval-line').textContent).toContain('aaaaaaa');
    // Người dùng giữ cả quyền soạn và vai trò Trưởng nhóm kiểm thử: không có nút bị khóa.
    expect(screen.queryByTestId('role-notice')).toBeNull();
    // Chi tiết TC đầu: bảng bước và lịch sử sửa kết quả mong đợi.
    expect(detail().getAttribute('data-tc')).toBe('TC-AB-001');
    const steps = within(detail()).getByRole('region', { name: 'Các bước của TC-AB-001' });
    expect(within(steps).getAllByRole('row')).toHaveLength(3);
    const history = within(detail()).getByRole('list', { name: 'Lịch sử sửa kết quả mong đợi' });
    expect(history.textContent).toContain('«Không gắn cờ» → «Không gắn cờ đỏ»');
    expect(history.textContent).toContain('commit bbbbbbb');
    expect(screen.getByRole('link', { name: 'Xem ma trận độ phủ' }).getAttribute('href')).toBe(
      `${P}/coverage`,
    );
  });

  it('lọc theo mã yêu cầu và loại giữ trong địa chỉ; mở chi tiết một TC', async () => {
    openCases({});
    await stateIs('default');
    fireEvent.change(screen.getByLabelText('Mã yêu cầu'), { target: { value: 'ERR-AB' } });
    await waitFor(() => expect(screen.getByText('Hiện 1 trên 3 TC')).toBeTruthy());
    expect(screen.getByTestId('location').textContent).toBe(`${P}/test-cases?req=ERR-AB`);
    fireEvent.change(screen.getByLabelText('Loại'), { target: { value: 'positive' } });
    await waitFor(() => expect(screen.getByTestId('filter-empty')).toBeTruthy());
    cleanup();
    openCases({}, `${P}/test-cases/TC-AB-003?kind=boundary`);
    await stateIs('default');
    expect(screen.getByText('Hiện 2 trên 3 TC')).toBeTruthy();
    expect(detail().getAttribute('data-tc')).toBe('TC-AB-003');
    expect(within(detail()).getByText('kèm ERR-AB-01', { exact: false })).toBeTruthy();
    expect(
      within(row('TC-AB-002')).getByRole('link', { name: 'TC-AB-002' }).getAttribute('href'),
    ).toBe(`${P}/test-cases/TC-AB-002?kind=boundary`);
  });

  it('sửa kết quả mong đợi sau khi duyệt: lý do 10 đến 2.000 ký tự, gửi editExpectedResult (BR-S6-05)', async () => {
    const { calls } = openCases(
      {
        [`POST ${S6}/test-cases/TC-AB-003/expected`]: {
          status: 201,
          body: {
            tc: 'TC-AB-003',
            commit: COMMIT_C,
            oldValue: 'Gắn cờ<br>kèm ERR-AB-01',
            newValue: 'Gắn cờ đỏ',
          },
        },
      },
      `${P}/test-cases/TC-AB-003`,
    );
    await stateIs('default');
    fireEvent.click(within(detail()).getByRole('button', { name: 'Sửa' }));
    const form = await screen.findByTestId('edit-expected-form');
    const expected = within(form).getByLabelText(/Kết quả mong đợi mới/) as HTMLTextAreaElement;
    expect(expected.value).toBe('Gắn cờ\nkèm ERR-AB-01');
    // Không đổi: không gửi.
    fireEvent.click(within(form).getByRole('button', { name: 'Lưu' }));
    expect(
      await within(form).findByText('Kết quả mong đợi mới phải khác giá trị hiện tại.'),
    ).toBeTruthy();
    fireEvent.change(expected, { target: { value: 'Gắn cờ đỏ' } });
    const reason = within(form).getByLabelText(/Lý do sửa/);
    fireEvent.change(reason, { target: { value: 'x'.repeat(9) } });
    fireEvent.click(within(form).getByRole('button', { name: 'Lưu' }));
    expect(await within(form).findByText('Nhập lý do từ 10 đến 2.000 ký tự.')).toBeTruthy();
    expect(posts(calls)).toEqual([]);
    fireEvent.change(reason, { target: { value: 'Khớp ERR của SRS' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
    expect(nth(posts(calls), 0)).toEqual({
      method: 'POST',
      path: `${S6}/test-cases/TC-AB-003/expected`,
      body: { expected: 'Gắn cờ đỏ', reason: 'Khớp ERR của SRS' },
    });
    expect(
      await screen.findByText('Đã lưu kết quả mong đợi mới và ghi vào lịch sử sửa.'),
    ).toBeTruthy();
    expect(screen.queryByTestId('edit-expected-form')).toBeNull();
  });

  it('lỗi khi sửa: tài liệu đã ký (ERR-DOC-03) hiện trong biểu mẫu', async () => {
    openCases(
      {
        [`POST ${S6}/test-cases/TC-AB-001/expected`]: {
          status: 409,
          body: { code: 'ERR-DOC-03', message: 'đã ký' },
        },
      },
      `${P}/test-cases/TC-AB-001`,
    );
    await stateIs('default');
    fireEvent.click(within(detail()).getByRole('button', { name: 'Sửa' }));
    const form = await screen.findByTestId('edit-expected-form');
    fireEvent.change(within(form).getByLabelText(/Kết quả mong đợi mới/), {
      target: { value: 'Gắn cờ vàng' },
    });
    fireEvent.change(within(form).getByLabelText(/Lý do sửa/), {
      target: { value: 'Theo CR-001 đã duyệt' },
    });
    fireEvent.click(within(form).getByRole('button', { name: 'Lưu' }));
    const alert = await within(form).findByRole('alert');
    expect(alert.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-DOC-03');
  });

  it('chưa duyệt lần nào (SYS-03): mọi TC chờ duyệt, nút Sửa mở mục chứa TC trên SCR-07; duyệt gửi approveTestCases', async () => {
    let approved = false;
    const { calls, atCommit } = openCases(
      {
        [`GET ${S6}/test-cases/approval`]: () =>
          approved
            ? { status: 200, body: { ...APPROVAL, commit: COMMIT_C, expectedEdits: [] } }
            : { status: 404, body: { code: 'SYS-03', message: 'chưa duyệt' } },
        [`POST ${S6}/test-cases/approval`]: () => {
          approved = true;
          return { status: 201, body: { ...APPROVAL, commit: COMMIT_C, expectedEdits: [] } };
        },
      },
      `${P}/test-cases`,
      () => ({ status: 200, body: viewOf(TC_DOC, TC_SOURCE) }),
    );
    await stateIs('default');
    expect(atCommit).toEqual([]);
    expect(screen.getByText('3 TC chờ duyệt')).toBeTruthy();
    expect(screen.getByTestId('approval-line').textContent).toBe(
      'Bộ test case chưa được duyệt; người soạn sửa trực tiếp trong tài liệu.',
    );
    const edit = within(detail()).getByRole('link', { name: 'Sửa' });
    expect(edit.getAttribute('href')).toMatch(/^\/p\/SDLC-STUDIO\/doc\/TEST-TC-AB#s-1-1\.-b/);
    expect(within(detail()).getByTestId('history-empty').textContent).toBe(
      'Lịch sử bắt đầu ghi sau khi bộ test case được duyệt.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Duyệt test case' }));
    await waitFor(() =>
      expect(posts(calls).map((c) => c.path)).toEqual([`${S6}/test-cases/approval`]),
    );
    await waitFor(() =>
      expect(screen.getByText('Đã duyệt', { selector: '.ph .badge' })).toBeTruthy(),
    );
    expect(atCommit.every((c) => c.commit === COMMIT_C)).toBe(true);
  });

  it('đọc mốc duyệt lỗi (không phải SYS-03): trạng thái lỗi, không coi mọi TC là Chờ duyệt; thử lại thì đọc lại', async () => {
    let fail = true;
    openCases({}, `${P}/test-cases`, (docId) =>
      fail
        ? { status: 503, body: { code: 'SYS-01', message: 'lỗi' } }
        : docId === 'TEST-TC-AB'
          ? { status: 200, body: viewOf(TC_DOC, TC_BASELINE) }
          : { status: 404, body: { code: 'SYS-03', message: 'không có' } },
    );
    await stateIs('error');
    expect(screen.queryByText('Chờ duyệt')).toBeNull();
    fail = false;
    fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }));
    await stateIs('default');
    expect(within(row('TC-AB-001')).getByText('Đã duyệt')).toBeTruthy();
  });

  it('người soạn không giữ vai trò Trưởng nhóm kiểm thử: nút duyệt bị khóa, hộp báo quyền', async () => {
    const { calls } = openCases({ [`GET ${API}/users`]: USERS(['author']) });
    await stateIs('default');
    const notice = await screen.findByTestId('role-notice');
    expect(notice.textContent).toContain('Bạn đang xem với quyền: Người soạn.');
    expect(notice.textContent).toContain('Sửa: Người soạn; duyệt: Trưởng nhóm kiểm thử');
    const approve = screen.getByRole('button', { name: 'Duyệt test case' });
    expect(approve.getAttribute('aria-disabled')).toBe('true');
    expect(approve.getAttribute('title')).toBe('Bạn không có quyền thực hiện thao tác này');
    fireEvent.click(approve);
    expect(posts(calls)).toEqual([]);
    expect(
      screen
        .getByRole('button', { name: 'Sinh test case bằng tác tử' })
        .getAttribute('aria-disabled'),
    ).toBeNull();
  });

  it('Trưởng nhóm kiểm thử không có quyền soạn: nút sinh và nút sửa bị khóa', async () => {
    openCases({ [`GET ${API}/users`]: USERS(['signer'], ['Trưởng nhóm kiểm thử']) });
    await stateIs('default');
    const notice = await screen.findByTestId('role-notice');
    expect(notice.textContent).toContain('Người ký, Trưởng nhóm kiểm thử');
    expect(
      screen
        .getByRole('button', { name: 'Sinh test case bằng tác tử' })
        .getAttribute('aria-disabled'),
    ).toBe('true');
    expect(
      within(detail()).getByRole('button', { name: 'Sửa' }).getAttribute('aria-disabled'),
    ).toBe('true');
    expect(
      screen.getByRole('button', { name: 'Duyệt test case' }).getAttribute('aria-disabled'),
    ).toBeNull();
  });

  it('không đọc được vai trò: không khóa nút nào; máy chủ từ chối duyệt thì hiện ERR-PRJ-05', async () => {
    openCases({
      [`GET ${API}/users`]: { status: 403, body: { code: 'ERR-PRJ-05', message: 'x' } },
      [`POST ${S6}/test-cases/approval`]: {
        status: 403,
        body: { code: 'ERR-PRJ-05', message: 'x' },
      },
    });
    await stateIs('default');
    expect(screen.queryByTestId('role-notice')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Duyệt test case' }));
    const alert = await screen.findByRole('alert');
    expect(alert.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-PRJ-05');
  });

  it('sinh test case: chạy tác tử test-design rồi mở SCR-22', async () => {
    const { calls } = openCases({
      [`POST ${API}/runs`]: { status: 201, body: { runId: 'run-7' } },
    });
    await stateIs('default');
    fireEvent.click(screen.getByRole('button', { name: 'Sinh test case bằng tác tử' }));
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe('/p/SDLC-STUDIO/runs/run-7'),
    );
    expect(nth(posts(calls), 0).body).toEqual({ stage: 6, agentType: 'test-design' });
  });

  it('rỗng, đang tải, lỗi', async () => {
    openCases({
      [`GET ${API}/documents`]: { status: 200, body: [PLAN_DOC] },
    });
    await stateIs('empty');
    expect(screen.getByRole('heading', { name: 'Chưa có test case nào' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Mở kế hoạch kiểm thử' }).getAttribute('href')).toBe(
      `${P}/test-plan`,
    );
    cleanup();
    openCases({ [`GET ${S6}/test-cases/approval`]: NEVER });
    await stateIs('loading');
    cleanup();
    openCases({ [`GET ${S6}/test-cases/approval`]: { status: 500 } });
    await stateIs('error');
    expect(screen.getByRole('alert').querySelector('[data-err]')?.getAttribute('data-err')).toBe(
      'ERR-PRJ-06',
    );
  });
});

// ---------------------------------------------------------------------------------------------

const COVERAGE_ROWS = [
  {
    code: 'FR-AB-01',
    kind: 'FR',
    docId: 'SRS',
    phase: 1,
    tcCount: 1,
    tcs: ['TC-AB-001'],
    missing: false,
    belowMinimum: false,
  },
  {
    code: 'FR-AB-02',
    kind: 'FR',
    docId: 'SRS',
    phase: 1,
    tcCount: 0,
    tcs: [],
    missing: true,
    belowMinimum: true,
  },
  {
    code: 'BR-AB-21',
    kind: 'BR',
    docId: 'SRS',
    phase: 1,
    tcCount: 2,
    tcs: ['TC-AB-001', 'TC-AB-002'],
    minimum: 3,
    missing: false,
    belowMinimum: true,
  },
  {
    code: 'API-01',
    kind: 'API',
    docId: 'SRS',
    phase: 1,
    tcCount: 3,
    tcs: ['TC-AB-004', 'TC-AB-005', 'TC-AB-006'],
    minimum: 3,
    missing: false,
    belowMinimum: false,
  },
];

const openCoverage = (handlers: Handlers, path = `${P}/coverage`) =>
  open(<Coverage />, { path, route: '/p/:projectId/stage/6/coverage', handlers });

describe('SCR-59 Ma trận độ phủ', () => {
  it('số mã có TC theo loại, mã chưa có TC tô đỏ, BR dưới số TC tối thiểu (BR-S6-21)', async () => {
    openCoverage({ [`GET ${S6}/coverage`]: { status: 200, body: { rows: COVERAGE_ROWS } } });
    await stateIs('default');
    expect(main().getAttribute('data-scr')).toBe('SCR-59');
    expect(screen.getByText('1 mã chưa có TC')).toBeTruthy();
    expect(screen.getByTestId('stat-FR').textContent).toBe('FR có TC1 / 2');
    expect(screen.getByTestId('stat-BR').textContent).toBe('BR có TC1 / 1');
    expect(screen.getByTestId('stat-SCR').textContent).toBe('SCR có TC0 / 0');
    expect(screen.getByText('Hiện 4 trên 4 mã')).toBeTruthy();
    const fr2 = document.querySelector('tr[data-code="FR-AB-02"]') as HTMLElement;
    expect(fr2.className).toBe('bad');
    expect(within(fr2).getByText('Chưa có TC')).toBeTruthy();
    const br = document.querySelector('tr[data-code="BR-AB-21"]') as HTMLElement;
    expect(br.className).toBe('flag');
    expect(within(br).getByTestId('below-minimum').textContent).toBe(' (tối thiểu 3)');
    expect(within(br).getByText('Chưa chạy')).toBeTruthy();
    expect(within(br).getByRole('link', { name: '2' }).getAttribute('href')).toBe(
      `${P}/test-cases?req=BR-AB-21`,
    );
    const api = document.querySelector('tr[data-code="API-01"]') as HTMLElement;
    expect(api.className).toBe('');
    // Thẻ BR: chỉ còn dòng BR, giữ trong địa chỉ trang.
    const tabs = screen.getByRole('navigation', { name: 'Loại mã' });
    fireEvent.click(within(tabs).getByText('BR'));
    await waitFor(() => expect(screen.getByText('Hiện 1 trên 4 mã')).toBeTruthy());
    expect(screen.getByTestId('location').textContent).toBe(`${P}/coverage?kind=BR`);
  });

  it('DEF-P4-018: chọn bản build thì cột kết quả hiện số Đạt, Không đạt, Chưa chạy trên bản build đó', async () => {
    const at = (tc: string, outcome: 'pass' | 'fail', build: string) => ({
      tc,
      build,
      outcome,
      steps: [],
      manual: false,
    });
    const runs = [
      {
        seq: 1,
        build: 'b-101',
        environment: 'e',
        runBy: 'x',
        startedAt: '2026-12-01T00:00:00Z',
        results: [at('TC-AB-001', 'pass', 'b-101'), at('TC-AB-002', 'fail', 'b-101')],
      },
      {
        seq: 2,
        build: 'b-102',
        environment: 'e',
        runBy: 'x',
        startedAt: '2026-12-02T00:00:00Z',
        results: [at('TC-AB-004', 'pass', 'b-102')],
      },
    ];
    openCoverage(
      {
        [`GET ${S6}/coverage`]: { status: 200, body: { rows: COVERAGE_ROWS } },
        [`GET ${S6}/runs`]: { status: 200, body: runs },
      },
      `${P}/coverage?build=b-101`,
    );
    await stateIs('default');
    const br = document.querySelector('tr[data-code="BR-AB-21"]') as HTMLElement;
    await waitFor(() =>
      expect(within(br).getByTestId('build-result').textContent).toBe(
        '1 Đạt, 1 Không đạt, 0 Chưa chạy',
      ),
    );
    expect(screen.getByRole('columnheader', { name: 'Kết quả trên b-101' })).toBeTruthy();
    const api = document.querySelector('tr[data-code="API-01"]') as HTMLElement;
    expect(within(api).getByTestId('build-result').textContent).toBe(
      '0 Đạt, 0 Không đạt, 3 Chưa chạy',
    );
    fireEvent.change(screen.getByLabelText('Bản build'), { target: { value: 'b-102' } });
    await waitFor(() =>
      expect(within(api).getByTestId('build-result').textContent).toBe(
        '1 Đạt, 0 Không đạt, 2 Chưa chạy',
      ),
    );
  });

  it('xuất XLSX: ma trận truy vết đủ tầng, liên kết tải tệp', async () => {
    const { calls } = openCoverage({
      [`GET ${S6}/coverage`]: { status: 200, body: { rows: COVERAGE_ROWS } },
      [`POST ${API}/exports`]: {
        status: 201,
        body: { id: 'exp-1', fileName: 'ma-tran.xlsx', kind: 'trace_matrix', format: 'xlsx' },
      },
    });
    await stateIs('default');
    fireEvent.click(screen.getByRole('button', { name: 'Xuất XLSX' }));
    const link = await screen.findByRole('link', { name: 'ma-tran.xlsx' });
    expect(link.getAttribute('href')).toBe('/api/v1/projects/SDLC-STUDIO/exports/exp-1/file');
    expect(nth(posts(calls), 0).body).toEqual({
      kind: 'trace_matrix',
      format: 'xlsx',
      language: 'vi',
    });
  });

  it('rỗng khi chưa có TC nào; đang tải; lỗi', async () => {
    openCoverage({
      [`GET ${S6}/coverage`]: {
        status: 200,
        body: { rows: COVERAGE_ROWS.map((r) => ({ ...r, tcCount: 0, tcs: [], missing: true })) },
      },
    });
    await stateIs('empty');
    expect(screen.getByRole('heading', { name: 'Chưa có test case để tính độ phủ' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Mở bảng test case' }).getAttribute('href')).toBe(
      `${P}/test-cases`,
    );
    cleanup();
    openCoverage({ [`GET ${S6}/coverage`]: NEVER });
    await stateIs('loading');
    cleanup();
    openCoverage({ [`GET ${S6}/coverage`]: { status: 500 } });
    await stateIs('error');
    expect(screen.getByRole('alert').querySelector('[data-err]')?.getAttribute('data-err')).toBe(
      'ERR-PRJ-06',
    );
  });

  it('tiếng Anh', async () => {
    openCoverage({ [`GET ${S6}/coverage`]: { status: 200, body: { rows: COVERAGE_ROWS } } });
    await stateIs('default');
    cleanup();
    open(<Coverage />, {
      path: `${P}/coverage`,
      route: '/p/:projectId/stage/6/coverage',
      handlers: { [`GET ${S6}/coverage`]: { status: 200, body: { rows: COVERAGE_ROWS } } },
      lang: 'en',
    });
    await stateIs('default');
    expect(screen.getByRole('heading', { level: 1, name: 'Coverage matrix' })).toBeTruthy();
    expect(screen.getByText('1 codes without a TC')).toBeTruthy();
  });
});
