#!/usr/bin/env node
/**
 * Chuyển nguồn sinh của bộ DDD từ định dạng dòng của `tools/tsd-ddd/spec/*.txt` sang tệp dữ liệu của
 * gói giai đoạn 3 (mục 2.1 của DDD-03): `docs/DDD/_data/entities.yaml`, `docs/DDD/_data/endpoints.yaml`
 * (TSK-092, TSK-111). Chạy một lần từ gốc repo: `node tools/tsd-ddd/to-data.mjs`. Sau khi chuyển, nguồn
 * là hai tệp YAML; bộ sinh là `packages/stages/s3/src/generate.ts`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { stringify } from 'yaml';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SPEC = join(ROOT, 'tools', 'tsd-ddd', 'spec');
const OUT = join(ROOT, 'docs', 'DDD', '_data');
const OPTS = { indent: 2, indentSeq: false, lineWidth: 0, minContentWidth: 0 };

const lines = (f) =>
  readFileSync(join(SPEC, f), 'utf8')
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l !== '' && !l.startsWith('#!'));

const cells = (l) => l.split('|').map((x) => x.trim());
const opt = (o, k, v) => {
  if (v !== '' && v !== '-' && v !== undefined) o[k] = v;
  return o;
};

/** `entities.txt` thành danh sách thực thể. */
export function convertEntities() {
  const out = [];
  let doc;
  for (const l of lines('entities.txt')) {
    if (l.startsWith('== ')) doc = l.slice(3).trim();
    else if (l.startsWith('## ')) {
      const [name, title, store, cmp, note] = cells(l.slice(3));
      out.push(opt({ name, title, doc, store, cmp }, 'note', note));
      out.at(-1).fields = [];
    } else {
      const p = cells(l);
      if (p.length !== 5) throw new Error(`dòng trường sai: ${l}`);
      const [name, type, req, constraint, description] = p;
      const f = opt({ name, type, required: req === 'M' }, 'constraint', constraint);
      f.description = description;
      out.at(-1).fields.push(f);
    }
  }
  return out;
}

/** `endpoints.txt` thành danh sách điểm cuối. */
export function convertEndpoints() {
  const out = [];
  let doc;
  let group;
  for (const l of lines('endpoints.txt')) {
    if (l.startsWith('== ')) doc = l.slice(3).trim();
    else if (l.startsWith('## ')) group = l.slice(3).trim();
    else {
      const p = cells(l);
      if (p.length !== 9) throw new Error(`dòng điểm cuối sai: ${l}`);
      const [mp, operation, summary, scr, fr, cmp, input, output, errors] = p;
      const sp = mp.indexOf(' ');
      const e = { doc, group, method: mp.slice(0, sp), path: mp.slice(sp + 1), operation, summary };
      opt(e, 'scr', scr);
      opt(e, 'fr', fr);
      e.cmp = cmp;
      opt(e, 'input', input);
      opt(e, 'output', output);
      opt(e, 'errors', errors);
      out.push(e);
    }
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(OUT, { recursive: true });
  const head = (what) =>
    `# ${what} của bộ DDD (mục 2.1, 5.5 của DDD-03). Nguồn của bảng trong DDD và docs/DDD/api/openapi.yaml.\n`;
  writeFileSync(
    join(OUT, 'entities.yaml'),
    head('Thực thể dữ liệu') + stringify({ entities: convertEntities() }, OPTS),
  );
  writeFileSync(
    join(OUT, 'endpoints.yaml'),
    head('Điểm cuối') + stringify({ endpoints: convertEndpoints() }, OPTS),
  );
  console.log('đã ghi docs/DDD/_data/entities.yaml, endpoints.yaml');
}
