// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { renderScreen } from '../test/render.js';
import { Setup, validateSetup } from './Setup.js';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const DOCTOR = {
  status: 200,
  body: {
    checks: [
      { name: 'node', found: '24.21.0', required: '24.0', mandatory: true, ok: true },
      { name: 'chromium', mandatory: false, ok: false, detail: 'Chưa cài' },
    ],
  },
};

describe('SCR-01 Thiết lập lần đầu', () => {
  it('kiểm tên hiển thị 1 đến 100 ký tự và thư điện tử tùy chọn', () => {
    expect(validateSetup({ displayName: '', email: '' })).toEqual({
      displayName: 'setup.displayNameError',
    });
    expect(validateSetup({ displayName: 'x'.repeat(101), email: '' }).displayName).toBeDefined();
    expect(validateSetup({ displayName: 'Minh An', email: '' })).toEqual({});
    expect(validateSetup({ displayName: 'Minh An', email: 'khong-hop-le' }).email).toBe(
      'setup.emailError',
    );
    expect(validateSetup({ displayName: 'Minh An', email: 'an@vi.du' })).toEqual({});
  });

  it('hiện bảng kiểm công cụ và gửi completeSetup rồi chuyển sang danh sách dự án', async () => {
    const { server } = renderScreen(<Setup />, {
      path: '/setup',
      handlers: {
        'GET /doctor': DOCTOR,
        'POST /setup': (body) => ({ status: 201, body: { id: 'minh-an', ...(body as object) } }),
      },
      extraRoutes: { '/projects': <p>danh sách</p> },
    });
    await screen.findByText('Node.js');
    expect(screen.getAllByText('Không đạt')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu' }));
    expect(screen.getByText('Nhập từ 1 đến 100 ký tự.')).toBeTruthy();
    expect(server.calls.some((c) => c.method === 'POST')).toBe(false);

    fireEvent.change(screen.getByLabelText(/Tên hiển thị/), { target: { value: '  Minh An ' } });
    fireEvent.click(screen.getByLabelText('English'));
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/projects'));
    expect(server.calls.find((c) => c.method === 'POST')?.body).toEqual({
      displayName: 'Minh An',
      uiLanguage: 'en',
    });
    expect(document.querySelector('[data-scr="SCR-01"]')).toBeNull();
  });

  it('máy chủ lỗi khi lưu: hiện ERR-PRJ-06, Thử lại gửi lại', async () => {
    let n = 0;
    const { server } = renderScreen(<Setup />, {
      path: '/setup',
      handlers: {
        'GET /doctor': DOCTOR,
        'POST /setup': () =>
          Promise.resolve(
            n++ === 0
              ? new Response('{"code":"SYS-01","message":"x"}', { status: 500 })
              : new Response('{"id":"a","displayName":"A","uiLanguage":"vi"}', { status: 201 }),
          ),
      },
      extraRoutes: { '/projects': <p>danh sách</p> },
    });
    fireEvent.change(screen.getByLabelText(/Tên hiển thị/), { target: { value: 'A' } });
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu' }));
    await screen.findByRole('alert');
    expect(document.querySelector('main')?.getAttribute('data-state')).toBe('error');
    expect(document.querySelector('[data-err="ERR-PRJ-06"]')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/projects'));
    expect(server.calls.filter((c) => c.method === 'POST')).toHaveLength(2);
  });

  it('không tải được bảng kiểm công cụ: lỗi chỉ ở phần bảng, vẫn thiết lập được', async () => {
    renderScreen(<Setup />, {
      path: '/setup',
      handlers: { 'GET /doctor': { status: 503, body: { code: 'SYS-06', message: 'x' } } },
    });
    await screen.findByRole('alert');
    expect(screen.getByRole('button', { name: 'Bắt đầu' })).toBeTruthy();
  });
});
