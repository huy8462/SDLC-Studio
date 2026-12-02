// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { Cr, ImpactLine } from '../api/endpoints.js';
import { renderScreen, SESSION, type Handlers } from '../test/render.js';
import { crNewLink, crPrefillOf, openItemCodes } from '../lib/cr-link.js';
import {
  addLine,
  canDecideCr,
  crSourceGates,
  crSteps,
  CrDetail,
  impactGates,
  removeLine,
  restoreLine,
} from './CrDetail.js';
import { CrList } from './CrList.js';

afterEach(cleanup);

const BASE = '/projects/SDLC-STUDIO';
const SYSTEM: ImpactLine[] = [
  { stage: 2, docId: 'SRS-01', sectionId: '1', code: 'FR-PRJ-01', gate: 2, source: 'system' },
  { stage: 3, docId: 'TSD-01', sectionId: '2', code: 'API-PRJ-01', gate: 3, source: 'system' },
];
const CR_NEW: Cr = {
  code: 'CR-01',
  title: 'Đổi quy tắc tạo dự án',
  description: 'Mã dự án cho phép chữ thường.',
  changedCodes: ['FR-PRJ-01'],
  createdBy: 'minh-an',
  createdAt: '2026-11-28T14:05:00Z',
  impact: SYSTEM,
  systemImpact: SYSTEM,
  status: 'new',
};
const CR_PROGRESS: Cr = {
  ...CR_NEW,
  code: 'CR-02',
  status: 'in_progress',
  decision: { by: 'huy', at: '2026-11-28T14:40:00Z', approved: true, reopenedGates: [2] },
};
const CR_REJECTED: Cr = {
  ...CR_NEW,
  code: 'CR-03',
  title: 'Cho phép ký thay',
  status: 'rejected',
  decision: {
    by: 'huy',
    at: '2026-11-29T09:00:00Z',
    approved: false,
    reason: 'Trái quy tắc ký của cổng',
  },
};
const GATES = {
  status: 200,
  body: [
    { gate: 2, status: 'reopened', missingSignRoles: [] },
    { gate: 3, status: 'drafting', missingSignRoles: [] },
  ],
};
const DOCS = {
  status: 200,
  body: [
    { docId: 'SRS-01', stage: 2, title: 'Đặc tả', status: 'signed' },
    { docId: 'TC-01', stage: 6, title: 'Ca kiểm thử', status: 'draft' },
  ],
};
const USERS = {
  status: 200,
  body: {
    users: [
      { id: 'minh-an', displayName: 'Minh An', uiLanguage: 'vi' },
      { id: 'huy', displayName: 'Huy', uiLanguage: 'vi' },
    ],
    roles: [
      { userId: 'minh-an', permissions: ['author', 'signer'], signRoles: ['Trưởng nhóm BA'] },
    ],
  },
};
const PROJECT = {
  status: 200,
  body: {
    code: 'SDLC-STUDIO',
    name: 'SDLC Studio',
    currentPhase: 1,
    gates: [
      { gate: 2, signRoles: ['Trưởng nhóm BA'] },
      { gate: 3, signRoles: ['Kiến trúc sư'] },
    ],
  },
};

function open(path: string, route: string, handlers: Handlers, lang: 'vi' | 'en' = 'vi') {
  return renderScreen(route.endsWith('/cr') ? <CrList /> : <CrDetail />, {
    path,
    route,
    lang,
    handlers: {
      'GET /session': SESSION,
      [`GET ${BASE}/gates`]: GATES,
      [`GET ${BASE}/documents`]: DOCS,
      [`GET ${BASE}/users`]: USERS,
      [`GET ${BASE}`]: PROJECT,
      ...handlers,
    },
  });
}

async function ready() {
  await waitFor(() =>
    expect(document.querySelector('main')?.getAttribute('data-state')).toBe('default'),
  );
}

