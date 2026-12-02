// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { renderScreen, SESSION } from '../test/render.js';
import { formatRate, formatWait, GateReport } from './GateReport.js';
import {
  approveBlocker,
  GateSign,
  signGroupOfDoc,
  signGroupsOf,
  signRoleOptions,
  visibleToSigner,
} from './GateSign.js';

afterEach(cleanup);

const G = '/projects/SDLC-STUDIO/gates/2';
const SUB = {
  gate: 2,
  seq: 3,
  commit: '2bc4482aaaaaa',
  submittedBy: 'minh-an',
  submittedAt: '2026-11-28T12:00:00Z',
  documents: [
    { docId: 'SRS-01', version: '0.4', previousVersion: '0.3' },
    { docId: 'SRS-02', version: '0.1' },
  ],
  result: 'pass',
  checks: [],
};
const PROJECT = {
  code: 'SDLC-STUDIO',
  gates: [{ gate: 2, required: true, signRoles: ['Đơn vị nghiệp vụ', 'Trưởng nhóm BA'] }],
};
const USERS = {
  users: [],
  roles: [{ userId: 'minh-an', permissions: ['signer'], signRoles: ['Trưởng nhóm BA'] }],
};
const GATES = [
  { gate: 2, status: 'awaiting_sign', part: 'whole', missingSignRoles: ['Trưởng nhóm BA'] },
];

