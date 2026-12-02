// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { crNewLink } from '../../lib/cr-link.js';
import { renderScreen, SESSION, type Call, type Handlers } from '../../test/render.js';
import { A11y, a11yCounts, isSevere, sortViolations, type A11yViolation } from './A11y.js';
import {
  byScr,
  byState,
  commentCounts,
  commentOk,
  commentsInTab,
  instructionOk,
  pickDesign,
  Prototype,
  prototypeSrc,
  reasonOk,
  viewportLabel,
  type DesignComment,
  type ScreenDesignRow,
} from './Prototype.js';
import {
  filterShots,
  groupShots,
  Screenshots,
  shotStats,
  type ScreenshotRow,
} from './Screenshots.js';

afterEach(cleanup);

const API = '/projects/SDLC-STUDIO';
const S4 = `${API}/s4`;
const P = '/p/SDLC-STUDIO/stage/4';
const C1 = 'a'.repeat(40);
const C2 = 'b'.repeat(40);
const NEVER = () => new Promise<Response>(() => undefined);

const VIEWPORTS = [
  { name: 'Máy tính', width: 1440, height: 900 },
  { name: 'Điện thoại', width: 390, height: 844 },
];
const PROJECT = {
  status: 200,
  body: {
    code: 'SDLC-STUDIO',
    name: 'SDLC Studio',
    currentPhase: 2,
    gates: [],
    params: { maxDataAgeDays: 90, viewports: VIEWPORTS },
  },
};
const USERS = (permissions: string[], signRoles: string[] = []) => ({
  status: 200,
  body: {
    users: [
      { id: 'minh-an', displayName: 'Minh An' },
      { id: 'thu-ha', displayName: 'Thu Hà' },
    ],
    roles: [{ userId: 'minh-an', permissions, signRoles }],
  },
});

const design = (scr: string, state: string, extra: Partial<ScreenDesignRow> = {}) => ({
  scr,
  state,
  file: `prototype/${scr}/${state}.html`,
  fields: [],
  noDataLoad: false,
  designed: true,
  fileExists: true,
  ...extra,
});
const DESIGNS: ScreenDesignRow[] = [
  design('SCR-11', 'error', { name: 'Ký duyệt' }),
  design('SCR-11', 'default', {
    name: 'Ký duyệt',
    frCodes: ['FR-GAT-07', 'FR-GAT-08'],
    srsDocId: 'SRS-00',
  }),
  design('SCR-11', 'role-nguoi-ky', { name: 'Ký duyệt' }),
  design('SCR-2', 'default', { name: 'Danh sách dự án' }),
  // SCR chưa thiết kế: dòng giữ chỗ, không mở được trong prototype.
  design('SCR-90', 'default', { designed: false, fileExists: false }),
];

const COMMENTS: DesignComment[] = [
  {
    id: 1,
    scr: 'SCR-11',
    content: 'Nút «Trả lại» nằm sát nút «Duyệt», dễ bấm nhầm.',
    author: 'thu-ha',
    at: '2026-11-28T13:48:00Z',
    status: 'new',
  },
  {
    id: 2,
    scr: 'SCR-2',
    content: 'Cần thêm nhãn để lọc nhận xét theo loại.',
    author: 'thu-ha',
    at: '2026-11-28T13:40:00Z',
    status: 'to_cr',
    crCode: 'CR-0007',
  },
  {
    id: 3,
    scr: 'SCR-2',
    content: 'Đổi màu nút chính.',
    author: 'minh-an',
    at: '2026-11-28T14:00:00Z',
    status: 'new',
  },
];

const RUN = {
  runId: 'R20261128-140000-ab12',
  stage: 4,
  agentType: 'revise',
  model: 'm',
  connectionMode: 'subscription',
  startedBy: 'minh-an',
  startedAt: '2026-11-28T14:00:00Z',
  outcome: 'running',
  units: [],
};

const base = (o: Handlers = {}): Handlers => ({
  'GET /session': SESSION,
  [`GET ${API}`]: PROJECT,
  [`GET ${API}/users`]: USERS(['author', 'signer']),
  [`GET ${S4}/screens`]: { status: 200, body: DESIGNS },
  [`GET ${S4}/comments`]: { status: 200, body: COMMENTS },
  ...o,
});

const stateIs = (s: string) =>
  waitFor(() => expect(document.querySelector('main')?.getAttribute('data-state')).toBe(s));
const writes = (calls: readonly Call[]) => calls.filter((c) => c.method !== 'GET');
const errOf = (code: string) => document.querySelector(`[data-err="${code}"]`);

