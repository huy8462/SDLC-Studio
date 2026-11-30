#!/usr/bin/env node
// Sinh kiểu dữ liệu của giao diện web từ `docs/DDD/api/openapi.yaml` bằng openapi-typescript
// (TSK-019; mục 5.16 của DDD-00). Giao diện chỉ nhập kiểu từ tệp sinh này, không nhập mã của lõi.
//
// Chạy: `node tools/dev/gen-web-api.mjs` để ghi; thêm `--check` để chỉ so, mã thoát 1 khi lệch.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

import openapiTS, { astToString } from 'openapi-typescript';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const SPEC = `${ROOT}docs/DDD/api/openapi.yaml`;
export const OUT = `${ROOT}packages/web/src/api/schema.d.ts`;

const HEADER =
  '/* Sinh từ docs/DDD/api/openapi.yaml bằng tools/dev/gen-web-api.mjs (openapi-typescript).\n' +
  ' * Không sửa tay. */\n';

export async function generate() {
  const ast = await openapiTS(pathToFileURL(SPEC), { alphabetize: false });
  return `${HEADER}${astToString(ast)}`;
}

async function main() {
  const text = await generate();
  if (process.argv.includes('--check')) {
    let current = '';
    try {
      current = readFileSync(OUT, 'utf8');
    } catch {
      /* chưa có tệp */
    }
    if (current !== text) console.error(`Tệp sinh đã cũ, chạy lại gen-web-api: ${OUT}`);
    process.exitCode = current === text ? 0 : 1;
    return;
  }
  writeFileSync(OUT, text);
  console.log('Đã sinh kiểu API cho giao diện web.');
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await main();
