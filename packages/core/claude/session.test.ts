/**
 * TSK-112 (cờ bảo mật 1 của review cổng 3): với kết nối bằng khóa API, khóa đi qua ống số 3, không
 * nằm trong biến môi trường của tiến trình `claude`, nên lệnh con do tác tử chạy không thấy khóa.
 *
 * Test này tạo tiến trình thật (không dùng `fakeSpawn`): một tệp `claude` giả bằng Node.js đọc ống
 * số 3, chạy một lệnh con in môi trường, ghi kết quả ra tệp rồi in luồng của một phiên thành công.
 * Phép thử với Claude Code thật ở `tools/spikes/claude/apikey-env.mjs`.
 */
import { chmod, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { MemorySecretStore } from '../install/index.js';
import { FakeClock } from '../kernel/index.js';
import { OK_SESSION } from './fake.js';
import type { ClaudeConnection } from './model.js';
import { runSession } from './session.js';

const KEY = 'sk-ant-api03-TSK112-KHONG-DUOC-LO-ABCD';

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'sdlc-session-'));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

async function fakeClaude(): Promise<string> {
  const file = join(dir, 'claude');
  const script = `#!${process.execPath}
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
let fd3 = '';
try { fd3 = fs.readFileSync(Number(process.env.CLAUDE_CODE_API_KEY_FILE_DESCRIPTOR ?? 3), 'utf8'); } catch {}
const env = { ...process.env };
delete env.CLAUDE_CODE_API_KEY_FILE_DESCRIPTOR;
const child = execFileSync(process.execPath, ['-e', 'process.stdout.write(JSON.stringify(process.env))'], { env, encoding: 'utf8' });
fs.writeFileSync(${JSON.stringify(join(dir, 'report.json'))}, JSON.stringify({ fd3, own: JSON.stringify(process.env), child }));
for (const line of ${JSON.stringify(OK_SESSION)}) process.stdout.write(line + '\\n');
`;
  await writeFile(file, script, 'utf8');
  await chmod(file, 0o755);
  return file;
}

describe.skipIf(process.platform === 'win32')('khóa API không lộ cho lệnh con (TSK-112)', () => {
  it('khóa chỉ đi qua ống số 3; môi trường của claude và lệnh con không có khóa', async () => {
    const store = new MemorySecretStore();
    await store.set('sdlc-studio/claude/api-key', KEY);
    const conn: ClaudeConnection = {
      mode: 'api_key',
      models: ['claude-haiku-5-5'],
      currency: 'USD',
      secretRef: 'sdlc-studio/claude/api-key',
      last4: 'ABCD',
    };
    const r = await runSession(
      conn,
      {
        model: 'claude-haiku-5-5',
        allowedTools: ['Bash'],
        prompt: 'In môi trường',
        cwd: dir,
        projectCode: 'SDLC-STUDIO',
        stage: 5,
      },
      {
        modelCallLog: join(dir, 'model-calls.jsonl'),
        clock: new FakeClock('2026-12-02T00:00:00Z'),
        secretStore: store,
        claudePath: await fakeClaude(),
        env: {
          PATH: process.env['PATH'] ?? '',
          HOME: dir,
          ANTHROPIC_API_KEY: 'sk-ant-cua-may-chu',
        },
        sleep: async () => {},
      },
    );
    expect(r.ok && r.value.status).toBe('completed');
    const report = JSON.parse(await readFile(join(dir, 'report.json'), 'utf8')) as {
      fd3: string;
      own: string;
      child: string;
    };
    expect(report.fd3).toBe(KEY);
    expect(report.own).not.toContain('sk-ant');
    expect(report.own).toContain('"CLAUDE_CODE_API_KEY_FILE_DESCRIPTOR":"3"');
    expect(report.child).not.toContain('sk-ant');
    expect(report.child).not.toContain('ANTHROPIC_API_KEY');
  });
});
