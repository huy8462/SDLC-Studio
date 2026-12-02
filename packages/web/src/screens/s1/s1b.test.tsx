// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { OpenItem, SourceSet } from '../../api/s1.js';
import { renderScreen, SESSION, type Handlers } from '../../test/render.js';
import { ageDays, checkStateOf, Market, needsFixCount } from './Market.js';
import { collectTables, Objectives } from './Objectives.js';
import {
  decisionText,
  defaultChoice,
  OpenItems,
  OTHER,
  sortItems,
  validateDecision,
} from './OpenItems.js';
import { boRows, brqRows, contentKindOf, declaredTables, reportBlocks } from './s1-text.js';

afterEach(cleanup);

const API = '/projects/SDLC-STUDIO';
const P = '/p/SDLC-STUDIO/stage/1';
const TODAY = new Date().toISOString().slice(0, 10);

const REPORT = `---
sdlc: 1
id: MKT-01
type: BRD
---
# Báo cáo thị trường

## 2. Các công cụ hiện có

<!-- sdlc:item -->
Bộ quy trình phổ biến nhất có [[SL-1]] trên GitHub.

Khoảng một phần ba dự án dừng ở bước sinh mã [[ND-1]].

Người làm một mình sẵn sàng ký nếu mỗi lần dưới 10 phút [[ND-2]].

Đoạn này chưa được phân loại.
`;

const SET: SourceSet = {
  sources: [
    { no: 2, kind: 'url', ref: 'https://hong.example/bao-cao', status: 'used' },
    { no: 1, kind: 'url', ref: 'https://github.com/x', status: 'used' },
    { no: 3, kind: 'upload', ref: 'khao-sat.pdf', status: 'used' },
  ],
  dataPoints: [
    {
      id: 1,
      value: '60.000',
      unit: 'sao',
      sourceNo: 1,
      retrievedOn: TODAY,
      excerpt: '60k stars',
      needsFix: false,
    },
    {
      id: 2,
      value: '24',
      unit: 'repo',
      sourceNo: 3,
      retrievedOn: '2020-01-01',
      excerpt: '24 repo',
      needsFix: true,
    },
  ],
  claims: [
    { id: 1, content: 'Một phần ba', kind: 'derived', sourceNos: [3], needsFix: false },
    { id: 2, content: 'Ký dưới 10 phút', kind: 'unverified', needsFix: false },
  ],
  report: { docId: 'MKT-01', language: 'vi' },
  linkChecks: [
    { sourceNo: 1, checkedAt: '2026-11-29T12:00:00Z', finalStatus: 200, passed: true },
    { sourceNo: 2, checkedAt: '2026-11-29T12:00:00Z', passed: false },
  ],
};

const VIEW = (docId: string, source: string, parent?: string) => ({
  status: 200,
  body: {
    document: {
      docId,
      type: 'BRD',
      stage: 1,
      language: 'vi',
      version: '0.1',
      title: docId,
      status: 'draft',
      contentCommit: 'c1',
      ...(parent ? { parent } : {}),
    },
    sections: [],
    blob: 'b',
    violationCounts: {},
    openItems: [],
    source,
  },
});

const RUN = {
  runId: 'run-7',
  stage: 1,
  agentType: 'research',
  startedAt: '2026-11-30T08:00:00Z',
  startedBy: 'minh-an',
  outcome: 'running',
};

function open(ui: React.ReactElement, path: string, route: string, handlers: Handlers) {
  return renderScreen(ui, { path, route, handlers: { 'GET /session': SESSION, ...handlers } });
}

