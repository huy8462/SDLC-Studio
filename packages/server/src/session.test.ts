import { FakeClock } from '@sdlc-studio/core/kernel';
import { afterEach, describe, expect, it } from 'vitest';

import { checkRequestOrigin } from './security.js';
import { BOOT_TOKEN_TTL_MS, SESSION_IDLE_MS, SessionStore } from './session.js';
import { createTestServer, HOST, type TestServer } from './__fixtures__/server.js';

let server: TestServer | undefined;
afterEach(async () => {
  await server?.dispose();
  server = undefined;
});

describe('SessionStore (mục 7 của DDD tổng quan)', () => {
  it('mã khởi động 32 byte, dùng một lần; dùng lần hai bị từ chối', () => {
    const store = new SessionStore(new FakeClock(new Date('2026-11-29T12:00:00Z')));
    const token = store.issueBootToken();
    expect(Buffer.from(token, 'base64url')).toHaveLength(32);
    const session = store.exchange(token);
    expect(session).toBeDefined();
    expect(store.exchange(token)).toBeUndefined();
    expect(store.touch(session)).toBe(true);
  });

  it('mã hết hạn sau 5 phút; phiên hết hạn sau 12 giờ không hoạt động', () => {
    const clock = new FakeClock(new Date('2026-11-29T12:00:00Z'));
    const store = new SessionStore(clock);
    const late = store.issueBootToken();
    clock.advance(BOOT_TOKEN_TTL_MS);
    expect(store.exchange(late)).toBeUndefined();
    const session = store.exchange(store.issueBootToken());
    clock.advance(SESSION_IDLE_MS - 1000);
    expect(store.touch(session)).toBe(true);
    clock.advance(SESSION_IDLE_MS);
    expect(store.touch(session)).toBe(false);
    expect(store.exchange('khong-phai-ma')).toBeUndefined();
  });

  it('kiểm Host và Origin', () => {
    expect(checkRequestOrigin('GET', '127.0.0.1:4680', undefined, 4680)).toBe(true);
    expect(checkRequestOrigin('GET', 'localhost:4680', undefined, 4680)).toBe(true);
    expect(checkRequestOrigin('GET', 'evil.example:4680', undefined, 4680)).toBe(false);
    expect(checkRequestOrigin('GET', '192.168.1.5:4680', undefined, 4680)).toBe(false);
    expect(checkRequestOrigin('GET', '127.0.0.1:4681', undefined, 4680)).toBe(false);
    expect(checkRequestOrigin('POST', '127.0.0.1:4680', 'http://127.0.0.1:4680', 4680)).toBe(true);
    expect(checkRequestOrigin('POST', '127.0.0.1:4680', 'http://evil.example', 4680)).toBe(false);
    expect(checkRequestOrigin('POST', '127.0.0.1:4680', undefined, 4680)).toBe(false);
    expect(checkRequestOrigin('PATCH', 'localhost:4680', 'http://127.0.0.1:4680', 4680)).toBe(
      false,
    );
  });
});

describe('phiên trên máy chủ', () => {
  it('thiếu cookie nhận 401 SYS-04', async () => {
    server = await createTestServer();
    const r = await server.call({ method: 'GET', url: '/api/v1/session' });
    expect(r.statusCode).toBe(401);
    expect(r.json<{ code: string }>().code).toBe('SYS-04');
    // CR-016: phiên bản bản build có ở tiêu đề cả khi chưa có phiên (chụp ảnh của giai đoạn 8).
    expect(r.headers['x-sdlc-version']).toBeTruthy();
  });

  it('Host lạ nhận 403 SYS-05, kể cả khi có phiên', async () => {
    server = await createTestServer();
    await server.login();
    const r = await server.call({
      method: 'GET',
      url: '/api/v1/session',
      headers: { host: 'attacker.example:4680' },
    });
    expect(r.statusCode).toBe(403);
    expect(r.json<{ code: string }>().code).toBe('SYS-05');
  });

  it('yêu cầu ghi thiếu Origin hoặc Origin lạ nhận 403 SYS-05', async () => {
    server = await createTestServer();
    await server.login();
    for (const origin of ['', 'http://evil.example']) {
      const r = await server.call({
        method: 'POST',
        url: '/api/v1/setup',
        headers: { host: HOST, origin },
        payload: { displayName: 'Huy', email: 'h@x.y', uiLanguage: 'vi' },
      });
      expect(r.statusCode).toBe(403);
    }
  });

  it('đổi mã đúng: cookie HttpOnly SameSite=Strict; mã dùng lần hai: 403 ERR-PRJ-05', async () => {
    server = await createTestServer();
    const token = server.sessions.issueBootToken();
    const first = await server.call({
      method: 'POST',
      url: '/api/v1/session/exchange',
      payload: { token },
    });
    expect(first.statusCode).toBe(204);
    const cookie = String(first.headers['set-cookie']);
    expect(cookie).toMatch(/^sdlc_session=/);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
    expect(cookie).toContain('Path=/');
    const second = await server.call({
      method: 'POST',
      url: '/api/v1/session/exchange',
      payload: { token },
    });
    expect(second.statusCode).toBe(403);
    expect(second.json<{ code: string }>().code).toBe('ERR-PRJ-05');
  });
});
