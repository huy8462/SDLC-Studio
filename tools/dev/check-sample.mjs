#!/usr/bin/env node
// Chạy lệnh `sdlc check` đã build trên dự án mẫu ở hai tình huống đạt và không đạt (cách kiểm
// chứng của NFR-04, TSK-011): dự án sạch phải thoát mã 0, dự án cài 3 lỗi phải thoát mã 1.
// Mỗi dự án mẫu được chép vào một repo git tạm vì lệnh đọc nội dung từ commit.
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const sdlc = join(root, 'packages/cli/bin/sdlc.js');
const fixtures = join(root, 'packages/core/trace/__fixtures__');

/** @param {string} dir @param {string[]} args */
function git(dir, args) {
  execFileSync('git', ['-c', 'core.autocrlf=false', ...args], { cwd: dir, stdio: 'pipe' });
}

/** @param {string} name @param {number} expected @param {RegExp} pattern */
function run(name, expected, pattern) {
  const dir = mkdtempSync(join(tmpdir(), `sdlc-sample-${name}-`));
  try {
    cpSync(join(fixtures, name), dir, { recursive: true });
    git(dir, ['init', '-q', '-b', 'main']);
    git(dir, ['add', '-A']);
    git(dir, [
      '-c',
      'user.name=CI',
      '-c',
      'user.email=ci@example.invalid',
      'commit',
      '-q',
      '-m',
      'mẫu',
    ]);
    const result = spawnSync(process.execPath, [sdlc, 'check', dir], { encoding: 'utf8' });
    process.stdout.write(result.stdout);
    process.stderr.write(result.stderr);
    console.log(`Dự án mẫu "${name}": mã thoát ${result.status}, mong đợi ${expected}.\n`);
    return result.status === expected && pattern.test(result.stdout);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
}

const passed = [run('clean', 0, /Không có vi phạm\./), run('broken', 1, /Vi phạm: 3/)];
if (passed.includes(false)) {
  console.error('sdlc check trên dự án mẫu không cho kết quả mong đợi.');
  process.exit(1);
}
console.log('sdlc check trên dự án mẫu: đạt cả hai tình huống.');
