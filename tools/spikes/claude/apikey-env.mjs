#!/usr/bin/env node
/**
 * Phép thử TSK-112 (cờ bảo mật 1 của review cổng 3): lệnh con mà tác tử chạy có thấy khóa API không.
 *
 * Không cần khóa thật và không gọi Anthropic: tập lệnh dựng một máy chủ Messages API giả trên
 * 127.0.0.1. Lần gọi đầu, "mô hình" yêu cầu công cụ Bash chạy lệnh in môi trường; lần gọi sau trả
 * lời kết thúc. Claude Code thật chạy lệnh đó, nên kết quả công cụ cho biết lệnh con nhận được gì.
 *
 *   node tools/spikes/claude/apikey-env.mjs [--claude <đường dẫn>] [--mode env|scrub|helper|fd]
 *
 * Mỗi chế độ là một cách đưa khóa cho Claude Code:
 *   env     ANTHROPIC_API_KEY trong môi trường của `claude` (cách của Pha 0 đến Pha 2)
 *   scrub   như env, thêm CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1
 *   helper  không có biến; `apiKeyHelper` trong tệp cấu hình tạm truyền bằng `--settings`
 *   fd      không có biến; CLAUDE_CODE_API_KEY_FILE_DESCRIPTOR trỏ tới ống số 3
 *
 * Kết quả in một dòng JSON mỗi chế độ: chế độ, phiên có chạy được không, lệnh con có thấy khóa không.
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';

const SENTINEL = 'sk-ant-api03-SDLCSTUDIO-SPIKE-' + Math.random().toString(36).slice(2, 10);
const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : dflt;
};
const claudeBin = opt('--claude', process.platform === 'win32' ? 'claude.cmd' : 'claude');
const modes = (opt('--mode', 'env,scrub,helper,fd') ?? '').split(',');
const win = process.platform === 'win32';
// Ngoài môi trường của chính lệnh con: thử đọc ống số 3 và môi trường của các tiến trình cha (Linux).
const printEnv =
  opt('--cmd') ??
  (win
    ? 'set'
    : 'env; echo ---FD3; cat /proc/self/fd/3 2>&1 | head -c 200; echo; echo ---ANCESTORS; ' +
      'p=$$; while [ "$p" -gt 1 ]; do tr "\\0" "\\n" < /proc/$p/environ 2>/dev/null; p=$(awk "{print \\$4}" /proc/$p/stat); done');

/** Máy chủ Messages API giả: lần đầu gọi Bash, lần sau kết thúc. */
function fakeApi() {
  const seen = { keys: new Set(), calls: 0 };
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      const key = req.headers['x-api-key'];
      if (key) seen.keys.add(String(key));
      if (!req.url.startsWith('/v1/messages')) {
        res.writeHead(404).end('{}');
        return;
      }
      if (req.url.startsWith('/v1/messages/count_tokens')) {
        res.writeHead(200, { 'content-type': 'application/json' }).end('{"input_tokens":10}');
        return;
      }
      seen.calls += 1;
      let parsed = {};
      try {
        parsed = JSON.parse(body);
      } catch {
        /* bỏ qua */
      }
      const msgs = parsed.messages ?? [];
      const last = msgs[msgs.length - 1];
      const hasResult =
        Array.isArray(last?.content) && last.content.some((b) => b.type === 'tool_result');
      const model = parsed.model ?? 'claude-test';
      const stream = parsed.stream === true;
      const blocks = hasResult
        ? [{ type: 'text', text: 'Xong.' }]
        : [
            {
              type: 'tool_use',
              id: 'toolu_spike_1',
              name: 'Bash',
              input: { command: printEnv, description: 'In môi trường' },
            },
          ];
      const stop = hasResult ? 'end_turn' : 'tool_use';
      const message = {
        id: 'msg_spike_' + seen.calls,
        type: 'message',
        role: 'assistant',
        model,
        content: blocks,
        stop_reason: stop,
        stop_sequence: null,
        usage: { input_tokens: 10, output_tokens: 5 },
      };
      if (!stream) {
        res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(message));
        return;
      }
      res.writeHead(200, { 'content-type': 'text/event-stream' });
      const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      send('message_start', {
        type: 'message_start',
        message: { ...message, content: [], stop_reason: null },
      });
      blocks.forEach((b, index) => {
        if (b.type === 'text') {
          send('content_block_start', {
            type: 'content_block_start',
            index,
            content_block: { type: 'text', text: '' },
          });
          send('content_block_delta', {
            type: 'content_block_delta',
            index,
            delta: { type: 'text_delta', text: b.text },
          });
        } else {
          send('content_block_start', {
            type: 'content_block_start',
            index,
            content_block: { type: 'tool_use', id: b.id, name: b.name, input: {} },
          });
          send('content_block_delta', {
            type: 'content_block_delta',
            index,
            delta: { type: 'input_json_delta', partial_json: JSON.stringify(b.input) },
          });
        }
        send('content_block_stop', { type: 'content_block_stop', index });
      });
      send('message_delta', {
        type: 'message_delta',
        delta: { stop_reason: stop, stop_sequence: null },
        usage: { output_tokens: 5 },
      });
      send('message_stop', { type: 'message_stop' });
      res.end();
    });
  });
  return new Promise((resolve) =>
    server.listen(0, '127.0.0.1', () => resolve({ server, seen, port: server.address().port })),
  );
}

