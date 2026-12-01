#!/usr/bin/env node
/**
 * Kiểm thử hợp đồng API (loại kiểm tra `api_contract` của dự án mẫu; TSK-128 bước 2; mục 5.4 của
 * DDD-05; BR-S5-03): điểm cuối mà máy chủ đăng ký (bảng `ROUTES`, mỗi khóa là một `operationId`) so
 * với `docs/DDD/api/openapi.yaml`. Máy chủ gắn đường dẫn và phương thức từ đặc tả theo `operationId`,
 * nên khác biệt là điểm cuối đăng ký mà đặc tả không có (máy chủ sẽ không phục vụ được) và `operationId`
 * trùng trong đặc tả. Điểm cuối có trong đặc tả mà chưa đăng ký là việc của pha sau, không tính.
 *
 * Dùng: node tools/checks/api-contract.mjs <tệp báo cáo JSON> [thư mục gốc]. Báo cáo:
 * `{"differences":[...],"pending":[...]}` (ToolConfig `resultMode: json_map`, `jsonPath: differences`).
 * Cần `npm run build` trước (đọc `dist` của máy chủ).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const METHODS = ['get', 'put', 'post', 'delete', 'patch', 'head', 'options'];

/** `operationId` của đặc tả theo thứ tự, kèm phương thức và đường dẫn. Hàm thuần. */
export function specOperations(spec) {
  const out = [];
  for (const [path, item] of Object.entries(spec.paths ?? {}))
    for (const m of METHODS) {
      const id = item?.[m]?.operationId;
      if (typeof id === 'string') out.push({ id, method: m.toUpperCase(), path });
    }
  return out;
}

/** Khác biệt giữa điểm cuối đăng ký và đặc tả. Hàm thuần. */
export function contractDifferences(registered, spec) {
  const ops = specOperations(spec);
  const ids = new Set(ops.map((o) => o.id));
  const differences = [];
  for (const id of registered)
    if (!ids.has(id))
      differences.push({
        level: 'error',
        location: id,
        description: `Điểm cuối ${id} được đăng ký nhưng không có trong openapi.yaml`,
      });
  const seen = new Map();
  for (const o of ops) {
    const first = seen.get(o.id);
    if (first)
      differences.push({
        level: 'error',
        location: o.id,
        description: `operationId ${o.id} trùng: ${first.method} ${first.path} và ${o.method} ${o.path}`,
      });
    else seen.set(o.id, o);
  }
  const have = new Set(registered);
  const pending = [...seen.keys()].filter((id) => !have.has(id));
  return { differences, pending };
}

async function main() {
  const [report, rootArg] = process.argv.slice(2);
  if (!report) {
    console.error('Dùng: node tools/checks/api-contract.mjs <tệp báo cáo JSON> [thư mục gốc]');
    process.exit(2);
  }
  const root = resolve(rootArg ?? '.');
  const { parse } = await import(
    pathToFileURL(join(root, 'node_modules', 'yaml', 'dist', 'index.js')).href
  );
  const spec = parse(readFileSync(join(root, 'docs/DDD/api/openapi.yaml'), 'utf8'));
  const { ROUTES } = await import('@sdlc-studio/server');
  const result = contractDifferences(Object.keys(ROUTES), spec);
  writeFileSync(report, `${JSON.stringify(result, null, 2)}\n`);
  console.log(
    `Kiểm thử hợp đồng API: ${result.differences.length} khác biệt; ${result.pending.length} điểm cuối của đặc tả chưa đăng ký`,
  );
  for (const d of result.differences) console.log(`- ${d.description}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
