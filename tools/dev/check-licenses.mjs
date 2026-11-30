#!/usr/bin/env node
// @ts-check
// Kiểm giấy phép của mọi thư viện phụ thuộc theo ADR-022 và sinh THIRD-PARTY.md.
//
//   node tools/dev/check-licenses.mjs           kiểm và ghi THIRD-PARTY.md
//   node tools/dev/check-licenses.mjs --check   kiểm, không ghi; báo lỗi nếu THIRD-PARTY.md cũ
//
// Mã thoát 0 khi đạt, 1 khi có giấy phép ngoài danh sách hoặc danh mục cũ.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { depsFromLock, renderThirdParty, violations } from './licenses.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const lockPath = `${root}package-lock.json`;
const outPath = `${root}THIRD-PARTY.md`;
const checkOnly = process.argv.includes('--check');

const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
const deps = depsFromLock(lock);
const bad = violations(deps);
const text = renderThirdParty(deps);
let failed = false;

if (bad.length > 0) {
  failed = true;
  console.error(`Có ${bad.length} thư viện mang giấy phép ngoài danh sách cho phép (ADR-022):`);
  for (const d of bad) {
    console.error(
      `  ${d.name}@${d.version}: ${d.license || '(không khai báo)'}${d.dev ? ' [dev]' : ''}`,
    );
  }
}

if (checkOnly) {
  const current = existsSync(outPath) ? readFileSync(outPath, 'utf8').replace(/\r\n/g, '\n') : '';
  if (current !== text) {
    failed = true;
    console.error(
      'THIRD-PARTY.md không khớp package-lock.json. Chạy "npm run licenses" rồi commit.',
    );
  }
} else {
  writeFileSync(outPath, text);
}

if (!failed) {
  console.log(`Giấy phép đạt: ${deps.length} thư viện, 0 vi phạm.`);
}
process.exit(failed ? 1 : 0);
