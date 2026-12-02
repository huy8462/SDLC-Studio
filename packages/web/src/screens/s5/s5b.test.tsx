// @vitest-environment jsdom
/** SCR-54 Chi tiết TSK và SCR-55 Truy vết FR tới mã nguồn (TSK-132). */
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { AgentRun } from '../../api/endpoints.js';
import type { Task, TaskCheckResult } from '../../api/s5.js';
import { crPrefillOf } from '../../lib/cr-link.js';
import { renderScreen, SESSION } from '../../test/render.js';
import { CodeTraceScreen } from './CodeTrace.js';
import { developerRoles, TaskDetailScreen } from './TaskDetail.js';
import {
  CHECK_TYPES,
  crCode,
  failingTypes,
  reasonOk,
  taskActions,
  taskLink,
  taskRuns,
} from './task-text.js';

afterEach(cleanup);

const API = '/projects/SDLC-STUDIO';
const SHA = 'c'.repeat(40);
const PROJECT = {
  status: 200,
  body: {
    code: 'SDLC-STUDIO',
    name: 'SDLC Studio',
    currentPhase: 3,
    gates: [{ gate: 5, signRoles: ['Trưởng nhóm kỹ thuật', 'Lập trình viên'] }],
  },
};
const USERS = (permissions: string[], signRoles: string[] = ['Lập trình viên']) => ({
  status: 200,
  body: {
    users: [{ id: 'minh-an', displayName: 'Minh An' }],
    roles: [{ userId: 'minh-an', permissions, signRoles }],
  },
});

const TASK: Task = {
  code: 'TSK-131',
  batch: 'P3',
  description: 'Điểm cuối TSK',
  layer: 'api',
  milestone: 'M3.3',
  cmp: 'CMP-25',
  frCodes: ['FR-S5-03'],
  designRefs: ['getTask'],
  steps: [
    {
      order: 1,
      action: 'Đăng ký 7 thao tác',
      files: ['packages/server/src/routes/stages.ts'],
      brCodes: ['BR-S5-05'],
      verify: 'Test hợp đồng đạt',
    },
  ],
  doneCriteria: 'Test đạt',
  needsReview: false,
  status: 'awaiting_accept',
  branch: 'tsk/TSK-131',
  returnCount: 0,
};
const check = (checkType: string, outcome: 'pass' | 'fail' | 'not_run'): TaskCheckResult => ({
  task: 'TSK-131',
  commit: SHA,
  checkType: checkType as TaskCheckResult['checkType'],
  tool: 'x',
  outcome,
  findings:
    outcome === 'fail' ? [{ level: 'error', location: 'a.ts:3', description: 'thiếu ERR' }] : [],
});
const VIEW = (task: Task = TASK, failing: string[] = ['api_contract']) => ({
  task,
  context: {
    task: task.code,
    items: [
      { docId: 'SRS-05', sectionId: '6', commit: SHA, source: 'system' },
      { docId: 'DDD-05', sectionId: '6', commit: SHA, source: 'system' },
    ],
  },
  checks: CHECK_TYPES.map((t) => check(t, failing.includes(t) ? 'fail' : 'pass')),
  review: {
    task: task.code,
    commit: SHA,
    runId: 'R20261201-100000-abcd',
    flags: [{ check: 'CHK-S5-11', file: 'src/x.ts', content: 'Tệp ngoài phạm vi' }],
  },
  changes: [
    { path: 'packages/server/src/routes/stages.ts', added: 40, removed: 2, planned: true },
    { path: 'src/x.ts', added: 3, removed: 0, planned: false },
  ],
});

function renderTask(view: object, permissions = ['author', 'signer'], extra = {}) {
  return renderScreen(<TaskDetailScreen />, {
    path: '/p/SDLC-STUDIO/stage/5/tasks/TSK-131',
    route: '/p/:projectId/stage/5/tasks/:tsk',
    handlers: {
      'GET /session': SESSION,
      [`GET ${API}`]: PROJECT,
      [`GET ${API}/users`]: USERS(permissions),
      [`GET ${API}/runs`]: { status: 200, body: [] },
      [`GET ${API}/s5/tasks/TSK-131`]: { status: 200, body: view },
      ...(extra as Record<string, never>),
    },
  });
}

const run = (over: Partial<AgentRun>): AgentRun =>
  ({
    runId: 'R1',
    stage: 5,
    agentType: 'code',
    model: 'm',
    connectionMode: 'subscription',
    startedBy: 'u',
    startedAt: '2026-12-01T00:00:00Z',
    outcome: 'completed',
    units: [],
    ...over,
  }) as AgentRun;