describe('đọc văn bản giai đoạn 1', () => {
  it('chia báo cáo theo ba loại nội dung và thay tham chiếu số liệu', () => {
    const blocks = reportBlocks(REPORT, SET.dataPoints, SET.claims);
    expect(blocks.map((b) => [b.kind, b.content ?? b.level])).toEqual([
      ['heading', 1],
      ['heading', 2],
      ['para', 'fact'],
      ['para', 'estimate'],
      ['para', 'assumption'],
      ['para', 'none'],
    ]);
    expect(blocks[2]?.text).toBe('Bộ quy trình phổ biến nhất có 60.000 sao [N-01] trên GitHub.');
    expect(blocks[3]?.text).toContain('[N-03]');
    expect(contentKindOf('a [[ND-1]] b [[ND-2]]', SET.claims)).toBe('assumption');
  });

  it('đọc bảng khai báo BO, BRQ và đánh dấu dòng thiếu thông tin', () => {
    const src = [
      '<!-- sdlc:table declares=BO -->',
      '| Mã | Mục tiêu | Chỉ số đo | Ngưỡng |',
      '|---|---|---|---|',
      '| BO-01 | Nhanh | Số ngày | ≤ 30 |',
      '| BO-02 | Ít lỗi | — | |',
      '',
      '<!-- sdlc:table declares=BRQ -->',
      '| Mã | Yêu cầu | Cha | Ưu tiên | Pha |',
      '|---|---|---|---|---|',
      '| BRQ-01 | Có cha | BRQ-00 | Bắt buộc | 1 |',
      '| BRQ-02 | Thiếu | | Cao | 1 (BRD) |',
    ].join('\n');
    expect(declaredTables(src, 'BO')[0]?.rows).toHaveLength(2);
    expect(boRows('BRD-00', src).map((r) => r.missing)).toEqual([[], ['metric', 'threshold']]);
    expect(brqRows('BRD-00', src).map((r) => r.missing)).toEqual([[], ['bo', 'priority', 'phase']]);
  });

  it('quy tắc của SCR-27', () => {
    expect(needsFixCount(SET)).toBe(1);
    expect(ageDays('2026-11-01', new Date('2026-11-30T23:00:00Z'))).toBe(29);
    expect(SET.sources.map((s) => checkStateOf(s, SET.linkChecks))).toEqual([
      'failed',
      'passed',
      'notUrl',
    ]);
  });

  it('quy tắc của SCR-29', () => {
    const item: OpenItem = {
      no: 16,
      content: 'Giấy phép',
      options: ['MIT', 'Apache-2.0'],
      recommendation: 'Apache-2.0',
      blocking: 'none',
    };
    expect(defaultChoice(item)).toBe('Apache-2.0');
    expect(defaultChoice({ ...item, recommendation: 'Khác' })).toBe('MIT');
    expect(decisionText('MIT', '', ' ')).toBe('MIT');
    expect(decisionText(OTHER, ' Dùng BSD ', 'theo luật')).toBe('Dùng BSD. Ghi chú: theo luật');
    expect(validateDecision(OTHER, 'abc', '')).toEqual({ other: 's1.openItems.otherError' });
    expect(validateDecision('MIT', '', 'x'.repeat(501))).toEqual({
      note: 's1.openItems.noteError',
    });
    expect(
      sortItems([{ ...item, no: 3, decision: 'MIT' }, { ...item, no: 9 }, item]).map((o) => o.no),
    ).toEqual([9, 16, 3]);
  });
});

