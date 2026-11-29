import { describe, expect, it, vi } from 'vitest';

import { ApiError, createApiClient, LOAD_ERROR } from './client.js';

const json = (status: number, body?: unknown) =>
  Promise.resolve(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );

async function failure(p: Promise<unknown>): Promise<ApiError> {
  try {
    await p;
  } catch (e) {
    if (e instanceof ApiError) return e;
    throw e;
  }
  throw new Error('Lời gọi không lỗi');
}

describe('lớp gọi API: lỗi tải dữ liệu thành ERR-PRJ-06 (SRS-00 mục 9)', () => {
  it('phản hồi 503 cho trạng thái lỗi với ERR-PRJ-06', async () => {
    const api = createApiClient({ fetch: () => json(503, { code: 'SYS-06', message: 'bận' }) });
    const e = await failure(api.call('listProjects', '/projects'));
    expect(e.code).toBe(LOAD_ERROR);
    expect(e.code).toBe('ERR-PRJ-06');
    expect(e.status).toBe(503);
    expect(e.serverCode).toBe('SYS-06');
  });

  it('quá 30 giây không có phản hồi cho ERR-PRJ-06', async () => {
    vi.useFakeTimers();
    try {
      const fetch = (_: unknown, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('hết giờ', 'AbortError')),
          );
        });
      const api = createApiClient({ fetch: fetch as typeof globalThis.fetch });
      const p = failure(api.call('listProjects', '/projects'));
      await vi.advanceTimersByTimeAsync(29_999);
      let settled = false;
      void p.then(() => (settled = true));
      await Promise.resolve();
      expect(settled).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      const e = await p;
      expect(e.code).toBe('ERR-PRJ-06');
      expect(e.status).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('mất kết nối tới máy chủ cho ERR-PRJ-06', async () => {
    const api = createApiClient({ fetch: () => Promise.reject(new TypeError('Failed to fetch')) });
    expect((await failure(api.call('getSession', '/session'))).code).toBe('ERR-PRJ-06');
  });

  it('máy chủ trả 500 không có thân JSON cho ERR-PRJ-06', async () => {
    const api = createApiClient({
      fetch: () => Promise.resolve(new Response('lỗi', { status: 500 })),
    });
    expect((await failure(api.call('getSession', '/session'))).code).toBe('ERR-PRJ-06');
  });

  it('mã ERR riêng của máy chủ được giữ nguyên kèm details', async () => {
    const api = createApiClient({
      fetch: () => json(422, { code: 'ERR-PRJ-02', message: 'x', details: { path: '/tmp/a' } }),
    });
    const e = await failure(api.call('createProject', '/projects', { method: 'POST', body: {} }));
    expect(e.code).toBe('ERR-PRJ-02');
    expect(e.details).toEqual({ path: '/tmp/a' });
    expect(e.serverMessage).toBe('x');
  });

  it('401 gọi onUnauthorized', async () => {
    const onUnauthorized = vi.fn();
    const api = createApiClient({
      fetch: () => json(401, { code: 'SYS-04', message: 'hết phiên' }),
      onUnauthorized,
    });
    const e = await failure(api.call('listProjects', '/projects'));
    expect(onUnauthorized).toHaveBeenCalledOnce();
    expect(e.status).toBe(401);
    expect(e.serverCode).toBe('SYS-04');
  });

  it('gửi thân JSON, chuỗi truy vấn và đường dẫn gốc /api/v1', async () => {
    const fetch = vi.fn<(url: RequestInfo | URL, init?: RequestInit) => Promise<Response>>(() =>
      json(200, []),
    );
    const api = createApiClient({ fetch: fetch as unknown as typeof globalThis.fetch });
    await api.call('listAudit', '/projects/A/audit', {
      query: { action: 'roles', from: undefined },
    });
    await api.call('createProject', '/projects', { method: 'POST', body: { code: 'ABC' } });
    expect(String(fetch.mock.calls[0]?.[0])).toBe('/api/v1/projects/A/audit?action=roles');
    const init = fetch.mock.calls[1]?.[1];
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe('{"code":"ABC"}');
  });

  it('204 trả undefined', async () => {
    const api = createApiClient({
      fetch: () => Promise.resolve(new Response(null, { status: 204 })),
    });
    await expect(
      api.call('exchangeToken', '/session/exchange', { method: 'POST', body: { token: 't' } }),
    ).resolves.toBeUndefined();
  });
});
