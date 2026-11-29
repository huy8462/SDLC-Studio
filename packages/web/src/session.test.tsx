// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router';

import { createApiClient } from './api/client.js';
import { createQueryClient, Providers } from './App.js';
import { createI18n } from './i18n.js';
import { createUnauthorizedSignal, SessionGate, takeTokenFromHash } from './session.js';
import { fakeServer, installDomShims, SESSION, type Handlers } from './test/render.js';

afterEach(() => {
  cleanup();
  history.replaceState(null, '', '/');
});

function mount(path: string, handlers: Handlers) {
  installDomShims();
  const server = fakeServer(handlers);
  const unauthorized = createUnauthorizedSignal();
  const api = createApiClient({ fetch: server.fetch, onUnauthorized: () => unauthorized.fire() });
  render(
    <Providers api={api} i18n={createI18n('vi')} queryClient={createQueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <SessionGate unauthorized={unauthorized}>
          <Routes>
            <Route path="/setup" element={<p>màn hình thiết lập</p>} />
            <Route path="/projects" element={<p>màn hình danh sách</p>} />
          </Routes>
        </SessionGate>
      </MemoryRouter>
    </Providers>,
  );
  return { server, unauthorized };
}

const NOT_SET_UP = { status: 200, body: { uiLanguage: 'vi', setupDone: false, version: '0.0.0' } };

describe('cổng phiên', () => {
  it('chưa thiết lập lần đầu: mọi đường dẫn chuyển sang /setup', async () => {
    mount('/projects', { 'GET /session': NOT_SET_UP });
    await screen.findByText('màn hình thiết lập');
  });

  it('đã thiết lập mà mở lại /setup thì chuyển sang danh sách dự án', async () => {
    mount('/setup', { 'GET /session': SESSION });
    await screen.findByText('màn hình danh sách');
  });

  it('chưa có phiên (401): hướng dẫn mở địa chỉ mà sdlc serve in ra', async () => {
    mount('/projects', { 'GET /session': { status: 401, body: { code: 'SYS-04', message: 'x' } } });
    await screen.findByText(/lệnh sdlc serve in ra/);
  });

  it('một lời gọi khác trả 401 giữa phiên cũng về màn hình đó', async () => {
    const { unauthorized } = mount('/projects', { 'GET /session': SESSION });
    await screen.findByText('màn hình danh sách');
    act(() => unauthorized.fire());
    await screen.findByText(/lệnh sdlc serve in ra/);
  });

  it('đổi mã khởi động ở sau dấu # trước khi đọc phiên, rồi xóa mã khỏi thanh địa chỉ', async () => {
    history.replaceState(null, '', '/#token=abc');
    const { server } = mount('/projects', {
      'POST /session/exchange': { status: 204 },
      'GET /session': SESSION,
    });
    await screen.findByText('màn hình danh sách');
    expect(server.calls.map((c) => `${c.method} ${c.path}`).slice(0, 2)).toEqual([
      'POST /session/exchange',
      'GET /session',
    ]);
    expect(server.calls[0]?.body).toEqual({ token: 'abc' });
    expect(location.hash).toBe('');
  });

  it('mã khởi động sai: báo chạy lại sdlc serve', async () => {
    history.replaceState(null, '', '/#token=sai');
    mount('/projects', {
      'POST /session/exchange': { status: 403, body: { code: 'ERR-PRJ-05', message: 'x' } },
      'GET /session': { status: 401, body: { code: 'SYS-04', message: 'x' } },
    });
    await waitFor(() => expect(screen.getByText(/Hãy chạy lại sdlc serve/)).toBeTruthy());
  });

  it('không có mã thì không đổi gì', () => {
    expect(takeTokenFromHash()).toBeUndefined();
  });
});
