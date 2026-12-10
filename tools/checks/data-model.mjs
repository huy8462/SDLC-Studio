#!/usr/bin/env node
/**
 * Đối chiếu mô hình dữ liệu (loại kiểm tra `migration` của dự án mẫu; TSK-128 bước 2; mục 5.4 của
 * DDD-05; BR-S5-04): thứ tự thuộc tính khi ghi tệp YAML mà lõi và gói giai đoạn khai báo (các bảng
 * `*FIELDS`) so với thực thể trong `docs/DDD/_data/entities.yaml`. SDLC Studio lưu dữ liệu bằng tệp YAML,
 * không có cơ sở dữ liệu, nên "lược đồ thực tế" là các bảng thuộc tính này.
 *
 * Khác biệt: thuộc tính có trong mã mà không có trong thực thể, hoặc ngược lại. Bảng của kiểu chỉ có
 * trong mã (tệp nháp, hợp đồng phụ) không có thực thể cùng tên thì bỏ qua.
 *
 * Dùng: node tools/checks/data-model.mjs <tệp báo cáo JSON> [thư mục gốc]. Báo cáo:
 * `{"differences":[{"level":"error","location":"<thực thể>","description":"..."}]}` (ToolConfig
 * `resultMode: json_map`, `jsonPath: differences`). Cần `npm run build` trước (đọc `dist`).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Mô-đun có bảng thuộc tính khi ghi tệp. */
export const MODULES = [
  '@sdlc-studio/core/trace',
  '@sdlc-studio/core/gate',
  '@sdlc-studio/core/agent',
  '@sdlc-studio/core/change',
  '@sdlc-studio/stage-s1',
  '@sdlc-studio/stage-s2',
  '@sdlc-studio/stage-s3',
  '@sdlc-studio/stage-s4',
  '@sdlc-studio/stage-s5',
  '@sdlc-studio/stage-s6',
  '@sdlc-studio/stage-s7',
  '@sdlc-studio/stage-s8',
];

/**
 * Thuộc tính chỉ có trong phản hồi của điểm cuối, không ghi tệp (ràng buộc trong entities.yaml ghi
 * "có ở <operationId>"). Không tính là thiếu trong mã.
 */
export const VIEW_FIELDS = { ArchOption: ['id', 'decisionTitle'] };

const isFieldMap = (v) =>
  typeof v === 'object' &&
  v !== null &&
  !Array.isArray(v) &&
  Object.values(v).every((f) => Array.isArray(f) && f.every((x) => typeof x === 'string'));

/** Bảng thuộc tính theo thực thể từ các mô-đun đã nạp (`{ tên mô-đun: exports }`). Hàm thuần. */
export function codeEntities(modules) {
  const out = new Map();
  for (const [mod, exports] of Object.entries(modules)) {
    for (const [name, value] of Object.entries(exports)) {
      if (!/FIELDS$/.test(name) || !isFieldMap(value)) continue;
      if (name === 'COMPUTED_FIELDS') continue;
      for (const [entity, fields] of Object.entries(value)) {
        if (!out.has(entity)) out.set(entity, { fields, from: `${mod}#${name}` });
      }
    }
  }
  // Thuộc tính tính khi đọc qua API (`COMPUTED_FIELDS`, ví dụ `returned` của lần nộp): có trong
  // entities.yaml, không ghi tệp, nên không tính là thiếu trong mã (CR-016).
  for (const exports of Object.values(modules)) {
    const computed = exports?.COMPUTED_FIELDS;
    if (!isFieldMap(computed)) continue;
    for (const [entity, fields] of Object.entries(computed)) {
      const e = out.get(entity);
      if (e) out.set(entity, { ...e, computed: [...(e.computed ?? []), ...fields] });
    }
  }
  return out;
}

/** Khác biệt giữa bảng thuộc tính của mã và `entities` (đã đọc YAML). Hàm thuần. */
export function modelDifferences(code, entities) {
  const byName = new Map(entities.map((e) => [e.name, (e.fields ?? []).map((f) => f.name)]));
  const out = [];
  for (const [entity, { fields, from, computed }] of code) {
    const declared = byName.get(entity);
    if (declared === undefined) continue;
    const extra = fields.filter((f) => !declared.includes(f));
    const view = [...(VIEW_FIELDS[entity] ?? []), ...(computed ?? [])];
    const missing = declared.filter((f) => !fields.includes(f) && !view.includes(f));
    for (const f of extra)
      out.push({
        level: 'error',
        location: entity,
        description: `Thuộc tính ${f} có trong mã (${from}), không có trong entities.yaml`,
      });
    for (const f of missing)
      out.push({
        level: 'error',
        location: entity,
        description: `Thuộc tính ${f} có trong entities.yaml, không có trong mã (${from})`,
      });
  }
  return out;
}

async function main() {
  const [report, rootArg] = process.argv.slice(2);
  if (!report) {
    console.error('Dùng: node tools/checks/data-model.mjs <tệp báo cáo JSON> [thư mục gốc]');
    process.exit(2);
  }
  const root = resolve(rootArg ?? '.');
  const { parse } = await import(
    pathToFileURL(join(root, 'node_modules', 'yaml', 'dist', 'index.js')).href
  );
  const entities = parse(readFileSync(join(root, 'docs/DDD/_data/entities.yaml'), 'utf8')).entities;
  const modules = {};
  for (const m of MODULES) modules[m] = await import(m);
  const differences = modelDifferences(codeEntities(modules), entities);
  writeFileSync(report, `${JSON.stringify({ differences }, null, 2)}\n`);
  console.log(`Đối chiếu mô hình dữ liệu: ${differences.length} khác biệt`);
  for (const d of differences) console.log(`- ${d.location}: ${d.description}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