describe('phần thuần của SCR-54', () => {
  it('nút theo trạng thái, kiểm tra chưa đạt, lý do trả lại, mã CR, lần chạy của TSK', () => {
    expect(taskActions({ status: 'ready' }, false)).toMatchObject({
      assign: true,
      runChecks: false,
      decide: false,
      editContext: true,
    });
    expect(taskActions({ status: 'awaiting_accept' }, false)).toMatchObject({
      assign: false,
      runChecks: true,
      decide: true,
    });
    expect(taskActions({ status: 'in_progress' }, true)).toMatchObject({
      assign: false,
      stop: true,
      runChecks: false,
      decide: false,
      giveBack: true,
    });
    expect(failingTypes([check('build', 'pass'), check('lint', 'fail')])).toEqual(
      CHECK_TYPES.filter((t) => t !== 'build'),
    );
    expect([reasonOk('ngắn'), reasonOk('Thiếu test cho BR-S5-05')]).toEqual([false, true]);
    expect(crCode(TASK)).toBe('FR-S5-03');
    expect(crCode({ code: 'TSK-9', defCodes: ['DEF-001'] })).toBe('DEF-001');
    const runs = [
      run({ runId: 'R1', target: 'TSK-131' }),
      run({
        runId: 'R2',
        target: 'TSK-131',
        agentType: 'task-review',
        startedAt: '2026-12-02T00:00:00Z',
      }),
      run({ runId: 'R3', target: 'TSK-130' }),
      run({ runId: 'R4', target: 'TSK-131', agentType: 'review' }),
    ];
    expect(taskRuns(runs, 'TSK-131').map((r) => r.runId)).toEqual(['R2', 'R1']);
    expect(developerRoles([{ gate: 5, signRoles: ['Kiểm thử', 'Lập trình viên'] }])).toEqual([
      'Lập trình viên',
    ]);
    expect(taskLink('A B', 'TSK-1')).toBe('/p/A%20B/stage/5/tasks/TSK-1');
  });
});

