// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { renderScreen, SESSION, type Handlers } from '../test/render.js';
import { documentChoices, Export, exportedAt, exportPlan } from './Export.js';

afterEach(cleanup);

const doc = (docId: string, language: 'vi' | 'en', stage = 2) => ({
  docId,
  type: 'SRS',
  stage,
  language,
  ...(language === 'en' ? { translationOf: docId } : {}),
  version: '0.3',
  title: language === 'vi' ? `Đặc tả ${docId}` : `Spec ${docId}`,
  status: 'draft',
  contentCommit: 'abcdef1234567',
});
const DOCS = [
  doc('SRS-00', 'vi'),
  doc('SRS-00', 'en'),
  doc('SRS-04', 'vi'),
  doc('BRD-00', 'vi', 1),
];

const FILE = {
  id: '20261130T013100Z-a1b2c3',
  docId: 'SRS-00',
  version: '0.3',
  language: 'vi',
  format: 'docx',
  commit: '2bc4482'.padEnd(40, '0'),
  draft: true,
  fileName: 'SRS-00-0.3.vi-draft.docx',
};
const MATRIX = {
  id: '20261129T020000Z-ffffff',
  language: 'vi',
  format: 'xlsx',
  commit: 'fbaf7bc'.padEnd(40, '0'),
  draft: false,
  fileName: 'SDLC-STUDIO-TRACE-fbaf7bc00000.vi.xlsx',
};

const P = '/projects/SDLC-STUDIO';

function open(handlers: Handlers = {}, search = '') {
  return renderScreen(<Export />, {
    path: `/p/SDLC-STUDIO/export${search}`,
    route: '/p/:projectId/export',
    handlers: {
      'GET /session': SESSION,
      [`GET ${P}`]: { status: 200, body: { code: 'SDLC-STUDIO', sourceLanguage: 'vi' } },
      [`GET ${P}/documents`]: { status: 200, body: DOCS },
      [`GET ${P}/exports`]: { status: 200, body: [FILE, MATRIX] },
      ...handlers,
    } as Handlers,
  });
}

const state = () => document.querySelector('main')?.getAttribute('data-state');

describe('SCR-09 Xuất bản: hàm thuần', () => {
  it('thời điểm từ mã bản xuất; tài liệu khác nhau theo mã, nhãn từ bản gốc', () => {
    expect(exportedAt(FILE.id)?.toISOString()).toBe('2026-11-30T01:31:00.000Z');
    expect(exportedAt('x')).toBeUndefined();
    const choices = documentChoices([doc('SRS-00', 'en'), ...DOCS] as never);
    expect(choices.map((d) => `${d.docId}/${d.language}`)).toEqual([
      'BRD-00/vi',
      'SRS-00/vi',
      'SRS-04/vi',
    ]);
  });

  it('mỗi cặp tài liệu, ngôn ngữ một yêu cầu; XLSX là bảng đặc tả; thiếu bản ngôn ngữ thì bỏ', () => {
    const plan = exportPlan(DOCS as never, ['SRS-00', 'SRS-04'], ['vi', 'en'], 'xlsx');
    expect(plan.requests).toEqual([
      { kind: 'spec_table', docId: 'SRS-00', format: 'xlsx', language: 'vi' },
      { kind: 'spec_table', docId: 'SRS-00', format: 'xlsx', language: 'en' },
      { kind: 'spec_table', docId: 'SRS-04', format: 'xlsx', language: 'vi' },
    ]);
    expect(plan.skipped).toEqual(['SRS-04 (EN)']);
    expect(exportPlan(DOCS as never, ['SRS-04'], ['vi'], 'docx').requests[0]?.kind).toBe(
      'document',
    );
  });
});

