// @vitest-environment jsdom
import type { ReactNode } from 'react';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { renderScreen, SESSION, type Call, type Handlers } from '../../test/render.js';
import { adrsOf, adrStatusOf, Adrs } from './Adrs.js';
import {
  ArchOptions,
  chooseProblem,
  decisionsOf,
  forbiddenHits,
  nfrInfosOf,
  nfrRowsOf,
  nfrsInPhase,
  optionLabel,
  ratingAt,
  ratingDraftError,
} from './ArchOptions.js';
import {
  conflictOf,
  constraintOf,
  Constraints,
  nameValid,
  type ArchOption,
  type TechConstraint,
} from './Constraints.js';

afterEach(cleanup);

const API = '/projects/SDLC-STUDIO';
const S3 = `${API}/s3`;

const CONSTRAINTS: TechConstraint[] = [
  { kind: 'must_use', name: 'Claude Code', version: 'bản do người dùng cài', note: 'ADR-006' },
  { kind: 'must_use', name: 'git', version: '2.40 trở lên' },
  { kind: 'must_not_use', name: 'Kubernetes', note: 'NFR-03' },
  { kind: 'available', name: 'Node.js', version: '22 LTS' },
];

/** Phần tử thứ `i`; không có thì test hỏng ngay. */
function nth<T>(xs: readonly T[], i: number): T {
  const x = xs[i];
  if (x === undefined) throw new Error(`thiếu phần tử ${i}`);
  return x;
}

const rate = (nfr: string, level: 'meets' | 'partial' | 'fails', reason: string) => ({
  nfr,
  level,
  reason,
});

const OPTIONS: ArchOption[] = [
  {
    decisionKey: 'architecture-style',
    name: 'Monolith cục bộ theo mô-đun',
    description: 'Một tiến trình',
    pros: 'Ít thành phần, một người bảo trì được',
    cons: 'Chưa phục vụ nhiều người cùng lúc',
    ratings: [
      rate('NFR-03', 'meets', 'Một tiến trình, một lệnh cài'),
      rate('NFR-16', 'meets', 'Dưới 10 lệnh'),
      rate('NFR-19', 'meets', 'Lõi là thư viện'),
    ],
    chosen: false,
  },
  {
    decisionKey: 'architecture-style',
    name: 'Ứng dụng máy bàn',
    description: 'Gói cài theo hệ điều hành',
    pros: 'Chạy ngoại tuyến',
    cons: 'Lõi dính vào vỏ ứng dụng',
    ratings: [
      rate('NFR-03', 'meets', 'Gói cài theo hệ điều hành'),
      rate('NFR-16', 'partial', 'Phải ký gói cho 3 hệ điều hành'),
    ],
    chosen: false,
  },
  {
    decisionKey: 'architecture-style',
    name: 'Dịch vụ web nhiều người thuê',
    description: 'Chạy trên kubernetes do dự án vận hành',
    pros: 'Không cần cài',
    cons: 'Trái NFR-03',
    ratings: [
      rate('NFR-03', 'fails', 'Cần máy chủ do dự án vận hành'),
      rate('NFR-16', 'meets', 'Không cần cài'),
      rate('NFR-19', 'meets', 'API riêng'),
    ],
    chosen: false,
  },
];

const ASSIGNMENT = {
  status: 200,
  body: {
    rows: [
      { code: 'FR-S3-01', kind: 'FR', phase: 2, cmps: [], statement: 'Nhập ràng buộc' },
      {
        code: 'NFR-03',
        kind: 'NFR',
        phase: 1,
        cmps: [],
        statement: 'Cài trong hạ tầng người dùng',
      },
      { code: 'NFR-16', kind: 'NFR', phase: 2, cmps: [], statement: 'Khả năng cài đặt' },
      { code: 'NFR-19', kind: 'NFR', phase: 2, cmps: [], statement: 'Lõi tách khỏi giao diện' },
      { code: 'NFR-99', kind: 'NFR', phase: 5, cmps: [], statement: 'Pha sau' },
    ],
    stats: { unassignedRequirements: [], emptyComponents: [] },
  },
};
const PROJECT = {
  status: 200,
  body: { code: 'SDLC-STUDIO', name: 'SDLC Studio', currentPhase: 2 },
};

