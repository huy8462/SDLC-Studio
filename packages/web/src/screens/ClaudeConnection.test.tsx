// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { ClaudeConnection as Connection } from '../api/endpoints.js';
import { renderScreen, SESSION, type Handlers } from '../test/render.js';
import {
  bodyOf,
  ClaudeConnection,
  formOf,
  OUTCOME_ERROR,
  validateConnection,
} from './ClaudeConnection.js';

afterEach(cleanup);

const KEY = 'sk-ant-api03-KHOA-MOI-0123456789-WXYZ';
const PATH = '/p/SDLC-STUDIO/settings/claude';
const ROUTE = '/p/:projectId/settings/claude';

/** Ô nhập của TagsInput (Mantine kèm một ô ẩn cùng nhãn). */
function modelsInput(): HTMLElement {
  const el = screen
    .getAllByLabelText(/Danh sách mô hình được dùng/)
    .find((e) => e.tagName === 'INPUT' && e.getAttribute('type') !== 'hidden');
  if (!el) throw new Error('không thấy ô mô hình');
  return el;
}

function render(handlers: Handlers) {
  return renderScreen(<ClaudeConnection />, {
    path: PATH,
    route: ROUTE,
    handlers: {
      'GET /session': SESSION,
      'GET /projects/SDLC-STUDIO': {
        status: 200,
        body: { code: 'SDLC-STUDIO', name: 'SDLC Studio', agentModels: [] },
      },
      ...handlers,
    },
  });
}

describe('SCR-20 Kết nối Claude: kiểm và thân yêu cầu', () => {
  it('kiểm theo bảng trường của SRS-00 mục 7.2', () => {
    const v = { ...formOf(null), mode: 'api_key' as const, models: ['claude-haiku-5-5'] };
    expect(validateConnection(v, false).apiKey).toBe('connection.apiKeyRequired');
    expect(validateConnection(v, true)).toEqual({});
    expect(validateConnection({ ...v, apiKey: 'ngắn' }, true).apiKey).toBe(
      'connection.apiKeyError',
    );
    expect(validateConnection({ ...v, apiKey: KEY }, false)).toEqual({});
    expect(validateConnection({ ...v, models: [] }, true).models).toBeDefined();
    expect(validateConnection({ ...v, mode: '' }, true).mode).toBeDefined();
    expect(validateConnection({ ...v, currency: 'US' }, true).currency).toBeDefined();
    const prices = (p: [string, string]) =>
      validateConnection({ ...v, prices: { 'claude-haiku-5-5': p } }, true).prices;
    expect(prices(['1', '5.1234'])).toBeUndefined();
    expect(prices(['1', ''])).toBeDefined();
    expect(prices(['1.00001', '1'])).toBeDefined();
    expect(prices(['-1', '1'])).toBeDefined();
    expect(prices(['', ''])).toBeUndefined();
  });

  it('khóa bỏ trống không gửi; thuê bao không gửi khóa, đơn giá', () => {
    const v = {
      ...formOf(null),
      mode: 'api_key' as const,
      models: ['a', 'b'],
      prices: { a: ['1', '2'] as [string, string], b: ['', ''] as [string, string] },
      currency: 'usd',
    };
    expect(bodyOf(v)).toEqual({
      mode: 'api_key',
      models: ['a', 'b'],
      currency: 'USD',
      prices: [{ model: 'a', inputPerMTok: '1', outputPerMTok: '2' }],
    });
    expect(bodyOf({ ...v, apiKey: ` ${KEY} ` }).apiKey).toBe(KEY);
    expect(bodyOf({ ...v, mode: 'subscription', apiKey: KEY })).toEqual({
      mode: 'subscription',
      models: ['a', 'b'],
      currency: 'USD',
    });
  });
});

