// @vitest-environment jsdom
/**
 * SCR-74 Tài liệu vận hành, SCR-75 Cảnh báo và mục xử lý, SCR-76 Kết quả chạy thử runbook (TSK-175):
 * hàm thuần, luồng chính trên máy chủ giả, quyền theo vai trò ký Vận hành của cổng 8, kiểm axe-core ở
 * trạng thái có dữ liệu. SCR-77 đến SCR-80 ở `s8b.test.tsx`.
 */
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import axe from 'axe-core';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import type { DocumentMeta } from '../../api/endpoints.js';
import type { Environment, Release } from '../../api/s7.js';
import type { Alert, OpsItem, TrialRun } from '../../api/s8.js';
import { renderScreen, SESSION, type Handlers } from '../../test/render.js';
import { Alerts } from './Alerts.js';
import { OpsDocs } from './OpsDocs.js';
import {
  alertErrors,
  alertsWithoutSteps,
  gate8OpsRoles,
  latestTrial,
  notValidTrials,
  opsParts,
  trialHistory,
} from './s8-text.js';
import { Trials } from './Trials.js';

afterEach(cleanup);

const API = '/projects/SDLC-STUDIO';
const S8 = `${API}/s8`;
const P = '/p/SDLC-STUDIO/stage/8';
const OPS = 'Vận hành';
const BIZ = 'Đơn vị nghiệp vụ';
const GATES = [{ gate: 8, required: true, signRoles: [OPS, BIZ] }];

const USERS = (permissions: string[], signRoles: string[] = []) => ({
  status: 200,
  body: {
    users: [{ id: 'minh-an', displayName: 'Minh An', uiLanguage: 'vi' }],
    roles: [{ userId: 'minh-an', permissions, signRoles }],
  },
});

const step = (no: string, action: string) => ({ no, action, expected: 'Xong', line: 50 });
/** Bỏ một trường tùy chọn (exactOptionalPropertyTypes không cho gán `undefined`). */
function omit(i: OpsItem, key: 'part' | 'trialState'): OpsItem {
  const { part, trialState, ...rest } = i;
  return {
    ...rest,
    ...(key === 'part' || part === undefined ? {} : { part }),
    ...(key === 'trialState' || trialState === undefined ? {} : { trialState }),
  };
}

const item = (code: string, extra: Partial<OpsItem> = {}): OpsItem => ({
  code,
  title: `Mục ${code}`,
  part: { title: '3. Khởi động và dừng', index: 3 },
  kind: 'operation',
  cmps: ['CMP-15'],
  alerts: [],
  steps: [step('1', 'Chạy `sdlc stop`'), step('2', 'Chạy `sdlc start`')],
  rollback: [step('1', 'Chạy `sdlc doctor`')],
  hash: `h-${code}`,
  file: 'docs/OPS/van-hanh.vi.md',
  line: 40,
  trialState: 'passed',
  ...extra,
});
const ITEMS: OpsItem[] = [
  item('OPS-03', { title: 'Khởi động lại máy chủ' }),
  item('OPS-05', {
    title: 'Khôi phục từ bản sao lưu',
    part: { title: '4. Sao lưu và khôi phục', index: 4 },
    trialState: 'not_run',
  }),
  item('OPS-07', {
    title: 'Xử lý khi không ghi được vào repo',
    part: { title: '6. Xử lý sự cố', index: 6 },
    trialState: 'rerun_needed',
    alerts: ['Không ghi được vào repo'],
  }),
  omit(
    item('OPS-01', {
      title: 'Danh bạ liên hệ',
      part: { title: '8. Liên hệ', index: 8 },
      kind: 'reference',
      steps: [],
      rollback: [],
      cmps: [],
    }),
    'trialState',
  ),
];

const DOCS: DocumentMeta[] = [
  {
    docId: 'OPS-VH',
    type: 'OPS',
    stage: 8,
    language: 'vi',
    version: '0.2',
    title: 'Tài liệu vận hành',
    status: 'draft',
    contentCommit: 'abc1234',
  },
  {
    docId: 'UG-HD',
    type: 'UG',
    stage: 8,
    language: 'vi',
    version: '0.1',
    title: 'Hướng dẫn sử dụng',
    status: 'draft',
    contentCommit: 'abc1234',
  },
];

