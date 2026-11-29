#!/usr/bin/env node
// Đo hiệu năng kiểm tra truy vết (TSK-031, NFR-10) trên bộ dữ liệu của gen-perf-repo.mjs. Cần
// `npm run build` trước (đo trên mã đã dựng, như khi người dùng chạy).
//
// Cách dùng: node tools/dev/bench-trace.mjs [số lần, mặc định 10]
//
// Ba con số, mỗi con số đo `số lần` lần, báo P50, P95 (hạng gần nhất: với 10 lần là lần chậm nhất):
//   1. Dựng lại toàn bộ: `checkTrace` không có bộ đệm (đọc, phân tích 60 tệp, dựng chỉ mục, kiểm).
//   2. Sau một lần lưu: sửa một tệp, commit, rồi `checkTrace` với bộ đệm đĩa đã ấm (phân tích 1 tệp).
//   3. Cả lệnh: `node packages/cli/dist/main.js check <repo> --format json`, gồm khởi động Node.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, platform, release, tmpdir, totalmem } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';

import { generate, writeRepo } from './gen-perf-repo.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const core = (m) => import(new URL(`packages/core/dist/${m}/index.js`, `file://${ROOT}`).href);
const { openRepo } = await core('git');
const { buildIndex, checkTrace, createDiskCache } = await core('trace');

/** Ngưỡng của NFR-10 và điều kiện hoàn thành của TSK-031, tính bằng mili giây. */
export const LIMITS = { full: 10_000, afterSave: 2_000, command: 30_000 };

export function percentile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)];
}

const runs = Number(process.argv[2] ?? 10);
const work = mkdtempSync(join(tmpdir(), 'sdlc-perf-'));
const dir = join(work, 'repo');
const { files, codes, links } = generate();
writeRepo(dir, files);

const opened = await openRepo(dir);
if (!opened.ok) throw new Error('Không mở được repo đo');
const repo = opened.value;
const head = () =>
  execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();

// Kiểm bộ dữ liệu: đúng số mã, số liên kết, không vi phạm.
const index = await buildIndex({ repo, commit: head() });
if (!index.ok) throw new Error(JSON.stringify(index.error));
const first = await checkTrace({ repo, commit: head() });
if (!first.ok) throw new Error(JSON.stringify(first.error));
const dataset = {
  codes: index.value.codes.length,
  links: index.value.links.length,
  files: Object.keys(files).length,
  violations: first.value.violations.length,
};
if (dataset.codes !== codes || dataset.links !== links) {
  throw new Error(
    `Bộ dữ liệu lệch: ${JSON.stringify(dataset)}, mong đợi ${codes} mã, ${links} liên kết`,
  );
}

async function time(fn) {
  const t = performance.now();
  await fn();
  return performance.now() - t;
}

// 1. Dựng lại toàn bộ.
const full = [];
for (let i = 0; i < runs; i++) {
  full.push(
    await time(async () => {
      const r = await checkTrace({ repo, commit: head() });
      if (!r.ok) throw new Error(JSON.stringify(r.error));
    }),
  );
}

// 2. Sau một lần lưu: bộ đệm ấm, mỗi lần sửa một tệp SRS khác nhau.
const cache = createDiskCache(join(work, 'cache'));
await checkTrace({ repo, commit: head() }, { cache });
const afterSave = [];
const srs = Object.keys(files).filter((p) => p.startsWith('docs/SRS/'));
for (let i = 0; i < runs; i++) {
  const path = join(dir, srs[i % srs.length]);
  writeFileSync(
    path,
    readFileSync(path, 'utf8').replace('dữ liệu mẫu.', `dữ liệu mẫu, lần lưu ${i + 1}.`),
  );
  execFileSync(
    'git',
    [
      '-c',
      'user.name=Perf',
      '-c',
      'user.email=perf@example.invalid',
      'commit',
      '-qam',
      `lưu ${i + 1}`,
    ],
    {
      cwd: dir,
    },
  );
  const stats = { parsed: 0, cached: 0 };
  afterSave.push(
    await time(async () => {
      const r = await checkTrace({ repo, commit: head() }, { cache, stats });
      if (!r.ok) throw new Error(JSON.stringify(r.error));
    }),
  );
  if (stats.parsed !== 1)
    throw new Error(`Sau một lần lưu phải phân tích 1 tệp, thấy ${stats.parsed}`);
}

// 3. Cả lệnh.
const cli = join(ROOT, 'packages/cli/dist/main.js');
const command = [];
for (let i = 0; i < runs; i++) {
  const t = performance.now();
  const r = spawnSync(process.execPath, [cli, 'check', dir, '--format', 'json'], {
    encoding: 'utf8',
  });
  command.push(performance.now() - t);
  if (r.status !== 0) throw new Error(`sdlc check thoát mã ${r.status}: ${r.stderr}`);
}

rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });

const fmt = (ms) => `${(ms / 1000).toFixed(2).replace('.', ',')} giây`;
const row = (name, values, limit) => {
  const p95 = percentile(values, 95);
  return `| ${name} | ${fmt(percentile(values, 50))} | ${fmt(p95)} | ${fmt(limit)} | ${p95 <= limit ? 'Đạt' : 'Không đạt'} |`;
};
const cpu = cpus();
console.log(
  [
    `Máy: ${platform()} ${release()}, ${cpu.length} nhân ${cpu[0]?.model ?? ''}, RAM ${Math.round(totalmem() / 2 ** 30)} GB, Node.js ${process.version}`,
    `Bộ dữ liệu: ${dataset.codes} mã, ${dataset.links} liên kết, ${dataset.files} tệp, ${dataset.violations} vi phạm; ${runs} lần đo mỗi con số`,
    '',
    '| Phép đo | P50 | P95 | Ngưỡng | Kết quả |',
    '|---|---|---|---|---|',
    row('Dựng lại toàn bộ chỉ mục và kiểm tra', full, LIMITS.full),
    row('Sau một lần lưu (bộ đệm ấm, 1 tệp đổi)', afterSave, LIMITS.afterSave),
    row('Cả lệnh `sdlc check`', command, LIMITS.command),
  ].join('\n'),
);
const failed = [
  percentile(full, 95) > LIMITS.full,
  percentile(afterSave, 95) > LIMITS.afterSave,
  percentile(command, 95) > LIMITS.command,
].some(Boolean);
process.exit(failed ? 1 : 0);
