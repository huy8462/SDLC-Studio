#!/usr/bin/env node
// Môi trường SIT cho dự án mẫu SDLC-Studio (TSK-141): phiên `sdlc serve` thứ hai, thư mục dữ liệu
// riêng, chạy từ bản build hiện tại của repo, làm "hệ thống được kiểm thử" cho đợt SIT.
//
// Chạy:
//   node tools/dev/sit-env.mjs [--port 4690] [--repo <repo của dự án>] [--name sit-studio]
//
// - Khởi động `node packages/cli/bin/sdlc.js serve --no-open --port <port>` với `SDLC_HOME` tạm, đợi
//   dòng địa chỉ rồi in địa chỉ môi trường (http://127.0.0.1:<port>).
// - Có `--repo` thì ghi (hoặc cập nhật) môi trường `<name>` loại `sit` trong
//   `.sdlc/project/environments.yaml` của repo đó và commit lên nhánh hiện tại; máy chủ của dự án đọc
//   môi trường tại đầu nhánh. Không có `--repo` thì chỉ in đoạn YAML để thêm tay.
// - Chạy tới khi bấm Ctrl+C; thư mục dữ liệu tạm bị xóa khi thoát.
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

/** Thêm hoặc thay môi trường `name` trong nội dung `environments.yaml` (chuỗi rỗng là tệp mới). */
export function withSitEnvironment(text, name, address) {
  const doc = text.trim() === '' ? { environments: [] } : parse(text);
  const list = Array.isArray(doc?.environments) ? doc.environments : [];
  const entry = { name, kind: 'sit', address, isProduction: false, usesSampleData: true };
  const i = list.findIndex((e) => e?.name === name);
  if (i >= 0) list[i] = { ...list[i], ...entry };
  else list.push(entry);
  return stringify({ ...doc, environments: list });
}

function writeEnvironment(repo, name, address) {
  const path = join(repo, ENVIRONMENTS);
  const before = existsSync(path) ? readFileSync(path, 'utf8') : '';
  const after = withSitEnvironment(before, name, address);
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
  const stop = () => {
    proc.kill();
    setTimeout(() => {
      rmSync(home, { recursive: true, force: true, maxRetries: 5 });
      process.exit(0);
    }, 300);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  const url = await new Promise((ok, fail) => {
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
      if (m) {
        clearTimeout(timer);
        ok(m[0]);
      }
    };
    proc.stdout.on('data', onData);
    proc.stderr.on('data', onData);
    proc.on('exit', (code) => fail(new Error(`sdlc serve thoát ${code}: ${out}`)));
  });
  console.log(`Môi trường SIT: ${url} (dữ liệu tạm ở ${home})`);
  if (repo) {
    const changed = writeEnvironment(resolve(repo), name, url);
    console.log(
      changed
        ? `Đã ghi môi trường ${name} vào ${ENVIRONMENTS} và commit.`
        : `Môi trường ${name} trong ${ENVIRONMENTS} đã đúng.`,
    );
  } else {
    console.log(`Thêm vào ${ENVIRONMENTS} của dự án rồi commit:\n`);
    console.log(withSitEnvironment('', name, url));
  }
  console.log('Bấm Ctrl+C để dừng.');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  });
}