describe('hàm thuần của danh sách tác động (TSK-072)', () => {
  it('bỏ, giữ lại, thêm dòng và cổng chịu tác động', () => {
    const key = 'SRS-01\u00001\u0000FR-PRJ-01';
    const removed = removeLine(SYSTEM, key, ' Chỉ đổi câu chữ ');
    expect(removed[0]).toMatchObject({ source: 'manual_remove', reason: 'Chỉ đổi câu chữ' });
    expect(impactGates(removed)).toEqual([3]);
    expect(restoreLine(removed, key)[0]).toEqual(SYSTEM[0]);
    const added = addLine(SYSTEM, { docId: 'TC-01', stage: 6 }, 'TC-0214', 'Kiểm FR-PRJ-01');
    expect(added[2]).toEqual({
      stage: 6,
      docId: 'TC-01',
      gate: 6,
      source: 'manual_add',
      reason: 'Kiểm FR-PRJ-01',
      code: 'TC-0214',
    });
    expect(addLine(added, { docId: 'TC-01', stage: 6 }, 'TC-0214', 'lần hai')).toHaveLength(3);
    // Dòng thêm tay bị bỏ thì xóa hẳn.
    expect(removeLine(added, 'TC-01\u0000\u0000TC-0214', 'x')).toHaveLength(2);
    expect(impactGates(added)).toEqual([2, 3, 6]);
  });

  it('tiến trình: duyệt, cổng mở lại, chờ ký lại; ký lại xong thì đánh dấu đã ký', () => {
    const t = (k: string, o?: { readonly n: number }) => `${k}${o?.n ?? ''}`;
    const fmt = (s: string) => s.slice(0, 10);
    const name = (s: string) => s;
    const labels = (status?: 'signed') =>
      crSteps(CR_PROGRESS, () => status, t, fmt, name).map((s) => `${s.tone}:${s.label}`);
    expect(labels()).toEqual([
      'blue:cr.stepCreate',
      'green:cr.stepApprove',
      'yellow:cr.stepReopen2',
      'gray:cr.stepWait2',
    ]);
    expect(labels('signed')[3]).toBe('green:cr.stepResigned2');
    expect(crSteps(CR_REJECTED, () => undefined, t, fmt, name).map((s) => s.label)).toEqual([
      'cr.stepCreate',
      'cr.stepReject',
    ]);
  });
});

