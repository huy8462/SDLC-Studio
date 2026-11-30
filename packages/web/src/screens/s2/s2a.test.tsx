// @vitest-environment jsdom
import type { ReactNode } from 'react';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { BrdReviewLine, FunctionItem } from '../../api/s2.js';
import { renderScreen, SESSION, type Handlers } from '../../test/render.js';
import { CrDetail } from '../CrDetail.js';
import { answerInvalid, BrdReview, pendingOf } from './BrdReview.js';
import { brqCount, Functions, nameOk } from './Functions.js';

afterEach(cleanup);

const API = '/projects/SDLC-STUDIO';
const S2 = `${API}/s2`;
const REVIEW_PATH = '/p/SDLC-STUDIO/stage/2/brd-review';
const FUNCTIONS_PATH = '/p/SDLC-STUDIO/stage/2/functions';

const LINES: BrdReviewLine[] = [
  {
    id: 1,
    kind: 'missing_info',
    brqCodes: ['BRQ-S4-17'],
    content: 'BRD không nêu kích thước chụp ảnh mặc định.',
    status: 'new',
  },
  {
    id: 2,
    kind: 'missing_info',
    brqCodes: ['BRQ-S4-18'],
    content: 'Chưa nêu bộ tiêu chí khả năng truy cập.',
    status: 'answered',
    answer: 'Theo WCAG 2.2 mức AA',
  },
  {
    id: 3,
    kind: 'conflict',
    brqCodes: ['BRQ-ORD-02', 'BRQ-PAY-05'],
    content: 'BRQ-ORD-02 cho hủy trong 24 giờ, BRQ-PAY-05 hoàn tiền ngay khi đặt.',
    status: 'new',
  },
  {
    id: 4,
    kind: 'question',
    brqCodes: ['BRQ-ORD-03'],
    content: 'Đơn giao một phần thì hủy phần còn lại hay cả đơn?',
    status: 'new',
  },
];

const SCOPE = {
  header: ['Pha', 'Trong phạm vi', 'Ngoài phạm vi'],
  rows: [
    ['0. Nền móng', 'Dự án, tệp nguồn', 'Mọi giai đoạn'],
    ['1. Yêu cầu', 'Cổng, ký duyệt', 'Giai đoạn 3 trở đi'],
  ],
  phases: [
    { no: 0, label: '0. Nền móng' },
    { no: 1, label: '1. Yêu cầu' },
  ],
};
const FUNCTIONS: FunctionItem[] = [
  { no: 1, name: 'Tạo dự án', phase: 0, note: 'BRQ-PRJ-01, BRQ-PRJ-02' },
  { no: 2, name: 'Ký cổng', phase: 1 },
];
const APPROVAL = {
  approvedBy: 'minh-an',
  approvedAt: '2026-11-30T08:00:00Z',
  listHash: 'a'.repeat(64),
};
const USERS = {
  status: 200,
  body: { users: [{ id: 'minh-an', displayName: 'Minh An', uiLanguage: 'vi' }], roles: [] },
};

function openReview(handlers: Handlers, extraRoutes?: Record<string, ReactNode>) {
  return renderScreen(<BrdReview />, {
    path: REVIEW_PATH,
    route: '/p/:projectId/stage/2/brd-review',
    handlers: { 'GET /session': SESSION, ...handlers },
    ...(extraRoutes ? { extraRoutes } : {}),
  });
}

function openFunctions(handlers: Handlers) {
  return renderScreen(<Functions />, {
    path: FUNCTIONS_PATH,
    route: '/p/:projectId/stage/2/functions',
    handlers: { 'GET /session': SESSION, [`GET ${API}/users`]: USERS, ...handlers },
  });
}

const card = (id: number) => document.querySelector(`[data-line="${id}"]`) as HTMLElement;

