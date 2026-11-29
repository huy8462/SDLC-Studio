#!/usr/bin/env node
// TSK-003, phép thử 1: chạy Claude Code từ một tiến trình Node (ADR-006, ADR-007, mục 5.7 của DDD-00).
//
// Cách dùng (từ thư mục tools/spikes, sau khi `npm install`):
//   node claude/run-session.mjs <tình huống>... [--model <tên>] [--claude <đường dẫn>] [--no-fixtures]
//
// Tình huống: preflight, minimal, env-strict, write-file, auth-failed, bad-model, stopped, api-key, all
//   all = mọi tình huống trừ api-key (api-key chỉ chạy khi shell gọi tập lệnh có ANTHROPIC_API_KEY).
//
// Tập lệnh không đọc, không ghi thông tin đăng nhập của Claude Code. Tiến trình con chỉ nhận các biến
// môi trường trong danh sách cho phép, nên không có ANTHROPIC_API_KEY trừ tình huống api-key.

import { execa } from 'execa';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..', '..');
const FIXTURES = path.join(REPO, 'packages', 'core', 'claude', '__fixtures__');
const RESULTS = path.join(HERE, 'results', `results-${process.platform}.json`);
const IS_WIN = process.platform === 'win32';

// ---------------------------------------------------------------------------------------------
// Tham số dòng lệnh
// ---------------------------------------------------------------------------------------------
const argv = process.argv.slice(2);
const opts = { model: 'haiku', claude: 'claude', fixtures: true, passEnv: [] };
const wanted = [];
for (let i = 0; i < argv.length; i += 1) {
  const a = argv[i];
  if (a === '--model') opts.model = argv[++i];
  else if (a === '--claude') opts.claude = argv[++i];
  else if (a === '--no-fixtures') opts.fixtures = false;
  else if (a === '--pass-env') opts.passEnv = argv[++i].split(',');
  else wanted.push(a);
}

// ---------------------------------------------------------------------------------------------
// Biến môi trường của tiến trình con
// ---------------------------------------------------------------------------------------------
// Danh sách đúng như mục 5.7 của DDD-00.
const ENV_DDD = [
  'PATH',
  'HOME',
  'USERPROFILE',
  'APPDATA',
  'LANG',
  'TMP',
  'TEMP',
  'HTTP_PROXY',
  'HTTPS_PROXY',
  'NO_PROXY',
  'http_proxy',
  'https_proxy',
  'no_proxy',
];
// Phần thêm mà một tiến trình Windows thường cần để khởi động và nối mạng.
const ENV_EXTRA = [
  'SystemRoot',
  'windir',
  'SystemDrive',
  'ComSpec',
  'PATHEXT',
  'LOCALAPPDATA',
  'HOMEDRIVE',
  'HOMEPATH',
  'ProgramData',
  'ProgramFiles',
  'ProgramFiles(x86)',
  'USERNAME',
  'CLAUDE_CODE_GIT_BASH_PATH',
  'NODE_EXTRA_CA_CERTS',
  'SSL_CERT_FILE',
];

function pickEnv(names) {
  const out = {};
  const src = process.env;
  const keys = Object.keys(src);
  for (const name of names) {
    const hit = IS_WIN
      ? keys.find((k) => k.toLowerCase() === name.toLowerCase())
      : name in src
        ? name
        : undefined;
    if (hit !== undefined && src[hit] !== undefined) out[hit] = src[hit];
  }
  return out;
}

function childEnv({ strict = false, extra = {} } = {}) {
  const names = strict ? ENV_DDD : [...ENV_DDD, ...ENV_EXTRA, ...opts.passEnv];
  return { ...pickEnv(names), ...extra };
}

