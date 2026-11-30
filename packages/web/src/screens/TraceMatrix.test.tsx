// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { renderScreen, SESSION, type Handlers } from '../test/render.js';
import { readFilter, TraceMatrix } from './TraceMatrix.js';

afterEach(cleanup);

const MATRIX = {
  rows: [
    {
      code: 'BO-01',
      docId: 'BRD',
      sectionId: '3',
      cells: [['BRQ-COR-01'], ['FR-PRJ-01', 'FR-PRJ-02']],
    },
    { code: 'BO-02', docId: 'BRD', sectionId: '3', cells: [['BRQ-COR-02'], []] },
  ],
  coverage: [
    { upper: 'BO', lower: 'BRQ', total: 2, covered: 2, percent: '100.0' },
    { upper: 'BRQ', lower: 'FR, NFR', total: 2, covered: 1, percent: '50.0' },
  ],
};

function open(search = '', body: unknown = MATRIX, status = 200, extra: Handlers = {}) {
  return renderScreen(<TraceMatrix />, {
    path: `/p/SDLC-STUDIO/trace/matrix${search}`,
    route: '/p/:projectId/trace/matrix',
    handlers: {
      'GET /session': SESSION,
      'GET /projects/SDLC-STUDIO/trace/matrix': { status, body },
      ...extra,
    },
  });
}

const state = () => document.querySelector('main')?.getAttribute('data-state');

describe('SCR-13 Ma trận truy vết (FR-TRC-06)', () => {
  it('bộ lọc mặc định BO tới FR, NFR; giá trị sai về mặc định', () => {
    expect(readFilter(new URLSearchParams())).toEqual({
      start: 0,
      end: 2,
      phase: '',
      status: 'all',
      q: '',
    });
    const f = readFilter(new URLSearchParams('start=FR%2BNFR&end=BO&phase=9&status=x'));
    expect([f.start, f.end, f.phase, f.status]).toEqual([2, 3, '', 'all']);
  });

  it('bảng theo tầng, ô thiếu tô đỏ, tỷ lệ phủ; gọi đúng tầng và pha', async () => {
    const r = open('?phase=0');
    await waitFor(() => expect(state()).toBe('default'));
    const call = r.server.calls.find((c) => c.path.endsWith('/trace/matrix'));
    expect(call).toBeTruthy();
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'BO',
      'BRQ',
      'FR, NFR',
    ]);
    expect(screen.getByText('Thiếu')).toBeTruthy();
    expect(document.querySelector('tr[data-row="BO-02"]')?.className).toContain('flag');
    expect(screen.getByTestId('stat-coverage').textContent).toContain('75 %');
    expect(screen.getByTestId('stat-gaps').textContent).toContain('1');
    expect(screen.getByTestId('stat-pairs').textContent).toContain('BRQ → FR, NFR: 50 %');
    expect(screen.getByRole('link', { name: 'FR-PRJ-02' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/trace/codes/FR-PRJ-02',
    );
  });

  it('lọc thiếu liên kết và tìm mã ở trình duyệt', async () => {
    open();
    await waitFor(() => expect(state()).toBe('default'));
    fireEvent.change(screen.getByLabelText('Tình trạng'), { target: { value: 'gaps' } });
    await waitFor(() => expect(document.querySelectorAll('tbody tr')).toHaveLength(1));
    expect(screen.getByText('Hiện 1 trên 2 mã BO')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Tình trạng'), { target: { value: 'all' } });
    fireEvent.change(screen.getByLabelText('Tìm mã'), { target: { value: 'fr-prj-02' } });
    await waitFor(() => expect(document.querySelectorAll('tbody tr')).toHaveLength(1));
    expect(document.querySelector('tbody tr')?.getAttribute('data-row')).toBe('BO-01');
  });

  it('chưa có mã: trạng thái rỗng; lỗi: ERR-PRJ-06', async () => {
    open('', { rows: [], coverage: [] });
    await waitFor(() => expect(state()).toBe('empty'));
    expect(screen.getByText('Chưa có mã nào để truy vết')).toBeTruthy();
    cleanup();
    open('', {}, 500);
    await waitFor(() => expect(state()).toBe('error'));
  });

  it('Xuất XLSX, Xuất HTML (FR-TRC-08): gọi createExport, hiện liên kết tải; lỗi hiện mã ERR', async () => {
    const bodies: unknown[] = [];
    open('', MATRIX, 200, {
      'POST /projects/SDLC-STUDIO/exports': (body: unknown) => {
        bodies.push(body);
        return bodies.length === 1
          ? {
              status: 201,
              body: {
                id: '20261130T013100Z-a1b2c3',
                language: 'vi',
                format: 'xlsx',
                commit: 'f'.repeat(40),
                draft: false,
                fileName: 'SDLC-STUDIO-TRACE-ffffffffffff.vi.xlsx',
              },
            }
          : { status: 422, body: { code: 'ERR-PUB-02', message: 'Xuất bản không thành công' } };
      },
    });
    await waitFor(() => expect(state()).toBe('default'));
    fireEvent.click(screen.getByRole('button', { name: 'Xuất XLSX' }));
    const link = await screen.findByRole('link', {
      name: 'SDLC-STUDIO-TRACE-ffffffffffff.vi.xlsx',
    });
    expect(link.getAttribute('href')).toBe(
      '/api/v1/projects/SDLC-STUDIO/exports/20261130T013100Z-a1b2c3/file',
    );
    expect(bodies[0]).toEqual({ kind: 'trace_matrix', format: 'xlsx', language: 'vi' });
    fireEvent.click(screen.getByRole('button', { name: 'Xuất HTML' }));
    await waitFor(() =>
      expect(document.querySelector('[data-err="ERR-PUB-02"]')?.textContent).toBe(
        'Xuất bản không thành công',
      ),
    );
    expect(bodies[1]).toEqual({ kind: 'trace_matrix', format: 'html', language: 'vi' });
  });
});
