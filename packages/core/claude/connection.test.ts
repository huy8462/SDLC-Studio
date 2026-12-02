import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  installPaths,
  MemorySecretStore,
  readInstallConfig,
  type InstallPaths,
} from '../install/index.js';
import { FakeClock } from '../kernel/index.js';
import { checkInput, getConnection, saveConnection } from './connection.js';
import { fakeSpawn, OK_SESSION, type FakeSpawn } from './fake.js';
import { API_KEY_SECRET } from './model.js';
import type { ConnectionDeps } from './test-connection.js';

const KEY = 'sk-ant-api03-THU-NGHIEM-0123456789-abcd';
const actor = { userId: 'huy' };

let root: string;
let paths: InstallPaths;
let store: MemorySecretStore;
const clock = new FakeClock('2026-11-29T10:00:00Z');

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'sdlc-conn-'));
  paths = installPaths(root);
  store = new MemorySecretStore();
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

function deps(spawn: FakeSpawn): ConnectionDeps {
  return { paths, secretStore: store, clock, spawn, env: {}, sleep: async () => {}, tmpDir: root };
}

async function allText(): Promise<string> {
  const read = async (f: string): Promise<string> => readFile(f, 'utf8').catch(() => '');
  return [
    await read(paths.config),
    await read(paths.auditLog),
    await read(paths.modelCallLog),
  ].join('\n');
}

