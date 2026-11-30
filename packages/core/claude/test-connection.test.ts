import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { readModelCalls } from '../audit/index.js';
import {
  installPaths,
  MemorySecretStore,
  updateInstallConfig,
  type InstallPaths,
} from '../install/index.js';
import { FakeClock, ok } from '../kernel/index.js';
import { getConnection } from './connection.js';
import { fakeSpawn, OK_SESSION, type FakeScript } from './fake.js';
import { NO_PROJECT } from './guard.js';
import type { ClaudeConnection, TestOutcome } from './model.js';
import { TEST_TIMEOUT_MS, testConnection, type ConnectionDeps } from './test-connection.js';

let root: string;
let paths: InstallPaths;
const clock = new FakeClock('2026-11-29T10:00:00Z');

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'sdlc-test-conn-'));
  paths = installPaths(root);
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

async function configure(connection: ClaudeConnection): Promise<void> {
  const r = await updateInstallConfig(paths, (c) => ok({ ...c, connection }));
  expect(r.ok).toBe(true);
}

function deps(
  script: FakeScript,
  store = new MemorySecretStore(),
): ConnectionDeps & { spawn: ReturnType<typeof fakeSpawn> } {
  return {
    paths,
    secretStore: store,
    clock,
    spawn: fakeSpawn(script),
    env: { PATH: '/bin' },
    sleep: async () => {
      throw new Error('kiểm tra kết nối không gọi lại');
    },
    tmpDir: root,
  };
}

const sub: ClaudeConnection = {
  mode: 'subscription',
  models: ['claude-haiku-5-5'],
  currency: 'USD',
};

describe('testConnection (FR-AIC-02, API-01)', () => {
  const cases: [TestOutcome, FakeScript][] = [
    ['ok', { lines: OK_SESSION }],
    [
      'auth_failed',
      {
        lines: [
          JSON.stringify({
            type: 'assistant',
            error: 'authentication_failed',
            message: { content: [] },
          }),
        ],
        exitCode: 1,
      },
    ],
    [
      'quota_exceeded',
      {
        lines: [
          JSON.stringify({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected' } }),
        ],
        exitCode: 1,
      },
    ],
    ['unreachable', { lines: [], exitCode: 1 }],
    ['claude_code_missing', { spawnErrorCode: 'ENOENT' }],
  ];

  it.each(cases)('kết quả %s được ghi vào lastTest', async (outcome, script) => {
    await configure(sub);
    const d = deps(script);
    const r = await testConnection(d);
    expect(r).toEqual({ ok: true, value: { at: '2026-11-29T10:00:00Z', outcome } });
    const saved = await getConnection(paths);
    expect(saved.ok && saved.value?.lastTest).toEqual({ at: '2026-11-29T10:00:00Z', outcome });
    expect(d.spawn.calls).toHaveLength(1);
  });

  it('một phiên một lượt không công cụ, mô hình đầu tiên, ghi 1 dòng nhật ký giai đoạn 0', async () => {
    await configure({ ...sub, models: ['claude-haiku-5-5', 'claude-opus-5-5'] });
    const d = deps({ lines: OK_SESSION });
    await testConnection(d);
    const call = d.spawn.calls[0];
    expect(call?.args).toContain('--tools');
    expect(call?.args[call.args.indexOf('--model') + 1]).toBe('claude-haiku-5-5');
    expect(call?.input).toMatch(/OK/);
    const calls = await readModelCalls(paths.modelCallLog);
    expect(calls.ok && calls.value).toEqual([
      {
        at: '2026-11-29T10:00:00Z',
        model: 'claude-haiku-5-5',
        projectCode: NO_PROJECT,
        stage: 0,
        mode: 'subscription',
      },
    ]);
    const saved = await getConnection(paths);
    expect(saved.ok && saved.value?.claudeCodeVersion).toBe('2.1.332');
    // Thư mục tạm của phiên kiểm tra được dọn.
    expect((await readdir(root)).filter((n) => n.startsWith('sdlc-claude-test-'))).toEqual([]);
  });

  it('thời gian chờ 30 giây', () => {
    expect(TEST_TIMEOUT_MS).toBe(30_000);
  });

  it('treo quá thời gian chờ: unreachable, tiến trình bị dừng', async () => {
    await configure(sub);
    const d = deps({ lines: [], hang: true });
    const { runSession } = await import('./session.js');
    const r = await runSession(
      sub,
      {
        model: 'claude-haiku-5-5',
        allowedTools: [],
        prompt: 'p',
        cwd: root,
        projectCode: NO_PROJECT,
        stage: 0,
        timeoutMs: 10,
        retry: false,
      },
      { ...d, modelCallLog: paths.modelCallLog },
    );
    expect(r.ok && r.value.errorCode).toBe('ERR-AIC-05');
    expect(d.spawn.kills()).toBe(1);
  });

  it('chưa cấu hình: ERR-AIC-01, không tạo tiến trình', async () => {
    const d = deps({ lines: OK_SESSION });
    const r = await testConnection(d);
    expect(!r.ok && r.error.code).toBe('ERR-AIC-01');
    expect(d.spawn.calls).toHaveLength(0);
  });

  it('khóa API không còn trong kho bí mật: auth_failed, không tạo tiến trình', async () => {
    await configure({
      ...sub,
      mode: 'api_key',
      secretRef: 'sdlc-studio/claude/api-key',
      last4: 'abcd',
    });
    const d = deps({ lines: OK_SESSION });
    const r = await testConnection(d);
    expect(r.ok && r.value.outcome).toBe('auth_failed');
    expect(d.spawn.calls).toHaveLength(0);
  });
});