describe('quy tắc của SCR-31, SCR-32', () => {
  it('dòng còn Mới và ô câu trả lời theo cách xử lý', () => {
    expect(pendingOf(LINES)).toBe(3);
    expect(answerInvalid('answered', '  ')).toBe(true);
    expect(answerInvalid('open_item', '')).toBe(false);
    expect(answerInvalid('open_item', 'x'.repeat(5001))).toBe(true);
    expect(answerInvalid('answered', 'Có')).toBe(false);
  });

  it('tên chức năng 1 đến 150 ký tự, không trùng; đếm mã BRQ trong ghi chú', () => {
    expect(nameOk('  ', FUNCTIONS)).toBe(false);
    expect(nameOk('x'.repeat(151), FUNCTIONS)).toBe(false);
    expect(nameOk(' tạo DỰ ÁN ', FUNCTIONS)).toBe(false);
    expect(nameOk('Tạo dự án', FUNCTIONS, 1)).toBe(true);
    expect(nameOk('Xuất bản', FUNCTIONS)).toBe(true);
    expect(brqCount('BRQ-PRJ-01, BRQ-PRJ-02 và BRQ-PRJ-01')).toBe(2);
    expect(brqCount(undefined)).toBe(0);
  });
});

describe('SCR-31 Đánh giá BRD và hỏi đáp', () => {
  it('ba thẻ kèm số mục, đếm mục chưa xử lý; "Đã trả lời" cần câu trả lời', async () => {
    const { server } = openReview({
      [`GET ${S2}/brd-review`]: { status: 200, body: LINES },
      [`PUT ${S2}/brd-review/1`]: (body) => ({
        status: 200,
        body: { ...LINES[0], status: 'answered', ...(body as object) },
      }),
    });
    await screen.findByText('3 mục chưa xử lý');
    expect(screen.getByRole('main').getAttribute('data-scr')).toBe('SCR-31');
    const tabs = screen.getAllByRole('tab').map((t) => t.textContent);
    expect(tabs).toEqual(['Thiếu thông tin 2', 'Mâu thuẫn 1', 'Câu hỏi 1']);
    expect(screen.getByRole('link', { name: 'Sang phạm vi và danh sách chức năng' })).toBeTruthy();
    // Dòng đã trả lời giữ câu trả lời cũ.
    expect(within(card(2)).getByText('Đã trả lời', { selector: '.badge, span' })).toBeTruthy();
    fireEvent.click(within(card(1)).getByRole('button', { name: 'Lưu' }));
    expect(await within(card(1)).findByText('Nhập từ 1 đến 5.000 ký tự')).toBeTruthy();
    expect(server.calls.some((c) => c.method === 'PUT')).toBe(false);
    fireEvent.change(within(card(1)).getByLabelText('Câu trả lời'), {
      target: { value: ' Một kích thước máy tính và một kích thước điện thoại ' },
    });
    fireEvent.click(within(card(1)).getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(server.calls.some((c) => c.method === 'PUT')).toBe(true));
    expect(server.calls.find((c) => c.method === 'PUT')?.body).toEqual({
      status: 'answered',
      answer: 'Một kích thước máy tính và một kích thước điện thoại',
    });
    expect(await screen.findByText('2 mục chưa xử lý')).toBeTruthy();
  });

  it('ghi thành điểm mở gửi khuyến nghị, không cần câu trả lời', async () => {
    const { server } = openReview({
      [`GET ${S2}/brd-review`]: { status: 200, body: LINES },
      [`PUT ${S2}/brd-review/4`]: { status: 200, body: { ...LINES[3], status: 'open_item' } },
    });
    fireEvent.click(await screen.findByRole('tab', { name: 'Câu hỏi 1' }));
    const c = await waitFor(() => card(4));
    const rec = within(c).getByLabelText('Khuyến nghị cho điểm mở') as HTMLInputElement;
    expect(rec.disabled).toBe(true);
    fireEvent.click(within(c).getByLabelText('Ghi thành điểm mở'));
    expect(rec.disabled).toBe(false);
    fireEvent.change(rec, { target: { value: 'Hủy phần còn lại' } });
    fireEvent.click(within(c).getByRole('button', { name: 'Lưu' }));
    await waitFor(() =>
      expect(server.calls.find((x) => x.method === 'PUT')?.body).toEqual({
        status: 'open_item',
        recommendation: 'Hủy phần còn lại',
      }),
    );
  });

  it('tạo CR trên BRD: điền sẵn biểu mẫu SCR-16, tạo xong ghi mã CR vào dòng', async () => {
    const prefill = {
      title: LINES[2]?.content,
      description: LINES[2]?.content,
      changedCodes: ['BRQ-ORD-02', 'BRQ-PAY-05'],
    };
    const { server } = openReview(
      {
        [`GET ${S2}/brd-review`]: { status: 200, body: LINES },
        [`POST ${S2}/brd-review/3/cr`]: { status: 201, body: prefill },
        [`GET ${API}/gates`]: { status: 200, body: [] },
        [`POST ${API}/crs/impact-preview`]: { status: 200, body: { impact: [] } },
        [`POST ${API}/crs`]: (body) => ({
          status: 201,
          body: {
            ...(body as object),
            code: 'CR-007',
            createdBy: 'minh-an',
            createdAt: '2026-11-30T08:00:00Z',
            systemImpact: [],
            status: 'new',
          },
        }),
        [`PUT ${S2}/brd-review/3`]: {
          status: 200,
          body: { ...LINES[2], status: 'cr', crCode: 'CR-007' },
        },
      },
      { '/p/:projectId/cr/new': <CrDetail /> },
    );
    fireEvent.click(await screen.findByRole('tab', { name: 'Mâu thuẫn 1' }));
    const c = await waitFor(() => card(3));
    fireEvent.click(within(c).getByRole('button', { name: 'Tạo CR trên BRD' }));
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe('/p/SDLC-STUDIO/cr/new'),
    );
    expect(await screen.findByTestId('from-review')).toBeTruthy();
    expect((screen.getByLabelText(/Tiêu đề/) as HTMLInputElement).value).toBe(LINES[2]?.content);
    const create = screen.getAllByRole('button', { name: 'Tạo CR' }).at(-1) as HTMLButtonElement;
    await waitFor(() => expect(create.disabled).toBe(false));
    fireEvent.click(create);
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe('/p/SDLC-STUDIO/cr/CR-007'),
    );
    expect(
      server.calls.find((x) => x.method === 'POST' && x.path === `${API}/crs`)?.body,
    ).toMatchObject({ changedCodes: ['BRQ-ORD-02', 'BRQ-PAY-05'] });
    expect(server.calls.find((x) => x.method === 'PUT')?.body).toEqual({
      status: 'cr',
      crCode: 'CR-007',
    });
  });

  it('chưa có báo cáo thì trạng thái rỗng', async () => {
    openReview({ [`GET ${S2}/brd-review`]: { status: 200, body: [] } });
    expect(await screen.findByText('Chưa có báo cáo đánh giá BRD')).toBeTruthy();
    expect(screen.getByRole('main').getAttribute('data-state')).toBe('empty');
  });
});