describe('SCR-15 danh sách CR (TSK-072)', () => {
  const LIST = { status: 200, body: [CR_REJECTED, CR_PROGRESS, CR_NEW] };

  it('thẻ lọc có số đếm, lọc theo ?status=, tên người tạo', async () => {
    open('/p/SDLC-STUDIO/cr', '/p/:projectId/cr', { [`GET ${BASE}/crs`]: LIST });
    await ready();
    expect(document.querySelector('main')?.getAttribute('data-scr')).toBe('SCR-15');
    const tabs = screen.getByRole('navigation', { name: 'Lọc theo trạng thái' });
    expect(tabs.textContent).toBe('Tất cả3Mới1Đã duyệt0Đang thực hiện1Đã đóng0Bị từ chối1');
    expect(document.querySelectorAll('tr[data-cr]')).toHaveLength(3);
    expect(screen.getByText('Hiện 3 trên 3 CR')).toBeTruthy();
    fireEvent.click(within(tabs).getByRole('link', { name: /Đang thực hiện/ }));
    await waitFor(() => expect(document.querySelectorAll('tr[data-cr]')).toHaveLength(1));
    const row = document.querySelector('tr[data-cr="CR-02"]');
    expect(row?.textContent).toContain('Minh An');
    expect(row?.textContent).toContain('Đang thực hiện');
    expect(screen.getByRole('link', { name: 'CR-02' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/cr/CR-02',
    );
  });

  it('rỗng: hướng dẫn tạo CR; tiếng Anh', async () => {
    open(
      '/p/SDLC-STUDIO/cr',
      '/p/:projectId/cr',
      { [`GET ${BASE}/crs`]: { status: 200, body: [] } },
      'en',
    );
    await waitFor(() =>
      expect(document.querySelector('main')?.getAttribute('data-state')).toBe('empty'),
    );
    expect(screen.getByText('No change requests yet')).toBeTruthy();
    expect(screen.getAllByRole('link', { name: 'Create CR' })[0]?.getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/cr/new',
    );
  });
});

describe('SCR-16 tạo CR (TSK-072)', () => {
  it('mã điền sẵn từ ?code=, tính tác động, bỏ dòng cần lý do, gửi createCr rồi mở CR', async () => {
    const r = open('/p/SDLC-STUDIO/cr/new?code=FR-PRJ-01', '/p/:projectId/cr/new', {
      [`POST ${BASE}/crs/impact-preview`]: { status: 200, body: { impact: SYSTEM } },
      [`POST ${BASE}/crs`]: { status: 201, body: CR_NEW },
    });
    await waitFor(() => expect(document.querySelectorAll('tr[data-line]')).toHaveLength(2));
    expect(r.server.calls.find((c) => c.path.endsWith('/impact-preview'))?.body).toEqual({
      changedCodes: ['FR-PRJ-01'],
    });
    // Hai dòng tài liệu và hai dòng cổng.
    expect(document.querySelectorAll('tr[data-gate]')).toHaveLength(2);
    expect(document.querySelector('tr[data-gate="2"]')?.textContent).toContain('Mở lại');
    const removeBtn = within(
      document.querySelector('tr[data-source="system"]') as HTMLElement,
    ).getByRole('button', { name: 'Bỏ dòng' }) as HTMLButtonElement;
    expect(removeBtn.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Lý do thêm hoặc bớt dòng tác động'), {
      target: { value: 'Chỉ đổi câu chữ' },
    });
    expect(removeBtn.disabled).toBe(false);
    fireEvent.click(removeBtn);
    expect(document.querySelector('tr[data-source="manual_remove"]')?.textContent).toContain(
      'Đã bỏ',
    );
    expect(document.querySelectorAll('tr[data-gate]')).toHaveLength(1);
    const create = screen.getAllByRole('button', { name: 'Tạo CR' }).at(-1) as HTMLButtonElement;
    // DEF-P4-023: thiếu dữ liệu thì nút vẫn bấm được, báo lỗi tại trường, không gọi máy chủ.
    expect(screen.getByTestId('create-why')).toBeTruthy();
    fireEvent.click(create);
    expect(screen.getByText('Tiêu đề cần từ 1 đến 150 ký tự.')).toBeTruthy();
    expect(screen.getByText('Mô tả thay đổi cần từ 10 đến 5.000 ký tự.')).toBeTruthy();
    expect(r.server.calls.some((c) => c.method === 'POST' && c.path === `${BASE}/crs`)).toBe(false);
    fireEvent.change(screen.getByLabelText(/Tiêu đề/), { target: { value: 'Đổi quy tắc' } });
    fireEvent.change(screen.getByLabelText(/Mô tả thay đổi/), {
      target: { value: 'Mã dự án cho phép chữ thường.' },
    });
    expect(screen.queryByTestId('create-why')).toBeNull();
    fireEvent.click(create);
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe('/p/SDLC-STUDIO/cr/CR-01'),
    );
    const body = r.server.calls.find((c) => c.method === 'POST' && c.path === `${BASE}/crs`)
      ?.body as { impact: ImpactLine[] };
    expect(body).toMatchObject({ title: 'Đổi quy tắc', changedCodes: ['FR-PRJ-01'] });
    expect(body.impact[0]).toMatchObject({ source: 'manual_remove', reason: 'Chỉ đổi câu chữ' });
    expect(body.impact[1]).toEqual(SYSTEM[1]);
  });

  it('mã không hợp lệ: hiện ERR-CHG-01', async () => {
    open('/p/SDLC-STUDIO/cr/new?code=FR-XYZ-99', '/p/:projectId/cr/new', {
      [`POST ${BASE}/crs/impact-preview`]: {
        status: 422,
        body: { code: 'ERR-CHG-01', message: 'x', details: { code: 'FR-XYZ-99' } },
      },
    });
    await waitFor(() => expect(document.querySelector('[data-err="ERR-CHG-01"]')).not.toBeNull());
    expect(screen.getByText('Cần chọn ít nhất một mã hợp lệ')).toBeTruthy();
  });
});