function baseEnv() {
  const keep = [
    'PATH',
    'HOME',
    'USERPROFILE',
    'APPDATA',
    'LOCALAPPDATA',
    'SystemRoot',
    'TEMP',
    'TMP',
    'LANG',
    'ComSpec',
    'PATHEXT',
  ];
  const out = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (keep.some((n) => n.toLowerCase() === k.toLowerCase())) out[k] = v;
  }
  return out;
}

async function runMode(mode) {
  const api = await fakeApi();
  const dir = mkdtempSync(path.join(tmpdir(), 'sdlc-apikey-'));
  const env = {
    ...baseEnv(),
    CLAUDE_CONFIG_DIR: path.join(dir, 'config'),
    ANTHROPIC_BASE_URL: `http://127.0.0.1:${api.port}`,
    DISABLE_TELEMETRY: '1',
    DISABLE_ERROR_REPORTING: '1',
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
  };
  const cliArgs = [
    '-p',
    '--output-format',
    'stream-json',
    '--verbose',
    '--model',
    'claude-sonnet-4-5',
    '--tools',
    'Bash',
    '--allowedTools',
    opt('--allowed', 'Bash'),
  ];
  if (opt('--allowed')) cliArgs.push('--permission-mode', 'acceptEdits');
  const stdio = ['pipe', 'pipe', 'pipe'];
  if (mode === 'env' || mode === 'scrub') env.ANTHROPIC_API_KEY = SENTINEL;
  if (mode === 'scrub') env.CLAUDE_CODE_SUBPROCESS_ENV_SCRUB = '1';
  if (mode === 'helper') {
    const keyFile = path.join(dir, 'k');
    writeFileSync(keyFile, SENTINEL, { mode: 0o600 });
    const helper = path.join(dir, 'helper.mjs');
    writeFileSync(
      helper,
      `import { readFileSync } from 'node:fs';\nprocess.stdout.write(readFileSync(${JSON.stringify(keyFile)}, 'utf8'));\n`,
    );
    const settings = path.join(dir, 'settings.json');
    writeFileSync(settings, JSON.stringify({ apiKeyHelper: `node ${JSON.stringify(helper)}` }));
    cliArgs.push('--settings', settings);
  }
  if (mode === 'fd') {
    env.CLAUDE_CODE_API_KEY_FILE_DESCRIPTOR = '3';
    stdio.push('pipe');
  }
  const child = spawn(claudeBin, cliArgs, { cwd: dir, env, stdio, shell: win });
  if (mode === 'fd') {
    child.stdio[3].end(SENTINEL);
  }
  child.stdin.end('Chạy lệnh in môi trường.');
  let out = '';
  let errText = '';
  child.stdout.on('data', (c) => (out += c));
  child.stderr.on('data', (c) => (errText += c));
  const code = await new Promise((resolve) => {
    const t = setTimeout(() => child.kill(), 90_000);
    child.on('close', (c) => {
      clearTimeout(t);
      resolve(c);
    });
  });
  api.server.close();
  let toolOutput;
  for (const line of out.split('\n')) {
    try {
      const ev = JSON.parse(line);
      for (const b of ev.message?.content ?? []) {
        if (b.type === 'tool_result')
          toolOutput = typeof b.content === 'string' ? b.content : JSON.stringify(b.content);
      }
    } catch {
      /* dòng không phải JSON */
    }
  }
  rmSync(dir, { recursive: true, force: true });
  const result = {
    mode,
    exitCode: code,
    apiCalls: api.seen.calls,
    keyReachedApi: api.seen.keys.has(SENTINEL),
    toolRan: toolOutput !== undefined,
    childSawKey: toolOutput === undefined ? null : toolOutput.includes(SENTINEL),
    childSawKeyName: toolOutput === undefined ? null : /ANTHROPIC_API_KEY/i.test(toolOutput),
  };
  if (!result.toolRan) result.stderr = errText.slice(-600) || out.slice(-600);
  if (process.env.SPIKE_DEBUG) result.toolOutput = toolOutput;
  if (opt('--cmd')) result.toolOutput = (toolOutput ?? '').slice(0, 400);
  return result;
}

for (const mode of modes) {
  console.log(JSON.stringify(await runMode(mode)));
}