describe('SCR-54 Chi tiết TSK (TSK-132)', () => {
  it('DEF-P4-001: kiểm tra không chạy được hiện câu ERR-S5-05 của danh mục kèm loại kiểm tra', async () => {
    const view = VIEW(TASK, []);
    renderTask({
      ...view,
      checks: view.checks.map((c) =>
        c.checkType === 'lint'
          ? {
              ...c,
              outcome: 'not_run' as const,
              findings: [{ level: 'error' as const, description: 'chưa có cấu hình công cụ' }],
            }
          : c,
      ),
    });
    await waitFor(() => expect(screen.getByTestId('checks')).toBeTruthy());
    const row = document.querySelector('tr[data-check="lint"]');
    expect(row?.textContent).toContain('Kiểm tra không chạy được');
    expect(row?.textContent).toContain('(ERR-S5-05)');
    expect(row?.textContent).not.toContain('chưa có cấu hình công cụ');
  });

  it('Chờ nhận: bước, gói ngữ cảnh, tệp ngoài dự kiến, 8 kiểm tra, review; nhận bị khóa khi còn kiểm tra chưa đạt', async () => {
    renderTask(VIEW());
    await waitFor(() => expect(screen.getByTestId('checks')).toBeTruthy());
    expect(screen.getByText('Đăng ký 7 thao tác')).toBeTruthy();
    expect(document.querySelectorAll('[data-testid="context"] tbody tr')).toHaveLength(2);
    expect(document.querySelector('tr[data-file="src/x.ts"]')?.className).toBe('flag');
    expect(screen.getByText('Ngoài danh sách dự kiến')).toBeTruthy();
    expect(document.querySelectorAll('[data-testid="checks"] tr[data-check]')).toHaveLength(9);
    expect(
      document.querySelector('tr[data-check="api_contract"]')?.getAttribute('data-outcome'),
    ).toBe('fail');
    expect(document.querySelector('[data-flag="CHK-S5-11"]')?.textContent).toContain('src/x.ts');
    expect(screen.getByTestId('failing').textContent).toContain('Còn 1 kiểm tra');
    const accept = screen.getByRole('button', { name: 'Nhận' });
    expect(accept.getAttribute('aria-disabled')).toBe('true');
    // Đang Chờ nhận: không sửa gói, không giao lại.
    expect(screen.queryByRole('button', { name: 'Giao việc' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Thêm mục' })).toBeNull();
    const cr = screen.getByRole('link', { name: 'Tạo CR' });
    // DEF-P4-021: liên kết Tạo CR mang FR và mục thiết kế (DDD) của TSK.
    const q = crPrefillOf(new URL(cr.getAttribute('href') ?? '', 'http://x').searchParams);
    expect(q.codes).toEqual(['FR-S5-03']);
    expect(q.description).toContain('getTask');
  });

  it('DEF-P4-051: trả lại: lý do trống báo ERR-S5-03, lý do ngắn báo lỗi, lý do đủ thì gửi; nhận khi mọi kiểm tra đạt', async () => {
    const r = renderTask(VIEW(TASK, []), ['author', 'signer'], {
      [`POST ${API}/s5/tasks/TSK-131/return`]: {
        status: 201,
        body: { ...TASK, status: 'in_progress' },
      },
      [`POST ${API}/s5/tasks/TSK-131/accept`]: {
        status: 201,
        body: { ...TASK, status: 'accepted' },
      },
    });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Trả lại' })).toBeTruthy());
    expect(screen.queryByTestId('failing')).toBeNull();
    // DEF-P4-051: lý do trống báo câu ERR-S5-03, không gọi máy chủ
    fireEvent.click(screen.getByRole('button', { name: 'Trả lại' }));
    await waitFor(() =>
      expect(screen.getByText('Cần nhập lý do trả lại (ERR-S5-03)')).toBeTruthy(),
    );
    fireEvent.change(screen.getByLabelText('Lý do trả lại'), { target: { value: 'ngắn' } });
    fireEvent.click(screen.getByRole('button', { name: 'Trả lại' }));
    await waitFor(() =>
      expect(screen.getByText('Lý do cần 10 đến 2000 ký tự. (ERR-S5-03)')).toBeTruthy(),
    );
    expect(r.server.calls.some((c) => c.path.endsWith('/return'))).toBe(false);
    fireEvent.change(screen.getByLabelText('Lý do trả lại'), {
      target: { value: 'Thiếu test cho BR-S5-05' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Trả lại' }));
    await waitFor(() =>
      expect(r.server.calls.find((c) => c.path.endsWith('/return'))?.body).toEqual({
        reason: 'Thiếu test cho BR-S5-05',
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Nhận' }));
    await waitFor(() =>
      expect(r.server.calls.some((c) => c.method === 'POST' && c.path.endsWith('/accept'))).toBe(
        true,
      ),
    );
  });

  it('Đang làm: chỉ trả lại (TSK-150), không nhận; gửi lý do', async () => {
    const working: Task = { ...TASK, status: 'in_progress' };
    const r = renderTask(VIEW(working, []), ['author', 'signer'], {
      [`POST ${API}/s5/tasks/TSK-131/return`]: {
        status: 201,
        body: { ...working, status: 'ready', returnCount: 1 },
      },
    });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Trả lại' })).toBeTruthy());
    expect(screen.getByText('Trả lại khi đang làm')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Nhận' })).toBeNull();
    fireEvent.change(screen.getByLabelText('Lý do trả lại'), {
      target: { value: 'Đổi hướng, giao lại sau' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Trả lại' }));
    await waitFor(() =>
      expect(r.server.calls.find((c) => c.path.endsWith('/return'))?.body).toEqual({
        reason: 'Đổi hướng, giao lại sau',
      }),
    );
  });

  it('Sẵn sàng, cần rà lại: giao việc, bớt và thêm mục của gói, xác nhận đã rà', async () => {
    const ready: Task = {
      ...TASK,
      status: 'ready',
      needsReview: true,
      reviewCauses: ['CR-007 đổi BR-S5-05'],
    };
    delete (ready as { branch?: string }).branch;
    const pack = { task: 'TSK-131', items: [] };
    const r = renderTask({ ...VIEW(ready), changes: [] }, ['author', 'signer'], {
      [`POST ${API}/s5/tasks/TSK-131/assign`]: {
        status: 201,
        body: run({ runId: 'R9', target: 'TSK-131', outcome: 'running' }),
      },
      [`PUT ${API}/s5/tasks/TSK-131/context`]: { status: 200, body: pack },
      [`POST ${API}/s5/tasks/TSK-131/confirm-review`]: { status: 201, body: ready },
    });
    await waitFor(() => expect(screen.getByTestId('needs-review')).toBeTruthy());
    expect(screen.getByText('CR-007 đổi BR-S5-05')).toBeTruthy();
    expect(screen.getByText('Chưa có thay đổi mã.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Bớt SRS-05 6' }));
    await waitFor(() =>
      expect(r.server.calls.find((c) => c.method === 'PUT')?.body).toEqual({
        remove: [{ docId: 'SRS-05', sectionId: '6' }],
      }),
    );
    fireEvent.change(screen.getByLabelText('Tài liệu'), { target: { value: 'TSD-00' } });
    fireEvent.change(screen.getByLabelText('Mục'), { target: { value: '*' } });
    fireEvent.click(screen.getByRole('button', { name: 'Thêm mục' }));
    await waitFor(() =>
      expect(r.server.calls.filter((c) => c.method === 'PUT').at(-1)?.body).toEqual({
        add: [{ docId: 'TSD-00', sectionId: '*' }],
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận đã rà' }));
    fireEvent.click(screen.getByRole('button', { name: 'Giao việc' }));
    await waitFor(() => {
      expect(r.server.calls.some((c) => c.path.endsWith('/confirm-review'))).toBe(true);
      expect(r.server.calls.some((c) => c.path.endsWith('/assign'))).toBe(true);
    });
  });

  it('DEF-P4-023: TSK Mới (kế hoạch chưa duyệt) hiện Giao việc bị khóa kèm lý do ERR-S5-01', async () => {
    const fresh: Task = { ...TASK, status: 'new' };
    const r = renderTask({ ...VIEW(fresh), changes: [] }, ['author', 'signer']);
    const why = await screen.findByTestId('assign-why');
    expect(why.textContent).toBe('Kế hoạch công việc chưa được duyệt');
    const btn = screen.getByRole('button', { name: 'Giao việc' });
    expect(btn.getAttribute('aria-disabled')).toBe('true');
    expect(btn.getAttribute('aria-describedby')).toBe('assign-why');
    fireEvent.click(btn);
    expect(r.server.calls.some((c) => c.path.endsWith('/assign'))).toBe(false);
  });

  it('DEF-P4-055: TSK chỉ có trong bản sửa đổi chưa duyệt hiện Giao việc khóa kèm lý do ERR-S5-09', async () => {
    const fresh: Task = { ...TASK, status: 'new' };
    const r = renderTask({ ...VIEW(fresh), changes: [], pendingRevision: 2 }, ['author', 'signer']);
    const why = await screen.findByTestId('assign-why');
    expect(why.textContent).toBe(
      'Công việc cần được rà lại trước khi giao: TSK nằm trong bản sửa đổi chưa duyệt (bản 2) (ERR-S5-09)',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Giao việc' }));
    expect(r.server.calls.some((c) => c.path.endsWith('/assign'))).toBe(false);
  });

  it('không có quyền: nút bị khóa, không gọi máy chủ', async () => {
    const r = renderTask(VIEW(TASK, []), ['reader']);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Nhận' })).toBeTruthy());
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Nhận' }).getAttribute('aria-disabled')).toBe(
        'true',
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Nhận' }));
    expect(r.server.calls.some((c) => c.method === 'POST')).toBe(false);
  });
});

describe('SCR-55 Truy vết FR tới mã nguồn (TSK-132)', () => {
  it('mở từ FR-S5-01: dòng của FR được đánh dấu, TSK mở SCR-54, FR chưa nhận tô màu; DEF-P4-058: mỗi BR hiện unit test ghi mã BR', async () => {
    renderScreen(<CodeTraceScreen />, {
      path: '/p/SDLC-STUDIO/stage/5/trace?phase=3&fr=FR-S5-01',
      route: '/p/:projectId/stage/5/trace',
      handlers: {
        'GET /session': SESSION,
        [`GET ${API}`]: PROJECT,
        [`GET ${API}/s5/trace`]: {
          status: 200,
          body: {
            rows: [
              {
                fr: 'FR-S5-01',
                tasks: [{ code: 'TSK-121', status: 'accepted' }],
                files: ['packages/stages/s5/src/plan.ts'],
                tests: ['packages/stages/s5/src/plan.test.ts'],
                brs: [
                  { br: 'BR-S5-02', tests: ['packages/stages/s5/src/plan.test.ts'] },
                  { br: 'BR-S5-03', tests: [] },
                ],
                accepted: true,
              },
              { fr: 'FR-S5-02', tasks: [], files: [], tests: [], accepted: false },
            ],
          },
        },
      },
    });
    await waitFor(() => expect(screen.getByTestId('code-trace')).toBeTruthy());
    const row = document.querySelector('tr[data-fr="FR-S5-01"]') as HTMLElement;
    expect(row.getAttribute('aria-current')).toBe('true');
    expect(row.querySelector('a[href="/p/SDLC-STUDIO/stage/5/tasks/TSK-121"]')).toBeTruthy();
    expect(row.textContent).toContain('packages/stages/s5/src/plan.test.ts');
    expect(document.querySelector('tr[data-fr="FR-S5-02"]')?.className).toBe('flag');
    expect(row.querySelector('li[data-br="BR-S5-02"]')?.textContent).toBe(
      'BR-S5-02: packages/stages/s5/src/plan.test.ts',
    );
    expect(row.querySelector('li[data-br="BR-S5-03"]')?.textContent).toBe(
      'BR-S5-03: chưa có unit test ghi mã BR',
    );
  });
});