describe('SCR-09 Xuất bản: bốn trạng thái và thao tác', () => {
  it('mặc định: chọn sẵn tài liệu mở từ SCR-07, ngôn ngữ gốc, DOCX; bảng tệp đã xuất có nút tải', async () => {
    open({}, '?doc=SRS-04');
    await waitFor(() => expect(state()).toBe('default'));
    expect(screen.getByRole('heading', { name: 'Xuất bản', level: 1 })).toBeTruthy();
    expect(screen.getAllByText('SRS-04 0.3 · Đặc tả SRS-04').length).toBeGreaterThan(0);
    expect((screen.getByLabelText('Tiếng Việt') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('Tiếng Anh') as HTMLInputElement).checked).toBe(false);
    expect((screen.getByLabelText('DOCX') as HTMLInputElement).checked).toBe(true);
    const table = await screen.findByRole('region', { name: 'Tệp đã xuất' });
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(3);
    expect(within(rows[1] as HTMLElement).getByText('SRS-00 0.3')).toBeTruthy();
    expect(within(rows[1] as HTMLElement).getByText('Bản nháp')).toBeTruthy();
    expect(within(rows[1] as HTMLElement).getByText('2bc4482')).toBeTruthy();
    expect(within(rows[2] as HTMLElement).getByText('Ma trận truy vết')).toBeTruthy();
    const link = screen.getByRole('link', { name: `Tải tệp ${FILE.fileName}` });
    expect(link.getAttribute('href')).toBe(`/api/v1${P}/exports/${FILE.id}/file`);
    expect(link.getAttribute('download')).toBe(FILE.fileName);
  });

  it('xuất các cặp đã chọn, bỏ cặp chưa có bản ngôn ngữ, báo số tệp; danh sách tải lại', async () => {
    const bodies: unknown[] = [];
    const { server } = open(
      {
        [`POST ${P}/exports`]: (body: unknown) => {
          bodies.push(body);
          return { status: 201, body: FILE };
        },
      },
      '?stage=2',
    );
    await waitFor(() => expect(state()).toBe('default'));
    fireEvent.click(screen.getByLabelText('Tiếng Anh'));
    fireEvent.click(screen.getByLabelText('HTML'));
    fireEvent.click(screen.getByRole('button', { name: 'Xuất bản' }));
    await screen.findByText(/Đã xuất 3 tệp\./);
    expect(screen.getByText(/Bỏ qua vì chưa có bản ngôn ngữ này: SRS-04 \(EN\)\./)).toBeTruthy();
    expect(bodies).toEqual([
      { kind: 'document', docId: 'SRS-00', format: 'html', language: 'vi' },
      { kind: 'document', docId: 'SRS-00', format: 'html', language: 'en' },
      { kind: 'document', docId: 'SRS-04', format: 'html', language: 'vi' },
    ]);
    await waitFor(() =>
      expect(
        server.calls.filter((c) => c.path === `${P}/exports` && c.method === 'GET').length,
      ).toBeGreaterThan(1),
    );
  });

  it('lỗi xuất hiện mã ERR-PUB-01 và cách xử lý; DEF-P4-023: chưa chọn tài liệu thì báo tại trường, không gọi máy chủ', async () => {
    const r = open({
      [`POST ${P}/exports`]: {
        status: 422,
        body: { code: 'ERR-PUB-01', message: 'Chưa có template cho định dạng này' },
      },
    });
    await waitFor(() => expect(state()).toBe('default'));
    const submit = screen.getByRole('button', { name: 'Xuất bản' }) as HTMLButtonElement;
    expect(submit.disabled).toBe(false);
    fireEvent.click(submit);
    expect(await screen.findByText('Chọn ít nhất một tài liệu')).toBeTruthy();
    expect(r.server.calls.some((c) => c.method === 'POST')).toBe(false);
    const search = screen.getByRole('textbox', { name: /Tài liệu/ });
    fireEvent.focus(search);
    fireEvent.change(search, { target: { value: 'BRD' } });
    fireEvent.click(
      await screen.findByRole('option', { name: 'BRD-00 0.3 · Đặc tả BRD-00', hidden: true }),
    );
    fireEvent.click(submit);
    const alert = await screen.findByRole('alert');
    expect(alert.querySelector('[data-err="ERR-PUB-01"]')?.textContent).toBe(
      'Chưa có template cho định dạng này',
    );
    expect(alert.textContent).toContain('Chọn định dạng khác hoặc bổ sung template');
  });

  it('DEF-P4-030: ô Commit gửi mã commit kèm yêu cầu; mã sai báo tại trường, không gọi máy chủ', async () => {
    const bodies: unknown[] = [];
    open(
      {
        [`POST ${P}/exports`]: (body: unknown) => {
          bodies.push(body);
          return { status: 201, body: FILE };
        },
      },
      '?doc=SRS-00',
    );
    await waitFor(() => expect(state()).toBe('default'));
    const field = screen.getByLabelText('Commit');
    fireEvent.change(field, { target: { value: 'xyz' } });
    expect(screen.getByText('Mã commit gồm 7 đến 40 ký tự 0-9, a-f')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Xuất bản' }));
    expect(bodies).toEqual([]);
    fireEvent.change(field, { target: { value: ' 2BC4482 ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Xuất bản' }));
    await screen.findByText(/Đã xuất 1 tệp\./);
    expect(bodies).toEqual([
      { kind: 'document', docId: 'SRS-00', format: 'docx', language: 'vi', commit: '2bc4482' },
    ]);
  });

  it('rỗng, đang tải, lỗi tải', async () => {
    open({ [`GET ${P}/documents`]: { status: 200, body: [] } });
    await waitFor(() => expect(state()).toBe('empty'));
    expect(screen.getByText('Chưa có tài liệu nào để xuất bản')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Về không gian giai đoạn' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/stage/1',
    );
    cleanup();
    open({ [`GET ${P}/documents`]: () => new Promise<Response>(() => undefined) });
    expect(state()).toBe('loading');
    cleanup();
    open({ [`GET ${P}/documents`]: { status: 500 } });
    await waitFor(() => expect(state()).toBe('error'));
    expect(document.querySelector('[data-err="ERR-PRJ-06"]')).toBeTruthy();
  });

  it('chưa có tệp nào được xuất', async () => {
    open({ [`GET ${P}/exports`]: { status: 200, body: [] } });
    await screen.findByText('Chưa có tệp nào được xuất');
  });
});
