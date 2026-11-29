// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { useQuery } from '@tanstack/react-query';
import { afterEach, describe, expect, it } from 'vitest';

import { useApi } from '../api/endpoints.js';
import { renderScreen } from '../test/render.js';
import { DataState, dataStateOf, EmptyState } from './DataState.js';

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