const TSD_SOURCE = [
  '# TSD',
  '',
  '## 5. Quyết định kiến trúc',
  '',
  '<!-- sdlc:table declares=ADR -->',
  '| Mã | Tiêu đề | Trạng thái | NFR liên quan | ADR thay thế | Ngày |',
  '|---|---|---|---|---|---|',
  '| ADR-001 | Monolith cục bộ theo mô-đun | Đã chọn | NFR-03, NFR-16 |  | 25/11/2026 |',
  '| ADR-004 | Lưu hồ sơ ký trong SQLite | Bị thay thế bởi ADR-010 | NFR-12 | ADR-010 | 24/11/2026 |',
  '| ADR-010 | Lưu hồ sơ ký trong git | Đã chọn | NFR-12 |  |  |',
  '| ADR-011 | Dùng hàng đợi | Đề xuất |  |  |  |',
  '',
  '## ADR-001. Monolith cục bộ theo mô-đun',
  '',
  '| Mục | Nội dung |',
  '|---|---|',
  '| Trạng thái | Đã chọn |',
  '| Bối cảnh | Một người bảo trì |',
  '| Quyết định | Monolith: ít thành phần nhất |',
  '| Phương án đã loại | Ứng dụng máy bàn: lõi dính vào vỏ |',
  '| Hệ quả | Một tiến trình |',
  '| NFR liên quan | NFR-03, NFR-16, CMP-16 |',
  '',
  '```markdown',
  '## ADR-099. Ví dụ trong khối mã',
  '```',
  '',
  '<!-- sdlc:item code=ADR-004 -->',
  '## ADR-004. Lưu hồ sơ ký trong SQLite',
  '',
  '| Mục | Nội dung |',
  '|---|---|',
  '| Bối cảnh | Cần lưu hồ sơ ký |',
  '| Quyết định | SQLite |',
  '',
].join('\n');

const TSD_DOC = {
  docId: 'TSD',
  type: 'TSD',
  stage: 3,
  language: 'vi',
  title: 'TSD',
  status: 'draft',
  path: 'docs/TSD/tsd.vi.md',
};
const TSD_VIEW = {
  document: TSD_DOC,
  sections: [],
  blob: 'a'.repeat(40),
  violationCounts: {},
  openItems: [],
  source: TSD_SOURCE,
};

function open(ui: ReactNode, path: string, route: string, handlers: Handlers) {
  return renderScreen(ui, {
    path,
    route,
    handlers: { 'GET /session': SESSION, ...handlers },
    extraRoutes: { '/p/:projectId/stage/3/adrs/:adr?': <div data-testid="adrs-page" /> },
  });
}

const openConstraints = (handlers: Handlers) =>
  open(
    <Constraints />,
    '/p/SDLC-STUDIO/stage/3/constraints',
    '/p/:projectId/stage/3/constraints',
    handlers,
  );

const openOptions = (handlers: Handlers) =>
  open(<ArchOptions />, '/p/SDLC-STUDIO/stage/3/options', '/p/:projectId/stage/3/options', {
    [`GET ${S3}/constraints`]: { status: 200, body: CONSTRAINTS },
    [`GET ${S3}/assignment`]: ASSIGNMENT,
    [`GET ${API}`]: PROJECT,
    ...handlers,
  });

const openAdrs = (handlers: Handlers, path = '/p/SDLC-STUDIO/stage/3/adrs') =>
  renderScreen(<Adrs />, {
    path,
    route: '/p/:projectId/stage/3/adrs/:adr?',
    handlers: { 'GET /session': SESSION, ...handlers },
  });

const TSD_HANDLERS: Handlers = {
  [`GET ${API}/documents`]: { status: 200, body: [TSD_DOC] },
  [`GET ${API}/documents/TSD`]: { status: 200, body: TSD_VIEW },
};

const puts = (calls: readonly Call[]) => calls.filter((c) => c.method === 'PUT');
const posts = (calls: readonly Call[]) => calls.filter((c) => c.method === 'POST');
const main = () => screen.getByRole('main');
const card = (sel: string) => document.querySelector(sel) as HTMLElement;
const findCard = (sel: string) =>
  waitFor(() => {
    const el = document.querySelector(sel);
    if (!(el instanceof HTMLElement)) throw new Error(`không thấy ${sel}`);
    return el;
  });
const location = () => screen.getByTestId('location').textContent;
/** Hộp báo lỗi mang mã `code` (thẻ phương án cũng có hộp cảnh báo role="alert"). */
function errAlert(code: string): HTMLElement {
  const el = document.querySelector(`[data-err="${code}"]`)?.closest('[role="alert"]');
  if (!(el instanceof HTMLElement)) throw new Error(`không thấy ${code}`);
  return el;
}