const ALERTS: Alert[] = [
  {
    name: 'Mất kết nối tới Claude',
    meaning: 'Không gọi được Claude trong 5 phút',
    level: 'warning',
    emitter: 'CMP-09',
    cmp: 'CMP-09',
    ops: 'OPS-03',
  },
  {
    name: 'Không ghi được vào repo',
    meaning: 'Lệnh git commit thất bại',
    level: 'critical',
    emitter: 'CMP-02',
    cmp: 'CMP-02',
    ops: 'OPS-07',
  },
  {
    name: 'Hết hạn mức sử dụng Claude',
    meaning: 'Đã dùng hết hạn mức của tháng',
    level: 'warning',
    emitter: 'CMP-09',
  },
];

const RUNS: TrialRun[] = [
  {
    ops: 'OPS-03',
    contentHash: 'h-OPS-03',
    runBy: 'Minh An',
    date: '2026-11-28',
    environment: 'staging',
    build: '1.0.0-rc.3',
    passed: true,
    seq: 3,
    stale: false,
  },
  {
    ops: 'OPS-03',
    contentHash: 'h-OPS-03',
    runBy: 'Minh An',
    date: '2026-11-24',
    environment: 'staging',
    build: '1.0.0-rc.1',
    passed: false,
    note: 'Bước 3 treo',
    seq: 1,
    stale: false,
  },
  {
    ops: 'OPS-07',
    contentHash: 'cu',
    runBy: 'Thu Hà',
    date: '2026-11-24',
    environment: 'sit-local',
    build: '1.0.0-rc.1',
    passed: true,
    seq: 2,
    stale: true,
  },
];

const ENVS: Environment[] = [
  {
    name: 'sit-local',
    kind: 'sit',
    address: 'http://127.0.0.1:4318',
    isProduction: false,
    usesSampleData: true,
  },
  {
    name: 'production',
    kind: 'production',
    address: 'https://vidu.test',
    isProduction: true,
    usesSampleData: false,
  },
];
const RELEASES: Release[] = [
  { code: 'REL-1.0.0', build: '1.0.0-rc.3', frCodes: ['FR-S4-09'], status: 'planned' },
];

function open(
  ui: ReactNode,
  path: string,
  handlers: Handlers = {},
  users = USERS(['author', 'signer'], [OPS]),
) {
  return renderScreen(ui, {
    path: `${P}/${path}`,
    route: `/p/:projectId/stage/8/${path.split('?')[0] ?? ''}`,
    handlers: {
      'GET /session': SESSION,
      [`GET ${API}`]: {
        status: 200,
        body: { code: 'SDLC-STUDIO', name: 'SDLC Studio', currentPhase: 4, gates: GATES },
      },
      [`GET ${API}/users`]: users,
      [`GET ${API}/documents`]: { status: 200, body: DOCS },
      [`GET ${S8}/ops-items`]: { status: 200, body: ITEMS },
      [`GET ${S8}/ops-check`]: { status: 200, body: { violations: [] } },
      [`GET ${S8}/alerts`]: { status: 200, body: ALERTS },
      [`GET ${S8}/trials`]: { status: 200, body: RUNS },
      [`GET ${API}/s7/environments`]: { status: 200, body: ENVS },
      [`GET ${API}/s7/releases`]: { status: 200, body: RELEASES },
      ...handlers,
    },
  });
}

const main = () => screen.getByRole('main');
const stateIs = (s: string) => waitFor(() => expect(main().getAttribute('data-state')).toBe(s));

