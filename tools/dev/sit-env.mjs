#!/usr/bin/env node
// Môi trường SIT cho dự án mẫu SDLC-Studio (TSK-141): phiên `sdlc serve` thứ hai, thư mục dữ liệu
// riêng, chạy từ bản build hiện tại của repo, làm "hệ thống được kiểm thử" cho đợt SIT.
//
// Chạy:
//   node tools/dev/sit-env.mjs [--port 4690] [--repo <repo của dự án>] [--name sit-studio]
//
// - Khởi động `node packages/cli/bin/sdlc.js serve --no-open --port <port>` với `SDLC_HOME` tạm, đợi
//   dòng địa chỉ rồi in địa chỉ môi trường (http://127.0.0.1:<port>).
// - Đăng nhập hệ thống được kiểm thử (L14 của test Windows Pha 3): đổi mã khởi động lấy cookie phiên,
//   hoàn tất thiết lập lần đầu (người dùng "Người kiểm thử SIT"). Tiêu đề `Cookie`, `Origin` ghi vào
//   kho bí mật của hệ điều hành ở khóa `sdlc-studio/environment/<name>`, môi trường có
//   `secretRef: <name>`; kịch bản API và giao diện của đợt SIT gửi kèm tiêu đề này. Phiên hết khi dừng.
// - Có `--repo` thì ghi (hoặc cập nhật) môi trường `<name>` loại `sit` trong
//   `.sdlc/project/environments.yaml` của repo đó và commit lên nhánh hiện tại; máy chủ của dự án đọc
//   môi trường tại đầu nhánh. Không có `--repo` thì chỉ in đoạn YAML để thêm tay.
// - Có `--studio <địa chỉ máy chủ của dự án>` (kèm `--code`, mặc định SDLC-STUDIO) và biến môi trường
//   `SDLC_STUDIO_COOKIE` (tiêu đề Cookie của một phiên trên máy chủ đó) thì ghi môi trường qua điểm cuối
//   `saveEnvironments` (TSK-145) thay cho commit trực tiếp.
// - Chạy tới khi bấm Ctrl+C; thư mục dữ liệu tạm và bí mật của môi trường bị xóa khi thoát.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { parse, stringify } from 'yaml';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const CLI = join(ROOT, 'packages', 'cli', 'bin', 'sdlc.js');
const ENVIRONMENTS = '.sdlc/project/environments.yaml';
const START_TIMEOUT_MS = 180_000;

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

/**
 * Thêm hoặc thay môi trường `name` trong nội dung `environments.yaml` (chuỗi rỗng là tệp mới).
 * `secretRef` có thì ghi vào môi trường.
 */
export function withSitEnvironment(text, name, address, secretRef) {
  const doc = text.trim() === '' ? { environments: [] } : parse(text);
  const list = Array.isArray(doc?.environments) ? doc.environments : [];
  const entry = {
    name,
    kind: 'sit',
    address,
    isProduction: false,
    usesSampleData: true,
    ...(secretRef ? { secretRef } : {}),
  };
  const i = list.findIndex((e) => e?.name === name);
  if (i >= 0) list[i] = { ...list[i], ...entry };
  else list.push(entry);
  return stringify({ ...doc, environments: list });
}

/**
 * Ghi môi trường SIT qua máy chủ của dự án đang chạy: đọc danh sách (`listEnvironments`), thêm hoặc thay
 * môi trường cùng tên, gửi lại cả danh sách (`saveEnvironments`). `call(method, path, body?)` trả
 * `{ status, body }` như `startStudio` của `studio.mjs`. Trả `true` khi có thay đổi.
 */
export async function saveEnvironmentVia(call, code, name, address, secretRef) {
  const path = `/projects/${encodeURIComponent(code)}/s7/environments`;
  const listed = await call('GET', path);
  if (listed.status !== 200) throw new Error(`listEnvironments trả ${listed.status}`);
  const before = listed.body;
  const entry = parse(withSitEnvironment('', name, address, secretRef)).environments[0];
  const i = before.findIndex((e) => e.name === name);
  const after =
    i >= 0 ? before.map((e, k) => (k === i ? { ...e, ...entry } : e)) : [...before, entry];
  if (JSON.stringify(after) === JSON.stringify(before)) return false;
  const saved = await call('PUT', path, { environments: after });
  if (saved.status !== 200)
    throw new Error(`saveEnvironments trả ${saved.status}: ${JSON.stringify(saved.body)}`);
  return true;
}

/** Mã khởi động trong dòng địa chỉ của `sdlc serve` (`.../#token=<mã>` kèm xuống dòng). */
export function bootTokenOf(out) {
  return /http:\/\/127\.0\.0\.1:\d+\/#token=([A-Za-z0-9_-]+)\s/.exec(out)?.[1];
}

/**
 * Đăng nhập hệ thống được kiểm thử: đổi mã khởi động lấy cookie `sdlc_session`, hoàn tất thiết lập lần
 * đầu nếu chưa có. Trả tiêu đề gửi kèm mỗi yêu cầu (`Cookie`, và `Origin` mà máy chủ đòi ở thao tác ghi).
 */