describe('SCR-16 chi tiết CR (TSK-072)', () => {
  it('CR Mới: sửa tác động rồi lưu; từ chối cần lý do; duyệt gọi approveCr', async () => {
    const r = open('/p/SDLC-STUDIO/cr/CR-01', '/p/:projectId/cr/:crCode', {
      [`GET ${BASE}/crs/CR-01`]: { status: 200, body: CR_NEW },
      [`PUT ${BASE}/crs/CR-01/impact`]: { status: 200, body: CR_NEW },
      [`POST ${BASE}/crs/CR-01/approve`]: { status: 201, body: CR_PROGRESS },
    });
    await ready();
    expect(document.querySelector('main')?.getAttribute('data-scr')).toBe('SCR-16');
    expect(screen.getByText(/^CR-01 · tạo bởi Minh An lúc .*28\/11\/2026/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Lý do thêm hoặc bớt dòng tác động'), {
      target: { value: 'Ca kiểm thử của FR-PRJ-01' },
    });
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Tài liệu cần thêm' })).toBeTruthy(),
    );
    fireEvent.change(screen.getByRole('combobox', { name: 'Tài liệu cần thêm' }), {
      target: { value: 'TC-01' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Thêm dòng' }));
    expect(document.querySelector('tr[data-source="manual_add"]')?.textContent).toContain(
      'Thêm tay',
    );
    // Còn thay đổi chưa lưu thì không duyệt được.
    expect((screen.getByRole('button', { name: 'Duyệt' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Lưu danh sách tác động' }));
    await waitFor(() =>
      expect(r.server.calls.some((c) => c.method === 'PUT' && c.path.endsWith('/impact'))).toBe(
        true,
      ),
    );
    const put = r.server.calls.find((c) => c.method === 'PUT')?.body as { impact: ImpactLine[] };
    expect(put.impact[2]).toMatchObject({ docId: 'TC-01', source: 'manual_add', gate: 6 });
    await waitFor(() =>
      expect((screen.getByRole('button', { name: 'Duyệt' }) as HTMLButtonElement).disabled).toBe(
        false,
      ),
    );
    const reject = screen.getByRole('button', { name: 'Từ chối' }) as HTMLButtonElement;
    fireEvent.change(screen.getByLabelText(/Lý do từ chối/), { target: { value: 'ngắn' } });
    // DEF-P4-023: lý do ngắn báo tại trường, không gọi rejectCr.
    fireEvent.click(reject);
    expect(screen.getByText('Lý do từ chối cần từ 10 đến 2.000 ký tự.')).toBeTruthy();
    expect(r.server.calls.some((c) => c.path.endsWith('/CR-01/reject'))).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Duyệt' }));
    await waitFor(() =>
      expect(r.server.calls.some((c) => c.path.endsWith('/CR-01/approve'))).toBe(true),
    );
  });

  it('CR Đang thực hiện: chỉ đọc, người duyệt, tiến trình chờ cổng ký lại', async () => {
    open('/p/SDLC-STUDIO/cr/CR-02', '/p/:projectId/cr/:crCode', {
      [`GET ${BASE}/crs/CR-02`]: { status: 200, body: CR_PROGRESS },
    });
    await ready();
    expect(screen.queryByRole('button', { name: 'Duyệt' })).toBeNull();
    expect(screen.queryByLabelText('Lý do thêm hoặc bớt dòng tác động')).toBeNull();
    expect(screen.getByText('Huy')).toBeTruthy();
    const steps = screen.getByTestId('cr-steps');
    expect(steps.textContent).toContain('Cổng 2 chuyển sang Mở lại');
    expect(steps.textContent).toContain('Chờ: cổng 2 về Đã ký để đóng CR');
  });

  it('tiếng Anh: CR bị từ chối hiện lý do', async () => {
    open(
      '/p/SDLC-STUDIO/cr/CR-03',
      '/p/:projectId/cr/:crCode',
      { [`GET ${BASE}/crs/CR-03`]: { status: 200, body: CR_REJECTED } },
      'en',
    );
    await ready();
    expect(screen.getByRole('heading', { level: 1, name: 'CR details' })).toBeTruthy();
    expect(screen.getByText('Rejected by')).toBeTruthy();
    expect(screen.getByText('Trái quy tắc ký của cổng')).toBeTruthy();
    expect(screen.getByTestId('cr-steps').textContent).toContain('Rejected');
  });
});

describe('SCR-16 sửa lỗi SIT Pha 4', () => {
  it('DEF-P4-013: người chỉ có quyền soạn thấy Duyệt, Từ chối bị khóa kèm lý do', async () => {
    open('/p/SDLC-STUDIO/cr/CR-01', '/p/:projectId/cr/:crCode', {
      [`GET ${BASE}/crs/CR-01`]: { status: 200, body: CR_NEW },
      [`GET ${BASE}/users`]: {
        status: 200,
        body: {
          ...USERS.body,
          roles: [{ userId: 'minh-an', permissions: ['author'], signRoles: [] }],
        },
      },
    });
    await ready();
    await waitFor(() => expect(screen.getByTestId('cr-no-right')).toBeTruthy());
    expect(screen.getByTestId('cr-no-right').textContent).toContain('cổng 2');
    const approve = screen.getByRole('button', { name: 'Duyệt' }) as HTMLButtonElement;
    expect(approve.disabled).toBe(true);
    expect(approve.getAttribute('aria-describedby')).toBe('cr-no-right');
    expect((screen.getByRole('button', { name: 'Từ chối' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    expect(
      canDecideCr(
        { permissions: ['signer'], signRoles: ['Kiến trúc sư'] },
        PROJECT.body.gates,
        [2],
      ),
    ).toBe(false);
    expect(
      canDecideCr(
        { permissions: ['signer'], signRoles: ['Kiến trúc sư'] },
        PROJECT.body.gates,
        [3],
      ),
    ).toBe(true);
    expect(crSourceGates(CR_NEW)).toEqual([2]);
  });

  it('DEF-P4-023: thêm dòng tác động không lý do báo ERR-CHG-02 tại trường lý do', async () => {
    open('/p/SDLC-STUDIO/cr/CR-01', '/p/:projectId/cr/:crCode', {
      [`GET ${BASE}/crs/CR-01`]: { status: 200, body: CR_NEW },
    });
    await ready();
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Tài liệu cần thêm' })).toBeTruthy(),
    );
    const add = screen.getByRole('button', { name: 'Thêm dòng' }) as HTMLButtonElement;
    expect(add.disabled).toBe(false);
    fireEvent.click(add);
    expect(screen.getByText('Cần nhập lý do (ERR-CHG-02)')).toBeTruthy();
    expect(document.querySelector('tr[data-source="manual_add"]')).toBeNull();
  });

  it('DEF-P4-021, DEF-P4-022: điền sẵn mã, tiêu đề, mô tả từ tham số; tạo CR từ nhận xét chuyển nhận xét sang Chuyển thành CR', async () => {
    const link = crNewLink('SDLC-STUDIO', {
      codes: ['FR-PRJ-01', 'API-PRJ-01'],
      title: 'Nhận xét SCR-11',
      description: 'Cần thêm trường ngày hiệu lực',
      fromComment: 7,
    });
    expect(crPrefillOf(new URLSearchParams(link.split('?')[1]))).toEqual({
      codes: ['FR-PRJ-01', 'API-PRJ-01'],
      title: 'Nhận xét SCR-11',
      description: 'Cần thêm trường ngày hiệu lực',
      fromComment: 7,
    });
    const r = open(link, '/p/:projectId/cr/new', {
      [`POST ${BASE}/crs/impact-preview`]: { status: 200, body: { impact: SYSTEM } },
      [`POST ${BASE}/crs`]: { status: 201, body: CR_NEW },
      [`PUT ${BASE}/s4/comments/7`]: { status: 200, body: {} },
    });
    await waitFor(() => expect(document.querySelectorAll('tr[data-line]')).toHaveLength(2));
    expect(r.server.calls.find((c) => c.path.endsWith('/impact-preview'))?.body).toEqual({
      changedCodes: ['FR-PRJ-01', 'API-PRJ-01'],
    });
    expect((screen.getByLabelText(/Tiêu đề/) as HTMLInputElement).value).toBe('Nhận xét SCR-11');
    expect(screen.getByTestId('from-comment')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Mô tả thay đổi/), {
      target: { value: 'Cần thêm trường ngày hiệu lực cho SCR-11' },
    });
    fireEvent.click(screen.getAllByRole('button', { name: 'Tạo CR' }).at(-1) as HTMLElement);
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe('/p/SDLC-STUDIO/cr/CR-01'),
    );
    expect(r.server.calls.find((c) => c.method === 'PUT')).toMatchObject({
      path: `${BASE}/s4/comments/7`,
      body: { status: 'to_cr', crCode: 'CR-01' },
    });
    expect(
      openItemCodes(
        '| BRQ-02 | Hạn mức (chờ xác nhận, Open item 2) theo BO-01 |\nBRQ-12 Open item 12',
        2,
      ),
    ).toEqual(['BRQ-02', 'BO-01']);
  });
});
