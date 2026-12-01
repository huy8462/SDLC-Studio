import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { readModelCalls } from '../audit/index.js';
import { MemorySecretStore } from '../install/index.js';
import { FakeClock } from '../kernel/index.js';
import { fakeSpawn, OK_SESSION } from './fake.js';
import { launchClaude, NO_PROJECT } from './guard.js';
import type { ClaudeConnection } from './model.js';
import { childEnv, runSession, type SessionDeps, type SessionRequest } from './session.js';

const conn: ClaudeConnection = {
  mode: 'subscription',
  models: ['claude-haiku-5-5', 'claude-sonnet-5-5'],
  currency: 'USD',
};

let dir: string;
let log: string;
const clock = new FakeClock('2026-11-29T10:00:00Z');

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'sdlc-guard-'));
  log = join(dir, 'logs', 'model-calls.jsonl');
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

function request(extra: Partial<SessionRequest> = {}): SessionRequest {
  return {
    model: 'claude-haiku-5-5',
    allowedTools: [],
    prompt: 'p',
    cwd: dir,
    projectCode: 'SDLC-STUDIO',
    stage: 2,
    runId: 'R-1',
    ...extra,
  };
}

function deps(spawn: SessionDeps['spawn'], extra: Partial<SessionDeps> = {}): SessionDeps {
  return {
    modelCallLog: log,
    clock,
    secretStore: new MemorySecretStore(),
    sleep: async () => {},
    env: {},
    ...(spawn ? { spawn } : {}),
    ...extra,
  };
}

describe('kiểm danh sách mô hình và nhật ký gọi mô hình (FR-AIC-10, NFR-01)', () => {
  it('mô hình ngoài danh sách: ERR-AIC-04, không tạo tiến trình, không ghi nhật ký', async () => {
    const spawn = fakeSpawn({ lines: OK_SESSION });
    const r = await runSession(conn, request({ model: 'claude-opus-5-5' }), deps(spawn));
    expect(!r.ok && r.error.code).toBe('ERR-AIC-04');
    expect(spawn.calls).toHaveLength(0);
    expect(await readModelCalls(log)).toEqual({ ok: true, value: [] });
    const direct = await launchClaude(
      {
        connection: conn,
        model: 'x',
        projectCode: NO_PROJECT,
        stage: 0,
        command: { args: [], cwd: dir, env: {}, input: '' },
      },
      deps(spawn),
    );
    expect(!direct.ok && direct.error.code).toBe('ERR-AIC-04');
    expect(spawn.calls).toHaveLength(0);
  });

  it('mỗi lần tạo tiến trình có đúng 1 dòng nhật ký, không có nội dung chỉ dẫn', async () => {
    const spawn = fakeSpawn({ lines: OK_SESSION });
    const r = await runSession(conn, request({ prompt: 'BÍ-MẬT-CỦA-TÀI-LIỆU' }), deps(spawn));
    expect(r.ok && r.value.status).toBe('completed');
    expect(spawn.calls).toHaveLength(1);
    const calls = await readModelCalls(log);
    expect(calls.ok && calls.value).toEqual([
      {
        at: '2026-11-29T10:00:00Z',
        model: 'claude-haiku-5-5',
        projectCode: 'SDLC-STUDIO',
        stage: 2,
        runId: 'R-1',
        mode: 'subscription',
      },
    ]);
    expect(await readFile(log, 'utf8')).not.toContain('BÍ-MẬT');
  });

  it('gọi lại 3 lần cách 5, 15, 45 giây khi mất kết nối; mỗi lần một dòng nhật ký; hết lần thì ERR-AIC-05', async () => {
    const lost = { lines: [OK_SESSION[0] ?? ''], exitCode: 1 };
    const spawn = fakeSpawn(lost);
    const waits: number[] = [];
    const r = await runSession(
      conn,
      request(),
      deps(spawn, {
        sleep: async (ms) => {
          waits.push(ms);
        },
      }),
    );
    expect(waits).toEqual([5_000, 15_000, 45_000]);
    expect(spawn.calls).toHaveLength(4);
    expect(r.ok && [r.value.status, r.value.errorCode, r.value.attempts]).toEqual([
      'error',
      'ERR-AIC-05',
      4,
    ]);
    const calls = await readModelCalls(log);
    expect(calls.ok && calls.value).toHaveLength(4);
  });

  it('lần gọi lại thành công thì dừng gọi lại', async () => {
    const spawn = fakeSpawn([{ lines: [], exitCode: 1 }, { lines: OK_SESSION }]);
    const r = await runSession(conn, request(), deps(spawn));
    expect(r.ok && [r.value.status, r.value.attempts]).toEqual(['completed', 2]);
  });

  it('không gọi lại khi đã ghi tệp, khi lỗi xác thực, khi retry là false', async () => {
    const wrote = [
      JSON.stringify({
        type: 'assistant',
        message: {
          content: [{ type: 'tool_use', id: 't1', name: 'Write', input: { file_path: 'a.md' } }],
        },
      }),
      JSON.stringify({
        type: 'user',
        message: { content: [{ type: 'tool_result', tool_use_id: 't1' }] },
      }),
    ];
    const s1 = fakeSpawn({ lines: wrote, exitCode: 1 });
    const r1 = await runSession(conn, request(), deps(s1));
    expect(r1.ok && [r1.value.errorCode, r1.value.filesWritten, s1.calls.length]).toEqual([
      'ERR-AIC-05',
      ['a.md'],
      1,
    ]);
    const auth = JSON.stringify({
      type: 'assistant',
      error: 'authentication_failed',
      message: { content: [] },
    });
    const s2 = fakeSpawn({ lines: [auth], exitCode: 1 });
    const r2 = await runSession(conn, request(), deps(s2));
    expect(r2.ok && [r2.value.errorCode, s2.calls.length]).toEqual(['ERR-AIC-02', 1]);
    const s3 = fakeSpawn({ lines: [], exitCode: 1 });
    const r3 = await runSession(conn, request({ retry: false }), deps(s3));
    expect(r3.ok && [r3.value.errorCode, s3.calls.length]).toEqual(['ERR-AIC-05', 1]);
  });

  it('quá thời gian chờ: dừng tiến trình', async () => {
    const spawn = fakeSpawn({ lines: [OK_SESSION[0] ?? ''], hang: true });
    const r = await runSession(conn, request({ timeoutMs: 20, retry: false }), deps(spawn));
    expect(r.ok && r.value.errorCode).toBe('ERR-AIC-05');
    expect(spawn.kills()).toBe(1);
  });

  it('nút Dừng: trạng thái stopped, không gọi lại', async () => {
    const spawn = fakeSpawn({ lines: [OK_SESSION[0] ?? ''], hang: true });
    const ac = new AbortController();
    setTimeout(() => ac.abort(), 10);
    const r = await runSession(conn, request({ signal: ac.signal }), deps(spawn));
    expect(r.ok && [r.value.status, spawn.calls.length]).toEqual(['stopped', 1]);
  });
});

