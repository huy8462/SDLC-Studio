// @vitest-environment jsdom
/** SCR-56 Cấu hình công cụ kiểm tra (TSK-120), SCR-53 Kế hoạch triển khai (TSK-125). */
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { renderScreen, SESSION } from '../../test/render.js';
import {
  argsOf,
  blankDraft,
  configOf,
  draftOf,
  draftProblems,
  draftsOf,
  ToolConfigScreen,
  toolsOf,
  type ToolConfig,
} from './ToolConfig.js';
import type { Task, WorkPlan, WorkPlanView } from '../../api/s5.js';
import {
  editScope,
  editTasks,
  filterTasks,
  frWithoutTask,
  mergeTasks,
  planStats,
  splitTask,
  taskOrder,
  tasksBody,
} from './plan-text.js';
import { pickPlan, shortMilestone, techLeadRoles, WorkPlanScreen } from './WorkPlan.js';

afterEach(cleanup);

const API = '/projects/SDLC-STUDIO';
const TOOLS = `${API}/s5/tools`;

const USERS = (permissions: string[]) => ({
  status: 200,
  body: {
    users: [{ id: 'minh-an', displayName: 'Minh An' }],
    roles: [{ userId: 'minh-an', permissions, signRoles: [] }],
  },
});

const BUILD: ToolConfig = {
  checkType: 'build',
  command: ['npm', 'run', 'build'],
  cwd: '.',
  timeoutSeconds: 1800,
  resultMode: 'exit_code',
};
const UNIT: ToolConfig = {
  checkType: 'unit_test',
  command: ['vitest', 'run', '--reporter=junit', '--outputFile={report}'],
  cwd: '.',
  timeoutSeconds: 90,
  resultMode: 'junit',
};
const LOAD: ToolConfig = {
  checkType: 'load_test',
  command: ['k6', 'run', 'load.js'],
  cwd: '.',
  timeoutSeconds: 600,
  resultMode: 'exit_code',
};

function render(view: object, permissions = ['author'], extra: Record<string, unknown> = {}) {
  return renderScreen(<ToolConfigScreen />, {
    path: '/p/SDLC-STUDIO/stage/5/tools',
    route: '/p/:projectId/stage/5/tools',
    handlers: {
      'GET /session': SESSION,
      [`GET ${API}/users`]: USERS(permissions),
      [`GET ${TOOLS}`]: { status: 200, body: view },
      ...(extra as Record<string, never>),
    },
  });
}

const ready = () =>
  waitFor(() => expect(document.querySelectorAll('section[data-check]')).toHaveLength(8));
const card = (c: string) => document.querySelector(`section[data-check="${c}"]`) as HTMLElement;