describe('SCR-20 Kết nối Claude trên màn hình', () => {
  it('lưu bằng khóa API: sau khi lưu ô khóa trống, chỉ hiện •••• kèm 4 ký tự cuối', async () => {
    let saved: Connection | null = null;
    const { server } = render({
      'GET /connection': () =>
        Promise.resolve(
          saved ? Response.json(saved) : Response.json({ code: 'SYS-03' }, { status: 404 }),
        ),
      'PUT /connection': (body) => {
        const b = body as { mode: 'api_key'; models: string[]; apiKey: string };
        saved = {
          mode: b.mode,
          secretRef: 'sdlc-studio/claude/api-key',
          last4: b.apiKey.slice(-4),
          models: b.models,
          currency: 'USD',
          lastTest: { at: '2026-11-29T10:00:00Z', outcome: 'ok' },
        };
        return { status: 200, body: saved };
      },
    });
    const main = await waitFor(() => {
      const m = document.querySelector('main[data-scr="SCR-20"]');
      expect(m?.getAttribute('data-state')).toBe('empty');
      return m;
    });
    expect(main).toBeTruthy();
    fireEvent.click(await screen.findByLabelText('Khóa API'));
    const key = (await screen.findByLabelText(/^Khóa API/, {
      selector: 'input[type="password"]',
    })) as HTMLInputElement;
    fireEvent.change(key, { target: { value: KEY } });
    const models = modelsInput();
    fireEvent.change(models, { target: { value: 'claude-haiku-5-5' } });
    fireEvent.keyDown(models, { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu kết nối' }));
    await screen.findByTestId('saved');
    const put = server.calls.find((c) => c.method === 'PUT');
    expect(put?.body).toEqual({
      mode: 'api_key',
      apiKey: KEY,
      models: ['claude-haiku-5-5'],
      currency: 'USD',
    });
    expect(screen.getByTestId('key-tail').textContent).toContain('••••WXYZ');
    const after = screen.getByLabelText(/^Khóa API/, {
      selector: 'input[type="password"]',
    }) as HTMLInputElement;
    expect(after.value).toBe('');
    expect(document.body.textContent).not.toContain('0123456789');
  });

  it.each(Object.entries(OUTCOME_ERROR))(
    'kiểm tra cho %s: hiện thông báo của %s',
    async (outcome, code) => {
      const saved: Connection = {
        mode: 'subscription',
        models: ['claude-haiku-5-5'],
        currency: 'USD',
      };
      render({
        'GET /connection': { status: 200, body: saved },
        'POST /connection/test': {
          status: 200,
          body: { at: '2026-11-29T10:00:00Z', outcome },
        },
      });
      fireEvent.click(await screen.findByRole('button', { name: 'Kiểm tra' }));
      const alert = await screen.findByRole('alert');
      expect(alert.querySelector('[data-err]')?.getAttribute('data-err')).toBe(code);
      const messages: Record<string, string> = {
        'ERR-AIC-01': 'Chưa cấu hình kết nối Claude',
        'ERR-AIC-02': 'Không xác thực được với Claude',
        'ERR-AIC-03': 'Đã hết hạn mức sử dụng',
        'ERR-AIC-05': 'Mất kết nối tới Claude',
      };
      expect(alert.textContent).toContain(messages[code]);
    },
  );

  it('kiểm tra đạt: báo thành công; thuê bao hiện hướng dẫn tự đăng nhập', async () => {
    render({
      'GET /connection': {
        status: 200,
        body: {
          mode: 'subscription',
          models: ['claude-haiku-5-5'],
          currency: 'USD',
          lastTest: { at: '2026-11-29T10:00:00Z', outcome: 'auth_failed' },
        },
      },
      'POST /connection/test': { status: 200, body: { at: '2026-11-29T10:01:00Z', outcome: 'ok' } },
    });
    await screen.findByText('Không xác thực được');
    expect(screen.getByText(/không nhận và không lưu thông tin đăng nhập/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra' }));
    await screen.findByTestId('test-ok');
    // Trường 5: bảng mô hình theo tác tử của dự án đang mở (FR-AIC-04).
    await screen.findByText('Lưu mô hình');
    expect(
      screen
        .getByTestId('agent-models')
        .querySelector('input[placeholder]')
        ?.getAttribute('placeholder'),
    ).toBe('Mặc định: claude-haiku-5-5');
  });

  it('lưu không đạt: hiện mã lỗi của máy chủ', async () => {
    render({
      'GET /connection': () => Promise.resolve(Response.json({ code: 'SYS-03' }, { status: 404 })),
      'PUT /connection': {
        status: 422,
        body: { code: 'ERR-AIC-02', message: 'Không xác thực được với Claude' },
      },
    });
    fireEvent.click(await screen.findByLabelText('Tài khoản thuê bao'));
    const models = modelsInput();
    fireEvent.change(models, { target: { value: 'claude-haiku-5-5' } });
    fireEvent.keyDown(models, { key: 'Enter' });
    expect((screen.getByRole('button', { name: 'Kiểm tra' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Lưu kết nối' }));
    const alert = await screen.findByRole('alert');
    expect(alert.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-AIC-02');
  });
});
