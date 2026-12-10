// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderScreen, SESSION } from '../test/render.js';
import { DocumentView } from './DocumentView.js';

vi.mock('../lib/mermaid-client.js', () => ({
  renderMermaid: vi.fn(async () => ({ svg: '<svg></svg>', css: '' })),
}));

afterEach(cleanup);

const SOURCE = [
  '---',
  'sdlc: 1',
  'id: SRS-01',
  '---',
  '# SRS-01. Đặc tả mẫu',
  '',
  '## 1. Yêu cầu chức năng',
  '',
  '| Mã | Yêu cầu | Nguồn |',
  '|---|---|---|',
  '| FR-PRJ-01 | Tạo dự án | BRQ-COR-01 |',
  '',
  '## 2. Quy tắc',
  '',
  'Nội dung quy tắc.',
  '',
].join('\n');
const H = (n: number) => String(n).repeat(64).slice(0, 64);
const VIEW = {
  document: {
    docId: 'SRS-01',
    type: 'SRS',
    stage: 2,
    language: 'vi',
    version: '0.1',
    title: 'Đặc tả mẫu',
    status: 'draft',
    contentCommit: 'a'.repeat(40),
  },
  sections: [
    {
      id: 'srs-01.-dac-ta-mau',
      title: 'SRS-01. Đặc tả mẫu',
      level: 1,
      lineStart: 5,
      lineEnd: 15,
      hash: H(1),
    },
    { id: '1', title: '1. Yêu cầu chức năng', level: 2, lineStart: 7, lineEnd: 12, hash: H(2) },
    { id: '2', title: '2. Quy tắc', level: 2, lineStart: 13, lineEnd: 15, hash: H(3) },
  ],
  blob: H(4),
  violationCounts: { bad_format: 0, duplicate: 0, dangling: 1, orphan: 0, rule: 0 },
  openItems: [],
  source: SOURCE,
};
const REPORT = {
  commit: 'a'.repeat(40),
  violations: [
    {
      kind: 'dangling',
      code: 'FR-PRJ-99',
      docId: 'SRS-01',
      sectionId: '2',
      line: 15,
      message: 'x',
    },
  ],
  coverage: [],
};
const BASE = '/projects/SDLC-STUDIO';

function open(handlers: Record<string, unknown> = {}) {
  return renderScreen(<DocumentView />, {
    path: '/p/SDLC-STUDIO/doc/SRS-01',
    route: '/p/:projectId/doc/:docId',
    handlers: {
      'GET /session': SESSION,
      [`GET ${BASE}/documents/SRS-01`]: { status: 200, body: VIEW },
      [`GET ${BASE}/documents`]: { status: 200, body: [VIEW.document] },
      [`GET ${BASE}/trace/report`]: { status: 200, body: REPORT },
      ...(handlers as object),
    },
  });
}

async function ready() {
  await waitFor(() =>
    expect(document.querySelector('main')?.getAttribute('data-state')).toBe('default'),
  );
}

describe('SCR-07 xem tài liệu (TSK-023)', () => {
  it('mục lục, nội dung theo mục, bấm mục lục đặt mỏ neo', async () => {
    open();
    await ready();
    expect(document.querySelector('main')?.getAttribute('data-scr')).toBe('SCR-07');
    expect(screen.getByRole('heading', { level: 1, name: 'Đặc tả mẫu' })).toBeTruthy();
    const toc = screen.getByRole('navigation', { name: 'Mục lục' });
    expect(toc.querySelectorAll('a')).toHaveLength(3);
    expect(document.getElementById('s-2')).not.toBeNull();
    expect(screen.getByText('FR-PRJ-01')).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: '2. Quy tắc' }));
    await waitFor(() =>
      expect(toc.querySelector('[aria-current="true"]')?.textContent).toContain('2. Quy tắc'),
    );
    // Số vi phạm của mục trong mục lục và ở đầu màn hình.
    expect(screen.getByTestId('trace-badge').textContent).toContain('1 vi phạm truy vết');
  });

  it('DEF-P4-024: dòng phụ hiện nhãn trạng thái tài liệu cạnh phiên bản', async () => {
    open();
    await ready();
    expect(screen.getByTestId('doc-status').textContent).toBe('Nháp');
  });
});