// ---------------------------------------------------------------------------------------------
// Hàm thuần

describe('hàm thuần của SCR-50 đến SCR-52', () => {
  it('xếp mã SCR theo số và trạng thái theo thứ tự thiết kế', () => {
    expect(['SCR-11', 'SCR-2', 'SCR-100'].sort(byScr)).toEqual(['SCR-2', 'SCR-11', 'SCR-100']);
    expect(['role-a', 'error', 'default', 'empty', 'loading'].sort(byState)).toEqual([
      'default',
      'loading',
      'empty',
      'error',
      'role-a',
    ]);
  });

  it('địa chỉ prototype và thiết kế đang xem', () => {
    expect(prototypeSrc('DỰ ÁN', 'prototype/SCR-11/role a.html')).toBe(
      '/prototype/D%E1%BB%B0%20%C3%81N/SCR-11/role%20a.html',
    );
    expect(prototypeSrc('P', 'docs/UIUX/prototype/SCR-1/default.html')).toBe(
      '/prototype/P/SCR-1/default.html',
    );
    expect(pickDesign(DESIGNS, undefined, null)?.scr).toBe('SCR-2');
    expect(pickDesign(DESIGNS, 'SCR-11', null)?.state).toBe('default');
    expect(pickDesign(DESIGNS, 'SCR-11', 'error')?.state).toBe('error');
    expect(pickDesign(DESIGNS, 'SCR-404', 'error')?.scr).toBe('SCR-2');
    expect(pickDesign([], undefined, null)).toBeUndefined();
    expect(viewportLabel('Máy tính', VIEWPORTS)).toBe('Máy tính 1440 × 900');
    expect(viewportLabel('khác', VIEWPORTS)).toBe('khác');
  });

  it('độ dài nhận xét (ERR-S4-02), lý do không sửa (BR-S4-23) và yêu cầu sửa', () => {
    expect(commentOk('abcd')).toBe(false);
    expect(commentOk('  abcd  ')).toBe(false);
    expect(commentOk('abcde')).toBe(true);
    expect(commentOk('x'.repeat(2000))).toBe(true);
    expect(commentOk('x'.repeat(2001))).toBe(false);
    expect(reasonOk('ab')).toBe(false);
    expect(reasonOk('đủ lý')).toBe(true);
    expect(reasonOk('x'.repeat(1000))).toBe(true);
    expect(reasonOk('x'.repeat(1001))).toBe(false);
    expect(instructionOk('sửa đi')).toBe(true);
    expect(instructionOk('sửa')).toBe(false);
  });

  it('đếm nhận xét theo trạng thái; thẻ đưa màn hình đang xem lên đầu', () => {
    expect(commentCounts(COMMENTS)).toEqual({ new: 2, fixed: 0, to_cr: 1, wont_fix: 0 });
    expect(commentsInTab(COMMENTS, 'new', 'SCR-11').map((c) => c.id)).toEqual([1, 3]);
    expect(commentsInTab(COMMENTS, 'new', 'SCR-2').map((c) => c.id)).toEqual([3, 1]);
    expect(commentsInTab(COMMENTS, 'new', undefined).map((c) => c.id)).toEqual([3, 1]);
  });

  it('số liệu, bộ lọc và nhóm của thư viện ảnh (BR-S4-22)', () => {
    const shots: ScreenshotRow[] = [
      {
        scr: 'SCR-11',
        state: 'default',
        viewport: 'Máy tính',
        file: 'a',
        takenAt: 't',
        current: true,
        url: '/a',
      },
      {
        scr: 'SCR-11',
        state: 'default',
        viewport: 'Điện thoại',
        file: 'b',
        takenAt: 't',
        current: false,
        url: '/b',
      },
      {
        scr: 'SCR-11',
        state: 'error',
        viewport: 'Máy tính',
        file: 'c',
        takenAt: 't',
        source: 'cache',
        url: '/c',
      },
      {
        scr: 'SCR-2',
        state: 'default',
        viewport: 'Máy tính',
        file: 'd',
        takenAt: 't',
        current: true,
      },
    ];
    const rows = DESIGNS.filter((d) => d.designed);
    // SCR-11: 3 trạng thái × 2 kích thước = 6; có ảnh hiện tại: default@Máy tính, error@Máy tính.
    expect(shotStats(rows, shots, VIEWPORTS, 'SCR-11')).toEqual({
      needed: 6,
      current: 3,
      stale: 1,
      missing: 4,
    });
    // Cả hai SCR: 8 cần có; ảnh của SCR-2 không có tệp nên vẫn thiếu.
    expect(shotStats(rows, shots, VIEWPORTS, undefined).missing).toBe(6);
    expect(filterShots(shots, 'Điện thoại', 'all').map((s) => s.file)).toEqual(['b']);
    expect(filterShots(shots, '', 'stale').map((s) => s.file)).toEqual(['b']);
    expect(filterShots(shots, 'Máy tính', 'current').map((s) => s.file)).toEqual(['a', 'c', 'd']);
    const groups = groupShots([...shots].reverse(), VIEWPORTS);
    expect(groups.map((g) => g.scr)).toEqual(['SCR-2', 'SCR-11']);
    expect(groups[1]?.shots.map((s) => s.file)).toEqual(['a', 'b', 'c']);
  });

  it('mức nghiêm trọng là critical và serious (BR-S4-24); xếp theo SCR hoặc theo mức', () => {
    const v = (scr: string, impact: A11yViolation['impact'], rule = 'r'): A11yViolation => ({
      scr,
      state: 'default',
      rule,
      impact,
      element: 'x',
      commit: C1,
    });
    const list = [
      v('SCR-13', 'moderate'),
      v('SCR-7', 'minor'),
      v('SCR-51', 'serious'),
      v('SCR-7', 'critical'),
    ];
    expect(list.filter(isSevere).map((x) => x.scr)).toEqual(['SCR-51', 'SCR-7']);
    expect(a11yCounts(list)).toEqual({ severe: 2, moderate: 1, minor: 1 });
    expect(sortViolations(list, 'scr').map((x) => `${x.scr}:${x.impact}`)).toEqual([
      'SCR-7:critical',
      'SCR-7:minor',
      'SCR-13:moderate',
      'SCR-51:serious',
    ]);
    expect(sortViolations(list, 'impact').map((x) => x.impact)).toEqual([
      'critical',
      'serious',
      'moderate',
      'minor',
    ]);
  });
});