// ---------------------------------------------------------------------------------------------
// Làm sạch dữ liệu trước khi ghi vào repo: đường dẫn máy, tên người dùng, thư điện tử, khóa
// ---------------------------------------------------------------------------------------------
function pathForms(p) {
  const forms = new Set([p, p.replaceAll('\\', '\\\\'), p.replaceAll('\\', '/')]);
  try {
    const real = fs.realpathSync.native(p);
    forms.add(real);
    forms.add(real.replaceAll('\\', '\\\\'));
    forms.add(real.replaceAll('\\', '/'));
  } catch {
    /* thư mục có thể đã bị xóa */
  }
  return [...forms].sort((a, b) => b.length - a.length);
}

function makeSanitizer(replacements) {
  const pairs = [];
  for (const [p, label] of replacements) {
    if (!p) continue;
    for (const f of pathForms(p)) pairs.push([f, label]);
  }
  pairs.sort((a, b) => b[0].length - a[0].length);
  const user = os.userInfo().username;
  return (text) => {
    let t = text;
    for (const [from, to] of pairs) {
      t = t.split(from).join(to);
      if (IS_WIN) {
        // Windows không phân biệt hoa thường ở ký tự ổ đĩa
        const alt =
          from[0] === from[0].toUpperCase()
            ? from[0].toLowerCase() + from.slice(1)
            : from[0].toUpperCase() + from.slice(1);
        t = t.split(alt).join(to);
      }
    }
    t = t.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '<EMAIL>');
    t = t.replace(/sk-ant-[A-Za-z0-9_-]+/g, '<API_KEY>');
    if (user && user.length >= 3) t = t.split(user).join('<USER>');
    return t;
  };
}

// Dòng `system/init` liệt kê máy chủ MCP, plugin, skill, lệnh của người dùng: không đưa vào repo.
function redactEvent(ev) {
  // Danh sách lệnh và skill của người dùng: không đưa vào repo.
  if (ev && ev.type === 'system' && ev.subtype === 'commands_changed') {
    return { ...ev, commands: [] };
  }
  if (ev && ev.type === 'system' && ev.subtype === 'init') {
    const copy = { ...ev };
    for (const key of [
      'mcp_servers',
      'plugins',
      'slash_commands',
      'terminal_slash_commands',
      'skills',
      'agents',
    ]) {
      if (Array.isArray(copy[key])) copy[key] = [];
    }
    if (Array.isArray(copy.tools))
      copy.tools = copy.tools.filter((t) => typeof t === 'string' && !t.startsWith('mcp__'));
    if (copy.memory_paths) copy.memory_paths = {};
    if (copy.messaging_socket_path) copy.messaging_socket_path = '<SOCKET>';
    return copy;
  }
  return ev;
}

function writeFixture(name, run, sanitize) {
  if (!opts.fixtures) return null;
  fs.mkdirSync(FIXTURES, { recursive: true });
  const file = path.join(FIXTURES, name);
  const lines = run.lines.map((l) => {
    if (l.event) return sanitize(JSON.stringify(redactEvent(l.event)));
    return sanitize(l.raw);
  });
  fs.writeFileSync(file, lines.join('\n') + (lines.length ? '\n' : ''), 'utf8');
  return path.relative(REPO, file).replaceAll('\\', '/');
}

// ---------------------------------------------------------------------------------------------
// Chạy một phiên Claude Code
// ---------------------------------------------------------------------------------------------
async function runClaude({ args, cwd, env, prompt, timeoutMs = 180_000, onEvent }) {
  const started = Date.now();
  const lines = [];
  let stderr = '';
  let firstEventMs = null;
  const sub = execa(opts.claude, args, {
    cwd,
    env,
    extendEnv: false,
    input: prompt,
    reject: false,
    buffer: false,
    timeout: timeoutMs,
    windowsHide: true,
    stdout: 'pipe',
    stderr: 'pipe',
  });
  sub.stderr.setEncoding('utf8');
  sub.stderr.on('data', (d) => {
    stderr += d;
  });
  const rl = readline.createInterface({ input: sub.stdout, crlfDelay: Infinity });
  const ctl = { sub, killedByUs: false };
  const reading = (async () => {
    for await (const raw of rl) {
      if (!raw.trim()) continue;
      if (firstEventMs === null) firstEventMs = Date.now() - started;
      let event = null;
      try {
        event = JSON.parse(raw);
      } catch {
        /* dòng không phải JSON */
      }
      lines.push({ raw, event });
      if (event) describe(event);
      if (onEvent) await onEvent(event, ctl, lines);
    }
  })();
  const res = await sub;
  await reading.catch(() => {});
  return {
    command: [opts.claude, ...args].join(' '),
    exitCode: res.exitCode ?? null,
    signal: res.signal ?? null,
    timedOut: Boolean(res.timedOut),
    spawnError:
      res.exitCode === undefined && !res.signal ? res.shortMessage || res.message || null : null,
    errorCode: res.code ?? null,
    durationMs: Date.now() - started,
    firstEventMs,
    lines,
    stderr,
    pid: sub.pid ?? null,
  };
}

