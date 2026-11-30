#!/usr/bin/env node
// Sinh `packages/web/src/locales/en.json` từ `vi.json` (TSK-019; mục 5.16 của DDD-00).
//
// Nguồn của bản tiếng Anh, theo thứ tự ưu tiên:
//   1. `tools/dev/web-strings.en.json`: khóa (ví dụ `setup.email`) → chuỗi tiếng Anh. Dùng cho chuỗi
//      mới chưa có trong bảng chuỗi của giai đoạn 4, chuỗi có ô {{...}}, và chỗ cùng một câu tiếng
//      Việt cần bản dịch khác theo ngữ cảnh.
//   2. `docs/UIUX/strings.json`: bảng chuỗi tiếng Việt → tiếng Anh của prototype (giai đoạn 4).
// Khóa không có ở cả hai nguồn làm lệnh báo lỗi; hai tệp ngôn ngữ luôn cùng tập khóa.
//
// Chạy: `node tools/dev/web-locales.mjs` để ghi; thêm `--check` để chỉ so, mã thoát 1 khi lệch.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const VI = `${ROOT}packages/web/src/locales/vi.json`;
export const EN = `${ROOT}packages/web/src/locales/en.json`;
export const OVERRIDES = `${ROOT}tools/dev/web-strings.en.json`;
export const UIUX_STRINGS = `${ROOT}docs/UIUX/strings.json`;

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

/** Dịch cây chuỗi tiếng Việt; trả cây tiếng Anh và danh sách khóa thiếu bản dịch. */
export function translate(vi, strings, overrides) {
  const missing = [];
  const used = new Set();
  const walk = (node, path) => {
    if (typeof node === 'string') {
      const key = path.join('.');
      if (key in overrides) {
        used.add(key);
        return overrides[key];
      }
      if (node in strings) return strings[node];
      missing.push(`${key}: ${node}`);
      return node;
    }
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, walk(v, [...path, k])]));
  };
  const en = walk(vi, []);
  const unused = Object.keys(overrides).filter((k) => !used.has(k));
  return { en, missing, unused };
}

export function generate() {
  return translate(readJson(VI), readJson(UIUX_STRINGS), readJson(OVERRIDES));
}

function main() {
  const { en, missing, unused } = generate();
  for (const m of missing) console.error(`Thiếu bản tiếng Anh: ${m}`);
  for (const u of unused) console.error(`Khóa thừa trong web-strings.en.json: ${u}`);
  if (missing.length > 0 || unused.length > 0) {
    process.exitCode = 1;
    return;
  }
  const text = `${JSON.stringify(en, null, 2)}\n`;
  if (process.argv.includes('--check')) {
    let current = '';
    try {
      current = readFileSync(EN, 'utf8');
    } catch {
      /* chưa có tệp */
    }
    if (current !== text) console.error(`Tệp sinh đã cũ, chạy lại web-locales: ${EN}`);
    process.exitCode = current === text ? 0 : 1;
    return;
  }
  writeFileSync(EN, text);
  console.log('Đã sinh locales/en.json.');
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main();