describe('SCR-56 Cấu hình công cụ kiểm tra (TSK-120)', () => {
  it('DEF-P4-048: "Mức được coi là cao" là văn bản, mặc định trống; nhập tên mức của công cụ (high)', () => {
    const sast = blankDraft('sast');
    expect(sast.highLevel).toBe('');
    expect(
      draftProblems({ ...sast, command: 'semgrep', reportPath: 'r.sarif', resultMode: 'sarif' })
        .highLevel,
    ).toBe('highLevel');
    const high = {
      ...sast,
      command: 'semgrep',
      reportPath: 'r.sarif',
      resultMode: 'sarif' as const,
      highLevel: ' high ',
    };
    expect(draftProblems(high)).toEqual({});
    expect(configOf(high).highLevel).toBe('high');
    expect(draftProblems({ ...high, highLevel: 'mức cao' }).highLevel).toBe('highLevelFormat');
  });

  it('hàm thuần: tham số theo dòng, giữ số giây, kiểm trường, giữ dòng loại khác', () => {
    expect(argsOf(' npm \n\n run\r\nbuild ')).toEqual(['npm', 'run', 'build']);
    expect(configOf(draftOf(BUILD))).toEqual(BUILD);
    // 90 giây hiện 2 phút; không đổi số phút thì giữ 90 giây, đổi thì tính lại.
    const unit = draftOf(UNIT);
    expect(unit.minutes).toBe(2);
    expect(configOf(unit).timeoutSeconds).toBe(90);
    expect(configOf({ ...unit, minutes: 5 }).timeoutSeconds).toBe(300);
    // Tệp độ phủ (TSK-151): giữ khi lưu lại; chỉ kiểm thử đơn vị.
    const covered = { ...UNIT, coverageReport: 'coverage/coverage-summary.json' };
    expect(configOf(draftOf(covered))).toEqual(covered);
    expect(configOf({ ...draftOf(BUILD), coverageReport: 'x.json' })).toEqual(BUILD);
    expect(draftProblems(blankDraft('lint'))).toEqual({});
    expect(
      draftProblems({
        ...blankDraft('sast'),
        command: 'semgrep',
        cwd: '../x',
        minutes: 0,
        highLevel: '',
        resultMode: 'sarif',
      }),
    ).toEqual({ cwd: 'cwd', minutes: 'minutes', reportPath: 'reportPath', highLevel: 'highLevel' });
    expect(draftProblems(draftOf(UNIT))).toEqual({});
    const { drafts, others } = draftsOf([UNIT, LOAD, BUILD]);
    expect(drafts.map((d) => d.checkType)).toEqual([
      'build',
      'unit_test',
      'lint',
      'api_contract',
      'migration',
      'sast',
      'secrets',
      'dependencies',
    ]);
    expect(others).toEqual([LOAD]);
    expect(toolsOf(drafts, others)).toEqual([BUILD, UNIT, LOAD]);
  });

  it('cấu hình mặc định, cảnh báo loại Chặn còn thiếu; lưu cả danh sách', async () => {
    const r = render(
      { tools: [BUILD, LOAD], isDefault: true, missingBlocking: ['unit_test', 'lint'] },
      ['author'],
      {
        [`PUT ${TOOLS}`]: (body: unknown) => ({
          status: 200,
          body: { tools: (body as { tools: ToolConfig[] }).tools, missingBlocking: ['lint'] },
        }),
      },
    );
    await ready();
    expect(screen.getByTestId('default-config')).toBeTruthy();
    expect(screen.getByTestId('missing-blocking').textContent).toBe('Unit test, Quy chuẩn mã');
    expect(within(card('build')).getByText('Đã cấu hình')).toBeTruthy();
    expect(within(card('lint')).getByText('Chưa cấu hình')).toBeTruthy();
    // Điền unit test rồi lưu.
    const unit = card('unit_test');
    fireEvent.change(within(unit).getByLabelText(/Lệnh chạy/), {
      target: { value: 'vitest\nrun' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu cấu hình' }));
    await waitFor(() => expect(screen.getByTestId('saved')).toBeTruthy());
    const put = r.server.calls.find((c) => c.method === 'PUT');
    expect(put?.body).toEqual({
      tools: [
        BUILD,
        {
          checkType: 'unit_test',
          command: ['vitest', 'run'],
          cwd: '.',
          timeoutSeconds: 1800,
          resultMode: 'exit_code',
        },
        LOAD,
      ],
    });
    expect(screen.queryByTestId('default-config')).toBeNull();
    expect(screen.getByTestId('missing-blocking').textContent).toBe('Quy chuẩn mã');
  });

  it('lỗi trên biểu mẫu chặn lưu; chạy thử hiện kết quả', async () => {
    const r = render({ tools: [BUILD], isDefault: false, missingBlocking: [] }, ['author'], {
      [`POST ${TOOLS}/test`]: {
        status: 200,
        body: {
          tool: 'npm',
          outcome: 'fail',
          exitCode: 2,
          findings: [{ level: 'error', description: 'Mã thoát 2' }],
          durationMs: 1500,
          output: 'error TS2322',
        },
      },
    });
    await ready();
    const build = card('build');
    fireEvent.change(within(build).getByLabelText(/Thư mục chạy/), { target: { value: '../x' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu cấu hình' }));
    await waitFor(() =>
      expect(within(build).getByText('Đường dẫn tương đối nằm trong repo')).toBeTruthy(),
    );
    expect(r.server.calls.some((c) => c.method === 'PUT')).toBe(false);
    fireEvent.change(within(build).getByLabelText(/Thư mục chạy/), { target: { value: '.' } });
    fireEvent.click(within(build).getByRole('button', { name: 'Chạy thử' }));
    await waitFor(() => expect(within(build).getByTestId('tool-run')).toBeTruthy());
    expect(within(build).getByText('Không đạt')).toBeTruthy();
    expect(within(build).getByText('error TS2322')).toBeTruthy();
    expect(r.server.calls.find((c) => c.method === 'POST')?.body).toEqual({ tool: BUILD });
    // Loại chưa cấu hình không chạy thử được.
    expect(
      (within(card('lint')).getByRole('button', { name: 'Chạy thử' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });

  it('không chạy được: ERR-S5-05 kèm lý do', async () => {
    render({ tools: [BUILD], isDefault: false, missingBlocking: [] }, ['author'], {
      [`POST ${TOOLS}/test`]: {
        status: 200,
        body: {
          tool: 'npm',
          outcome: 'not_run',
          findings: [{ level: 'error', description: 'Không tìm thấy lệnh npm' }],
          durationMs: 3,
          reason: 'Không tìm thấy lệnh npm',
          output: '',
        },
      },
    });
    await ready();
    fireEvent.click(within(card('build')).getByRole('button', { name: 'Chạy thử' }));
    await waitFor(() =>
      expect(document.querySelector('[data-err="ERR-S5-05"]')?.textContent).toBe(
        'Kiểm tra không chạy được: Không tìm thấy lệnh npm',
      ),
    );
  });

  it('người xem: không có nút lưu, chạy thử; trường chỉ đọc', async () => {
    render({ tools: [BUILD], isDefault: false, missingBlocking: [] }, ['viewer']);
    await ready();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Lưu cấu hình' })).toBeNull());
    expect(screen.queryByRole('button', { name: 'Chạy thử' })).toBeNull();
    expect(
      (within(card('build')).getByLabelText(/Thư mục chạy/) as HTMLInputElement).readOnly,
    ).toBe(true);
  });
});

// ---------------------------------------------------------------------------------------------
// SCR-53 Kế hoạch triển khai (TSK-125)

const STEP = (order: number) => ({
  order,
  action: `Viết mã của bước ${order}`,
  files: [`src/b${order}.ts`],
  verify: 'Test đạt',
});
const TSK = (code: string, over: Partial<Task> = {}): Task => ({
  code,
  batch: 'P1',
  description: `Việc ${code}`,
  layer: 'backend',
  milestone: 'M1',
  cmp: 'CMP-01',
  frCodes: ['FR-A-01'],
  steps: [STEP(1), STEP(2)],
  doneCriteria: 'Test đạt',
  needsReview: false,
  status: 'new',
  returnCount: 0,
  ...over,
});
const PLAN_P1: WorkPlan = {
  batch: 'P1',
  frCodes: ['FR-A-01', 'FR-A-02'],
  version: 1,
  status: 'draft',
  approach: 'Làm từ dữ liệu ra giao diện: thực thể, điểm cuối rồi màn hình, mỗi bước có test.',
  buildOrder: ['backend', 'frontend'],
  milestones: ['M1', 'M2'],
  baselineCommit: 'a'.repeat(40),
};
const T1 = TSK('TSK-001', { designRefs: ['Item'] });
const T2 = TSK('TSK-002', { layer: 'frontend', milestone: 'M2', dependsOn: ['TSK-001'] });
const T3 = TSK('TSK-003', { needsReview: true, reviewCauses: ['CR-01: FR-A-01'] });
const viewOfPlan = (plan: WorkPlan, tasks: Task[], extra: object = {}) => ({
  plan,
  tasks,
  coverage: [
    { kind: 'entity', ref: 'Item', tasks: ['TSK-001'], earlier: [], covered: true },
    { kind: 'endpoint', ref: 'getItem', tasks: [], earlier: [], covered: false },
  ],
  coveragePercent: '50',
  progress: [
    {
      group: 'layer',
      key: 'backend',
      total: 2,
      byStatus: {
        new: 2,
        ready: 0,
        in_progress: 0,
        awaiting_accept: 0,
        accepted: 0,
        not_applicable: 0,
      },
      waiting: 0,
      needsReview: 1,
    },
  ],
  warnings: [{ task: 'TSK-003', steps: 12, files: 3 }],
  ...extra,
});
const PROJECT = {
  status: 200,
  body: {
    code: 'SDLC-STUDIO',
    name: 'SDLC Studio',
    gates: [{ gate: 5, signRoles: ['Trưởng nhóm kỹ thuật', 'Lập trình viên'] }],
  },
};
const PLANS = `${API}/s5/plans`;

function renderPlan(
  plans: WorkPlan[],
  view: object | undefined,
  permissions = ['author', 'signer'],
  extra: Record<string, unknown> = {},
  path = '/p/SDLC-STUDIO/stage/5/plans',
) {
  return renderScreen(<WorkPlanScreen />, {
    path,
    route: path.endsWith('/plans')
      ? '/p/:projectId/stage/5/plans'
      : '/p/:projectId/stage/5/plans/:planId',
    handlers: {
      'GET /session': SESSION,
      [`GET ${API}`]: PROJECT,
      [`GET ${API}/users`]: {
        status: 200,
        body: {
          users: [{ id: 'minh-an', displayName: 'Minh An' }],
          roles: [{ userId: 'minh-an', permissions, signRoles: ['Trưởng nhóm kỹ thuật'] }],
        },
      },
      [`GET ${PLANS}`]: { status: 200, body: plans },
      ...(view ? { [`GET ${PLANS}/P1`]: { status: 200, body: view } } : {}),
      ...(extra as Record<string, never>),
    },
  });
}
const row = (code: string) => document.querySelector(`tr[data-task="${code}"]`) as HTMLElement;
const tableReady = () => waitFor(() => expect(screen.getByTestId('task-table')).toBeTruthy());

describe('SCR-53 Kế hoạch triển khai (TSK-125)', () => {
  const E = (tasks: Task[]) => editTasks(tasks);

  it('hàm thuần: thứ tự tô-pô, tách, gộp, lọc, số liệu, đợt mặc định', () => {
    const t2 = { ...T2, dependsOn: ['TSK-003'] };
    expect(taskOrder(E([T1, t2, T3]), ['backend', 'frontend']).map((x) => x.key)).toEqual([
      'TSK-001',
      'TSK-003',
      'TSK-002',
    ]);
    // Cùng bậc: lớp theo thứ tự xây trước mã.
    expect(
      taskOrder(E([T2, { ...T1, layer: 'frontend' }]), ['frontend', 'backend']).map((x) => x.key),
    ).toEqual(['TSK-001', 'TSK-002']);
    // Tách: nửa sau các bước sang TSK mới phụ thuộc TSK gốc.
    const split = splitTask(E([T1, T2]), 'TSK-001', 'moi-1');
    expect(split.map((x) => [x.key, x.code, x.steps?.map((s) => s.order), x.dependsOn])).toEqual([
      ['TSK-001', 'TSK-001', [1], undefined],
      ['moi-1', undefined, [1], ['TSK-001']],
      ['TSK-002', 'TSK-002', [1, 2], ['TSK-001']],
    ]);
    expect(split[1]?.steps?.[0]?.action).toBe('Viết mã của bước 2');
    // Gộp TSK-001 vào TSK-003: TSK-001 Không áp dụng, TSK-002 chuyển sang phụ thuộc TSK-003.
    const merged = mergeTasks(E([T1, T2, T3]), 'TSK-001', 'TSK-003');
    expect(merged.map((x) => [x.key, x.status, x.dependsOn ?? []])).toEqual([
      ['TSK-001', 'not_applicable', []],
      ['TSK-002', 'new', ['TSK-003']],
      ['TSK-003', 'new', []],
    ]);
    expect(merged[2]?.steps?.map((s) => s.order)).toEqual([1, 2, 3, 4]);
    expect(merged[2]?.designRefs).toEqual(['Item']);
    // TSK mới chưa lưu bị gộp thì bỏ khỏi bảng.
    expect(mergeTasks(split, 'moi-1', 'TSK-002').map((x) => x.key)).toEqual(['TSK-001', 'TSK-002']);
    expect(tasksBody(split)[1]).not.toHaveProperty('key');
    expect(
      filterTasks(E([T1, T2, T3]), { status: '', layer: 'frontend', milestone: '' }),
    ).toHaveLength(1);
    expect(frWithoutTask(PLAN_P1, E([T1, T2]))).toEqual(['FR-A-02']);
    expect(editScope('in_progress')).toBe('steps');
    expect(['M3.1. Nền an toàn', 'M1: lưu', 'M2', 'Giao diện'].map(shortMilestone)).toEqual([
      'M3.1',
      'M1',
      'M2',
      'Giao diện',
    ]);
    expect(editScope('accepted')).toBe('none');
    const stats = planStats(
      viewOfPlan(PLAN_P1, []) as unknown as WorkPlanView,
      E([{ ...T1, status: 'ready' }, { ...T2, status: 'ready' }, T3]),
    );
    expect([
      stats.total,
      stats.waiting,
      stats.needsReview.length,
      stats.covered,
      stats.missing,
    ]).toEqual([3, ['TSK-002 ← TSK-001'], 1, 1, 1]);
    expect(
      pickPlan([
        { ...PLAN_P1, batch: 'P2', status: 'approved' },
        { ...PLAN_P1, status: 'approved' },
      ]),
    ).toBe('P2');
    expect(
      pickPlan([
        { ...PLAN_P1, batch: 'P2' },
        { ...PLAN_P1, status: 'approved' },
      ]),
    ).toBe('P2');
    expect(
      techLeadRoles([{ gate: 5, signRoles: ['Lập trình viên', 'Trưởng nhóm kỹ thuật'] }]),
    ).toEqual(['Trưởng nhóm kỹ thuật']);
  });

  it('kế hoạch Chưa duyệt: số liệu, bảng TSK theo thứ tự; gộp 2 TSK thì TSK bị gộp hiện Không áp dụng; lưu và duyệt', async () => {
    const r = renderPlan([PLAN_P1], viewOfPlan(PLAN_P1, [T1, T2, T3]), ['author', 'signer'], {
      [`PUT ${API}/s5/tasks`]: { status: 200, body: { tasks: [], created: [] } },
      [`POST ${PLANS}/P1/approve`]: {
        status: 400,
        body: { code: 'ERR-S5-07', message: 'FR-A-02 chưa có TSK' },
      },
    });
    await tableReady();
    const stats = screen.getByTestId('plan-stats');
    expect(within(stats).getByText('3 Mới')).toBeTruthy();
    expect(within(stats).getByText('1 / 2')).toBeTruthy();
    expect(screen.getByText('Bản 1 · Chưa duyệt')).toBeTruthy();
    expect(screen.getByText('1 FR chưa có TSK')).toBeTruthy();
    expect(
      [...document.querySelectorAll('tr[data-task]')].map((x) => x.getAttribute('data-task')),
    ).toEqual(['TSK-001', 'TSK-003', 'TSK-002']);
    expect(within(row('TSK-003')).getByText('Cần rà lại')).toBeTruthy();
    expect(within(row('TSK-003')).getByText('Nên tách')).toBeTruthy();
    // Gộp TSK-002 vào TSK-001.
    fireEvent.click(screen.getByRole('button', { name: 'Gộp TSK-002 vào TSK khác' }));
    expect(screen.getByTestId('merging')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Gộp vào TSK-001' }));
    expect(within(row('TSK-002')).getByText('Không áp dụng')).toBeTruthy();
    expect(row('TSK-002').getAttribute('data-status')).toBe('not_applicable');
    expect(within(screen.getByTestId('task-editor')).getByText('Bước 4 trên 4')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Lưu TSK' }));
    await waitFor(() => expect(r.server.calls.some((c) => c.method === 'PUT')).toBe(true));
    const body = r.server.calls.find((c) => c.method === 'PUT')?.body as {
      planId: string;
      tasks: Task[];
    };
    expect(body.planId).toBe('P1');
    expect(body.tasks.map((x) => [x.code, x.status])).toEqual([
      ['TSK-001', 'new'],
      ['TSK-002', 'not_applicable'],
      ['TSK-003', 'new'],
    ]);
    // Duyệt bị từ chối: hiện mã lỗi.
    fireEvent.click(screen.getByRole('button', { name: 'Duyệt kế hoạch' }));
    await waitFor(() => expect(screen.getByText(/ERR-S5-07/)).toBeTruthy());
  });

  it('DEF-P4-053: TSK sửa tay thiếu lớp vẫn hiện trong bảng (ô Lớp "—"); duyệt hiện ERR-S5-08', async () => {
    const noLayer = Object.fromEntries(
      Object.entries(T2).filter(([k]) => k !== 'layer'),
    ) as unknown as Task;
    expect(taskOrder(E([T1, noLayer]), ['backend']).map((x) => x.key)).toEqual([
      'TSK-001',
      'TSK-002',
    ]);
    renderPlan([PLAN_P1], viewOfPlan(PLAN_P1, [T1, noLayer, T3]), ['author', 'signer'], {
      [`POST ${PLANS}/P1/approve`]: {
        status: 422,
        body: {
          code: 'ERR-S5-08',
          message: 'Kế hoạch triển khai chưa đủ thông tin',
          details: { tasks: 'TSK-002', fields: 'layer' },
        },
      },
    });
    await tableReady();
    expect(within(row('TSK-002')).getByText('—')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Duyệt kế hoạch' }));
    await waitFor(() => expect(screen.getByText(/ERR-S5-08/)).toBeTruthy());
  });

  it('tách TSK thêm dòng TSK mới; sửa bước trong thẻ sửa', async () => {
    renderPlan([PLAN_P1], viewOfPlan(PLAN_P1, [T1, T2]));
    await tableReady();
    fireEvent.click(screen.getByRole('button', { name: 'Tách TSK-001' }));
    const editor = screen.getByTestId('task-editor');
    expect(within(editor).getByRole('heading', { name: /TSK mới/ })).toBeTruthy();
    expect(document.querySelectorAll('tr[data-task]')).toHaveLength(3);
    fireEvent.click(within(editor).getByRole('button', { name: 'Thêm bước' }));
    expect(within(editor).getByText('Bước 2 trên 2')).toBeTruthy();
  });

  it('DEF-P4-054: kế hoạch Đã duyệt: chỉ xem; mở bản sửa đổi cần lý do 10 ký tự (câu ERR-S5-10)', async () => {
    const approved: WorkPlan = {
      ...PLAN_P1,
      status: 'approved',
      approvedBy: 'Minh An',
      approvedAt: '2026-12-01T03:00:00Z',
    };
    const r = renderPlan(
      [approved],
      viewOfPlan(approved, [
        { ...T1, status: 'ready' },
        { ...T2, status: 'accepted' },
      ]),
      ['author', 'signer'],
      {
        [`POST ${PLANS}/P1/revisions`]: { status: 201, body: { ...approved, status: 'revising' } },
      },
    );
    await tableReady();
    expect(screen.queryByRole('button', { name: 'Lưu TSK' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Duyệt kế hoạch' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Tách/ })).toBeNull();
    expect(within(screen.getByTestId('revisions')).getByText('Lần duyệt đầu')).toBeTruthy();
    const open = screen.getByRole('button', { name: 'Mở bản sửa đổi' });
    fireEvent.change(screen.getByLabelText(/Lý do sửa đổi/), { target: { value: 'ngắn' } });
    fireEvent.click(open);
    // DEF-P4-054: câu ERR-S5-10 kèm nguyên nhân
    await waitFor(() =>
      expect(
        screen.getByText(
          'Không mở hoặc không lưu được bản sửa đổi. Lý do sửa đổi: Từ 10 đến 5000 ký tự (ERR-S5-10)',
        ),
      ).toBeTruthy(),
    );
    expect(r.server.calls.some((c) => c.method === 'POST')).toBe(false);
    fireEvent.change(screen.getByLabelText(/Lý do sửa đổi/), {
      target: { value: 'CR-01 đổi BR, thêm TSK cho phần sửa' },
    });
    fireEvent.click(open);
    await waitFor(() =>
      expect(r.server.calls.find((c) => c.method === 'POST')?.body).toEqual({
        reason: 'CR-01 đổi BR, thêm TSK cho phần sửa',
      }),
    );
  });

  it('kế hoạch Đang sửa đổi: hiện bản đang mở, TSK đang làm chỉ sửa bước; hủy bản sửa đổi', async () => {
    const revising: WorkPlan = {
      ...PLAN_P1,
      status: 'revising',
      approvedBy: 'Minh An',
      approvedAt: '2026-12-01T03:00:00Z',
      revisions: [
        {
          number: 2,
          reason: 'Đổi thứ tự xây theo lớp',
          openedBy: 'Minh An',
          openedAt: '2026-12-01T04:00:00Z',
          changedTasks: [],
        },
      ],
    };
    const r = renderPlan(
      [revising],
      viewOfPlan(
        revising,
        [
          { ...T1, status: 'in_progress' },
          { ...T2, status: 'ready' },
        ],
        {
          revision: { number: 2, reason: 'Đổi thứ tự xây theo lớp', changedTasks: ['TSK-002'] },
        },
      ),
      ['author', 'signer'],
      {
        [`DELETE ${PLANS}/P1/revisions/current`]: { status: 200, body: { ...revising } },
        [`PUT ${API}/s5/tasks`]: { status: 200, body: { tasks: [], created: [] } },
      },
      '/p/SDLC-STUDIO/stage/5/plans/P1',
    );
    await tableReady();
    expect(screen.getByTestId('revising').textContent).toContain('Bản sửa đổi 2 đang mở');
    expect(screen.getByRole('button', { name: 'Duyệt bản sửa đổi' })).toBeTruthy();
    expect(within(row('TSK-002')).getByText('Thay đổi')).toBeTruthy();
    // TSK đang làm: không tách, gộp; thẻ sửa chỉ cho sửa bước.
    expect(within(row('TSK-001')).queryByRole('button', { name: /Tách/ })).toBeNull();
    fireEvent.click(within(row('TSK-001')).getByRole('button', { name: 'TSK-001' }));
    const editor = screen.getByTestId('task-editor');
    expect(within(editor).getByText(/chỉ sửa bước thực hiện/)).toBeTruthy();
    expect((within(editor).getByLabelText(/Công việc/) as HTMLInputElement).readOnly).toBe(true);
    expect(
      (within(editor).getAllByLabelText(/Bước: việc làm/)[0] as HTMLTextAreaElement).readOnly,
    ).toBe(false);
    // Thêm TSK trong bản sửa đổi (TSK-150): dòng mới chưa có mã, lớp và mốc theo TSK đang chọn.
    fireEvent.click(screen.getByRole('button', { name: 'Thêm TSK' }));
    expect(document.querySelectorAll('tr[data-task]')).toHaveLength(3);
    const added = screen.getByTestId('task-editor');
    expect(within(added).getByRole('heading', { name: /TSK mới/ })).toBeTruthy();
    fireEvent.change(within(added).getByLabelText(/Công việc/), {
      target: { value: 'Sửa phần CR-01' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu TSK' }));
    await waitFor(() => expect(r.server.calls.some((c) => c.method === 'PUT')).toBe(true));
    const sent = (r.server.calls.find((c) => c.method === 'PUT')?.body as { tasks: Task[] }).tasks;
    expect(sent).toHaveLength(3);
    // Thêm ngay sau TSK đang chọn (TSK-001), chưa có mã.
    expect(sent.map((x) => x.code)).toEqual(['TSK-001', undefined, 'TSK-002']);
    expect(sent[1]).toMatchObject({
      description: 'Sửa phần CR-01',
      layer: T1.layer,
      status: 'new',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Hủy bản sửa đổi' }));
    await waitFor(() => expect(r.server.calls.some((c) => c.method === 'DELETE')).toBe(true));
  });

  it('chưa có kế hoạch: trạng thái rỗng kèm nút lập bằng tác tử; người xem không sửa được', async () => {
    renderPlan([], undefined);
    await waitFor(() => expect(screen.getByText('Chưa có kế hoạch triển khai')).toBeTruthy());
    expect(screen.getByRole('button', { name: 'Lập kế hoạch bằng tác tử' })).toBeTruthy();
    cleanup();
    renderPlan([PLAN_P1], viewOfPlan(PLAN_P1, [T1]), ['viewer']);
    await tableReady();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Lưu TSK' })).toBeNull());
    expect(screen.queryByRole('button', { name: 'Lưu tổng quan' })).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Duyệt kế hoạch' }).getAttribute('aria-disabled'),
    ).toBe('true');
  });
});