export async function signIn(
  url,
  token,
  fetchImpl = fetch,
  displayName = 'Người kiểm thử SIT',
  email = undefined,
) {
  const origin = url;
  const call = async (method, path, headers, body) => {
    const res = await fetchImpl(`${url}${path}`, {
      method,
      headers: { ...headers, ...(body ? { 'content-type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!res.ok) throw new Error(`${method} ${path} trả ${res.status}: ${await res.text()}`);
    return res;
  };
  const exchanged = await call('POST', '/api/v1/session/exchange', { origin }, { token });
  const cookie = /sdlc_session=[^;,\s]+/.exec(exchanged.headers.get('set-cookie') ?? '')?.[0];
  if (!cookie) throw new Error('Máy chủ không đặt cookie sdlc_session');
  const headers = { Cookie: cookie, Origin: origin };
  const session = await (await call('GET', '/api/v1/session', { cookie })).json();
  if (session?.setupDone !== true)
    await call('POST', '/api/v1/setup', headers, {
      displayName,
      ...(email ? { email } : {}),
      uiLanguage: 'vi',
    });
  return headers;
}

async function secretStore() {
  const { createKeyringStore } = await import('@sdlc-studio/core/install');
  return createKeyringStore();
}

async function writeEnvironment(repo, name, address, secretRef) {
  const path = join(repo, ENVIRONMENTS);
  const before = existsSync(path) ? readFileSync(path, 'utf8') : '';
  // Kiểm và ghi bằng cùng hàm của lõi mà `saveEnvironments` dùng (TSK-144).
  const { formatEnvironmentsFile, parseEnvironmentsFile } =
    await import('@sdlc-studio/core/project');
  const parsed = parseEnvironmentsFile(withSitEnvironment(before, name, address, secretRef));
  if (!parsed.ok) throw new Error(`Môi trường không hợp lệ: ${JSON.stringify(parsed.error)}`);
  const after = formatEnvironmentsFile(parsed.value.environments);
  if (after === before) return false;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, after);
  execFileSync('git', ['add', ENVIRONMENTS], { cwd: repo });
  execFileSync(
    'git',
    [
      'commit',
      '-q',
      '-m',
      `TSK-141: môi trường SIT ${name} là phiên sdlc serve thứ hai (${address})`,
    ],
    { cwd: repo },
  );
  return true;
}

async function main() {
  const port = arg('port', '4690');
  const repo = arg('repo');
  const name = arg('name', 'sit-studio');
  if (!existsSync(CLI)) throw new Error(`Không thấy ${CLI}; chạy npm run build trước.`);
  const home = mkdtempSync(join(tmpdir(), 'sdlc-sit-'));
  const proc = spawn(process.execPath, [CLI, 'serve', '--no-open', '--port', port], {
    env: { ...process.env, SDLC_HOME: home, ANTHROPIC_API_KEY: '' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let secretKey;
  const stop = async () => {
    proc.kill();
    if (secretKey) await (await secretStore()).delete(secretKey);
    setTimeout(() => {
      rmSync(home, { recursive: true, force: true, maxRetries: 5 });
      process.exit(0);
    }, 300);
  };
  process.on('SIGINT', () => void stop());
  process.on('SIGTERM', () => void stop());
  const started = await new Promise((ok, fail) => {
    let out = '';
    // Lần chạy đầu với thư mục dữ liệu mới trên Windows có thể quá 30 giây (test Windows Pha 3: cổng mở
    // sau khoảng 70 giây khi máy bận); hết giờ thì dừng cả tiến trình con.
    const timer = setTimeout(() => {
      proc.kill();
      fail(new Error(`sdlc serve không khởi động sau ${START_TIMEOUT_MS / 1000} giây: ${out}`));
    }, START_TIMEOUT_MS);
    const onData = (b) => {
      out += b.toString('utf8');
      const m = /http:\/\/127\.0\.0\.1:\d+/.exec(out);
      const token = bootTokenOf(out);
      if (m && token) {
        clearTimeout(timer);
        ok({ url: m[0], token });
      }
    };
    proc.stdout.on('data', onData);
    proc.stderr.on('data', onData);
    proc.on('exit', (code) => fail(new Error(`sdlc serve thoát ${code}: ${out}`)));
  });
  const { url, token } = started;
  console.log(`Môi trường SIT: ${url} (dữ liệu tạm ở ${home})`);
  const headers = await signIn(url, token);
  const store = await secretStore();
  const key = `sdlc-studio/environment/${name}`;
  const saved = await store.set(key, JSON.stringify(headers));
  if (!saved.ok) throw new Error(`Không ghi được kho bí mật: ${saved.error.code}`);
  secretKey = key;
  console.log(`Đã đăng nhập hệ thống được kiểm thử; phiên ghi vào kho bí mật (${key}).`);
  const studioUrl = arg('studio');
  if (studioUrl && process.env.SDLC_STUDIO_COOKIE) {
    const cookie = process.env.SDLC_STUDIO_COOKIE;
    const call = async (method, path, body) => {
      const res = await fetch(`${studioUrl}/api/v1${path}`, {
        method,
        headers: {
          Cookie: cookie,
          Origin: studioUrl,
          ...(body ? { 'content-type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      const text = await res.text();
      return { status: res.status, body: text ? JSON.parse(text) : undefined };
    };
    const changed = await saveEnvironmentVia(call, arg('code', 'SDLC-STUDIO'), name, url, name);
    console.log(
      changed
        ? `Đã ghi môi trường ${name} qua saveEnvironments của ${studioUrl}.`
        : `Môi trường ${name} trên ${studioUrl} đã đúng.`,
    );
  } else if (repo) {
    const changed = await writeEnvironment(resolve(repo), name, url, name);
    console.log(
      changed
        ? `Đã ghi môi trường ${name} vào ${ENVIRONMENTS} và commit.`
        : `Môi trường ${name} trong ${ENVIRONMENTS} đã đúng.`,
    );
  } else {
    console.log(`Thêm vào ${ENVIRONMENTS} của dự án rồi commit:\n`);
    console.log(withSitEnvironment('', name, url, name));
  }
  console.log('Bấm Ctrl+C để dừng.');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  });
}