describe('saveConnection, getConnection (FR-AIC-01, FR-AIC-03)', () => {
  it('khóa API: khóa vào kho bí mật, config.yaml chỉ giữ 4 ký tự cuối; getConnection chỉ trả last4', async () => {
    const spawn = fakeSpawn({ lines: OK_SESSION });
    const r = await saveConnection(
      deps(spawn),
      {
        mode: 'api_key',
        apiKey: KEY,
        models: ['claude-haiku-5-5', 'claude-sonnet-5-5'],
        prices: [{ model: 'claude-haiku-5-5', inputPerMTok: '1', outputPerMTok: '5.1234' }],
      },
      actor,
    );
    expect(r.ok).toBe(true);
    expect((await store.get(API_KEY_SECRET)).ok && (await store.get(API_KEY_SECRET))).toEqual({
      ok: true,
      value: KEY,
    });
    const got = await getConnection(paths);
    expect(got.ok && got.value).toEqual({
      mode: 'api_key',
      secretRef: API_KEY_SECRET,
      last4: 'abcd',
      models: ['claude-haiku-5-5', 'claude-sonnet-5-5'],
      prices: [{ model: 'claude-haiku-5-5', inputPerMTok: '1', outputPerMTok: '5.1234' }],
      currency: 'USD',
      claudeCodeVersion: '2.1.332',
      lastTest: { at: '2026-11-29T10:00:00Z', outcome: 'ok' },
    });
    // Phiên kiểm tra nhận khóa qua ống số 3, không qua biến môi trường (TSK-112).
    expect(spawn.calls[0]?.secret).toBe(KEY);
    expect(spawn.calls[0]?.env).not.toHaveProperty('ANTHROPIC_API_KEY');
    const text = await allText();
    expect(text).not.toContain(KEY);
    expect(text).not.toContain('0123456789');
    expect(await readFile(paths.auditLog, 'utf8')).toContain('"action":"connection"');
  });

  it('thuê bao: chỉ lưu mode, không có khóa; chuyển từ khóa API sang thuê bao thì xóa khóa cũ', async () => {
    const spawn = fakeSpawn({ lines: OK_SESSION });
    await saveConnection(
      deps(spawn),
      { mode: 'api_key', apiKey: KEY, models: ['claude-haiku-5-5'] },
      actor,
    );
    const r = await saveConnection(
      deps(spawn),
      { mode: 'subscription', models: ['claude-haiku-5-5'] },
      actor,
    );
    expect(r.ok && r.value).toMatchObject({ mode: 'subscription', models: ['claude-haiku-5-5'] });
    expect(r.ok && 'last4' in r.value).toBe(false);
    expect(r.ok && 'secretRef' in r.value).toBe(false);
    expect(await store.get(API_KEY_SECRET)).toEqual({ ok: true, value: undefined });
    expect(spawn.calls[1]?.env).not.toHaveProperty('ANTHROPIC_API_KEY');
    expect(spawn.calls[1]?.secret).toBeUndefined();
    const audit = (await readFile(paths.auditLog, 'utf8')).trim().split('\n');
    expect(audit).toHaveLength(2);
    expect(JSON.parse(audit[1] ?? '{}')).toMatchObject({
      userId: 'huy',
      action: 'connection',
      target: 'claude',
      result: 'ok',
      oldValue: 'mode=api_key; key=…abcd; models=claude-haiku-5-5; currency=USD',
      newValue: 'mode=subscription; models=claude-haiku-5-5; currency=USD',
    });
  });

  it('khóa API bỏ trống khi đã có khóa: giữ khóa cũ', async () => {
    const spawn = fakeSpawn({ lines: OK_SESSION });
    await saveConnection(
      deps(spawn),
      { mode: 'api_key', apiKey: KEY, models: ['claude-haiku-5-5'] },
      actor,
    );
    const r = await saveConnection(
      deps(spawn),
      { mode: 'api_key', apiKey: '', models: ['claude-haiku-5-5', 'claude-opus-5-5'] },
      actor,
    );
    expect(r.ok && [r.value.last4, r.value.models.length]).toEqual(['abcd', 2]);
    expect(spawn.calls[1]?.secret).toBe(KEY);
  });

  it('kiểm tra không đạt: trả mã lỗi, không ghi kho bí mật, config.yaml, lưu vết', async () => {
    const auth = JSON.stringify({
      type: 'assistant',
      error: 'authentication_failed',
      message: { content: [] },
    });
    const cases: [FakeSpawn, string][] = [
      [fakeSpawn({ lines: [auth], exitCode: 1 }), 'ERR-AIC-02'],
      [
        fakeSpawn({
          lines: [JSON.stringify({ type: 'result', is_error: true, api_error_status: 429 })],
          exitCode: 1,
        }),
        'ERR-AIC-03',
      ],
      [fakeSpawn({ lines: [], exitCode: 1 }), 'ERR-AIC-05'],
      [fakeSpawn({ spawnErrorCode: 'ENOENT' }), 'ERR-AIC-01'],
    ];
    for (const [spawn, code] of cases) {
      const r = await saveConnection(
        deps(spawn),
        { mode: 'api_key', apiKey: KEY, models: ['claude-haiku-5-5'] },
        actor,
      );
      expect(!r.ok && r.error.code).toBe(code);
    }
    expect(await store.get(API_KEY_SECRET)).toEqual({ ok: true, value: undefined });
    const config = await readInstallConfig(paths);
    expect(config.ok && config.value.connection).toBeUndefined();
    expect(await readFile(paths.auditLog, 'utf8').catch(() => '')).toBe('');
  });

  it('Claude Code báo không có mô hình: ERR-AIC-04', async () => {
    const bad = JSON.stringify({
      type: 'assistant',
      error: 'model_not_found',
      api_error_status: 404,
      message: { content: [] },
    });
    const r = await saveConnection(
      deps(fakeSpawn({ lines: [bad], exitCode: 1 })),
      { mode: 'subscription', models: ['claude-khong-co'] },
      actor,
    );
    expect(!r.ok && [r.error.code, r.error.params['model']]).toEqual([
      'ERR-AIC-04',
      'claude-khong-co',
    ]);
  });

  it('kiểm dữ liệu: SYS-02 kèm tên trường', async () => {
    const spawn = fakeSpawn({ lines: OK_SESSION });
    const bad: [Parameters<typeof checkInput>[0], string][] = [
      [{ mode: 'api_key', models: ['m'] }, 'apiKey'],
      [{ mode: 'api_key', apiKey: 'ngắn', models: ['m'] }, 'apiKey'],
      [{ mode: 'subscription', apiKey: KEY, models: ['m'] }, 'apiKey'],
      [{ mode: 'subscription', models: [] }, 'models'],
      [{ mode: 'subscription', models: ['a', 'a'] }, 'models'],
      [{ mode: 'subscription', models: ['có dấu cách'] }, 'models'],
      [{ mode: 'subscription', models: ['m'], currency: 'US' }, 'currency'],
      [
        {
          mode: 'subscription',
          models: ['m'],
          prices: [{ model: 'm', inputPerMTok: '1', outputPerMTok: '1' }],
        },
        'prices',
      ],
      [
        {
          mode: 'api_key',
          apiKey: KEY,
          models: ['m'],
          prices: [{ model: 'x', inputPerMTok: '1', outputPerMTok: '1' }],
        },
        'prices',
      ],
      [
        {
          mode: 'api_key',
          apiKey: KEY,
          models: ['m'],
          prices: [{ model: 'm', inputPerMTok: '1.00001', outputPerMTok: '1' }],
        },
        'prices',
      ],
      [
        {
          mode: 'api_key',
          apiKey: KEY,
          models: ['m'],
          prices: [{ model: 'm', inputPerMTok: '-1', outputPerMTok: '1' }],
        },
        'prices',
      ],
      [{ mode: 'x' as 'api_key', models: ['m'] }, 'mode'],
    ];
    for (const [input, field] of bad) {
      const r = await saveConnection(deps(spawn), input, actor);
      expect(!r.ok && [r.error.code, r.error.params['field']]).toEqual(['SYS-02', field]);
    }
    expect(spawn.calls).toHaveLength(0);
  });

  it('chưa cấu hình: getConnection trả undefined', async () => {
    expect(await getConnection(paths)).toEqual({ ok: true, value: undefined });
  });
});