function describe(ev) {
  let line = `    · ${ev.type}${ev.subtype ? '/' + ev.subtype : ''}`;
  if (ev.type === 'assistant' && ev.message && Array.isArray(ev.message.content)) {
    const parts = ev.message.content.map((c) =>
      c.type === 'tool_use' ? `tool_use:${c.name}` : c.type,
    );
    line += ` [${parts.join(', ')}]`;
  }
  if (ev.type === 'result') line += ` is_error=${ev.is_error} duration_ms=${ev.duration_ms}`;
  console.log(line);
}

function summarize(run, sanitize) {
  const events = run.lines.map((l) => l.event).filter(Boolean);
  const init = events.find((e) => e.type === 'system' && e.subtype === 'init');
  const result = events.find((e) => e.type === 'result');
  const typeCounts = {};
  for (const e of events) {
    const k = e.subtype ? `${e.type}/${e.subtype}` : e.type;
    typeCounts[k] = (typeCounts[k] || 0) + 1;
  }
  const toolUses = [];
  for (const e of events) {
    if (e.type === 'assistant' && Array.isArray(e.message?.content)) {
      for (const c of e.message.content) if (c.type === 'tool_use') toolUses.push(c.name);
    }
  }
  const s = (v) => (typeof v === 'string' ? sanitize(v) : v);
  return {
    command: s(run.command),
    exitCode: run.exitCode,
    signal: run.signal,
    timedOut: run.timedOut,
    spawnError: s(run.spawnError),
    errorCode: run.errorCode,
    durationMs: run.durationMs,
    firstEventMs: run.firstEventMs,
    lineCount: run.lines.length,
    nonJsonLines: run.lines.filter((l) => !l.event).map((l) => s(l.raw).slice(0, 500)),
    typeCounts,
    toolUses,
    init: init
      ? {
          claude_code_version: init.claude_code_version,
          model: init.model,
          apiKeySource: init.apiKeySource,
          permissionMode: init.permissionMode,
          toolCount: Array.isArray(init.tools) ? init.tools.length : null,
          mcpServerCount: Array.isArray(init.mcp_servers) ? init.mcp_servers.length : null,
          keys: Object.keys(init),
        }
      : null,
    result: result
      ? {
          subtype: result.subtype,
          is_error: result.is_error,
          api_error_status: result.api_error_status,
          api_error_type: result.api_error_type,
          terminal_reason: result.terminal_reason,
          stop_reason: result.stop_reason,
          result: s(
            typeof result.result === 'string' ? result.result.slice(0, 500) : result.result,
          ),
          duration_ms: result.duration_ms,
          duration_api_ms: result.duration_api_ms,
          num_turns: result.num_turns,
          total_cost_usd: result.total_cost_usd,
          usage: result.usage
            ? {
                input_tokens: result.usage.input_tokens,
                output_tokens: result.usage.output_tokens,
                cache_creation_input_tokens: result.usage.cache_creation_input_tokens,
                cache_read_input_tokens: result.usage.cache_read_input_tokens,
              }
            : null,
          keys: Object.keys(result),
        }
      : null,
    rateLimitEvents: events
      .filter((e) => e.type === 'rate_limit_event')
      .map((e) => e.rate_limit_info ?? e)
      .slice(0, 3),
    stderr: s(run.stderr).slice(0, 2000),
  };
}