function handlers(flags: object[], extra: Record<string, unknown> = {}) {
  let current = flags;
  return {
    'GET /session': SESSION,
    'GET /projects/SDLC-STUDIO': { status: 200, body: PROJECT },
    'GET /projects/SDLC-STUDIO/users': { status: 200, body: USERS },
    'GET /projects/SDLC-STUDIO/gates': { status: 200, body: GATES },
    [`GET ${G}/submissions`]: { status: 200, body: [SUB] },
    [`GET ${G}/submissions/3`]: { status: 200, body: SUB },
    [`GET ${G}/submissions/3/review`]: () =>
      Promise.resolve(
        new Response(JSON.stringify({ runId: 'run-1', flags: current }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    [`PUT ${G}/submissions/3/flags/1`]: (body: unknown) => {
      current = current.map((f) => ({ ...f, ...(body as object), resolvedBy: 'minh-an' }));
      return { status: 200, body: current[0] };
    },
    ...extra,
  } as never;
}

const FLAG = { id: 1, check: 'review', docId: 'SRS-01', line: 5, content: 'Thiếu nguồn số liệu' };
const route = { path: '/p/SDLC-STUDIO/gate/2/sign', route: '/p/:projectId/gate/:n/sign/:seq?' };

describe('SCR-11 Ký duyệt', () => {
  it('điều kiện duyệt và vai trò ký chọn được', () => {
    const review = { runId: 'r', flags: [{ ...FLAG }] };
    expect(approveBlocker({ result: 'fail' }, review, ['A'])).toBe('checkFailed');
    expect(approveBlocker({ result: 'pass' }, null, ['A'])).toBe('noReview');
    expect(approveBlocker({ result: 'pass' }, review as never, ['A'])).toBe('openFlags');
    expect(approveBlocker({ result: 'pass' }, { runId: 'r', flags: [] }, [])).toBe('noRole');
    expect(approveBlocker({ result: 'pass' }, { runId: 'r', flags: [] }, ['A'])).toBeNull();
    expect(signRoleOptions(['A', 'B', 'C'], ['A', 'C'], ['C'])).toEqual(['C', 'A']);
    expect(signRoleOptions(['A', 'B'], undefined)).toEqual(['A', 'B']);
  });

  it('nút Duyệt tắt khi còn điểm gắn cờ chưa xử lý; xử lý xong thì duyệt được', async () => {
    const r = renderScreen(<GateSign />, {
      ...route,
      handlers: handlers([FLAG], {
        [`POST ${G}/submissions/3/approve`]: { status: 201, body: {} },
      }),
    });
    await screen.findByText('Thiếu nguồn số liệu');
    const approve = () => screen.getByRole('button', { name: 'Duyệt' }) as HTMLButtonElement;
    expect(approve().disabled).toBe(true);
    expect(screen.getByTestId('blocker').textContent).toBe('Còn điểm gắn cờ chưa có cách xử lý');
    // Chỉ vai trò ký người dùng giữ.
    await waitFor(() =>
      expect((screen.getByLabelText(/Vai trò ký/) as HTMLSelectElement).value).toBe(
        'Trưởng nhóm BA',
      ),
    );
    expect(screen.queryByRole('option', { name: 'Đơn vị nghiệp vụ' })).toBeNull();
    expect(screen.getByRole('link', { name: 'So sánh phiên bản' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/doc/SRS-01/diff',
    );

    fireEvent.click(screen.getByRole('radio', { name: 'Đã sửa' }));
    await waitFor(() => expect(approve().disabled).toBe(false));
    fireEvent.change(screen.getByLabelText(/Ghi chú của người ký/), {
      target: { value: 'Đồng ý' },
    });
    fireEvent.click(approve());
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe('/p/SDLC-STUDIO/gate/2/signoffs'),
    );
    const post = r.server.calls.find((c) => c.method === 'POST');
    expect(post?.body).toEqual({ signRole: 'Trưởng nhóm BA', note: 'Đồng ý' });
  });

  it('trả lại thiếu lý do hoặc dưới 10 ký tự báo ERR-GAT-03, không gọi máy chủ', async () => {
    const r = renderScreen(<GateSign />, {
      ...route,
      handlers: handlers([], {
        [`POST ${G}/submissions/3/return`]: { status: 201, body: {} },
      }),
    });
    await screen.findByText('Không có điểm gắn cờ nào.');
    const ret = () => screen.getByRole('button', { name: 'Trả lại' }) as HTMLButtonElement;
    await waitFor(() => expect(ret().disabled).toBe(false));
    fireEvent.click(ret());
    expect(await screen.findByText('Cần nhập lý do trả lại')).toBeTruthy();
    const reason = screen.getByLabelText(/Lý do trả lại/);
    fireEvent.change(reason, { target: { value: 'ngắn quá' } });
    expect(screen.queryByText('Cần nhập lý do trả lại')).toBeNull();
    fireEvent.click(ret());
    expect(await screen.findByText('Cần nhập lý do trả lại')).toBeTruthy();
    expect(r.server.calls.some((c) => c.method === 'POST')).toBe(false);
    fireEvent.change(reason, { target: { value: 'Thiếu nguồn số liệu ở mục 1' } });
    fireEvent.click(ret());
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe('/p/SDLC-STUDIO/stage/2'),
    );
    expect(r.server.calls.find((c) => c.method === 'POST')?.body).toEqual({
      signRole: 'Trưởng nhóm BA',
      reason: 'Thiếu nguồn số liệu ở mục 1',
    });
  });

  it('chưa có review: không duyệt được, nói rõ lý do', async () => {
    renderScreen(<GateSign />, {
      ...route,
      handlers: handlers([], {
        [`GET ${G}/submissions/3/review`]: {
          status: 404,
          body: { code: 'SYS-03', message: 'not found' },
        },
      }),
    });
    await screen.findByText('Chưa có kết quả review của lần nộp này.');
    expect(screen.getByTestId('blocker').textContent).toContain(
      'Chưa có kết quả review; chờ tác tử review chạy xong',
    );
    expect((screen.getByRole('button', { name: 'Duyệt' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it('review chạy xong khi đang mở SCR-11: nút Duyệt tự bật, không cần tải lại trang', async () => {
    let calls = 0;
    renderScreen(<GateSign />, {
      ...route,
      handlers: handlers([], {
        [`GET ${G}/submissions/3/review`]: () => {
          calls += 1;
          return Promise.resolve(
            calls === 1
              ? new Response(JSON.stringify({ code: 'SYS-03', message: 'not found' }), {
                  status: 404,
                  headers: { 'Content-Type': 'application/json' },
                })
              : new Response(JSON.stringify({ runId: 'run-1', flags: [] }), {
                  status: 200,
                  headers: { 'Content-Type': 'application/json' },
                }),
          );
        },
      }),
    });
    await screen.findByText('Chưa có kết quả review của lần nộp này.');
    await waitFor(() => expect(screen.queryByTestId('blocker')).toBeNull(), { timeout: 5_000 });
    expect(calls).toBeGreaterThanOrEqual(2);
  });

  it('chạy lại review gọi runReview rồi sang SCR-22', async () => {
    const r = renderScreen(<GateSign />, {
      ...route,
      handlers: handlers([], {
        [`GET ${G}/submissions/3/review`]: {
          status: 404,
          body: { code: 'SYS-03', message: 'not found' },
        },
        [`POST ${G}/submissions/3/review`]: {
          status: 200,
          body: { runId: 'R20261130-090000-abcd' },
        },
      }),
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Chạy lại review' }));
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe(
        '/p/SDLC-STUDIO/runs/R20261130-090000-abcd',
      ),
    );
    expect(r.server.calls.some((c) => c.method === 'POST' && c.path.endsWith('/review'))).toBe(
      true,
    );
  });
});

const ROW = (gate: number | undefined, submissions: number, rate: string | null) => ({
  ...(gate === undefined ? {} : { gate }),
  submissions,
  failed: 1,
  returned: 0,
  signed: 1,
  documents: 3,
  firstPass: 1,
  rate,
  avgWaitMinutes: 65,
});

describe('SCR-18 Báo cáo cổng', () => {
  it('định dạng tỷ lệ và thời gian chờ', async () => {
    expect(formatRate('33.3', 'vi')).toBe('33,3 %');
    expect(formatRate('33.3', 'en')).toBe('33.3%');
    expect(formatRate(null, 'vi')).toBe('–');
    const { i18n } = renderScreen(<div />, { path: '/' });
    expect(formatWait(65, i18n.t)).toBe('1 giờ 5 phút');
    expect(formatWait(5, i18n.t)).toBe('5 phút');
    expect(formatWait(undefined, i18n.t)).toBe('–');
  });

  it('8 dòng cổng kèm trạng thái, ô tổng của cả dự án', async () => {
    renderScreen(<GateReport />, {
      path: '/p/SDLC-STUDIO/reports/gates',
      route: '/p/:projectId/reports/gates',
      handlers: {
        'GET /session': SESSION,
        'GET /projects/SDLC-STUDIO/gates': { status: 200, body: GATES },
        'GET /projects/SDLC-STUDIO/reports/gates': {
          status: 200,
          body: {
            rows: [
              ...Array.from({ length: 8 }, (_, i) => ROW(i + 1, i === 1 ? 4 : 0, null)),
              ROW(undefined, 4, '33.3'),
            ],
          },
        },
      },
    });
    await waitFor(() => expect(document.querySelectorAll('[data-gate]')).toHaveLength(8));
    expect(screen.getByTestId('first-pass').textContent).toBe('33,3 %');
    expect(document.querySelector('[data-gate="2"]')?.textContent).toContain('Chờ ký');
  });

  it('chưa có lần nộp: trạng thái rỗng', async () => {
    renderScreen(<GateReport />, {
      path: '/p/SDLC-STUDIO/reports/gates',
      route: '/p/:projectId/reports/gates',
      handlers: {
        'GET /session': SESSION,
        'GET /projects/SDLC-STUDIO/reports/gates': {
          status: 200,
          body: { rows: [ROW(1, 0, null), ROW(undefined, 0, null)] },
        },
      },
    });
    await screen.findByText('Chưa có lần nộp nào');
  });
});

describe('SCR-11 ở cổng 8: hai nhóm ký (TSK-169 bước 2)', () => {
  const OPS = 'Vận hành';
  const BIZ = 'Đơn vị nghiệp vụ';

  it('nhóm ký theo vai trò và theo tài liệu; cổng khác không lọc', () => {
    expect(signGroupsOf([OPS, BIZ], OPS)).toEqual(['ops']);
    expect(signGroupsOf([OPS, BIZ], BIZ)).toEqual(['business']);
    expect(signGroupsOf(['Operations lead', 'Đào tạo', BIZ], 'Đào tạo')).toEqual(['business']);
    // Cổng 8 chỉ có một vai trò: vai trò đó ký cả hai nhóm.
    expect(signGroupsOf(['Chủ sản phẩm'], 'Chủ sản phẩm')).toEqual(['ops', 'business']);
    expect(signGroupsOf([OPS], OPS)).toEqual(['ops', 'business']);
    expect(signGroupsOf([OPS, BIZ], 'Khác')).toEqual([]);
    expect(signGroupOfDoc('docs/OPS/van-hanh.vi.md')).toBe('ops');
    expect(signGroupOfDoc('docs\\UG\\huong-dan.vi.md')).toBe('business');
    expect(signGroupOfDoc('OPS-RN-1')).toBe('ops');
    expect(signGroupOfDoc('UG-HD')).toBe('business');
    expect(signGroupOfDoc('SRS-01')).toBeUndefined();
    expect(visibleToSigner(8, [OPS, BIZ], OPS, 'UG-HD')).toBe(false);
    expect(visibleToSigner(8, [OPS, BIZ], OPS, 'OPS-VH')).toBe(true);
    expect(visibleToSigner(8, [OPS, BIZ], BIZ, 'OPS-VH')).toBe(false);
    expect(visibleToSigner(8, [OPS, BIZ], BIZ, 'RELEASE-01')).toBe(true);
    expect(visibleToSigner(8, ['Chủ sản phẩm'], 'Chủ sản phẩm', 'UG-HD')).toBe(true);
    expect(visibleToSigner(7, [OPS, BIZ], OPS, 'UG-HD')).toBe(true);
  });

  it('người ký Vận hành chỉ thấy tài liệu, điểm gắn cờ của docs/OPS; cờ của UG không chặn Duyệt', async () => {
    const G8 = '/projects/SDLC-STUDIO/gates/8';
    const sub8 = {
      ...SUB,
      gate: 8,
      documents: [
        { docId: 'OPS-VH', version: '0.2' },
        { docId: 'OPS-RN-1', version: '0.1' },
        { docId: 'UG-HD', version: '0.3' },
      ],
    };
    const flags = [
      {
        id: 1,
        check: 'review',
        docId: 'OPS-VH',
        content: 'Thiếu bước quay lui',
        resolution: 'fixed',
      },
      { id: 2, check: 'review', docId: 'UG-HD', content: 'Ảnh bước 3 cũ' },
    ];
    renderScreen(<GateSign />, {
      path: '/p/SDLC-STUDIO/gate/8/sign',
      route: '/p/:projectId/gate/:n/sign/:seq?',
      handlers: {
        'GET /session': SESSION,
        'GET /projects/SDLC-STUDIO': {
          status: 200,
          body: {
            code: 'SDLC-STUDIO',
            gates: [{ gate: 8, required: true, signRoles: [OPS, BIZ] }],
          },
        },
        'GET /projects/SDLC-STUDIO/users': {
          status: 200,
          body: {
            users: [],
            roles: [{ userId: 'minh-an', permissions: ['signer'], signRoles: [OPS] }],
          },
        },
        'GET /projects/SDLC-STUDIO/gates': {
          status: 200,
          body: [{ gate: 8, status: 'awaiting_sign', part: 'whole', missingSignRoles: [OPS, BIZ] }],
        },
        [`GET ${G8}/submissions`]: { status: 200, body: [sub8] },
        [`GET ${G8}/submissions/3`]: { status: 200, body: sub8 },
        [`GET ${G8}/submissions/3/review`]: { status: 200, body: { runId: 'r', flags } },
      } as never,
    });
    await screen.findByText('Thiếu bước quay lui');
    await waitFor(() => expect(screen.queryByText('UG-HD')).toBeNull());
    expect(screen.getByText('OPS-RN-1')).toBeTruthy();
    expect(screen.queryByText('Ảnh bước 3 cũ')).toBeNull();
    expect(screen.getByTestId('sign-group').textContent).toContain('Vận hành');
    await waitFor(() =>
      expect((screen.getByRole('button', { name: 'Duyệt' }) as HTMLButtonElement).disabled).toBe(
        false,
      ),
    );
  });
});