/** Vi phạm axe-core trong phần `main` (jsdom không tính được độ tương phản màu). */
async function axeViolations(): Promise<string[]> {
  const r = await axe.run(main(), { rules: { 'color-contrast': { enabled: false } } });
  expect(r.passes.length).toBeGreaterThan(10);
  return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

const row = (attr: string, value: string) =>
  document.querySelector(`tr[${attr}="${value}"]`) as HTMLElement;

describe('hàm thuần (TSK-175)', () => {
  it('nhóm mục OPS theo phần; mục thao tác chưa có kết quả hiệu lực', () => {
    const parts = opsParts([ITEMS[2] as OpsItem, ...ITEMS]);
    expect(parts.map((p) => p.title)).toEqual([
      '3. Khởi động và dừng',
      '4. Sao lưu và khôi phục',
      '6. Xử lý sự cố',
      '8. Liên hệ',
    ]);
    expect(opsParts([omit(item('OPS-99'), 'part'), ITEMS[0] as OpsItem])[1]?.title).toBe('');
    expect(notValidTrials(ITEMS).map((i) => i.code)).toEqual(['OPS-05', 'OPS-07']);
  });

  it('cảnh báo chưa có bước xử lý; kiểm trường của biểu mẫu cảnh báo', () => {
    const noSteps = [...ITEMS, item('OPS-11', { steps: [] })];
    const alerts = [...ALERTS, { ...(ALERTS[0] as Alert), name: 'X', ops: 'OPS-11' }];
    expect(alertsWithoutSteps(alerts, noSteps).map((a) => a.name)).toEqual([
      'Hết hạn mức sử dụng Claude',
      'X',
    ]);
    expect(alertErrors({ name: 'ab', meaning: 'ngắn', emitter: '', cmp: 'CMP9' })).toEqual({
      name: 'nameLength',
      meaning: 'meaningLength',
      cmp: 'cmpFormat',
    });
    expect(
      alertErrors({ name: 'Tên đủ', meaning: 'Ý nghĩa đủ mười ký tự', emitter: '', cmp: 'CMP-09' }),
    ).toEqual({});
  });

  it('lần chạy thử mới nhất theo ngày rồi số thứ tự; lịch sử mới trước; vai trò Vận hành của cổng 8', () => {
    expect(latestTrial(RUNS, 'OPS-03')?.seq).toBe(3);
    expect(latestTrial(RUNS, 'OPS-05')).toBeUndefined();
    expect(trialHistory(RUNS).map((r) => r.seq)).toEqual([3, 2, 1]);
    expect(gate8OpsRoles(GATES)).toEqual([OPS]);
    expect(gate8OpsRoles([{ gate: 8, signRoles: ['Chủ sản phẩm'] }])).toEqual(['Chủ sản phẩm']);
    expect(gate8OpsRoles([{ gate: 8, signRoles: ['Operations lead', BIZ] }])).toEqual([
      'Operations lead',
    ]);
  });
});

describe('SCR-74 Tài liệu vận hành', () => {
  it('mục lục theo phần, loại, số bước, trạng thái chạy thử; mở tài liệu để sửa; axe không có vi phạm', async () => {
    open(<OpsDocs />, 'ops', {
      [`GET ${S8}/ops-check`]: {
        status: 200,
        body: {
          violations: [
            {
              kind: 'rule',
              check: 'CHK-S8-02',
              code: 'OPS-05',
              docId: 'OPS-VH',
              sectionId: 'ops-05',
              line: 88,
              message: 'Mục thao tác chưa có lần chạy thử đạt',
            },
          ],
        },
      },
    });
    await stateIs('default');
    expect(screen.getByRole('heading', { name: '3. Khởi động và dừng' })).toBeTruthy();
    const r3 = row('data-ops', 'OPS-03');
    expect(within(r3).getByText('Thao tác')).toBeTruthy();
    expect(within(r3).getByTestId('steps').textContent).toBe('2');
    expect(within(r3).getByTestId('rollback').textContent).toBe('1');
    expect(within(r3).getByText('Đạt, còn hiệu lực')).toBeTruthy();
    expect(within(row('data-ops', 'OPS-05')).getByText('Chưa chạy thử')).toBeTruthy();
    expect(within(row('data-ops', 'OPS-07')).getByText('Hết hiệu lực, cần chạy lại')).toBeTruthy();
    const ref = row('data-ops', 'OPS-01');
    expect(within(ref).getByText('Tham khảo')).toBeTruthy();
    expect(within(ref).getByText('Không cần chạy thử')).toBeTruthy();
    expect(screen.getByTestId('stat-trials').textContent).toContain('1 / 3');
    const doc = await screen.findByRole('link', { name: 'Mở OPS-VH · 0.2' });
    expect(doc.getAttribute('href')).toBe('/p/SDLC-STUDIO/doc/OPS-VH');
    expect(screen.queryByRole('link', { name: /UG-HD/ })).toBeNull();
    expect(
      within(main()).getByRole('link', { name: 'Cảnh báo và mục xử lý' }).getAttribute('href'),
    ).toBe(`${P}/alerts`);
    const v = await screen.findByTestId('violations');
    expect(within(v).getByText('Mục thao tác chưa có lần chạy thử đạt')).toBeTruthy();
    expect(within(v).getByRole('link').getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/doc/OPS-VH#s-ops-05',
    );
    expect(await axeViolations()).toEqual([]);
  });

  it('chưa có mục OPS: trạng thái rỗng; ERR-S8-06 của lần kiểm hiện trong khung kiểm tra', async () => {
    open(<OpsDocs />, 'ops', { [`GET ${S8}/ops-items`]: { status: 200, body: [] } });
    await stateIs('empty');
    expect(screen.getByText('Chưa có tài liệu vận hành')).toBeTruthy();
    cleanup();
    open(<OpsDocs />, 'ops', {
      [`GET ${S8}/ops-check`]: {
        status: 422,
        body: { code: 'ERR-S8-06', message: 'secret', details: { line: 12 } },
      },
    });
    await stateIs('default');
    const alert = await screen.findByRole('alert');
    expect(alert.querySelector('[data-err="ERR-S8-06"]')?.textContent).toBe(
      'Tài liệu có thể chứa thông tin bí mật',
    );
  });

  it('không phải Người soạn: hộp báo quyền', async () => {
    open(<OpsDocs />, 'ops', {}, USERS(['signer'], [OPS]));
    await stateIs('default');
    expect(await screen.findByTestId('role-notice')).toBeTruthy();
  });
});

describe('SCR-75 Cảnh báo và mục xử lý', () => {
  it('bảng cảnh báo, cảnh báo chưa có bước xử lý; axe không có vi phạm', async () => {
    open(<Alerts />, 'alerts');
    await stateIs('default');
    expect(screen.getByTestId('no-steps').textContent).toBe('1 cảnh báo chưa có bước xử lý');
    const missing = row('data-alert', 'Hết hạn mức sử dụng Claude');
    expect(within(missing).getByText('Chưa có bước xử lý')).toBeTruthy();
    const ok = row('data-alert', 'Mất kết nối tới Claude');
    expect(within(ok).getByText('OPS-03')).toBeTruthy();
    expect(within(ok).queryByText('Chưa có bước xử lý')).toBeNull();
    expect(
      within(row('data-alert', 'Không ghi được vào repo')).getByText('Nghiêm trọng'),
    ).toBeTruthy();
    await screen.findByRole('option', { name: 'OPS-03 Khởi động lại máy chủ' });
    expect(await axeViolations()).toEqual([]);
  });

  it('khai báo cảnh báo: kiểm trường, gửi addAlert; tên trùng báo ERR-S8-01 tại trường tên', async () => {
    let status = 201;
    const r = open(<Alerts />, 'alerts', {
      [`POST ${S8}/alerts`]: (body: unknown) =>
        status === 201
          ? { status, body }
          : { status, body: { code: 'ERR-S8-01', message: 'dup', details: { name: 'x' } } },
    });
    await stateIs('default');
    fireEvent.click(screen.getByRole('button', { name: 'Lưu cảnh báo' }));
    expect(await screen.findByText('Tên cảnh báo cần 3 đến 150 ký tự')).toBeTruthy();
    expect(screen.getByText('Ý nghĩa cần 10 đến 2.000 ký tự')).toBeTruthy();
    expect(r.server.calls.some((c) => c.method === 'POST')).toBe(false);
    fireEvent.change(screen.getByLabelText(/^Tên cảnh báo/), {
      target: { value: '  Hết  dung lượng đĩa ' },
    });
    fireEvent.change(screen.getByLabelText(/^Ý nghĩa/), {
      target: { value: 'Ổ đĩa của máy chủ còn dưới 5%' },
    });
    fireEvent.click(screen.getByRole('radio', { name: 'Nghiêm trọng' }));
    fireEvent.change(screen.getByLabelText(/^CMP liên quan/), { target: { value: 'CMP-02' } });
    await screen.findByRole('option', { name: 'OPS-07 Xử lý khi không ghi được vào repo' });
    fireEvent.change(screen.getByLabelText(/^Mục OPS xử lý/), { target: { value: 'OPS-07' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu cảnh báo' }));
    await screen.findByText('Đã lưu cảnh báo.');
    expect(r.server.calls.find((c) => c.method === 'POST')?.body).toEqual({
      name: 'Hết dung lượng đĩa',
      meaning: 'Ổ đĩa của máy chủ còn dưới 5%',
      level: 'critical',
      cmp: 'CMP-02',
      ops: 'OPS-07',
    });
    status = 422;
    fireEvent.change(screen.getByLabelText(/^Tên cảnh báo/), {
      target: { value: 'Mất kết nối tới Claude' },
    });
    fireEvent.change(screen.getByLabelText(/^Ý nghĩa/), {
      target: { value: 'Không gọi được Claude nữa' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu cảnh báo' }));
    const err = await waitFor(() => {
      const e = document.querySelector('[data-err="ERR-S8-01"]');
      expect(e).not.toBeNull();
      return e as HTMLElement;
    });
    expect(err.textContent).toBe('Tên cảnh báo đã tồn tại');
  });

  it('sửa cảnh báo: saveAlert với mã là tên hiện tại', async () => {
    const r = open(<Alerts />, 'alerts', {
      [`PUT ${S8}/alerts/${encodeURIComponent('Hết hạn mức sử dụng Claude')}`]: (
        body: unknown,
      ) => ({
        status: 200,
        body,
      }),
    });
    await stateIs('default');
    fireEvent.click(
      screen.getByRole('button', { name: 'Sửa cảnh báo Hết hạn mức sử dụng Claude' }),
    );
    expect(
      screen.getByRole('heading', { name: 'Sửa cảnh báo Hết hạn mức sử dụng Claude' }),
    ).toBeTruthy();
    await screen.findByRole('option', { name: 'OPS-03 Khởi động lại máy chủ' });
    fireEvent.change(screen.getByLabelText(/^Mục OPS xử lý/), { target: { value: 'OPS-03' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu cảnh báo' }));
    await waitFor(() => expect(r.server.calls.some((c) => c.method === 'PUT')).toBe(true));
    const put = r.server.calls.find((c) => c.method === 'PUT');
    expect(put?.path).toBe(`${S8}/alerts/${encodeURIComponent('Hết hạn mức sử dụng Claude')}`);
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Khai báo cảnh báo' })).toBeTruthy(),
    );
    expect(put?.body).toEqual({
      name: 'Hết hạn mức sử dụng Claude',
      meaning: 'Đã dùng hết hạn mức của tháng',
      level: 'warning',
      emitter: 'CMP-09',
      ops: 'OPS-03',
    });
  });

  it('không giữ vai trò Vận hành của cổng 8: hộp báo quyền, không có biểu mẫu', async () => {
    open(<Alerts />, 'alerts', {}, USERS(['author', 'signer'], [BIZ]));
    await stateIs('default');
    const notice = await screen.findByTestId('role-notice');
    expect(notice.textContent).toContain('Người ký giữ vai trò Vận hành của cổng 8');
    expect(screen.queryByRole('button', { name: 'Lưu cảnh báo' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Sửa cảnh báo/ })).toBeNull();
  });
});

describe('SCR-76 Kết quả chạy thử runbook', () => {
  it('hiệu lực theo mục, lịch sử gắn cờ "Đã lệch mã băm"; axe không có vi phạm', async () => {
    open(<Trials />, 'trials');
    await stateIs('default');
    expect(screen.getByTestId('not-valid').textContent).toBe('2 mục chưa có kết quả hiệu lực');
    expect(row('data-ops', 'OPS-01')).toBeNull();
    const r3 = row('data-ops', 'OPS-03');
    expect(within(r3).getByText('28/11/2026')).toBeTruthy();
    expect(within(r3).getByText('Đạt, còn hiệu lực')).toBeTruthy();
    expect(within(row('data-ops', 'OPS-05')).getAllByText('Chưa chạy thử')).toHaveLength(2);
    const history = await screen.findByTestId('trial-history');
    const stale = within(history).getAllByTestId('stale');
    expect(stale).toHaveLength(1);
    expect(stale[0]?.textContent).toBe('Đã lệch mã băm');
    expect(within(row('data-run', 'OPS-07-2')).getByTestId('stale')).toBeTruthy();
    expect(within(row('data-run', 'OPS-03-3')).queryByTestId('stale')).toBeNull();
    expect(within(row('data-run', 'OPS-03-1')).getByText('Bước 3 treo')).toBeTruthy();
    await screen.findByRole('option', { name: 'sit-local' });
    expect(await axeViolations()).toEqual([]);
  });

  it('không chọn được production; Không đạt cần ghi chú; gửi addTrialRun', async () => {
    const r = open(<Trials />, 'trials?ops=OPS-05', {
      [`POST ${S8}/trials`]: (body: unknown) => ({
        status: 201,
        body: { ...(body as object), contentHash: 'h', runBy: 'Minh An', seq: 4, stale: false },
      }),
    });
    await stateIs('default');
    await screen.findByRole('option', { name: 'sit-local' });
    const env = screen.getByLabelText(/^Môi trường/) as HTMLSelectElement;
    expect([...env.options].map((o) => o.value)).toEqual(['sit-local']);
    expect((screen.getByLabelText(/^Mục OPS \*/) as HTMLSelectElement).value).toBe('OPS-05');
    expect((screen.getByLabelText(/^Người chạy/) as HTMLInputElement).value).toBe('Minh An');
    await waitFor(() =>
      expect((screen.getByLabelText(/^Bản build/) as HTMLInputElement).value).toBe('1.0.0-rc.3'),
    );
    fireEvent.click(screen.getByRole('radio', { name: 'Không đạt' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ghi kết quả' }));
    expect(await screen.findByText('Ghi bước không đạt và hiện tượng')).toBeTruthy();
    expect(r.server.calls.some((c) => c.method === 'POST')).toBe(false);
    fireEvent.change(screen.getByLabelText(/^Ghi chú/), {
      target: { value: 'Bước 2: lệnh khôi phục báo thiếu tệp' },
    });
    fireEvent.change(screen.getByLabelText(/^Ngày chạy/), { target: { value: '2026-11-30' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ghi kết quả' }));
    await screen.findByText('Đã ghi kết quả chạy thử.');
    expect(r.server.calls.find((c) => c.method === 'POST')?.body).toEqual({
      ops: 'OPS-05',
      environment: 'sit-local',
      build: '1.0.0-rc.3',
      date: '2026-11-30',
      passed: false,
      note: 'Bước 2: lệnh khôi phục báo thiếu tệp',
    });
  });

  it('lọc lịch sử theo mục OPS gửi opsCode; ERR-S8-02 của máy chủ hiện kèm cách xử lý', async () => {
    const r = open(<Trials />, 'trials', {
      [`POST ${S8}/trials`]: {
        status: 422,
        body: { code: 'ERR-S8-02', message: 'prod', details: { environment: 'sit-local' } },
      },
    });
    await stateIs('default');
    await screen.findByRole('option', { name: 'sit-local' });
    fireEvent.change(screen.getByLabelText('Lọc theo mục OPS'), { target: { value: 'OPS-07' } });
    await waitFor(() =>
      expect(r.server.urls).toContain('GET /projects/SDLC-STUDIO/s8/trials?opsCode=OPS-07'),
    );
    fireEvent.click(screen.getByRole('radio', { name: 'Đạt' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ghi kết quả' }));
    const err = await screen.findByRole('alert');
    expect(err.querySelector('[data-err="ERR-S8-02"]')?.textContent).toBe(
      'Không ghi kết quả chạy thử trên production',
    );
  });

  it('chưa có mục thao tác: trạng thái rỗng; không giữ vai trò Vận hành: không có biểu mẫu', async () => {
    open(<Trials />, 'trials', {
      [`GET ${S8}/ops-items`]: { status: 200, body: [ITEMS[3]] },
    });
    await stateIs('empty');
    expect(screen.getByText('Chưa có mục OPS loại thao tác')).toBeTruthy();
    cleanup();
    open(<Trials />, 'trials', {}, USERS(['author'], []));
    await stateIs('default');
    await screen.findByTestId('role-notice');
    expect(screen.queryByRole('button', { name: 'Ghi kết quả' })).toBeNull();
  });
});