describe('SCR-32 Phạm vi và danh sách chức năng', () => {
  it('bảng phạm vi, bảng chức năng, thêm chức năng với pha mặc định là pha đầu', async () => {
    const { server } = openFunctions({
      [`GET ${S2}/functions`]: { status: 200, body: { functions: FUNCTIONS, scope: SCOPE } },
      [`PUT ${S2}/functions`]: (body) => ({ status: 200, body }),
    });
    await screen.findByText('Chưa duyệt');
    expect(screen.getByRole('main').getAttribute('data-scr')).toBe('SCR-32');
    const scope = screen.getByRole('region', { name: 'Phạm vi theo pha' });
    expect(within(scope).getAllByRole('row')).toHaveLength(3);
    const row1 = document.querySelector('tr[data-no="1"]') as HTMLElement;
    expect([...row1.querySelectorAll('td')].slice(0, 4).map((td) => td.textContent)).toEqual([
      '1',
      'Tạo dự án',
      '0. Nền móng',
      '2',
    ]);
    const add = screen.getByRole('region', { name: 'Thêm chức năng' });
    fireEvent.change(within(add).getByLabelText(/Tên chức năng/), {
      target: { value: 'tạo dự án' },
    });
    fireEvent.click(within(add).getByRole('button', { name: 'Thêm chức năng' }));
    expect(await within(add).findByText(/không trùng tên khác/)).toBeTruthy();
    fireEvent.change(within(add).getByLabelText(/Tên chức năng/), {
      target: { value: 'Xuất bản' },
    });
    fireEvent.click(within(add).getByRole('button', { name: 'Thêm chức năng' }));
    await waitFor(() => expect(server.calls.some((c) => c.method === 'PUT')).toBe(true));
    expect(server.calls.find((c) => c.method === 'PUT')?.body).toEqual({
      functions: [...FUNCTIONS, { no: 3, name: 'Xuất bản', phase: 0 }],
    });
  });

  it('sửa và bỏ một chức năng lưu cả danh sách', async () => {
    const { server } = openFunctions({
      [`GET ${S2}/functions`]: { status: 200, body: { functions: FUNCTIONS, scope: SCOPE } },
      [`PUT ${S2}/functions`]: (body) => ({ status: 200, body }),
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Sửa Ký cổng' }));
    const row = document.querySelector('tr[data-no="2"]') as HTMLElement;
    fireEvent.change(within(row).getByLabelText(/Pha/), { target: { value: '0' } });
    fireEvent.change(within(row).getByLabelText(/Ghi chú/), { target: { value: 'BRQ-GAT-01' } });
    fireEvent.click(within(row).getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(server.calls.filter((c) => c.method === 'PUT')).toHaveLength(1));
    expect(server.calls.find((c) => c.method === 'PUT')?.body).toEqual({
      functions: [FUNCTIONS[0], { no: 2, name: 'Ký cổng', phase: 0, note: 'BRQ-GAT-01' }],
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Bỏ Tạo dự án' }));
    await waitFor(() => expect(server.calls.filter((c) => c.method === 'PUT')).toHaveLength(2));
    expect(server.calls.filter((c) => c.method === 'PUT')[1]?.body).toEqual({
      functions: [FUNCTIONS[1]],
    });
  });

  it('duyệt danh sách; đã duyệt thì hiện người duyệt và tắt nút', async () => {
    let approved = false;
    const { server } = openFunctions({
      [`GET ${S2}/functions`]: () => ({
        status: 200,
        body: { functions: FUNCTIONS, scope: SCOPE, ...(approved ? { approval: APPROVAL } : {}) },
      }),
      [`POST ${S2}/functions/approve`]: () => {
        approved = true;
        return { status: 201, body: APPROVAL };
      },
    });
    const btn = (await screen.findByRole('button', {
      name: 'Duyệt danh sách chức năng',
    })) as HTMLButtonElement;
    await waitFor(() => expect(btn.disabled).toBe(false));
    fireEvent.click(btn);
    expect(await screen.findByText('Đã duyệt')).toBeTruthy();
    expect(screen.getByTestId('approval').textContent).toContain('Minh An');
    expect(btn.disabled).toBe(true);
    expect(server.calls.some((c) => c.path === `${S2}/functions/approve`)).toBe(true);
  });

  it('danh sách rỗng: không duyệt được, bảng phạm vi chưa có thì pha mặc định', async () => {
    openFunctions({ [`GET ${S2}/functions`]: { status: 200, body: { functions: [] } } });
    expect(await screen.findByTestId('functions-empty')).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Duyệt danh sách chức năng' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(screen.getByText(/SRS chưa có bảng phạm vi theo pha/)).toBeTruthy();
    const select = screen.getByLabelText(/^Pha/) as HTMLSelectElement;
    expect([...select.options].map((o) => o.textContent)).toEqual([
      'Pha 0',
      'Pha 1',
      'Pha 2',
      'Pha 3',
      'Pha 4',
    ]);
  });
});