describe('SCR-27 Báo cáo thị trường và nguồn', () => {
  const route = '/p/:projectId/stage/1/market';
  const base: Handlers = {
    [`GET ${API}`]: { status: 200, body: { code: 'SDLC-STUDIO', params: { maxDataAgeDays: 90 } } },
    [`GET ${API}/s1/sources`]: { status: 200, body: SET },
    [`GET ${API}/documents/MKT-01`]: VIEW('MKT-01', REPORT),
  };

  it('tô báo cáo, liệt kê nguồn kèm kết quả kiểm tra và tuổi số liệu', async () => {
    open(<Market />, `${P}/market`, route, base);
    const report = await screen.findByTestId('report');
    expect([...report.querySelectorAll('[data-kind]')].map((e) => e.getAttribute('class'))).toEqual(
      ['hl-fact', 'hl-est', 'hl-asm', 'hl-none'],
    );
    expect(screen.getByText('1 mục cần sửa')).toBeTruthy();
    expect(screen.getByTestId('needs-fix').textContent).toContain('SL-2');
    const rows = document.querySelectorAll('tr[data-source]');
    expect([...rows].map((r) => [r.getAttribute('data-source'), r.className])).toEqual([
      ['1', ''],
      ['2', 'bad'],
      ['3', 'flag'],
    ]);
    expect(within(rows[2] as HTMLElement).getByText(/Số liệu quá 90 ngày/)).toBeTruthy();
    expect(within(rows[0] as HTMLElement).getByText('Đạt')).toBeTruthy();
    expect(within(rows[2] as HTMLElement).getByText('Không cần')).toBeTruthy();
  });

  it('DEF-P4-034: chọn số liệu thì hiện giá trị, nguồn, ngày lấy dd/mm/yyyy và đoạn trích', async () => {
    open(<Market />, `${P}/market`, route, base);
    const card = await screen.findByRole('region', { name: 'Danh mục số liệu' });
    fireEvent.click(within(card).getByRole('button', { name: 'SL-2' }));
    const dp = within(card).getByTestId('data-point');
    expect(dp.textContent).toContain('24 repo');
    expect(dp.textContent).toContain('N-03');
    expect(dp.textContent).toContain('khao-sat.pdf');
    expect(dp.textContent).toContain('01/01/2020');
    expect(dp.textContent).toContain('24 repo');
    fireEvent.click(within(card).getByRole('button', { name: 'SL-1' }));
    expect(within(card).getByRole('link', { name: 'https://github.com/x' })).toBeTruthy();
    expect(within(card).getByText('60k stars')).toBeTruthy();
  });

  it('không dùng nguồn, kiểm tra đường dẫn và hoàn tất rà soát', async () => {
    const { server } = open(<Market />, `${P}/market`, route, {
      ...base,
      [`PUT ${API}/s1/sources/1`]: (body) => ({
        status: 200,
        body: { ...SET.sources[1], ...(body as object) },
      }),
      [`POST ${API}/s1/sources/check-links`]: {
        status: 200,
        body: [{ sourceNo: 1, checkedAt: '2026-11-30T09:00:00Z', passed: false }],
      },
      [`POST ${API}/s1/review-done`]: { status: 204 },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Không dùng nguồn N-01' }));
    await waitFor(() =>
      expect(server.calls.find((c) => c.method === 'PUT')?.body).toEqual({ status: 'unused' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra đường dẫn' }));
    expect(await screen.findByText(/Đã kiểm tra lúc/)).toBeTruthy();
    const row1 = document.querySelector('tr[data-source="1"]') as HTMLElement;
    expect(row1.className).toBe('bad');
    fireEvent.click(screen.getByRole('button', { name: 'Hoàn tất rà soát' }));
    await waitFor(() =>
      expect(server.calls.some((c) => c.path === `${API}/s1/review-done`)).toBe(true),
    );
  });

  it('yêu cầu tìm thêm: kiểm độ dài rồi chạy tác tử nghiên cứu kèm nội dung', async () => {
    const { server } = open(<Market />, `${P}/market`, route, {
      ...base,
      [`POST ${API}/runs`]: { status: 201, body: RUN },
    });
    const send = await screen.findByRole('button', { name: 'Gửi cho tác tử nghiên cứu' });
    fireEvent.change(screen.getByLabelText('Nội dung cần tìm thêm'), { target: { value: 'ngắn' } });
    fireEvent.click(send);
    expect(await screen.findByText('Nhập từ 10 đến 2.000 ký tự')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Nội dung cần tìm thêm'), {
      target: { value: 'Tìm thêm số liệu về công cụ kiểm thử' },
    });
    fireEvent.click(send);
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe('/p/SDLC-STUDIO/runs/run-7'),
    );
    expect(server.calls.find((c) => c.path === `${API}/runs`)?.body).toEqual({
      stage: 1,
      agentType: 'research',
      instruction: 'Tìm thêm số liệu về công cụ kiểm thử',
    });
  });

  it('báo cáo đổi sau lần rà soát thì nhắc rà soát lại', async () => {
    open(<Market />, `${P}/market`, route, {
      ...base,
      [`GET ${API}/s1/sources`]: {
        status: 200,
        body: {
          ...SET,
          report: {
            ...SET.report,
            review: { reviewer: 'huy', at: '2026-11-29T10:00:00Z', current: false },
          },
        },
      },
    });
    expect(await screen.findByTestId('review-stale')).toBeTruthy();
  });

  it('chưa có báo cáo và nguồn: trạng thái rỗng', async () => {
    open(<Market />, `${P}/market`, route, {
      ...base,
      [`GET ${API}/s1/sources`]: {
        status: 200,
        body: { sources: [], dataPoints: [], claims: [], linkChecks: [] },
      },
    });
    expect(await screen.findByText('Chưa có báo cáo thị trường')).toBeTruthy();
    expect(screen.getByRole('main').getAttribute('data-state')).toBe('empty');
    expect(
      (screen.getByRole('button', { name: 'Hoàn tất rà soát' }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it('lỗi tải dữ liệu', async () => {
    open(<Market />, `${P}/market`, route, {
      [`GET ${API}/s1/sources`]: { status: 500 },
    });
    expect(screen.getByRole('main').getAttribute('data-state')).toBe('loading');
    const alert = await screen.findByRole('alert');
    expect(alert.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-PRJ-06');
  });
});

const OVERVIEW = [
  '<!-- sdlc:table declares=BO -->',
  '| Mã | Mục tiêu | Chỉ số đo | Ngưỡng |',
  '|---|---|---|---|',
  '| BO-01 | Rút ngắn thời gian | Số ngày | ≤ 30 ngày |',
  '',
  '<!-- sdlc:table declares=BRQ -->',
  '| Mã | Yêu cầu | BO | Ưu tiên | Pha |',
  '|---|---|---|---|---|',
  '| BRQ-S4-01 | Thiết kế UI/UX | BO-01 | Bắt buộc | 1 |',
].join('\n');
const DETAIL = [
  '<!-- sdlc:table declares=BRQ -->',
  '| Mã | Yêu cầu | Cha | Ưu tiên | Pha |',
  '|---|---|---|---|---|',
  '| BRQ-S4-11 | Bộ quy chuẩn giao diện | BRQ-S4-01 | Bắt buộc | 2 |',
  '| BRQ-S4-21 | Nhập thiết kế từ công cụ ngoài | | Tùy chọn | 2 |',
].join('\n');
const DOCS = {
  status: 200,
  body: [
    { docId: 'BRD-00', type: 'BRD', stage: 1, language: 'vi', status: 'draft', title: 'Tổng quan' },
    { docId: 'BRD-04', type: 'BRD', stage: 1, language: 'vi', status: 'draft', title: 'Chi tiết' },
    {
      docId: 'BRD-04',
      type: 'BRD',
      stage: 1,
      language: 'en',
      status: 'draft',
      title: 'Detail',
      translationOf: 'BRD-04',
    },
  ],
};

describe('SCR-28 Bảng BO và BRQ', () => {
  const route = '/p/:projectId/stage/1/objectives';

  it('gộp bảng theo tầng BRD, tô dòng thiếu thông tin', async () => {
    const { server } = open(<Objectives />, `${P}/objectives`, route, {
      [`GET ${API}/documents`]: DOCS,
      [`GET ${API}/documents/BRD-00`]: VIEW('BRD-00', OVERVIEW),
      [`GET ${API}/documents/BRD-04`]: VIEW('BRD-04', DETAIL, 'BRD-00'),
    });
    const bo = await screen.findByRole('region', { name: 'Mục tiêu nghiệp vụ (BO)' });
    expect(within(bo).getByText('BO-01')).toBeTruthy();
    expect(document.querySelectorAll('tr[data-code]')).toHaveLength(1);
    const tabs = screen.getByRole('navigation', { name: 'Tầng BRD' });
    expect(tabs.textContent).toBe('BRD tổng quan1BRD chi tiết2');
    fireEvent.click(within(tabs).getByText('BRD chi tiết'));
    const rows = [...document.querySelectorAll('tr[data-code]')];
    expect(rows.map((r) => [r.getAttribute('data-code'), r.className])).toEqual([
      ['BRQ-S4-11', ''],
      ['BRQ-S4-21', 'bad'],
    ]);
    expect(within(rows[1] as HTMLElement).getByText('Thiếu BO')).toBeTruthy();
    expect(screen.getByText('1 dòng thiếu thông tin')).toBeTruthy();
    // Bản dịch không được đọc lại.
    expect(server.calls.filter((c) => c.path === `${API}/documents/BRD-04`)).toHaveLength(1);
  });

  it('chưa có BO, BRQ: trạng thái rỗng; lỗi tải: ERR-PRJ-06', async () => {
    open(<Objectives />, `${P}/objectives`, route, {
      [`GET ${API}/documents`]: { status: 200, body: [] },
    });
    expect(await screen.findByText('Chưa có BO và BRQ')).toBeTruthy();
    expect(screen.getByRole('main').getAttribute('data-state')).toBe('empty');
    cleanup();
    open(<Objectives />, `${P}/objectives`, route, {
      [`GET ${API}/documents`]: DOCS,
      [`GET ${API}/documents/BRD-00`]: { status: 500 },
      [`GET ${API}/documents/BRD-04`]: VIEW('BRD-04', DETAIL, 'BRD-00'),
    });
    expect(screen.getByRole('main').getAttribute('data-state')).toBe('loading');
    const alert = await screen.findByRole('alert');
    expect(alert.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-PRJ-06');
  });

  it('collectTables tách tầng theo parent', () => {
    const t = collectTables([
      VIEW('BRD-00', OVERVIEW).body,
      VIEW('BRD-04', DETAIL, 'BRD-00').body,
    ] as never);
    expect(t.brqs.map((r) => r.tier)).toEqual(['overview', 'detail', 'detail']);
  });
});

const ITEMS: OpenItem[] = [
  {
    no: 54,
    content: 'Thư viện giao diện',
    options: ['Mantine', 'Chakra'],
    recommendation: 'Mantine',
    blocking: 'none',
    decision: 'Mantine',
    decidedOn: '2026-11-28',
    history: ['Chakra (2026-11-20)'],
  },
  {
    no: 16,
    content: 'Giấy phép mã nguồn mở',
    options: ['MIT', 'Apache-2.0', 'AGPL-3.0'],
    recommendation: 'Apache-2.0',
    blocking: 'blocks_srs',
  },
];

describe('SCR-29 Điểm mở và quyết định', () => {
  const route = '/p/:projectId/stage/1/open-items';

  it('chọn sẵn điểm chưa quyết định và phương án khuyến nghị, ghi quyết định', async () => {
    const { server } = open(<OpenItems />, `${P}/open-items`, route, {
      [`GET ${API}/open-items`]: { status: 200, body: ITEMS },
      [`PUT ${API}/s1/open-items/16`]: (body) => ({
        status: 200,
        body: { ...ITEMS[1], ...(body as object), decidedOn: '2026-11-30' },
      }),
    });
    expect(await screen.findByText('1 điểm chưa quyết định')).toBeTruthy();
    const form = screen.getByRole('region', { name: 'Điểm mở 16: Giấy phép mã nguồn mở' });
    const rec = within(form).getByLabelText('Apache-2.0 (khuyến nghị)') as HTMLInputElement;
    expect(rec.checked).toBe(true);
    fireEvent.click(within(form).getByLabelText('Quyết định khác'));
    fireEvent.click(within(form).getByRole('button', { name: 'Ghi quyết định' }));
    expect(await within(form).findByText('Nhập từ 5 đến 2.000 ký tự')).toBeTruthy();
    fireEvent.click(within(form).getByLabelText('MIT'));
    fireEvent.change(within(form).getByLabelText('Ghi chú'), { target: { value: 'Đơn giản' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Ghi quyết định' }));
    await waitFor(() =>
      expect(server.calls.find((c) => c.method === 'PUT')?.body).toEqual({
        decision: 'MIT. Ghi chú: Đơn giản',
      }),
    );
    const history = screen.getByTestId('history');
    expect(history.textContent).toContain('Điểm mở 54: Mantine');
    expect(history.textContent).toContain('Điểm mở 54: Chakra (2026-11-20)');
  });

  it('BRD đã ký: báo ERR-S1-03 và nút Tạo CR dẫn sang SCR-16 (DEF-P4-021: kèm mã liên quan; DEF-P4-063: liên kết chỉ hiện khi đã có mã)', async () => {
    open(<OpenItems />, `${P}/open-items`, route, {
      [`GET ${API}/open-items`]: { status: 200, body: ITEMS },
      [`GET /projects/SDLC-STUDIO/documents`]: {
        status: 200,
        body: [
          {
            docId: 'BRD-01',
            type: 'BRD',
            stage: 1,
            language: 'vi',
            version: '1.0',
            title: 'BRD',
            status: 'signed',
            contentCommit: 'a'.repeat(40),
          },
        ],
      },
      [`GET /projects/SDLC-STUDIO/documents/BRD-01`]: {
        status: 200,
        body: { source: '| BRQ-02 | Hạn mức (chờ xác nhận, Open item 16) |\n| BRQ-03 | Khác |\n' },
      },
      [`PUT ${API}/s1/open-items/16`]: {
        status: 422,
        body: { code: 'ERR-S1-03', message: 'BRD đã ký' },
      },
    });
    const save = await screen.findByRole('button', { name: 'Ghi quyết định' });
    fireEvent.click(save);
    const alert = await screen.findByRole('alert');
    expect(alert.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-S1-03');
    const cr = await screen.findByRole('link', { name: 'Tạo CR' });
    expect(cr.className).toContain('primary');
    // DEF-P4-021: mở SCR-16 với mã liên quan (BO, BRQ của đoạn nhắc điểm mở) và nội dung điểm mở.
    // DEF-P4-063: liên kết chỉ hiện sau khi đọc xong BRD, nên ngay lần đầu thấy đã kèm mã.
    expect(new URL(cr.getAttribute('href') ?? '', 'http://x').searchParams.get('codes')).toBe(
      'BRQ-02',
    );
    expect(cr.getAttribute('href')).toContain('/p/SDLC-STUDIO/cr/new?');
  });

  it('chọn điểm mở khác trong bảng', async () => {
    open(<OpenItems />, `${P}/open-items`, route, {
      [`GET ${API}/open-items`]: { status: 200, body: ITEMS },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Chọn điểm mở 54' }));
    expect(screen.getByRole('region', { name: 'Điểm mở 54: Thư viện giao diện' })).toBeTruthy();
  });

  it('không có điểm mở: trạng thái rỗng', async () => {
    open(<OpenItems />, `${P}/open-items`, route, {
      [`GET ${API}/open-items`]: { status: 200, body: [] },
    });
    expect(await screen.findByText('Không có điểm mở nào')).toBeTruthy();
    expect(screen.getByRole('main').getAttribute('data-state')).toBe('empty');
  });
});
