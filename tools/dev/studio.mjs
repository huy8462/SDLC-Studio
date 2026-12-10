#!/usr/bin/env node
// Máy chủ SDLC Studio của dự án mẫu cho các bước chạy thật của Pha 4 (TSK-143 trở đi): khởi động
// `sdlc serve` với thư mục dữ liệu tạm, đăng nhập bằng mã khởi động, hoàn tất thiết lập lần đầu và
// đăng ký lại repo của dự án (createProject với repo đã có `.sdlc/project/project.yaml` chỉ đăng ký,
// không ghi vào repo). Dùng làm thư viện (`startStudio`) hoặc dòng lệnh:
//
//   node tools/dev/studio.mjs --repo <repo dự án> [--code SDLC-STUDIO] [--port 4680] [--user Huy] \
//     [--call "GET /projects/SDLC-STUDIO/gates"]...
//
// Không có `--call` thì giữ máy chủ chạy tới khi bấm Ctrl+C. Dữ liệu tạm bị xóa khi thoát.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { bootTokenOf } from './sit-env.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const CLI = join(ROOT, 'packages', 'cli', 'bin', 'sdlc.js');
const START_TIMEOUT_MS = 180_000;

/**
 * Khởi động máy chủ và trả `{ url, call, stop }`. `call(method, path, body?)` gọi `/api/v1<path>`
 * kèm cookie phiên, trả `{ status, body }` (body là JSON khi có).
 */
export async function startStudio({ repo, code = 'SDLC-STUDIO', port = '4680', user = 'Huy' }) {
  if (!existsSync(CLI)) throw new Error(`Không thấy ${CLI}; chạy npm run build trước.`);
  const home = mkdtempSync(join(tmpdir(), 'sdlc-studio-'));
  const proc = spawn(process.execPath, [CLI, 'serve', '--no-open', '--port', String(port)], {
    env: { ...process.env, SDLC_HOME: home, ANTHROPIC_API_KEY: '' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  const { url, token } = await new Promise((ok, fail) => {
    const timer = setTimeout(() => {
      proc.kill();
      fail(new Error(`sdlc serve không khởi động sau ${START_TIMEOUT_MS / 1000} giây: ${log}`));
    }, START_TIMEOUT_MS);
    const onData = (b) => {
      log += b.toString('utf8');
      const m = /http:\/\/127\.0\.0\.1:\d+/.exec(log);
      const t = bootTokenOf(log);
      if (m && t) {
        clearTimeout(timer);
        ok({ url: m[0], token: t });
      }
    };
    proc.stdout.on('data', onData);
    proc.stderr.on('data', onData);
    proc.on('exit', (c) => fail(new Error(`sdlc serve thoát ${c}: ${log}`)));
  });
  let headers = { Origin: url };
  const call = async (method, path, body) => {
    const res = await fetch(`${url}/api/v1${path}`, {
      method,
      headers: {
        ...headers,
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const text = await res.text();
    let parsed = text;
    try {
      parsed = text ? JSON.parse(text) : undefined;
    } catch {
      /* không phải JSON */
    }
    return { status: res.status, body: parsed, headers: res.headers };
  };
  const ex = await call('POST', '/session/exchange', { token });
  const cookie = /sdlc_session=[^;,\s]+/.exec(ex.headers.get('set-cookie') ?? '')?.[0];
  if (!cookie)
    throw new Error(`Không đổi được mã khởi động: ${ex.status} ${JSON.stringify(ex.body)}`);
  headers = { Cookie: cookie, Origin: url };
  const session = await call('GET', '/session');
  if (session.body?.setupDone !== true) {
    const s = await call('POST', '/setup', { displayName: user, uiLanguage: 'vi' });
    if (s.status >= 300)
      throw new Error(`Thiết lập lần đầu lỗi: ${s.status} ${JSON.stringify(s.body)}`);
  }
  if (repo) {
    const r = await call('POST', '/projects', {
      code,
      name: code,
      repoPath: resolve(repo),
      riskLevel: 'high',
      domainPack: 'default',
      sourceLanguage: 'vi',
    });
    if (r.status >= 300)
      throw new Error(`Đăng ký dự án lỗi: ${r.status} ${JSON.stringify(r.body)}`);
  }
  const stop = () => {
    proc.kill();
    setTimeout(() => rmSync(home, { recursive: true, force: true, maxRetries: 5 }), 300);
  };
  return { url, call, stop, home, log: () => log };
}

function args(name) {
  const out = [];
  for (let i = 0; i < process.argv.length; i++)
    if (process.argv[i] === `--${name}` && process.argv[i + 1]) out.push(process.argv[i + 1]);
  return out;
}

async function main() {
  const one = (n, d) => args(n)[0] ?? d;
  const s = await startStudio({
    repo: one('repo'),
    code: one('code', 'SDLC-STUDIO'),
    port: one('port', '4680'),
    user: one('user', 'Huy'),
  });
  const calls = args('call');
  if (calls.length === 0) {
    console.log(`Máy chủ: ${s.url} (dữ liệu tạm ở ${s.home}). Bấm Ctrl+C để dừng.`);
    process.on('SIGINT', () => {
      s.stop();
      setTimeout(() => process.exit(0), 500);
    });
    return;
  }
  try {
    for (const c of calls) {
      const [method, path, ...rest] = c.split(' ');
      const r = await s.call(method, path, rest.length ? JSON.parse(rest.join(' ')) : undefined);
      console.log(JSON.stringify({ call: c, status: r.status, body: r.body }, null, 1));
    }
  } finally {
    s.stop();
    setTimeout(() => process.exit(0), 500);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