describe('lệnh và biến môi trường của tiến trình con (mục 5.7 của DDD-00)', () => {
  it('tham số theo bảng 2.1; đường dẫn chuẩn hóa về dạng dài; chỉ dẫn qua đầu vào chuẩn', async () => {
    const spawn = fakeSpawn({ lines: OK_SESSION });
    const seen: string[] = [];
    await runSession(
      conn,
      request({
        allowedTools: ['Read', 'Write'],
        addDirs: ['/in'],
        systemPromptFile: '/skill.md',
        permissionMode: 'acceptEdits',
        prompt: 'chỉ dẫn',
      }),
      deps(spawn, {
        realpath: (p) => {
          seen.push(p);
          return `/long${p}`;
        },
        claudePath: '/opt/claude',
      }),
    );
    const call = spawn.calls[0];
    expect(call?.file).toBe('/opt/claude');
    expect(call?.cwd).toBe(`/long${dir}`);
    expect(call?.input).toBe('chỉ dẫn');
    expect(call?.args).toEqual([
      '-p',
      '--output-format',
      'stream-json',
      '--verbose',
      '--model',
      'claude-haiku-5-5',
      '--tools',
      'Read,Write',
      '--allowedTools',
      'Read,Write',
      '--add-dir',
      '/long/in',
      '--permission-mode',
      'acceptEdits',
      '--append-system-prompt-file',
      '/long/skill.md',
    ]);
    expect(seen).toEqual([dir, '/in', '/skill.md']);
  });

  it('phiên không công cụ dùng --tools ""', async () => {
    const spawn = fakeSpawn({ lines: OK_SESSION });
    await runSession(conn, request(), deps(spawn));
    expect(spawn.calls[0]?.args.slice(-2)).toEqual(['--tools', '']);
  });

  it('chỉ biến trong danh sách cho phép; thuê bao không có ANTHROPIC_API_KEY', () => {
    const source = {
      PATH: '/bin',
      HOME: '/h',
      LANG: 'vi_VN.UTF-8',
      https_proxy: 'http://p',
      ANTHROPIC_API_KEY: 'sk-ant-cua-may-chu-1234567890',
      GITHUB_TOKEN: 'ghp_x',
      AWS_SECRET_ACCESS_KEY: 'x',
      SDLC_HOME: '/d',
    };
    expect(childEnv(source, undefined, 'linux')).toEqual({
      PATH: '/bin',
      HOME: '/h',
      LANG: 'vi_VN.UTF-8',
      https_proxy: 'http://p',
    });
    // TSK-112: khóa không vào biến môi trường; chỉ có biến báo đọc khóa từ ống số 3.
    const keyed = childEnv(source, 'sk-ant-moi-0000000000000', 'linux');
    expect(keyed).not.toHaveProperty('ANTHROPIC_API_KEY');
    expect(keyed['CLAUDE_CODE_API_KEY_FILE_DESCRIPTOR']).toBe('3');
    expect(JSON.stringify(keyed)).not.toContain('sk-ant-moi');
    expect(
      childEnv(
        { Path: 'C:\\x', SystemRoot: 'C:\\Windows', UserProfile: 'C:\\u' },
        undefined,
        'win32',
      ),
    ).toEqual({
      Path: 'C:\\x',
      UserProfile: 'C:\\u',
    });
  });

  it('khóa API đọc từ kho bí mật ngay trước khi tạo tiến trình; thiếu khóa thì ERR-AIC-01', async () => {
    const store = new MemorySecretStore();
    const keyed: ClaudeConnection = {
      ...conn,
      mode: 'api_key',
      secretRef: 'sdlc-studio/claude/api-key',
      last4: 'WXYZ',
    };
    const spawn = fakeSpawn({ lines: OK_SESSION });
    const missing = await runSession(keyed, request(), deps(spawn, { secretStore: store }));
    expect(!missing.ok && missing.error.code).toBe('ERR-AIC-01');
    expect(spawn.calls).toHaveLength(0);
    await store.set('sdlc-studio/claude/api-key', 'sk-ant-api03-ABCDEFGHIJKLMNOPWXYZ');
    const r = await runSession(keyed, request(), deps(spawn, { secretStore: store }));
    expect(r.ok && r.value.usage.source).toBe('api_tokens');
    expect(spawn.calls[0]?.secret).toBe('sk-ant-api03-ABCDEFGHIJKLMNOPWXYZ');
    expect(JSON.stringify(spawn.calls[0]?.env)).not.toContain('ABCDEFGH');
    const calls = await readModelCalls(log);
    expect(calls.ok && calls.value[0]?.mode).toBe('api_key');
    expect(await readFile(log, 'utf8')).not.toContain('ABCDEFGH');
  });
});

