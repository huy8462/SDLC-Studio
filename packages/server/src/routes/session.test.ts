import { readInstallConfig } from '@sdlc-studio/core/install';
import { afterEach, describe, expect, it } from 'vitest';

import { createTestServer, matchesContract, type TestServer } from '../__fixtures__/server.js';

let server: TestServer;
afterEach(async () => server.dispose());

describe('test hợp đồng: getSession, exchangeToken, completeSetup, runDoctor', () => {
  it('phản hồi của bốn điểm cuối khớp lược đồ trong openapi.yaml', async () => {
    server = await createTestServer();
    const token = server.sessions.issueBootToken();
    const ex = await server.call({
      method: 'POST',
      url: '/api/v1/session/exchange',
      payload: { token },
    });
    expect(matchesContract('exchangeToken', ex.statusCode, ex.body)).toEqual({
      ok: true,
      errors: '',
    });
    await server.login();

    const before = await server.call({ method: 'GET', url: '/api/v1/session' });
    expect(before.statusCode).toBe(200);
    expect(before.json()).toEqual({ uiLanguage: 'vi', setupDone: false, version: '0.0.0-test' });
    expect(matchesContract('getSession', 200, before.json()).ok).toBe(true);

    const setup = await server.call({
      method: 'POST',
      url: '/api/v1/setup',
      payload: { displayName: 'Nguyễn Đức Huy', email: 'huy@example.invalid', uiLanguage: 'vi' },
    });
    expect(setup.statusCode).toBe(201);
    expect(setup.json()).toEqual({
      id: 'nguyen-duc-huy',
      displayName: 'Nguyễn Đức Huy',
      email: 'huy@example.invalid',
      uiLanguage: 'vi',
    });
    expect(matchesContract('completeSetup', 201, setup.json()).ok).toBe(true);
    const config = await readInstallConfig(server.paths);
    expect(config.ok && config.value.localUser?.email).toBe('huy@example.invalid');

    const after = await server.call({ method: 'GET', url: '/api/v1/session' });
    expect(after.json()).toMatchObject({ setupDone: true, user: { id: 'nguyen-duc-huy' } });
    expect(matchesContract('getSession', 200, after.json()).ok).toBe(true);

    const again = await server.call({
      method: 'POST',
      url: '/api/v1/setup',
      payload: { displayName: 'Lan', email: 'lan@example.invalid', uiLanguage: 'vi' },
    });
    expect(again.statusCode).toBe(403);
    expect(matchesContract('completeSetup', 403, again.json()).ok).toBe(true);

    const doctor = await server.call({ method: 'GET', url: '/api/v1/doctor' });
    expect(doctor.statusCode).toBe(200);
    const checks = doctor.json<{ checks: { name: string; ok: boolean }[] }>().checks;
    expect(checks.find((c) => c.name === 'git')).toMatchObject({ ok: true, mandatory: true });
    expect(matchesContract('runDoctor', 200, doctor.json()).ok).toBe(true);
  });
});
