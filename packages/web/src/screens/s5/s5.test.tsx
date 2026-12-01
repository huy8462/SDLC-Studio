// @vitest-environment jsdom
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
  it('hàm thuần: tham số theo dòng, giữ số giây, kiểm trường, giữ dòng loại khác', () => {
    expect(argsOf(' npm \n\n run\r\nbuild ')).toEqual(['npm', 'run', 'build']);
    expect(configOf(draftOf(BUILD))).toEqual(BUILD);
    // 90 giây hiện 2 phút; không đổi số phút thì giữ 90 giây, đổi thì tính lại.
    const unit = draftOf(UNIT);
    expect(unit.minutes).toBe(2);
    expect(configOf(unit).timeoutSeconds).toBe(90);
    expect(configOf({ ...unit, minutes: 5 }).timeoutSeconds).toBe(300);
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