// ---------------------------------------------------------------------------------------------
// Tiện ích
// ---------------------------------------------------------------------------------------------
// Trả đường dẫn dài: trên Windows, %TEMP% có thể ở dạng tên ngắn 8.3 (ví dụ ADMINI~1) và Claude Code
// chặn công cụ ghi vào đường dẫn tuyệt đối có tên ngắn, đòi người duyệt tay (lần chạy 29/11/2026).
function tmpDir(label) {
  return fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), `sdlc-spike-${label}-`)));
}

function rmrf(p) {
  try {
    fs.rmSync(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch {
    /* bỏ qua */
  }
}

function baseArgs(model = opts.model) {
  return ['-p', '--output-format', 'stream-json', '--verbose', '--model', model];
}

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', windowsHide: true });
}

function processTable() {
  try {
    if (IS_WIN) {
      const out = execFileSync(
        'powershell.exe',
        [
          '-NoProfile',
          '-NonInteractive',
          '-Command',
          'Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,Name | ConvertTo-Json -Compress',
        ],
        { encoding: 'utf8', windowsHide: true, maxBuffer: 32 * 1024 * 1024 },
      );
      return JSON.parse(out).map((p) => ({
        pid: p.ProcessId,
        ppid: p.ParentProcessId,
        name: p.Name,
      }));
    }
    const out = execFileSync('ps', ['-eo', 'pid=,ppid=,comm='], { encoding: 'utf8' });
    return out
      .trim()
      .split('\n')
      .map((l) => {
        const m = l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/);
        return m ? { pid: Number(m[1]), ppid: Number(m[2]), name: m[3] } : null;
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

function descendants(rootPid) {
  const table = processTable();
  const out = [];
  const queue = [rootPid];
  while (queue.length) {
    const p = queue.shift();
    for (const row of table) {
      if (row.ppid === p && !out.some((o) => o.pid === row.pid)) {
        out.push(row);
        queue.push(row.pid);
      }
    }
  }
  return out;
}

function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------------------------
// Các tình huống
// ---------------------------------------------------------------------------------------------
const scenarios = {
  // Thông tin môi trường: phiên bản, nơi cài, trạng thái đăng nhập (đã bỏ thư điện tử và tổ chức).
  async preflight() {
    const env = childEnv();
    const sanitize = makeSanitizer([[os.homedir(), '<HOME>']]);
    const out = {
      node: process.version,
      platform: process.platform,
      arch: process.arch,
      osRelease: os.release(),
    };
    const v = await execa(opts.claude, ['--version'], {
      env,
      extendEnv: false,
      reject: false,
      windowsHide: true,
    });
    out.claudeVersion = v.exitCode === 0 ? v.stdout.trim() : null;
    out.claudeVersionError = v.exitCode === 0 ? null : sanitize(v.shortMessage || v.stderr || '');
    try {
      const where = execFileSync(IS_WIN ? 'where.exe' : 'which', ['claude'], {
        encoding: 'utf8',
        windowsHide: true,
      });
      out.claudePath = where
        .trim()
        .split(/\r?\n/)
        .map((p) => sanitize(p));
    } catch {
      out.claudePath = null;
    }
    try {
      out.git = execFileSync('git', ['--version'], { encoding: 'utf8', windowsHide: true }).trim();
    } catch {
      out.git = null;
    }
    const a = await execa(opts.claude, ['auth', 'status'], {
      env,
      extendEnv: false,
      reject: false,
      windowsHide: true,
    });
    out.authStatusExitCode = a.exitCode ?? null;
    try {
      const j = JSON.parse(a.stdout);
      out.authStatus = {
        loggedIn: j.loggedIn,
        authMethod: j.authMethod,
        apiProvider: j.apiProvider,
        subscriptionType: j.subscriptionType,
        apiKeySource: j.apiKeySource,
        keys: Object.keys(j),
      };
    } catch {
      out.authStatusRaw = sanitize((a.stdout || a.stderr || '').slice(0, 500));
    }
    out.parentHasApiKey = Boolean(process.env.ANTHROPIC_API_KEY);
    out.childEnvNames = Object.keys(env).sort();
    out.pass = Boolean(out.claudeVersion);
    return out;
  },

  // Bước 1: phiên tối thiểu bằng phiên đăng nhập sẵn có, không ANTHROPIC_API_KEY.
  async minimal() {
    const cwd = tmpDir('min');
    const sanitize = makeSanitizer([
      [cwd, '<CWD>'],
      [os.homedir(), '<HOME>'],
    ]);
    try {
      const env = childEnv();
      const run = await runClaude({
        args: baseArgs(),
        cwd,
        env,
        prompt: 'Trả lời đúng một từ: OK',
      });
      const sum = summarize(run, sanitize);
      sum.envHasApiKey = 'ANTHROPIC_API_KEY' in env;
      sum.fixture = writeFixture('session-minimal.jsonl', run, sanitize);
      sum.pass = run.exitCode === 0 && sum.result?.is_error === false && !sum.envHasApiKey;
      return sum;
    } finally {
      rmrf(cwd);
    }
  },

  // Như minimal nhưng chỉ truyền đúng danh sách biến của mục 5.7 DDD-00.
  async 'env-strict'() {
    const cwd = tmpDir('env');
    const sanitize = makeSanitizer([
      [cwd, '<CWD>'],
      [os.homedir(), '<HOME>'],
    ]);
    try {
      const env = childEnv({ strict: true });
      const run = await runClaude({
        args: baseArgs(),
        cwd,
        env,
        prompt: 'Trả lời đúng một từ: OK',
        timeoutMs: 90_000,
      });
      const sum = summarize(run, sanitize);
      sum.envNames = Object.keys(env).sort();
      sum.pass = run.exitCode === 0 && sum.result?.is_error === false;
      return sum;
    } finally {
      rmrf(cwd);
    }
  },

  // Bước 2: phiên ghi tệp với đủ tham số của mục 5.7 DDD-00.
  async 'write-file'() {
    const cwd = tmpDir('repo');
    const inputDir = tmpDir('input');
    const skillDir = tmpDir('skill');
    const sanitize = makeSanitizer([
      [cwd, '<CWD>'],
      [inputDir, '<INPUT_DIR>'],
      [skillDir, '<SKILL_DIR>'],
      [os.homedir(), '<HOME>'],
    ]);
    try {
      git(cwd, 'init', '-q');
      fs.writeFileSync(path.join(cwd, 'README.md'), '# Repo thử\n', 'utf8');
      git(cwd, 'add', '.');
      git(
        cwd,
        '-c',
        'user.name=Spike',
        '-c',
        'user.email=spike@example.invalid',
        'commit',
        '-q',
        '-m',
        'khởi tạo',
      );
      fs.writeFileSync(
        path.join(inputDir, 'dau-vao.md'),
        'Mã bí danh của phép thử là LUA-CHIN-2026.\n',
        'utf8',
      );
      const skillFile = path.join(skillDir, 'skill.md');
      fs.writeFileSync(
        skillFile,
        'Quy tắc bắt buộc: mọi tệp Markdown bạn ghi phải kết thúc bằng một dòng riêng có nội dung đúng là `SPIKE-SKILL-OK`.\n',
        'utf8',
      );
      const args = [
        ...baseArgs(),
        '--allowedTools',
        'Read,Write,Edit,Glob,Grep',
        '--add-dir',
        inputDir,
        '--permission-mode',
        'acceptEdits',
        '--append-system-prompt-file',
        skillFile,
      ];
      const prompt = [
        `Đọc tệp ${path.join(inputDir, 'dau-vao.md')}.`,
        'Sau đó ghi tệp `out/ket-qua.md` trong thư mục làm việc hiện tại, nội dung gồm một tiêu đề cấp 1 "Kết quả" và một dòng chép lại mã bí danh trong tệp vừa đọc.',
        'Không làm gì khác.',
      ].join('\n');
      const run = await runClaude({ args, cwd, env: childEnv(), prompt, timeoutMs: 240_000 });
      const sum = summarize(run, sanitize);
      const outFile = path.join(cwd, 'out', 'ket-qua.md');
      const content = fs.existsSync(outFile) ? fs.readFileSync(outFile, 'utf8') : null;
      const events = run.lines.map((l) => l.event).filter(Boolean);
      sum.checks = {
        fileWritten: content !== null,
        contentHasToken: Boolean(content && content.includes('LUA-CHIN-2026')),
        systemPromptFileApplied: Boolean(content && content.includes('SPIKE-SKILL-OK')),
        gitStatus: sanitize(git(cwd, '-c', 'core.quotepath=false', 'status', '--porcelain').trim()),
        fixtureHasWriteTool: sum.toolUses.includes('Write'),
        fixtureHasReadOutsideCwd: sum.toolUses.includes('Read'),
        fixtureHasUsage:
          events.some((e) => e.type === 'result' && e.usage) ||
          events.some((e) => e.type === 'assistant' && e.message?.usage),
        fixtureHasResult: events.some((e) => e.type === 'result'),
      };
      sum.fixture = writeFixture('session-write-file.jsonl', run, sanitize);
      const c = sum.checks;
      sum.pass =
        run.exitCode === 0 &&
        c.fileWritten &&
        c.contentHasToken &&
        c.fixtureHasWriteTool &&
        c.fixtureHasUsage &&
        c.fixtureHasResult;
      return sum;
    } finally {
      rmrf(cwd);
      rmrf(inputDir);
      rmrf(skillDir);
    }
  },

  // Bước 3a: chưa đăng nhập. Mô phỏng bằng CLAUDE_CONFIG_DIR trỏ tới thư mục rỗng, không đụng tới
  // phiên đăng nhập thật. (Trên macOS thông tin đăng nhập nằm ở Keychain nên cách này không mô phỏng được.)
  async 'auth-failed'() {
    const cwd = tmpDir('auth');
    const cfg = tmpDir('cfg');
    const sanitize = makeSanitizer([
      [cwd, '<CWD>'],
      [cfg, '<EMPTY_CONFIG_DIR>'],
      [os.homedir(), '<HOME>'],
    ]);
    try {
      const env = childEnv({ extra: { CLAUDE_CONFIG_DIR: cfg } });
      const run = await runClaude({
        args: baseArgs(),
        cwd,
        env,
        prompt: 'Trả lời đúng một từ: OK',
        timeoutMs: 90_000,
      });
      const sum = summarize(run, sanitize);
      const st = await execa(opts.claude, ['auth', 'status'], {
        env,
        extendEnv: false,
        reject: false,
        windowsHide: true,
      });
      sum.authStatusExitCode = st.exitCode ?? null;
      sum.authStatusOutput = sanitize((st.stdout || st.stderr || '').slice(0, 600));
      sum.fixture = writeFixture('session-auth-failed.jsonl', run, sanitize);
      sum.pass = run.exitCode !== 0 || sum.result?.is_error === true;
      sum.note = 'Đạt nghĩa là tình huống lỗi xảy ra và ghi nhận được dấu hiệu.';
      return sum;
    } finally {
      rmrf(cwd);
      rmrf(cfg);
    }
  },

  // Bước 3b: tên mô hình sai.
  async 'bad-model'() {
    const cwd = tmpDir('model');
    const sanitize = makeSanitizer([
      [cwd, '<CWD>'],
      [os.homedir(), '<HOME>'],
    ]);
    try {
      const run = await runClaude({
        args: baseArgs('claude-khong-co-mo-hinh-nay'),
        cwd,
        env: childEnv(),
        prompt: 'Trả lời đúng một từ: OK',
        timeoutMs: 90_000,
      });
      const sum = summarize(run, sanitize);
      sum.fixture = writeFixture('session-bad-model.jsonl', run, sanitize);
      sum.pass = run.exitCode !== 0 || sum.result?.is_error === true;
      sum.note = 'Đạt nghĩa là tình huống lỗi xảy ra và ghi nhận được dấu hiệu.';
      return sum;
    } finally {
      rmrf(cwd);
    }
  },

  // Bước 3c: dừng tiến trình giữa chừng, ngay sau lời gọi công cụ ghi tệp đầu tiên.
  async stopped() {
    const cwd = tmpDir('stop');
    const sanitize = makeSanitizer([
      [cwd, '<CWD>'],
      [os.homedir(), '<HOME>'],
    ]);
    try {
      git(cwd, 'init', '-q');
      const args = [
        ...baseArgs(),
        '--allowedTools',
        'Read,Write,Edit',
        '--permission-mode',
        'acceptEdits',
      ];
      const prompt =
        'Ghi lần lượt 6 tệp `bai-1.md` đến `bai-6.md` trong thư mục hiện tại, mỗi lần gọi công cụ chỉ ghi một tệp, mỗi tệp là một đoạn văn khoảng 250 từ về một mùa hoặc một thời điểm trong năm. Ghi xong tệp nào mới chuyển sang tệp kế tiếp.';
      const stop = {
        at: null,
        before: [],
        afterKill: null,
        survivors: [],
        forced: false,
        trigger: null,
      };
      let killTimer = null;
      const doKill = async (ctl, trigger) => {
        if (stop.at !== null) return;
        stop.at = Date.now();
        stop.trigger = trigger;
        stop.before = descendants(ctl.sub.pid);
        ctl.killedByUs = true;
        if (IS_WIN) {
          // SIGTERM không dừng được claude.exe trên Windows (lần chạy 29/11/2026): dừng cả cây tiến trình.
          stop.method = 'taskkill /T /F';
          try {
            execFileSync('taskkill.exe', ['/PID', String(ctl.sub.pid), '/T', '/F'], {
              windowsHide: true,
              stdio: 'ignore',
            });
          } catch {
            /* đã thoát */
          }
        } else {
          stop.method = 'SIGTERM';
          ctl.sub.kill();
        }
      };
      const run = await runClaude({
        args,
        cwd,
        env: childEnv(),
        prompt,
        timeoutMs: 180_000,
        onEvent: async (ev, ctl) => {
          if (!killTimer)
            killTimer = setTimeout(() => {
              doKill(ctl, 'hết 45 giây');
            }, 45_000);
          const isWrite =
            ev &&
            ev.type === 'user' &&
            Array.isArray(ev.message?.content) &&
            ev.message.content.some((c) => c.type === 'tool_result');
          if (isWrite) await doKill(ctl, 'sau kết quả công cụ đầu tiên');
        },
      });
      clearTimeout(killTimer);
      const exitAt = Date.now();
      await sleep(2000);
      stop.survivors = stop.before.filter((p) => alive(p.pid));
      if (stop.survivors.length && IS_WIN) {
        for (const p of stop.survivors) {
          try {
            execFileSync('taskkill.exe', ['/PID', String(p.pid), '/T', '/F'], {
              windowsHide: true,
            });
            stop.forced = true;
          } catch {
            /* đã thoát */
          }
        }
      } else if (stop.survivors.length) {
        for (const p of stop.survivors) {
          try {
            process.kill(p.pid, 'SIGKILL');
            stop.forced = true;
          } catch {
            /* đã thoát */
          }
        }
      }
      const filesAtExit = fs
        .readdirSync(cwd)
        .filter((f) => f.startsWith('bai-'))
        .sort();
      await sleep(3000);
      const filesLater = fs
        .readdirSync(cwd)
        .filter((f) => f.startsWith('bai-'))
        .sort();
      const sum = summarize(run, sanitize);
      sum.stop = {
        trigger: stop.trigger,
        method: stop.method,
        killToExitMs: stop.at ? exitAt - stop.at : null,
        childProcessesBeforeKill: stop.before.map((p) => p.name),
        survivorsAfter2s: stop.survivors.map((p) => p.name),
        neededForcedTreeKill: stop.forced,
        filesAtExit,
        filesAfter5s: filesLater,
        keptWritingAfterKill: filesLater.length > filesAtExit.length,
        hasResultLine: Boolean(sum.result),
      };
      sum.fixture = writeFixture('session-stopped.jsonl', run, sanitize);
      sum.pass = stop.at !== null && !sum.stop.hasResultLine && !sum.stop.keptWritingAfterKill;
      sum.note =
        'Đạt nghĩa là tiến trình dừng, không có dòng kết quả cuối, không ghi thêm tệp sau khi dừng.';
      return sum;
    } finally {
      rmrf(cwd);
    }
  },

  // Bước 4: phiên tối thiểu bằng khóa API truyền qua biến môi trường của riêng tiến trình con.
  async 'api-key'() {
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key)
      return {
        skipped: true,
        pass: null,
        note: 'Shell gọi tập lệnh không có ANTHROPIC_API_KEY nên bỏ qua.',
      };
    const cwd = tmpDir('key');
    const sanitize = makeSanitizer([
      [cwd, '<CWD>'],
      [os.homedir(), '<HOME>'],
    ]);
    try {
      const env = childEnv({ extra: { ANTHROPIC_API_KEY: key } });
      const run = await runClaude({
        args: baseArgs(),
        cwd,
        env,
        prompt: 'Trả lời đúng một từ: OK',
      });
      const sum = summarize(run, (t) => sanitize(t).split(key).join('<API_KEY>'));
      sum.keyLast4 = key.slice(-4);
      sum.pass = run.exitCode === 0 && sum.result?.is_error === false;
      return sum;
    } finally {
      rmrf(cwd);
    }
  },
};

// ---------------------------------------------------------------------------------------------
// Chạy
// ---------------------------------------------------------------------------------------------
const ALL = [
  'preflight',
  'minimal',
  'env-strict',
  'write-file',
  'auth-failed',
  'bad-model',
  'stopped',
];
let list = wanted.length ? wanted : ['preflight', 'minimal'];
if (list.includes('all')) list = [...ALL, ...(process.env.ANTHROPIC_API_KEY ? ['api-key'] : [])];
for (const name of list) {
  if (!scenarios[name]) {
    console.error(
      `Không có tình huống "${name}". Chọn trong: ${Object.keys(scenarios).join(', ')}, all`,
    );
    process.exit(2);
  }
}

let store = {};
try {
  store = JSON.parse(fs.readFileSync(RESULTS, 'utf8'));
} catch {
  /* lần chạy đầu */
}
let failed = 0;
for (const name of list) {
  console.log(`\n== ${name} ==`);
  let out;
  try {
    out = await scenarios[name]();
  } catch (e) {
    out = { pass: false, crashed: String(e && e.stack ? e.stack : e).slice(0, 1500) };
  }
  out.ranAt = new Date().toISOString();
  store[name] = out;
  const verdict = out.pass === null ? 'BỎ QUA' : out.pass ? 'ĐẠT' : 'KHÔNG ĐẠT';
  if (out.pass === false) failed += 1;
  console.log(
    `   ${verdict}  mã thoát=${out.exitCode ?? '-'} tín hiệu=${out.signal ?? '-'} thời gian=${out.durationMs ?? '-'} ms`,
  );
  if (out.result)
    console.log(
      `   kết quả: is_error=${out.result.is_error} subtype=${out.result.subtype} "${String(out.result.result ?? '').slice(0, 160)}"`,
    );
  if (out.crashed) console.log(out.crashed);
  if (out.spawnError) console.log(`   lỗi tạo tiến trình: ${out.spawnError}`);
  if (out.stderr) console.log(`   stderr: ${out.stderr.slice(0, 300)}`);
}
fs.mkdirSync(path.dirname(RESULTS), { recursive: true });
fs.writeFileSync(RESULTS, JSON.stringify(store, null, 2) + '\n', 'utf8');
console.log(`\nĐã ghi ${path.relative(REPO, RESULTS)}`);
process.exit(failed ? 1 : 0);