describe('kiểm thử tĩnh: chỉ một nơi tạo tiến trình claude', () => {
  /** Tệp nguồn (không kể test) được phép tạo tiến trình con, và lý do. */
  const ALLOWED: Record<string, string> = {
    'core/claude/guard.ts': 'nơi duy nhất chạy claude cho một phiên',
    'core/git/exec.ts': 'chạy git',
    'core/install/doctor.ts': 'chỉ chạy claude --version',
    'cli/src/commands/serve.ts': 'mở trình duyệt',
    'core/browser/render.ts': 'chạy trình cài Chromium của playwright-core (sdlc setup browsers)',
    'core/tools/run.ts': 'chạy công cụ của dự án theo tools.yaml (API-09), từ chối lệnh claude',
    'core/browser/script.ts': 'chạy kịch bản Playwright của TC tự động trong đợt SIT (TSK-135)',
  };
  const packagesDir = fileURLToPath(new URL('../../', import.meta.url));

  async function sources(d: string): Promise<string[]> {
    const out: string[] = [];
    for (const e of await readdir(d, { withFileTypes: true })) {
      if (['node_modules', 'dist', '__fixtures__', 'e2e'].includes(e.name)) continue;
      const p = join(d, e.name);
      if (e.isDirectory()) out.push(...(await sources(p)));
      else if (/\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name)) out.push(p);
    }
    return out;
  }

  it('chỉ các tệp trong danh sách nhập execa hoặc child_process', async () => {
    const found: string[] = [];
    for (const file of await sources(packagesDir)) {
      const text = await readFile(file, 'utf8');
      if (/from 'execa'|from 'node:child_process'|require\('child_process'\)/.test(text)) {
        found.push(relative(packagesDir, file).split(sep).join('/'));
      }
    }
    expect(found.sort()).toEqual(Object.keys(ALLOWED).sort());
  });

  it('doctor chỉ chạy claude với --version; mọi nơi khác của lõi đi qua launchClaude', async () => {
    const doctor = await readFile(join(packagesDir, 'core/install/doctor.ts'), 'utf8');
    const claudeCalls =
      doctor.match(/run\([^)]*'claude'[^)]*\)|claudePath \?\? 'claude'[^)]*\)/g) ?? [];
    expect(claudeCalls.length).toBeGreaterThan(0);
    for (const c of claudeCalls) expect(c).toContain("'--version'");
    const session = await readFile(join(packagesDir, 'core/claude/session.ts'), 'utf8');
    expect(session).toContain('launchClaude(');
    expect(session).not.toMatch(/spawn\(|execa/);
  });
});
