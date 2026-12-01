import { readFile } from 'node:fs/promises';

import { fakeSpawn, OK_SESSION, type FakeScript } from '@sdlc-studio/core/claude';
import { MemorySecretStore } from '@sdlc-studio/core/install';
import { afterEach, describe, expect, it } from 'vitest';

import { createTestServer, matchesContract, type TestServer } from '../__fixtures__/server.js';

const KEY = 'sk-ant-api03-KHOA-THU-0123456789abcdefWXYZ';
const URL = '/api/v1/connection';

let server: TestServer;
afterEach(async () => {
  await server.dispose();
});

async function start(script: FakeScript | FakeScript[] = { lines: OK_SESSION }): Promise<{
  store: MemorySecretStore;
  spawn: ReturnType<typeof fakeSpawn>;
}> {
  const store = new MemorySecretStore();
  const spawn = fakeSpawn(script);
  server = await createTestServer({
    claude: { spawn, secretStore: store, env: { PATH: '/bin' }, sleep: async () => {} },
  });
  await server.login();
  const setup = await server.call({
    method: 'POST',
    url: '/api/v1/setup',
    payload: { displayName: 'Huy', uiLanguage: 'vi' },
  });
  expect(setup.statusCode).toBe(201);
  return { store, spawn };
}

async function send(
  op: string,
  method: 'GET' | 'PUT' | 'POST',
  url: string,
  payload: object | undefined,
  expected: number,
): Promise<{ body: Record<string, unknown>; raw: string }> {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  expect(r.statusCode, `${op}: ${r.body}`).toBe(expected);
  const body = r.json() as Record<string, unknown>;
  expect(matchesContract(op, r.statusCode, body).errors, op).toBe('');
  return { body, raw: r.body };
}

describe('điểm cuối kết nối Claude (TSK-026)', () => {
  it('lưu bằng khóa API, đọc lại chỉ có last4; kiểm tra ghi lastTest; không phản hồi, nhật ký nào có khóa', async () => {
    const { store, spawn } = await start();
    const missing = await server.call({ method: 'GET', url: URL });
    expect([missing.statusCode, missing.json<{ code: string }>().code]).toEqual([404, 'SYS-03']);

    const raws: string[] = [];
    const saved = await send(
      'saveConnection',
      'PUT',
      URL,
      {
        mode: 'api_key',
        apiKey: KEY,
        models: ['claude-haiku-5-5'],
        prices: [{ model: 'claude-haiku-5-5', inputPerMTok: '1', outputPerMTok: '5.25' }],
        currency: 'USD',
      },
      200,
    );
    raws.push(saved.raw);
    expect(saved.body).toMatchObject({
      mode: 'api_key',
      last4: 'WXYZ',
      models: ['claude-haiku-5-5'],
      prices: [{ model: 'claude-haiku-5-5', inputPerMTok: '1', outputPerMTok: '5.25' }],
    });
    expect(spawn.calls[0]?.secret).toBe(KEY);
    expect(spawn.calls[0]?.env).not.toHaveProperty('ANTHROPIC_API_KEY');
    expect(await store.get('sdlc-studio/claude/api-key')).toEqual({ ok: true, value: KEY });

    const got = await send('getConnection', 'GET', URL, undefined, 200);
    raws.push(got.raw);
    expect(got.body['last4']).toBe('WXYZ');
    expect(got.body['lastTest']).toEqual({ at: '2026-11-29T12:00:00Z', outcome: 'ok' });

    const tested = await send('testConnection', 'POST', `${URL}/test`, undefined, 200);
    raws.push(tested.raw);
    expect(tested.body).toEqual({ at: '2026-11-29T12:00:00Z', outcome: 'ok' });
    expect(spawn.calls).toHaveLength(2);

    const files = await Promise.all(
      [
        server.paths.config,
        server.paths.auditLog,
        server.paths.modelCallLog,
        server.paths.appLog,
      ].map((f) => readFile(f, 'utf8').catch(() => '')),
    );
    for (const text of [...raws, ...files]) {
      expect(text).not.toContain(KEY);
      expect(text).not.toContain('0123456789abcdef');
    }
    const audit = files[1]?.trim().split('\n') ?? [];
    expect(audit).toHaveLength(1);
    expect(JSON.parse(audit[0] ?? '{}')).toMatchObject({ action: 'connection', result: 'ok' });
  });

  it('thuê bao: lưu chỉ mode và mô hình; kiểm tra không đạt trả kết quả trong thân 200', async () => {
    const auth = JSON.stringify({
      type: 'assistant',
      error: 'authentication_failed',
      message: { content: [] },
    });
    await start([{ lines: OK_SESSION }, { lines: [auth], exitCode: 1 }]);
    const saved = await send(
      'saveConnection',
      'PUT',
      URL,
      { mode: 'subscription', models: ['claude-haiku-5-5', 'claude-sonnet-5-5'] },
      200,
    );
    expect(saved.body).not.toHaveProperty('last4');
    expect(saved.body).not.toHaveProperty('secretRef');
    const tested = await send('testConnection', 'POST', `${URL}/test`, undefined, 200);
    expect(tested.body['outcome']).toBe('auth_failed');
  });

  it('lưu không đạt kiểm tra: 422 với ERR-AIC-02, 03, 05, 01 và không ghi gì', async () => {
    const auth = JSON.stringify({
      type: 'assistant',
      error: 'authentication_failed',
      message: { content: [] },
    });
    await start([
      { lines: [auth], exitCode: 1 },
      {
        lines: [JSON.stringify({ type: 'result', is_error: true, api_error_status: 429 })],
        exitCode: 1,
      },
      { lines: [], exitCode: 1 },
      { spawnErrorCode: 'ENOENT' },
    ]);
    for (const code of ['ERR-AIC-02', 'ERR-AIC-03', 'ERR-AIC-05', 'ERR-AIC-01']) {
      const r = await send(
        'saveConnection',
        'PUT',
        URL,
        { mode: 'api_key', apiKey: KEY, models: ['claude-haiku-5-5'] },
        422,
      );
      expect(r.body['code']).toBe(code);
      expect(r.raw).not.toContain(KEY);
    }
    const missing = await server.call({ method: 'GET', url: URL });
    expect(missing.statusCode).toBe(404);
  });

  it('chưa cấu hình mà kiểm tra: 422 ERR-AIC-01; dữ liệu sai: 400 SYS-02', async () => {
    await start();
    const r = await send('testConnection', 'POST', `${URL}/test`, undefined, 422);
    expect(r.body['code']).toBe('ERR-AIC-01');
    const bad = await server.call({
      method: 'PUT',
      url: URL,
      payload: { mode: 'api_key', models: ['m'] },
    });
    expect([bad.statusCode, bad.json<{ code: string }>().code]).toEqual([400, 'SYS-02']);
    const extra = await server.call({
      method: 'PUT',
      url: URL,
      payload: { mode: 'subscription', models: ['m'], x: 1 },
    });
    expect(extra.statusCode).toBe(400);
  });

  it('chưa thiết lập lần đầu: 403 ERR-PRJ-05', async () => {
    server = await createTestServer({ claude: { spawn: fakeSpawn({ lines: OK_SESSION }) } });
    await server.login();
    const r = await send('getConnection', 'GET', URL, undefined, 403);
    expect(r.body['code']).toBe('ERR-PRJ-05');
  });
});
