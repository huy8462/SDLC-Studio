#!/usr/bin/env node
// Rà trước cổng 8 rồi cổng 7 của dự án mẫu khi đóng Pha 4 (TSK-177 bước 1; BR-COR-25, BR-COR-26).
//
// Chạy `sdlc collect` rồi `sdlc gate --format json` cho cổng 8, sau đó cổng 7, trên repo của dự án, và in
// một bảng gọn: mỗi CHK loại Chặn không đạt với số vi phạm và tối đa 3 vi phạm đầu. Không ghi gì ngoài
// commit thu thập dữ liệu của `sdlc collect`. Mã thoát 0 khi cả hai cổng qua mọi CHK Chặn, 1 khi còn CHK
// Chặn không đạt, 2 khi lệnh lỗi.
//
// Chạy: node tools/dev/p4-close.mjs <repo dự án> [--no-collect] [--gates 8,7]
//
// Dùng trên máy đám mây với công cụ giả để tìm lỗi trước, và trong buổi test Windows (mục 3 của
// p4-acceptance.md) trước mỗi lần nộp cổng từ SCR-06.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../../packages/cli/dist/main.js', import.meta.url));

const args = process.argv.slice(2);
const repo = args.find((a) => !a.startsWith('--'));
if (repo === undefined) {
  console.error('Cách dùng: node tools/dev/p4-close.mjs <repo dự án> [--no-collect] [--gates 8,7]');
  process.exit(2);
}
const gi = args.indexOf('--gates');
const gates = (gi >= 0 ? (args[gi + 1] ?? '') : '8,7')
  .split(',')
  .map((s) => Number(s.trim()))
  .filter((n) => Number.isInteger(n) && n >= 1 && n <= 8);
const collect = !args.includes('--no-collect');

const sdlc = (cmd) =>
  execFileSync(process.execPath, [CLI, ...cmd], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
  });

let failing = 0;
for (const gate of gates) {
  try {
    if (collect) process.stdout.write(sdlc(['collect', String(gate), repo]));
    let out;
    try {
      out = sdlc(['gate', String(gate), repo, '--format', 'json']);
    } catch (e) {
      // `sdlc gate` thoát 1 khi có CHK Chặn không đạt nhưng vẫn in JSON.
      out = e.stdout;
      if (typeof out !== 'string' || !out.trim().startsWith('{')) throw e;
    }
    const r = JSON.parse(out);
    const bad = r.checks.filter((c) => c.kind === 'block' && c.outcome !== 'pass');
    console.log(
      `\nCổng ${gate} tại ${String(r.commit).slice(0, 12)}: ${bad.length === 0 ? 'mọi CHK Chặn đạt' : `${bad.length} CHK Chặn không đạt`}`,
    );
    for (const c of bad) {
      console.log(`  ${c.check} (${c.outcome}): ${c.violations.length} vi phạm`);
      for (const v of c.violations.slice(0, 3)) console.log(`    - ${v.message ?? v.code ?? ''}`);
    }
    const stats = r.checks.filter((c) => c.kind === 'stat');
    for (const c of stats) if (c.value) console.log(`  ${c.check}: ${c.value}`);
    failing += bad.length;
  } catch (e) {
    console.error(`Cổng ${gate}: lỗi khi chạy sdlc: ${e.stderr ?? e.message}`);
    process.exit(2);
  }
}
process.exit(failing === 0 ? 0 : 1);
