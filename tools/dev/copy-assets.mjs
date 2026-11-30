#!/usr/bin/env node
// Chép tệp dữ liệu đi cùng mã nguồn (YAML, skill SKILL.md) của gói core vào dist sau khi tsc biên dịch, để mã đã
// build đọc được chúng cạnh mô-đun như khi chạy từ mã nguồn. Bỏ dist, node_modules, __fixtures__.
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = fileURLToPath(new URL('../../packages/core/', import.meta.url));
const SKIP = new Set(['dist', 'node_modules', '__fixtures__']);

/** @param {string} dir @returns {string[]} */
function assets(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (SKIP.has(e.name)) return [];
    const path = join(dir, e.name);
    if (e.isDirectory()) return assets(path);
    return /\.ya?ml$/.test(e.name) || e.name === 'SKILL.md' ? [path] : [];
  });
}

const files = assets(pkg);
for (const file of files) {
  const out = join(pkg, 'dist', relative(pkg, file));
  mkdirSync(dirname(out), { recursive: true });
  copyFileSync(file, out);
}
console.log(`Đã chép ${files.length} tệp dữ liệu của core vào dist.`);