describe('quy tắc của SCR-39 đến SCR-41', () => {
  it('ràng buộc: tên 1 đến 100 ký tự, chuẩn hóa dòng mới, mâu thuẫn so tên không phân biệt hoa thường', () => {
    expect(nameValid('   ')).toBe(false);
    expect(nameValid('x'.repeat(101))).toBe(false);
    expect(nameValid(' git ')).toBe(true);
    expect(
      constraintOf({ kind: 'available', name: '  Node.js  22 ', version: ' ', note: '' }),
    ).toEqual({ kind: 'available', name: 'Node.js 22' });
    expect(conflictOf(CONSTRAINTS)).toBeUndefined();
    expect(conflictOf([...CONSTRAINTS, { kind: 'must_not_use', name: ' GIT ' }])).toBe(' GIT ');
    // "Sẵn có" trùng tên "Bắt buộc dùng" không mâu thuẫn.
    expect(conflictOf([...CONSTRAINTS, { kind: 'available', name: 'git' }])).toBeUndefined();
  });

  it('phương án: nhóm theo quyết định, mã decisionKey.n, dòng NFR theo pha, ô trống', () => {
    const extra: ArchOption = { ...nth(OPTIONS, 0), decisionKey: 'storage', name: 'A. Git' };
    const ds = decisionsOf([...OPTIONS, extra]);
    expect(ds.map((d) => d.key)).toEqual(['architecture-style', 'storage']);
    expect(nth(ds, 0).options.map((o) => [o.id, o.letter, o.index])).toEqual([
      ['architecture-style.1', 'A', 0],
      ['architecture-style.2', 'B', 1],
      ['architecture-style.3', 'C', 2],
    ]);
    expect(nth(nth(ds, 1).options, 0).id).toBe('storage.1');
    expect(optionLabel(nth(nth(ds, 0).options, 1))).toBe('B. Ứng dụng máy bàn');
    expect(optionLabel(nth(nth(ds, 1).options, 0))).toBe('A. Git');
    const infos = nfrInfosOf(ASSIGNMENT.body.rows);
    expect(infos.map((n) => n.code)).toEqual(['NFR-03', 'NFR-16', 'NFR-19', 'NFR-99']);
    const inPhase = nfrsInPhase(infos, 2);
    expect(inPhase).toEqual(['NFR-03', 'NFR-16', 'NFR-19']);
    expect(nfrRowsOf(nth(ds, 0), ['NFR-01'])).toEqual(['NFR-01', 'NFR-03', 'NFR-16', 'NFR-19']);
    expect(ratingAt(nth(OPTIONS, 1), 'NFR-19')).toBeUndefined();
    expect(
      ratingAt({ ...nth(OPTIONS, 1), ratings: [rate('NFR-19', 'meets', ' ')] }, 'NFR-19'),
    ).toBe(undefined);
  });

  it('chọn phương án: ERR-S3-01 dưới 2 phương án, ERR-S3-04 kèm NFR còn trống', () => {
    const d = nth(decisionsOf(OPTIONS), 0);
    expect(chooseProblem(d, nth(d.options, 0), ['NFR-03', 'NFR-19'])).toBeUndefined();
    const missing = chooseProblem(d, nth(d.options, 1), ['NFR-03', 'NFR-19']);
    expect(missing?.code).toBe('ERR-S3-04');
    expect(missing?.details).toEqual({ nfrs: 'NFR-19' });
    // Chưa biết NFR của pha thì để máy chủ kiểm.
    expect(chooseProblem(d, nth(d.options, 1), undefined)).toBeUndefined();
    const single = nth(decisionsOf([nth(OPTIONS, 0)]), 0);
    expect(chooseProblem(single, nth(single.options, 0), [])?.code).toBe('ERR-S3-01');
  });

  it('cảnh báo công nghệ bị cấm và lỗi của dòng mức đáp ứng', () => {
    expect(forbiddenHits(nth(OPTIONS, 2), CONSTRAINTS)).toEqual(['Kubernetes']);
    expect(forbiddenHits(nth(OPTIONS, 0), CONSTRAINTS)).toEqual([]);
    expect(ratingDraftError({ level: '', reason: '' })).toBeUndefined();
    expect(ratingDraftError({ level: '', reason: 'x' })).toBe('level');
    expect(ratingDraftError({ level: 'meets', reason: ' ' })).toBe('reason');
    expect(ratingDraftError({ level: 'meets', reason: 'x'.repeat(501) })).toBe('reason');
    expect(ratingDraftError({ level: 'fails', reason: 'Không cài được' })).toBeUndefined();
  });

  it('ADR: dòng của sổ ghép với chi tiết, trạng thái, ADR thay thế, bỏ khối mã', () => {
    expect(adrStatusOf('Bị thay thế bởi ADR-010')).toBe('superseded');
    expect(adrStatusOf('Accepted')).toBe('chosen');
    expect(adrStatusOf('Proposed')).toBe('proposed');
    expect(adrStatusOf('?')).toBeUndefined();
    const adrs = adrsOf('TSD', TSD_SOURCE);
    expect(adrs.map((a) => [a.code, a.status, a.replacedBy ?? '', a.date])).toEqual([
      ['ADR-001', 'chosen', '', '25/11/2026'],
      ['ADR-004', 'superseded', 'ADR-010', '24/11/2026'],
      ['ADR-010', 'chosen', '', ''],
      ['ADR-011', 'proposed', '', ''],
    ]);
    expect(nth(adrs, 0).related).toEqual(['NFR-03', 'NFR-16', 'CMP-16']);
    expect(nth(adrs, 0).detail).toMatchObject({
      context: 'Một người bảo trì',
      rejected: 'Ứng dụng máy bàn: lõi dính vào vỏ',
    });
    expect(nth(adrs, 1).detail).toEqual({ context: 'Cần lưu hồ sơ ký', decision: 'SQLite' });
    expect(adrs.some((a) => a.code === 'ADR-099')).toBe(false);
  });
});

