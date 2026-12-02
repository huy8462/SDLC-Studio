// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { useQuery } from '@tanstack/react-query';
import { afterEach, describe, expect, it } from 'vitest';

import { useApi } from '../api/endpoints.js';
import { renderScreen } from '../test/render.js';
import { ApiError } from '../api/client.js';
import { DataState, dataStateOf, EmptyState, ErrorAlert } from './DataState.js';

afterEach(cleanup);

function Probe() {
  const api = useApi();
  const q = useQuery({ queryKey: ['p'], queryFn: () => api.call('listProjects', '/projects') });
  return (
    <main data-state={dataStateOf(q, (d) => d.length === 0)}>
      <DataState query={q} isEmpty={(d) => d.length === 0} empty={<EmptyState title="rỗng" />}>
        {(d) => <p>{d.length} dòng</p>}
      </DataState>
    </main>
  );
}

const state = () => document.querySelector('main')?.getAttribute('data-state');

describe('bốn trạng thái dữ liệu', () => {
  it('đang tải rồi có dữ liệu', async () => {
    renderScreen(<Probe />, {
      path: '/',
      handlers: {
        'GET /projects': {
          status: 200,
          body: [{ code: 'A', name: 'a', activeStage: 1, gateStatus: 'drafting' }],
        },
      },
    });
    expect(state()).toBe('loading');
    expect(screen.getByRole('status').textContent).toBe('Đang tải dữ liệu');
    await waitFor(() => expect(state()).toBe('default'));
    expect(screen.getByText('1 dòng')).toBeTruthy();
  });

  it('rỗng', async () => {
    renderScreen(<Probe />, {
      path: '/',
      handlers: { 'GET /projects': { status: 200, body: [] } },
    });
    await waitFor(() => expect(state()).toBe('empty'));
    expect(screen.getByText('rỗng')).toBeTruthy();
  });

  it('lỗi hiện ERR-PRJ-06 kèm nút Thử lại, bấm thì tải lại', async () => {
    let n = 0;
    renderScreen(<Probe />, {
      path: '/',
      handlers: {
        'GET /projects': () =>
          Promise.resolve(
            n++ === 0
              ? new Response('{"code":"SYS-06","message":"x"}', { status: 503 })
              : new Response('[]', { status: 200 }),
          ),
      },
    });
    await waitFor(() => expect(state()).toBe('error'));
    expect(screen.getByRole('alert').textContent).toContain('Không tải được dữ liệu');
    expect(document.querySelector('[data-err="ERR-PRJ-06"]')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(state()).toBe('empty'));
  });
});

describe('dữ liệu kèm của lỗi', () => {
  it('DEF-P4-002: ErrorAlert hiện details có nhãn (mã DEF, số câu), ẩn khóa kỹ thuật', () => {
    const e = new ApiError('ERR-S6-02', 409, 'ERR-S6-02', {
      defects: 'DEF-001, DEF-004',
      confirmable: true,
      runId: 'r-1',
    });
    renderScreen(<ErrorAlert error={e} />, { path: '/' });
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Còn lỗi mức Nghiêm trọng hoặc Cao chưa đóng');
    expect(screen.getByTestId('err-details').textContent).toBe('Lỗi: DEF-001, DEF-004');
    expect(alert.textContent).not.toContain('r-1');
    cleanup();
    renderScreen(<ErrorAlert error={new ApiError('ERR-S1-02', 422, 'ERR-S1-02', { n: 3 })} />, {
      path: '/',
      lang: 'en',
    });
    expect(screen.getByTestId('err-details').textContent).toBe('Unanswered questions: 3');
  });

  it('DEF-P4-002: ERR-S1-04 kèm cỡ tối đa (MB), định dạng cho phép và nguyên nhân đã dịch', () => {
    const e = new ApiError('ERR-S1-04', 422, 'ERR-S1-04', {
      maxBytes: 20 * 1024 * 1024,
      extensions: 'pdf, docx',
      reason: 'size',
    });
    renderScreen(<ErrorAlert error={e} />, { path: '/' });
    expect(screen.getByTestId('err-details').textContent).toBe(
      'Cỡ tối đa: 20 MB; Định dạng cho phép: pdf, docx; Nguyên nhân: tệp quá cỡ',
    );
  });

  it('DEF-P4-002: ERR-GAT-06 kèm cổng và mã CR; hideDetails thì không hiện', () => {
    const e = new ApiError('ERR-GAT-06', 409, 'ERR-GAT-06', { gate: 2, crs: 'CR-001' });
    renderScreen(<ErrorAlert error={e} />, { path: '/' });
    expect(screen.getByTestId('err-details').textContent).toBe('Cổng: 2; Yêu cầu thay đổi: CR-001');
    cleanup();
    renderScreen(<ErrorAlert error={e} hideDetails />, { path: '/' });
    expect(screen.queryByTestId('err-details')).toBeNull();
  });
});