describe('SCR-07 sửa mục (TSK-024)', () => {
  it('nhận 409 thì ô văn bản giữ nguyên nội dung và hiện thông báo ERR-DOC-02', async () => {
    const r = open({
      [`PUT ${BASE}/documents/SRS-01/sections/2`]: {
        status: 409,
        body: { code: 'ERR-DOC-02', message: 'Tài liệu đã thay đổi từ lúc bạn mở', details: {} },
      },
    });
    await ready();
    fireEvent.click(screen.getByRole('button', { name: 'Sửa mục 2. Quy tắc' }));
    const area = screen.getByLabelText('Nội dung mục') as HTMLTextAreaElement;
    expect(area.value).toBe('## 2. Quy tắc\n\nNội dung quy tắc.');
    fireEvent.change(area, { target: { value: '## 2. Quy tắc\n\nĐang gõ dở.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(document.querySelector('[data-err="ERR-DOC-02"]')).not.toBeNull());
    expect((screen.getByLabelText('Nội dung mục') as HTMLTextAreaElement).value).toBe(
      '## 2. Quy tắc\n\nĐang gõ dở.',
    );
    const put = r.server.calls.find((c) => c.method === 'PUT');
    expect(put?.body).toEqual({
      content: '## 2. Quy tắc\n\nĐang gõ dở.',
      baseHash: H(3),
      language: 'vi',
    });
  });

  it('lưu được thì hiện mã commit mới; cấp mã chèn vào ô văn bản', async () => {
    open({
      [`PUT ${BASE}/documents/SRS-01/sections/2`]: {
        status: 200,
        body: { commit: 'b'.repeat(40), violations: [] },
      },
      [`POST ${BASE}/documents/SRS-01/codes`]: { status: 201, body: { code: 'BR-PRJ-07' } },
    });
    await ready();
    fireEvent.click(screen.getByRole('button', { name: 'Sửa mục 2. Quy tắc' }));
    fireEvent.change(screen.getByLabelText('Tiền tố mã'), { target: { value: 'BR-PRJ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cấp mã' }));
    await waitFor(() =>
      expect((screen.getByLabelText('Nội dung mục') as HTMLTextAreaElement).value).toContain(
        'BR-PRJ-07',
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(screen.getByTestId('saved').textContent).toContain('bbbbbbb'));
  });

  it('bỏ mục có mã: DEF-P4-023: chưa đủ lý do thì báo ERR-DOC-04 tại trường, không gọi máy chủ', async () => {
    const r = open({
      [`POST ${BASE}/documents/SRS-01/items/FR-PRJ-01/retire`]: {
        status: 201,
        body: { commit: 'c'.repeat(40) },
      },
    });
    await ready();
    fireEvent.click(
      screen.getByRole('button', { name: 'Bỏ mục có mã trong 1. Yêu cầu chức năng' }),
    );
    const confirm = await screen.findByRole('button', { name: 'Bỏ mục' });
    fireEvent.click(confirm);
    expect(await screen.findByText('Cần nhập lý do không áp dụng (ERR-DOC-04)')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Lý do không áp dụng/), { target: { value: 'abc' } });
    fireEvent.click(confirm);
    expect(r.server.calls.some((c) => c.path.endsWith('/retire'))).toBe(false);
    fireEvent.change(screen.getByLabelText(/Lý do không áp dụng/), {
      target: { value: 'Gộp vào FR-PRJ-02' },
    });
    fireEvent.click(confirm);
    await waitFor(() =>
      expect(r.server.calls.find((c) => c.path.endsWith('/retire'))?.body).toEqual({
        reason: 'Gộp vào FR-PRJ-02',
      }),
    );
  });

  it('tài liệu đã ký không có CR (ERR-DOC-03): hỏi xác nhận, "Vẫn lưu" gửi confirmUnsigned (TSK-072)', async () => {
    const r = open({
      [`PUT ${BASE}/documents/SRS-01/sections/2`]: (body: unknown) =>
        (body as { confirmUnsigned?: boolean }).confirmUnsigned === true
          ? { status: 200, body: { commit: 'd'.repeat(40), violations: [] } }
          : {
              status: 422,
              body: {
                code: 'ERR-DOC-03',
                message: 'x',
                details: { docId: 'SRS-01', confirmable: true },
              },
            },
    });
    await ready();
    fireEvent.click(screen.getByRole('button', { name: 'Sửa mục 2. Quy tắc' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    const box = await screen.findByTestId('unsigned-confirm');
    // DEF-P4-026: câu cảnh báo là câu ERR-DOC-03 của danh mục.
    expect(box.textContent).toContain('Tài liệu đã ký; cần có yêu cầu thay đổi được duyệt');
    expect(screen.getByRole('link', { name: 'Tạo CR' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/cr/new',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Vẫn lưu' }));
    await waitFor(() => expect(screen.getByTestId('saved').textContent).toContain('ddddddd'));
    const puts = r.server.calls.filter((c) => c.method === 'PUT');
    expect(puts).toHaveLength(2);
    expect(puts[0]?.body).not.toHaveProperty('confirmUnsigned');
    expect(puts[1]?.body).toMatchObject({ confirmUnsigned: true });
  });
});