describe('SCR-39 Ràng buộc kỹ thuật', () => {
  it('bảng theo 3 loại; thêm ràng buộc lưu cả danh sách; mâu thuẫn báo ERR-S3-02 trước khi gửi', async () => {
    const { server } = openConstraints({
      [`GET ${S3}/constraints`]: { status: 200, body: CONSTRAINTS },
      [`PUT ${S3}/constraints`]: (body) => ({ status: 200, body }),
    });
    await screen.findByRole('region', { name: 'Không được dùng' });
    expect(main().getAttribute('data-scr')).toBe('SCR-39');
    expect(main().getAttribute('data-state')).toBe('default');
    expect(screen.getByRole('link', { name: 'Sang so sánh phương án' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/stage/3/options',
    );
    const must = screen.getByRole('region', { name: 'Bắt buộc dùng' });
    expect(within(must).getAllByRole('row')).toHaveLength(3);
    expect(within(must).getByText('2.40 trở lên')).toBeTruthy();
    expect(
      within(screen.getByRole('region', { name: 'Sẵn có' })).getByText('Node.js'),
    ).toBeTruthy();
    expect((screen.getByRole('radio', { name: 'Bắt buộc dùng' }) as HTMLInputElement).checked).toBe(
      true,
    );

    const add = screen.getByRole('region', { name: 'Thêm ràng buộc' });
    fireEvent.click(within(add).getByRole('button', { name: 'Thêm ràng buộc' }));
    expect(
      await within(add).findByText('1 đến 100 ký tự.', { selector: '.mantine-TextInput-error' }),
    ).toBeTruthy();
    fireEvent.click(within(add).getByRole('radio', { name: 'Không được dùng' }));
    fireEvent.change(within(add).getByLabelText(/Tên công nghệ/), { target: { value: ' GIT ' } });
    fireEvent.click(within(add).getByRole('button', { name: 'Thêm ràng buộc' }));
    const alert = await screen.findByRole('alert');
    expect(alert.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-S3-02');
    expect(within(alert).getByText('Ràng buộc mâu thuẫn')).toBeTruthy();
    expect(within(alert).getByTestId('conflict-name').textContent).toBe('«GIT»');
    expect(within(alert).getByText(/Sửa một trong hai dòng/)).toBeTruthy();
    expect(puts(server.calls)).toHaveLength(0);

    fireEvent.click(within(add).getByRole('radio', { name: 'Sẵn có' }));
    fireEvent.change(within(add).getByLabelText(/Tên công nghệ/), { target: { value: 'Redis' } });
    fireEvent.change(within(add).getByLabelText('Phiên bản'), { target: { value: ' 7 ' } });
    fireEvent.click(within(add).getByRole('button', { name: 'Thêm ràng buộc' }));
    await waitFor(() => expect(puts(server.calls)).toHaveLength(1));
    expect(puts(server.calls)[0]).toMatchObject({
      path: `${S3}/constraints`,
      body: { constraints: [...CONSTRAINTS, { kind: 'available', name: 'Redis', version: '7' }] },
    });
    expect(
      await within(screen.getByRole('region', { name: 'Sẵn có' })).findByText('Redis'),
    ).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect((within(add).getByLabelText(/Tên công nghệ/) as HTMLInputElement).value).toBe('');
  });

  it('xóa một dòng lưu danh sách còn lại; máy chủ báo ERR-S3-02 thì hiện tên', async () => {
    let reject = false;
    const { server } = openConstraints({
      [`GET ${S3}/constraints`]: { status: 200, body: CONSTRAINTS },
      [`PUT ${S3}/constraints`]: (body) =>
        reject
          ? {
              status: 422,
              body: { code: 'ERR-S3-02', message: 'mâu thuẫn', details: { name: 'Kubernetes' } },
            }
          : { status: 200, body },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Xóa git' }));
    await waitFor(() => expect(puts(server.calls)).toHaveLength(1));
    expect(puts(server.calls)[0]?.body).toEqual({
      constraints: CONSTRAINTS.filter((c) => c.name !== 'git'),
    });
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Xóa git' })).toBeNull());
    reject = true;
    fireEvent.click(screen.getByRole('button', { name: 'Xóa Node.js' }));
    const alert = await screen.findByRole('alert');
    expect(alert.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-S3-02');
    expect(within(alert).getByTestId('conflict-name').textContent).toBe('«Kubernetes»');
  });

  it('danh sách rỗng: thông báo rỗng, xác nhận không có ràng buộc lưu danh sách rỗng', async () => {
    const { server } = openConstraints({
      [`GET ${S3}/constraints`]: { status: 200, body: [] },
      [`PUT ${S3}/constraints`]: (body) => ({ status: 200, body }),
    });
    expect(main().getAttribute('data-state')).toBe('loading');
    expect(await screen.findByText('Chưa có ràng buộc kỹ thuật nào')).toBeTruthy();
    expect(main().getAttribute('data-state')).toBe('empty');
    expect(screen.getByRole('region', { name: 'Thêm ràng buộc' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận không có ràng buộc' }));
    await waitFor(() => expect(puts(server.calls)).toHaveLength(1));
    expect(puts(server.calls)[0]?.body).toEqual({ constraints: [] });
  });

  it('không tải được: ERR-PRJ-06 kèm nút Thử lại', async () => {
    let fail = true;
    const { server } = openConstraints({
      [`GET ${S3}/constraints`]: () =>
        fail ? { status: 500, body: { code: 'SYS-01' } } : { status: 200, body: CONSTRAINTS },
    });
    const alert = await screen.findByRole('alert', {}, { timeout: 3000 });
    expect(alert.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-PRJ-06');
    expect(main().getAttribute('data-state')).toBe('error');
    fail = false;
    fireEvent.click(within(alert).getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByRole('region', { name: 'Bắt buộc dùng' })).toBeTruthy();
    expect(server.calls.filter((c) => c.path === `${S3}/constraints`).length).toBeGreaterThan(1);
  });
});

describe('SCR-40 So sánh phương án kiến trúc', () => {
  it('bảng NFR × phương án, ô trống, ưu nhược điểm, cảnh báo công nghệ bị cấm', async () => {
    openOptions({ [`GET ${S3}/options`]: { status: 200, body: OPTIONS } });
    const table = await screen.findByRole('region', {
      name: 'Bảng so sánh theo NFR architecture-style',
    });
    expect(main().getAttribute('data-scr')).toBe('SCR-40');
    expect(screen.getByRole('link', { name: 'Xem ADR' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/stage/3/adrs',
    );
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual([
      'NFR',
      'A. Monolith cục bộ theo mô-đun',
      'B. Ứng dụng máy bàn',
      'C. Dịch vụ web nhiều người thuê',
    ]);
    // NFR của pha 2 (NFR-99 thuộc pha 5 không có dòng), kèm phát biểu từ bảng gán.
    await waitFor(() =>
      expect(
        [...table.querySelectorAll('tr[data-nfr]')].map((r) => r.getAttribute('data-nfr')),
      ).toEqual(['NFR-03', 'NFR-16', 'NFR-19']),
    );
    const nfr19 = table.querySelector('tr[data-nfr="NFR-19"]') as HTMLElement;
    expect(nfr19.textContent).toContain('Lõi tách khỏi giao diện');
    expect(
      [...nfr19.querySelectorAll('[data-level]')].map((c) => c.getAttribute('data-level')),
    ).toEqual(['meets', 'none', 'meets']);
    expect(within(nfr19).getByText('Chưa có')).toBeTruthy();
    const nfr03 = table.querySelector('tr[data-nfr="NFR-03"]') as HTMLElement;
    expect(within(nfr03).getByText('Không')).toBeTruthy();
    expect(within(nfr03).getByText('Cần máy chủ do dự án vận hành')).toBeTruthy();
    expect(
      within(card('[data-option="architecture-style.1"]')).getByText(/một người bảo trì/),
    ).toBeTruthy();
    await waitFor(() => expect(screen.getAllByTestId('forbidden')).toHaveLength(1));
    const warn = within(card('[data-option="architecture-style.3"]')).getByTestId('forbidden');
    expect(warn.textContent).toContain('Phương án chạm ràng buộc «Không được dùng»');
    expect(warn.textContent).toContain('Kubernetes');
  });

  it('chọn phương án: kiểm lý do và ô trống trước khi gửi, chọn xong mở ADR vừa tạo', async () => {
    const { server } = openOptions({
      [`GET ${S3}/options`]: { status: 200, body: OPTIONS },
      [`POST ${S3}/options/architecture-style.1/choose`]: { status: 201, body: { adr: 'ADR-007' } },
    });
    const form = await screen.findByRole('region', { name: 'Chọn phương án' });
    await waitFor(() => expect(document.querySelectorAll('tr[data-nfr]')).toHaveLength(3));
    fireEvent.click(within(form).getByRole('button', { name: 'Chọn và tạo ADR' }));
    expect(
      await within(form).findByText('Chọn phương án', {
        selector: '.mantine-InputWrapper-error, .mantine-RadioGroup-error',
      }),
    ).toBeTruthy();
    expect(within(form).getByText('10 đến 2.000 ký tự.')).toBeTruthy();
    fireEvent.click(within(form).getByRole('radio', { name: 'B. Ứng dụng máy bàn' }));
    fireEvent.change(within(form).getByLabelText(/Lý do chọn/), {
      target: { value: 'Chạy ngoại tuyến cho người dùng' },
    });
    fireEvent.click(within(form).getByRole('button', { name: 'Chọn và tạo ADR' }));
    const alert = await waitFor(() => errAlert('ERR-S3-04'));
    expect(within(alert).getByTestId('missing-nfrs').textContent).toBe('NFR-19');
    expect(within(alert).getByText(/Bổ sung mức đáp ứng và lý do/)).toBeTruthy();
    expect(posts(server.calls)).toHaveLength(0);

    fireEvent.click(within(form).getByRole('radio', { name: 'A. Monolith cục bộ theo mô-đun' }));
    fireEvent.change(within(form).getByLabelText(/Lý do chọn/), {
      target: { value: '  Đáp ứng mọi NFR với ít thành phần nhất  ' },
    });
    fireEvent.click(within(form).getByRole('button', { name: 'Chọn và tạo ADR' }));
    await waitFor(() => expect(location()).toBe('/p/SDLC-STUDIO/stage/3/adrs/ADR-007'));
    expect(posts(server.calls)[0]?.body).toEqual({
      reason: 'Đáp ứng mọi NFR với ít thành phần nhất',
    });
  });

  it('quyết định đã có lựa chọn: phương án đang chọn bị khóa, ghi chú chọn lại sẽ thay ADR hiện có', async () => {
    const chosen = OPTIONS.map((o, i) => ({ ...o, chosen: i === 0 }));
    const { server } = openOptions({
      [`GET ${S3}/options`]: { status: 200, body: chosen },
      [`POST ${S3}/options/architecture-style.3/choose`]: { status: 201, body: { adr: 'ADR-008' } },
    });
    const form = await screen.findByRole('region', { name: 'Chọn phương án' });
    expect(
      within(form).getByText(
        /Chọn phương án khác sẽ tạo ADR mới và chuyển ADR hiện có sang Bị thay thế/,
      ),
    ).toBeTruthy();
    const current = within(form).getByRole('radio', { name: 'A. Monolith cục bộ theo mô-đun' });
    expect((current as HTMLInputElement).disabled).toBe(true);
    fireEvent.click(within(form).getByRole('radio', { name: 'C. Dịch vụ web nhiều người thuê' }));
    fireEvent.change(within(form).getByLabelText(/Lý do chọn/), {
      target: { value: 'Đổi sang dịch vụ web theo NFR mới' },
    });
    fireEvent.click(within(form).getByRole('button', { name: 'Chọn và tạo ADR' }));
    await waitFor(() => expect(location()).toBe('/p/SDLC-STUDIO/stage/3/adrs/ADR-008'));
    expect(posts(server.calls)).toHaveLength(1);
  });

  it('máy chủ báo ERR-S3-04 khi giao diện chưa biết NFR của pha; một phương án thì ERR-S3-01', async () => {
    const { server } = openOptions({
      [`GET ${S3}/assignment`]: { status: 500, body: { code: 'SYS-01' } },
      [`GET ${S3}/options`]: {
        status: 200,
        body: [...OPTIONS, { ...nth(OPTIONS, 0), decisionKey: 'storage', name: 'Git' }],
      },
      [`POST ${S3}/options/architecture-style.2/choose`]: {
        status: 422,
        body: { code: 'ERR-S3-04', message: 'thiếu', details: { nfrs: 'NFR-19, NFR-20' } },
      },
    });
    const blocks = await screen.findAllByRole('region', { name: 'Chọn phương án' });
    expect(blocks).toHaveLength(2);
    expect(screen.getByRole('heading', { name: 'storage' })).toBeTruthy();
    const [style, storage] = blocks as [HTMLElement, HTMLElement];
    fireEvent.click(within(style).getByRole('radio', { name: 'B. Ứng dụng máy bàn' }));
    fireEvent.change(within(style).getByLabelText(/Lý do chọn/), {
      target: { value: 'Chạy ngoại tuyến cho người dùng' },
    });
    fireEvent.click(within(style).getByRole('button', { name: 'Chọn và tạo ADR' }));
    await waitFor(() =>
      expect(screen.getByTestId('missing-nfrs').textContent).toBe('NFR-19, NFR-20'),
    );
    expect(posts(server.calls)).toHaveLength(1);

    fireEvent.click(within(storage).getByRole('radio', { name: 'A. Git' }));
    fireEvent.change(within(storage).getByLabelText(/Lý do chọn/), {
      target: { value: 'Chỉ có một phương án lưu trữ' },
    });
    fireEvent.click(within(storage).getByRole('button', { name: 'Chọn và tạo ADR' }));
    await waitFor(() =>
      expect(document.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-S3-01'),
    );
    expect(screen.getByText('Cần ít nhất 2 phương án để chọn')).toBeTruthy();
    expect(posts(server.calls)).toHaveLength(1);
  });

  it('sửa mức đáp ứng: dòng có mức cần lý do, lưu thay toàn bộ mức của phương án', async () => {
    const { server } = openOptions({
      [`GET ${S3}/options`]: { status: 200, body: OPTIONS },
      [`PUT ${S3}/options/architecture-style.2/ratings`]: (body) => ({
        status: 200,
        body: { ...OPTIONS[1], ...(body as object) },
      }),
    });
    await waitFor(() => expect(document.querySelectorAll('tr[data-nfr]')).toHaveLength(3));
    fireEvent.click(screen.getByRole('button', { name: 'Sửa B. Ứng dụng máy bàn' }));
    const dialog = await screen.findByRole('dialog');
    expect((within(dialog).getByLabelText('Mức NFR-16') as HTMLSelectElement).value).toBe(
      'partial',
    );
    fireEvent.change(within(dialog).getByLabelText('Mức NFR-19'), { target: { value: 'partial' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Lưu' }));
    expect(await within(dialog).findByText('Bổ sung mức đáp ứng và lý do')).toBeTruthy();
    expect(puts(server.calls)).toHaveLength(0);
    fireEvent.change(within(dialog).getByLabelText('Lý do NFR-19'), {
      target: { value: ' Lõi dính vào vỏ ứng dụng ' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(puts(server.calls)).toHaveLength(1));
    expect(puts(server.calls)[0]?.body).toEqual({
      ratings: [...nth(OPTIONS, 1).ratings, rate('NFR-19', 'partial', 'Lõi dính vào vỏ ứng dụng')],
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const nfr19 = document.querySelector('tr[data-nfr="NFR-19"]') as HTMLElement;
    await waitFor(() => expect(within(nfr19).getByText('Lõi dính vào vỏ ứng dụng')).toBeTruthy());
  });

  it('chưa có phương án thì trạng thái rỗng; không tải được thì ERR-PRJ-06', async () => {
    openOptions({ [`GET ${S3}/options`]: { status: 200, body: [] } });
    expect(await screen.findByText('Chưa có phương án kiến trúc')).toBeTruthy();
    expect(main().getAttribute('data-state')).toBe('empty');
    expect(screen.getByRole('link', { name: 'Mở ràng buộc kỹ thuật' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/stage/3/constraints',
    );
    cleanup();
    openOptions({ [`GET ${S3}/options`]: { status: 503, body: { code: 'SYS-01' } } });
    const alert = await screen.findByRole('alert', {}, { timeout: 3000 });
    expect(alert.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-PRJ-06');
    expect(within(alert).getByRole('button', { name: 'Thử lại' })).toBeTruthy();
    expect(main().getAttribute('data-state')).toBe('error');
  });
});

describe('SCR-41 ADR', () => {
  it('thẻ theo trạng thái kèm số ADR, chi tiết ADR đầu thẻ, mở ADR khác', async () => {
    openAdrs(TSD_HANDLERS);
    const tabs = await screen.findAllByRole('tab');
    expect(main().getAttribute('data-scr')).toBe('SCR-41');
    expect(main().getAttribute('data-state')).toBe('default');
    expect(tabs.map((t) => t.textContent)).toEqual([
      'Đã chọn 2' /* DEF-P4-041 */,
      'Đề xuất 1',
      'Bị thay thế 1',
    ]);
    const list = screen.getByRole('region', { name: 'Bảng dữ liệu' });
    expect(
      [...list.querySelectorAll('tr[data-adr]')].map((r) => r.getAttribute('data-adr')),
    ).toEqual(['ADR-001', 'ADR-010']);
    expect(within(list).getByText('25/11/2026')).toBeTruthy();
    const detail = card('section[data-adr]');
    expect(detail.getAttribute('data-adr')).toBe('ADR-001');
    expect(within(detail).getByText('ADR-001: Monolith cục bộ theo mô-đun')).toBeTruthy();
    expect(within(detail).getByText('Một người bảo trì')).toBeTruthy();
    expect(within(detail).getByText('Ứng dụng máy bàn: lõi dính vào vỏ')).toBeTruthy();
    expect(within(detail).getByRole('link', { name: 'CMP-16' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/trace/codes/CMP-16',
    );
    expect(screen.getByRole('link', { name: 'Xem sơ đồ kiến trúc' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/stage/3/architecture',
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Đề xuất 1' }));
    await waitFor(() => expect(card('section[data-adr]').getAttribute('data-adr')).toBe('ADR-011'));
    // ADR Đề xuất không thay được.
    expect(
      within(card('section[data-adr]')).queryByRole('button', { name: 'Thay thế' }),
    ).toBeNull();
  });

  it('mở ADR bị thay thế qua đường dẫn: đúng thẻ, liên kết tới ADR thay nó', async () => {
    openAdrs(TSD_HANDLERS, '/p/SDLC-STUDIO/stage/3/adrs/ADR-004');
    const detail = await waitFor(() => {
      const el = card('section[data-adr]');
      expect(el.getAttribute('data-adr')).toBe('ADR-004');
      return el;
    });
    expect(screen.getByRole('tab', { name: 'Bị thay thế 1' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    expect(within(detail).getByText('Bị thay thế', { selector: '.badge' })).toBeTruthy();
    fireEvent.click(within(detail).getByRole('link', { name: 'ADR-010' }));
    await waitFor(() => expect(card('section[data-adr]').getAttribute('data-adr')).toBe('ADR-010'));
    expect(location()).toBe('/p/SDLC-STUDIO/stage/3/adrs/ADR-010');
    expect(
      screen.getByRole('tab', { name: 'Đã chọn 2' /* DEF-P4-041 */ }).getAttribute('aria-selected'),
    ).toBe('true');
  });

  it('DEF-P4-042: dòng ADR Bị thay thế ở danh sách liên kết tới ADR mới', async () => {
    openAdrs(TSD_HANDLERS, '/p/SDLC-STUDIO/stage/3/adrs/ADR-004');
    const link = await screen.findByTestId('adr-replaced-by');
    expect(link.textContent).toBe('ADR-010');
    expect(link.closest('tr')?.getAttribute('data-adr')).toBe('ADR-004');
  });

  it('thay một ADR Đã chọn: lý do 10 đến 2.000 ký tự, xong mở ADR mới', async () => {
    const { server } = openAdrs({
      ...TSD_HANDLERS,
      [`POST ${S3}/adrs/ADR-001/supersede`]: { status: 201, body: { adr: 'ADR-012' } },
    });
    const detail = await findCard('section[data-adr="ADR-001"]');
    fireEvent.click(within(detail).getByRole('button', { name: 'Thay thế' }));
    const form = await screen.findByTestId('supersede-form');
    fireEvent.change(within(form).getByLabelText(/Lý do/), { target: { value: 'ngắn' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Thay thế' }));
    expect(
      await within(form).findByText('10 đến 2.000 ký tự.', {
        selector: '.mantine-Textarea-error, .mantine-InputWrapper-error',
      }),
    ).toBeTruthy();
    expect(posts(server.calls)).toHaveLength(0);
    fireEvent.change(within(form).getByLabelText(/Lý do/), {
      target: { value: 'Cần phục vụ nhiều người cùng lúc' },
    });
    fireEvent.click(within(form).getByRole('button', { name: 'Thay thế' }));
    await waitFor(() => expect(location()).toBe('/p/SDLC-STUDIO/stage/3/adrs/ADR-012'));
    expect(posts(server.calls)[0]?.body).toEqual({ reason: 'Cần phục vụ nhiều người cùng lúc' });
  });

  it('không có quyền thay: hiện ERR-PRJ-05', async () => {
    openAdrs({
      ...TSD_HANDLERS,
      [`POST ${S3}/adrs/ADR-001/supersede`]: {
        status: 403,
        body: { code: 'ERR-PRJ-05', message: 'Không có quyền' },
      },
    });
    const detail = await findCard('section[data-adr="ADR-001"]');
    fireEvent.click(within(detail).getByRole('button', { name: 'Thay thế' }));
    const form = await screen.findByTestId('supersede-form');
    fireEvent.change(within(form).getByLabelText(/Lý do/), {
      target: { value: 'Cần phục vụ nhiều người cùng lúc' },
    });
    fireEvent.click(within(form).getByRole('button', { name: 'Thay thế' }));
    const alert = await within(form).findByRole('alert');
    expect(alert.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-PRJ-05');
  });

  it('chưa có ADR thì trạng thái rỗng; không tải được thì ERR-PRJ-06 và Thử lại', async () => {
    openAdrs({ [`GET ${API}/documents`]: { status: 200, body: [] } });
    expect(await screen.findByText('Chưa có ADR nào')).toBeTruthy();
    expect(main().getAttribute('data-state')).toBe('empty');
    expect(screen.getByRole('link', { name: 'Mở so sánh phương án' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/stage/3/options',
    );
    cleanup();
    let fail = true;
    openAdrs({
      ...TSD_HANDLERS,
      [`GET ${API}/documents/TSD`]: () =>
        fail ? { status: 500, body: { code: 'SYS-01' } } : { status: 200, body: TSD_VIEW },
    });
    const alert = await screen.findByRole('alert', {}, { timeout: 3000 });
    expect(alert.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-PRJ-06');
    expect(main().getAttribute('data-state')).toBe('error');
    fail = false;
    fireEvent.click(within(alert).getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findAllByRole('tab')).toHaveLength(3);
  });
});