// ---------------------------------------------------------------------------------------------
// SCR-50

const openProto = (o: Handlers = {}, path = `${P}/prototype/SCR-11`) =>
  renderScreen(<Prototype />, {
    path,
    route: '/p/:projectId/stage/4/prototype/:scr?',
    handlers: base(o),
  });

describe('SCR-50 Prototype và nhận xét', () => {
  it('nhúng prototype trong iframe sandbox="allow-scripts", thanh trên có mã SCR, trạng thái, kích thước, FR và đặc tả', async () => {
    openProto();
    await stateIs('default');
    const frame = await waitFor(() => {
      const f = document.querySelector('iframe');
      expect(f).not.toBeNull();
      return f as HTMLIFrameElement;
    });
    expect(frame.getAttribute('sandbox')).toBe('allow-scripts');
    expect(frame.getAttribute('sandbox')).not.toContain('allow-same-origin');
    expect(frame.getAttribute('src')).toBe('/prototype/SDLC-STUDIO/SCR-11/default.html');
    expect(frame.getAttribute('width')).toBe('1440');
    expect(frame.getAttribute('height')).toBe('900');
    const bar = screen.getByTestId('proto-frame').querySelector('.frame-bar') as HTMLElement;
    expect(within(bar).getByText('SCR-11')).toBeTruthy();
    expect(within(bar).getByText('Ký duyệt')).toBeTruthy();
    expect(within(bar).getByText('Mặc định')).toBeTruthy();
    expect(within(bar).getByText('Máy tính 1440 × 900')).toBeTruthy();
    expect(within(bar).getByRole('link', { name: 'FR-GAT-07' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/trace/codes/FR-GAT-07',
    );
    expect(within(bar).getByRole('link', { name: 'Mở đặc tả SCR' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/doc/SRS-00',
    );
    // SCR chưa thiết kế không có trong danh sách màn hình.
    const options = [...(screen.getByLabelText('Màn hình') as HTMLSelectElement).options].map(
      (o) => o.value,
    );
    expect(options).toEqual(['SCR-2', 'SCR-11']);
  });

  it('đổi kích thước đổi chiều rộng, chiều cao của khung; đổi trạng thái mở tệp khác', async () => {
    openProto();
    await stateIs('default');
    fireEvent.change(await screen.findByLabelText('Kích thước'), {
      target: { value: 'Điện thoại' },
    });
    await waitFor(() =>
      expect(document.querySelector('iframe')?.getAttribute('width')).toBe('390'),
    );
    expect(document.querySelector('iframe')?.getAttribute('height')).toBe('844');
    fireEvent.change(screen.getByLabelText('Trạng thái'), { target: { value: 'role-nguoi-ky' } });
    await waitFor(() =>
      expect(document.querySelector('iframe')?.getAttribute('src')).toBe(
        '/prototype/SDLC-STUDIO/SCR-11/role-nguoi-ky.html',
      ),
    );
    expect(screen.getAllByText('Quyền: nguoi-ky').length).toBeGreaterThan(0);
    fireEvent.change(screen.getByLabelText('Màn hình'), { target: { value: 'SCR-2' } });
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe(`${P}/prototype/SCR-2`),
    );
  });

  it('bấm sang màn hình khác trong khung thì báo nhận xét vẫn gắn với màn hình đã chọn', async () => {
    openProto();
    await stateIs('default');
    const frame = document.querySelector('iframe') as HTMLIFrameElement;
    fireEvent.load(frame);
    expect(screen.queryByTestId('frame-moved')).toBeNull();
    fireEvent.load(frame);
    expect((await screen.findByTestId('frame-moved')).textContent).toContain('SCR-11');
    fireEvent.click(screen.getByRole('button', { name: 'Mở lại SCR-11' }));
    await waitFor(() => expect(screen.queryByTestId('frame-moved')).toBeNull());
  });

  it('ghi nhận xét: dưới 5 ký tự báo ERR-S4-02 và không gửi; đủ thì gửi kèm mã SCR', async () => {
    const { server } = openProto({
      [`POST ${S4}/comments`]: (b) => ({
        status: 201,
        body: {
          ...(b as object),
          id: 4,
          author: 'minh-an',
          at: '2026-11-28T15:00:00Z',
          status: 'new',
        },
      }),
    });
    await stateIs('default');
    const box = await screen.findByLabelText(/Nội dung nhận xét/);
    fireEvent.change(box, { target: { value: ' abc ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Gửi' }));
    await waitFor(() => expect(errOf('ERR-S4-02')?.textContent).toBe('Cần nhập nội dung nhận xét'));
    expect(writes(server.calls)).toEqual([]);
    fireEvent.change(box, { target: { value: 'Tiêu đề quá nhỏ' } });
    expect(errOf('ERR-S4-02')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Gửi' }));
    await waitFor(() =>
      expect(writes(server.calls)).toEqual([
        {
          method: 'POST',
          path: `${S4}/comments`,
          body: { scr: 'SCR-11', content: 'Tiêu đề quá nhỏ' },
        },
      ]),
    );
    await waitFor(() => expect((box as HTMLTextAreaElement).value).toBe(''));
  });

  it('danh sách nhận xét chia thẻ theo trạng thái, hiện tên người ghi và mã CR', async () => {
    openProto();
    await stateIs('default');
    const tabs = await screen.findByRole('navigation', { name: 'Trạng thái nhận xét' });
    expect(within(tabs).getByText('Mới').nextSibling?.textContent).toBe('2');
    const first = await waitFor(() => {
      const el = document.querySelector('[data-comment="1"]');
      expect(el).not.toBeNull();
      return el as HTMLElement;
    });
    expect(first.textContent).toContain('Thu Hà');
    // Nhận xét của màn hình đang xem lên đầu.
    expect(document.querySelector('[data-comment]')?.getAttribute('data-comment')).toBe('1');
    fireEvent.click(within(tabs).getByText('Chuyển thành CR'));
    const cr = await screen.findByRole('link', { name: 'CR-0007' });
    expect(cr.getAttribute('href')).toBe('/p/SDLC-STUDIO/cr/CR-0007');
    fireEvent.click(within(tabs).getByText('Không sửa'));
    expect(await screen.findByTestId('comments-empty')).toBeTruthy();
  });

  it('Không sửa: thiếu lý do báo ERR-S4-03 và không đổi trạng thái; có lý do thì gửi', async () => {
    const { server } = openProto({
      [`PUT ${S4}/comments/1`]: (b) => ({
        status: 200,
        body: { ...COMMENTS[0], ...(b as object) },
      }),
    });
    await stateIs('default');
    const form = await screen.findByTestId('resolve-1');
    fireEvent.click(within(form).getByLabelText('Không sửa'));
    fireEvent.change(within(form).getByLabelText(/Lý do không sửa/), { target: { value: 'abc' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Áp dụng' }));
    await waitFor(() => expect(errOf('ERR-S4-03')?.textContent).toBe('Cần nhập lý do không sửa'));
    expect(writes(server.calls)).toEqual([]);
    fireEvent.change(within(form).getByLabelText(/Lý do không sửa/), {
      target: { value: 'Đúng theo bộ quy chuẩn' },
    });
    fireEvent.click(within(form).getByRole('button', { name: 'Áp dụng' }));
    await waitFor(() =>
      expect(writes(server.calls)).toEqual([
        {
          method: 'PUT',
          path: `${S4}/comments/1`,
          body: { status: 'wont_fix', wontFixReason: 'Đúng theo bộ quy chuẩn' },
        },
      ]),
    );
  });

  it('Chuyển thành CR: mở SCR-16 với mã SCR và ghi mã CR vào nhận xét', async () => {
    const { server } = openProto({
      [`PUT ${S4}/comments/1`]: {
        status: 200,
        body: { ...COMMENTS[0], status: 'to_cr', crCode: 'CR-0009' },
      },
    });
    await stateIs('default');
    const form = await screen.findByTestId('resolve-1');
    fireEvent.click(within(form).getByLabelText('Chuyển thành CR'));
    expect(within(form).getByRole('link', { name: 'Tạo CR' }).getAttribute('href')).toBe(
      // DEF-P4-021, DEF-P4-022: kèm nội dung nhận xét và số nhận xét.
      crNewLink('SDLC-STUDIO', {
        codes: ['SCR-11'],
        title: 'Nhận xét thiết kế của SCR-11',
        description: COMMENTS[0]?.content ?? '',
        fromComment: 1,
      }),
    );
    fireEvent.change(within(form).getByLabelText(/Mã CR/), { target: { value: 'cr-0009' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Áp dụng' }));
    await waitFor(() =>
      expect(writes(server.calls)).toEqual([
        { method: 'PUT', path: `${S4}/comments/1`, body: { status: 'to_cr', crCode: 'CR-0009' } },
      ]),
    );
  });

  it('Yêu cầu sửa: chạy tác tử sửa đúng màn hình của nhận xét, rồi người soạn xác nhận Đã sửa', async () => {
    const { server } = openProto({
      [`POST ${S4}/screens/SCR-11/revise`]: { status: 201, body: RUN },
      [`PUT ${S4}/comments/1`]: { status: 200, body: { ...COMMENTS[0], status: 'fixed' } },
    });
    await stateIs('default');
    const form = await screen.findByTestId('resolve-1');
    const instruction = within(form).getByLabelText(/Yêu cầu sửa màn hình/) as HTMLTextAreaElement;
    // Mặc định là nội dung nhận xét.
    expect(instruction.value).toBe(COMMENTS[0]?.content);
    fireEvent.change(instruction, { target: { value: 'Tách nút «Trả lại» sang trái' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Gửi yêu cầu sửa' }));
    const started = await within(form).findByTestId('revise-started');
    expect(within(started).getByRole('link', { name: RUN.runId }).getAttribute('href')).toBe(
      `/p/SDLC-STUDIO/runs/${RUN.runId}`,
    );
    fireEvent.click(within(form).getByRole('button', { name: 'Xác nhận đã sửa' }));
    await waitFor(() =>
      expect(writes(server.calls)).toEqual([
        {
          method: 'POST',
          path: `${S4}/screens/SCR-11/revise`,
          body: { instruction: 'Tách nút «Trả lại» sang trái' },
        },
        { method: 'PUT', path: `${S4}/comments/1`, body: { status: 'fixed' } },
      ]),
    );
  });

  it('ô sửa màn hình đang xem gọi reviseScreen; bộ quy chuẩn chưa duyệt báo ERR-S4-01', async () => {
    const { server } = openProto({
      [`POST ${S4}/screens/SCR-11/revise`]: {
        status: 422,
        body: { code: 'ERR-S4-01', message: 'x' },
      },
    });
    await stateIs('default');
    const card = await screen.findByRole('region', { name: 'Yêu cầu sửa SCR-11' });
    fireEvent.change(within(card).getByLabelText(/Yêu cầu sửa màn hình/), {
      target: { value: 'Đổi thứ tự cột' },
    });
    fireEvent.click(within(card).getByRole('button', { name: 'Gửi yêu cầu sửa' }));
    await waitFor(() =>
      expect(within(card).getByText('Bộ quy chuẩn giao diện chưa được duyệt')).toBeTruthy(),
    );
    expect(writes(server.calls)).toEqual([
      {
        method: 'POST',
        path: `${S4}/screens/SCR-11/revise`,
        body: { instruction: 'Đổi thứ tự cột' },
      },
    ]);
  });

  it('không có quyền Người soạn: báo quyền, khóa xử lý và sửa, vẫn ghi được nhận xét', async () => {
    const { server } = openProto({
      [`GET ${API}/users`]: USERS(['signer'], ['Đơn vị nghiệp vụ']),
      [`POST ${S4}/comments`]: { status: 201, body: COMMENTS[0] },
    });
    await stateIs('default');
    const notice = await screen.findByTestId('role-notice');
    expect(notice.textContent).toContain('Bạn đang xem với quyền: Người ký, Đơn vị nghiệp vụ.');
    expect(notice.textContent).toContain('Nhận xét: Người ký, Người soạn; xử lý: Người soạn');
    const form = await screen.findByTestId('resolve-1');
    const apply = within(form).getByRole('button', { name: 'Gửi yêu cầu sửa' });
    expect(apply.getAttribute('aria-disabled')).toBe('true');
    expect(apply.getAttribute('title')).toBe('Bạn không có quyền thực hiện thao tác này');
    fireEvent.click(apply);
    fireEvent.click(within(form).getByRole('button', { name: 'Xác nhận đã sửa' }));
    expect(writes(server.calls)).toEqual([]);
    fireEvent.change(screen.getByLabelText(/Nội dung nhận xét/), {
      target: { value: 'Màn hình dễ hiểu' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Gửi' }));
    await waitFor(() => expect(writes(server.calls).map((c) => c.method)).toEqual(['POST']));
  });

  it('bốn trạng thái dữ liệu: đang tải, rỗng, lỗi', async () => {
    openProto({ [`GET ${S4}/screens`]: NEVER });
    await stateIs('loading');
    expect(screen.getByRole('status').textContent).toBe('Đang tải dữ liệu');
    cleanup();

    openProto({ [`GET ${S4}/screens`]: { status: 200, body: [DESIGNS[4]] } });
    await stateIs('empty');
    expect(screen.getByText('Chưa có prototype')).toBeTruthy();
    expect(document.querySelector('iframe')).toBeNull();
    cleanup();

    openProto({ [`GET ${S4}/screens`]: { status: 500, body: { code: 'SYS-01', message: 'x' } } });
    await stateIs('error');
    expect(errOf('ERR-PRJ-06')).not.toBeNull();
  });

  it('tiếng Anh', async () => {
    renderScreen(<Prototype />, {
      path: `${P}/prototype`,
      route: '/p/:projectId/stage/4/prototype/:scr?',
      handlers: base(),
      lang: 'en',
    });
    await stateIs('default');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Prototype and comments');
    expect(document.querySelector('iframe')?.getAttribute('src')).toBe(
      '/prototype/SDLC-STUDIO/SCR-2/default.html',
    );
  });
});

// ---------------------------------------------------------------------------------------------
// SCR-51

const SHOTS: ScreenshotRow[] = [
  {
    scr: 'SCR-11',
    state: 'default',
    viewport: 'Máy tính',
    commit: C1,
    file: 'SCR-11/default@Máy tính.png',
    takenAt: '2026-11-28T13:00:00Z',
    source: 'repo',
    current: true,
    url: '/api/v1/projects/SDLC-STUDIO/s4/screenshot-files/repo/SCR-11/default%40M%C3%A1y%20t%C3%ADnh.png',
  },
  {
    scr: 'SCR-11',
    state: 'default',
    viewport: 'Điện thoại',
    commit: C2,
    file: 'SCR-11/default@Điện thoại.png',
    takenAt: '2026-11-27T13:00:00Z',
    source: 'repo',
    current: false,
    url: '/x/b.png',
  },
  {
    scr: 'SCR-11',
    state: 'error',
    viewport: 'Máy tính',
    commit: C1,
    file: 'SCR-11/error@Máy tính.png',
    takenAt: '2026-11-28T13:00:00Z',
    source: 'cache',
    current: true,
    url: '/x/c.png',
  },
];

const openShots = (o: Handlers = {}, path = `${P}/screenshots`) =>
  renderScreen(<Screenshots />, {
    path,
    route: '/p/:projectId/stage/4/screenshots',
    handlers: base({ [`GET ${S4}/screenshots`]: { status: 200, body: SHOTS }, ...o }),
  });

describe('SCR-51 Thư viện ảnh chụp', () => {
  it('ảnh theo SCR, trạng thái, kích thước; đánh dấu ảnh không còn hiện tại; số liệu đầu trang', async () => {
    openShots({}, `${P}/screenshots?scr=SCR-11`);
    await stateIs('default');
    const group = document.querySelector('[data-scr-group="SCR-11"]') as HTMLElement;
    expect(within(group).getByRole('heading', { level: 2 }).textContent).toBe('SCR-11 Ký duyệt');
    expect(within(group).getByText(`commit ${C1.slice(0, 7)}`)).toBeTruthy();
    const imgs = within(group).getAllByRole('img');
    expect(imgs.map((i) => i.getAttribute('alt'))).toEqual([
      'SCR-11 · Mặc định · Máy tính',
      'SCR-11 · Mặc định · Điện thoại',
      'SCR-11 · Lỗi · Máy tính',
    ]);
    expect(imgs[0]?.getAttribute('src')).toBe(SHOTS[0]?.url);
    const stale = document.querySelector('[data-file="SCR-11/default@Điện thoại.png"]');
    expect(stale?.querySelector('.badge.t-yellow')?.textContent).toBe('Không còn hiện tại');
    expect(stale?.querySelector('.img')?.className).toBe('img phone');
    const stats = screen.getByTestId('shot-stats');
    // 3 trạng thái × 2 kích thước = 6; 2 hiện tại; 1 không còn hiện tại; thiếu 4.
    expect([...stats.querySelectorAll('.v')].map((v) => v.textContent)).toEqual([
      '6',
      '2',
      '1',
      '4',
    ]);
  });

  it('lọc theo kích thước và tình trạng', async () => {
    openShots();
    await stateIs('default');
    fireEvent.change(screen.getByLabelText('Tình trạng'), { target: { value: 'stale' } });
    await waitFor(() => expect(document.querySelectorAll('figure.shot').length).toBe(1));
    fireEvent.change(screen.getByLabelText('Kích thước'), { target: { value: 'Máy tính' } });
    expect(await screen.findByTestId('filter-empty')).toBeTruthy();
    expect(screen.getByTestId('location').textContent).toBe(`${P}/screenshots`);
  });

  it('chụp lại một SCR và chụp lại tất cả gọi captureScreens', async () => {
    const { server } = openShots({
      [`POST ${S4}/capture`]: { status: 201, body: { screenshots: [SHOTS[0]], violations: [] } },
    });
    await stateIs('default');
    fireEvent.click(screen.getByRole('button', { name: 'Chụp lại SCR-11' }));
    expect(await screen.findByTestId('capture-done')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Chụp lại tất cả' }));
    await waitFor(() =>
      expect(writes(server.calls)).toEqual([
        { method: 'POST', path: `${S4}/capture`, body: { screens: ['SCR-11'] } },
        { method: 'POST', path: `${S4}/capture`, body: {} },
      ]),
    );
  });

  it('ERR-S4-04: báo không mở được màn hình kèm mã SCR, rồi nạp lại ảnh', async () => {
    let lists = 0;
    openShots({
      [`GET ${S4}/screenshots`]: () => {
        lists += 1;
        return { status: 200, body: SHOTS };
      },
      [`POST ${S4}/capture`]: {
        status: 422,
        body: { code: 'ERR-S4-04', message: 'x', details: { scr: 'SCR-52', count: 1 } },
      },
    });
    await stateIs('default');
    fireEvent.click(screen.getByRole('button', { name: 'Chụp lại tất cả' }));
    await waitFor(() => expect(errOf('ERR-S4-04')?.textContent).toBe('Không mở được màn hình'));
    expect(screen.getByTestId('failed-scr').textContent).toBe('Màn hình không mở được: SCR-52.');
    await waitFor(() => expect(lists).toBe(2));
  });

  it('không có quyền Người soạn: khóa nút chụp lại', async () => {
    const { server } = openShots({ [`GET ${API}/users`]: USERS(['viewer']) });
    await stateIs('default');
    expect((await screen.findByTestId('role-notice')).textContent).toContain(
      'Chụp lại: Người soạn',
    );
    const all = screen.getByRole('button', { name: 'Chụp lại tất cả' });
    expect(all.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(all);
    fireEvent.click(screen.getByRole('button', { name: 'Chụp lại SCR-11' }));
    expect(writes(server.calls)).toEqual([]);
  });

  it('bốn trạng thái dữ liệu: đang tải, rỗng, lỗi', async () => {
    openShots({ [`GET ${S4}/screenshots`]: NEVER });
    await stateIs('loading');
    cleanup();
    openShots({ [`GET ${S4}/screenshots`]: { status: 200, body: [] } });
    await stateIs('empty');
    expect(screen.getByText('Chưa có ảnh chụp nào')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Xem danh sách SCR' }).getAttribute('href')).toBe(
      `${P}/screens`,
    );
    cleanup();
    openShots({
      [`GET ${S4}/screenshots`]: { status: 403, body: { code: 'ERR-PRJ-05', message: 'x' } },
    });
    await stateIs('error');
    expect(errOf('ERR-PRJ-05')).not.toBeNull();
  });
});

// ---------------------------------------------------------------------------------------------
// SCR-52

const VIOLATIONS: A11yViolation[] = [
  {
    scr: 'SCR-13',
    state: 'default',
    rule: 'scrollable-region-focusable',
    impact: 'moderate',
    element: '.tbl-wrap',
    commit: C1,
  },
  {
    scr: 'SCR-7',
    state: 'empty',
    rule: 'heading-order',
    impact: 'minor',
    element: 'h3',
    commit: C1,
  },
  {
    scr: 'SCR-51',
    state: 'default',
    rule: 'color-contrast',
    impact: 'serious',
    element: 'figcaption .badge',
    commit: C1,
  },
];

const openA11y = (o: Handlers = {}) =>
  renderScreen(<A11y />, {
    path: `${P}/a11y`,
    route: '/p/:projectId/stage/4/a11y',
    handlers: base({ [`GET ${S4}/a11y`]: { status: 200, body: VIOLATIONS }, ...o }),
  });

describe('SCR-52 Kết quả khả năng truy cập', () => {
  it('vi phạm theo SCR: quy tắc, mức, phần tử; mức nghiêm trọng tô đỏ; số liệu đầu trang', async () => {
    openA11y();
    await stateIs('default');
    const rows = [...document.querySelectorAll('tbody tr')];
    expect(rows.map((r) => r.getAttribute('data-rule'))).toEqual([
      'heading-order',
      'scrollable-region-focusable',
      'color-contrast',
    ]);
    expect(rows[2]?.className).toBe('bad');
    expect(rows[0]?.className).toBe('');
    expect(rows[0]?.textContent).toContain('Rỗng');
    expect(
      within(rows[2] as HTMLElement)
        .getByRole('link', { name: 'SCR-51' })
        .getAttribute('href'),
    ).toBe(`${P}/prototype/SCR-51`);
    expect(
      within(rows[0] as HTMLElement)
        .getByRole('link', { name: 'SCR-7' })
        .getAttribute('href'),
    ).toBe(`${P}/prototype/SCR-7?state=empty`);
    expect(document.querySelector('caption')?.textContent).toContain(C1.slice(0, 7));
    const stats = screen.getByTestId('a11y-stats');
    await waitFor(() =>
      expect([...stats.querySelectorAll('.v')].map((v) => v.textContent)).toEqual([
        '4',
        '1',
        '1',
        '1',
      ]),
    );
    expect(screen.getByRole('link', { name: 'Mở màn hình có vi phạm' }).getAttribute('href')).toBe(
      `${P}/prototype/SCR-51`,
    );
  });

  it('xem theo mức', async () => {
    openA11y();
    await stateIs('default');
    fireEvent.click(screen.getByText('Theo mức'));
    await waitFor(() =>
      expect(
        [...document.querySelectorAll('tbody tr')].map((r) => r.getAttribute('data-rule')),
      ).toEqual(['color-contrast', 'scrollable-region-focusable', 'heading-order']),
    );
  });

  it('kiểm tra lại gọi captureScreens cho mọi SCR; người không phải Người soạn bị khóa', async () => {
    const { server } = openA11y({
      [`POST ${S4}/capture`]: { status: 201, body: { screenshots: [], violations: VIOLATIONS } },
    });
    await stateIs('default');
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra lại' }));
    await waitFor(() =>
      expect(writes(server.calls)).toEqual([{ method: 'POST', path: `${S4}/capture`, body: {} }]),
    );
    cleanup();

    const locked = openA11y({ [`GET ${API}/users`]: USERS(['signer']) });
    await stateIs('default');
    expect((await screen.findByTestId('role-notice')).textContent).toContain(
      'Kiểm tra lại: Người soạn',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra lại' }));
    expect(writes(locked.server.calls)).toEqual([]);
  });

  it('bốn trạng thái dữ liệu: đang tải, rỗng, lỗi', async () => {
    openA11y({ [`GET ${S4}/a11y`]: NEVER });
    await stateIs('loading');
    cleanup();
    openA11y({ [`GET ${S4}/a11y`]: { status: 200, body: [] } });
    await stateIs('empty');
    expect(screen.getByText('Chưa kiểm tra khả năng truy cập')).toBeTruthy();
    cleanup();
    openA11y({ [`GET ${S4}/a11y`]: { status: 500, body: { code: 'SYS-01', message: 'x' } } });
    await stateIs('error');
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeTruthy();
  });
});
