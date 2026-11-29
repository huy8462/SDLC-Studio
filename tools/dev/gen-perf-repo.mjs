#!/usr/bin/env node
// Sinh repo git để đo hiệu năng kiểm tra truy vết (TSK-031, NFR-10): đúng 5.000 mã và 20.000 liên
// kết, chia trong 60 tệp nguồn. Nội dung là dữ liệu mẫu, sinh tất định (cùng tham số cho cùng repo).
//
// Cách dùng: node tools/dev/gen-perf-repo.mjs <thư mục đích>
// Thư mục đích phải chưa tồn tại hoặc rỗng. In ra số mã, số liên kết, số tệp và mã commit.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Cấu hình bộ dữ liệu: số mã và số liên kết lên của từng loại. */
export const SHAPE = {
  bo: 50, // 1 tệp BRD tổng quan
  brqFiles: 9,
  brqPerFile: 50, // 450 BRQ, mỗi BRQ dẫn 2 BO (100 BRQ đầu dẫn 3 BO)
  srsFiles: 40,
  frPerFile: 40, // 1.600 FR, mỗi FR dẫn 3 BRQ
  brPerFile: 50, // 2.000 BR, mỗi BR dẫn 4 FR
  uiFiles: 10,
  scrPerFile: 50, // 500 SCR, mỗi SCR dẫn 6 FR
  ucPerFile: 40, // 400 UC, mỗi UC dẫn 8 FR
};

/** Bộ sinh số giả ngẫu nhiên tất định (mulberry32). */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Chọn `n` phần tử khác nhau của `pool`. */
function pick(next, pool, n) {
  const out = new Set();
  while (out.size < n) out.add(pool[Math.floor(next() * pool.length)]);
  return [...out];
}

const pad = (n, w = 2) => String(n).padStart(w, '0');

function doc(id, type, stage, title, body) {
  return [
    '---',
    'sdlc: 1',
    `id: ${id}`,
    `type: ${type}`,
    `stage: ${stage}`,
    `title: ${title}`,
    'language: vi',
    'version: "0.1"',
    '---',
    `# ${id}. ${title}`,
    '',
    'Tài liệu sinh tự động để đo hiệu năng; nội dung là dữ liệu mẫu.',
    '',
    ...body,
    '',
  ].join('\n');
}

function table(kind, rows) {
  return [
    `<!-- sdlc:table declares=${kind} -->`,
    '| Mã | Nội dung | Liên kết |',
    '|---|---|---|',
    ...rows.map(([code, links]) => `| ${code} | Yêu cầu mẫu ${code} | ${links.join(', ')} |`),
    '',
  ];
}

/** Các tệp của bộ dữ liệu: đường dẫn -> nội dung; kèm số mã và số liên kết đã sinh. */
export function generate(shape = SHAPE, seed = 20261129) {
  const next = rng(seed);
  const files = {};
  let codes = 0;
  let links = 0;
  const add = (rows) => {
    codes += rows.length;
    links += rows.reduce((s, [, l]) => s + l.length, 0);
    return rows;
  };

  const bo = Array.from({ length: shape.bo }, (_, i) => `BO-${pad(i + 1)}`);
  files['docs/BRD/brd-00-tong-quan.vi.md'] = doc('BRD-PERF', 'BRD', 1, 'BRD tổng quan', [
    '## 1. Mục tiêu',
    '',
    ...table('BO', add(bo.map((c) => [c, []]))),
  ]);

  const brq = [];
  let brqIndex = 0;
  for (let f = 1; f <= shape.brqFiles; f++) {
    const rows = [];
    for (let i = 1; i <= shape.brqPerFile; i++) {
      const code = `BRQ-Q${pad(f)}-${pad(i)}`;
      brq.push(code);
      rows.push([code, pick(next, bo, brqIndex++ < 100 ? 3 : 2)]);
    }
    files[`docs/BRD/brd-${pad(f)}-phan-he.vi.md`] = doc(
      `BRD-PERF-${pad(f)}`,
      'BRD',
      1,
      `BRD ${f}`,
      ['## 1. Yêu cầu nghiệp vụ', '', ...table('BRQ', add(rows))],
    );
  }

  const fr = [];
  const srsBodies = [];
  for (let f = 1; f <= shape.srsFiles; f++) {
    const rows = [];
    for (let i = 1; i <= shape.frPerFile; i++) {
      const code = `FR-F${pad(f)}-${pad(i)}`;
      fr.push(code);
      rows.push([code, pick(next, brq, 3)]);
    }
    srsBodies.push(['## 1. Yêu cầu chức năng', '', ...table('FR', add(rows))]);
  }
  for (let f = 1; f <= shape.srsFiles; f++) {
    const rows = [];
    for (let i = 1; i <= shape.brPerFile; i++)
      rows.push([`BR-B${pad(f)}-${pad(i)}`, pick(next, fr, 4)]);
    const body = [...srsBodies[f - 1], '## 2. Quy tắc nghiệp vụ', '', ...table('BR', add(rows))];
    files[`docs/SRS/srs-${pad(f)}-chuc-nang.vi.md`] = doc(
      `SRS-PERF-${pad(f)}`,
      'SRS',
      2,
      `SRS ${f}`,
      body,
    );
  }

  let scr = 0;
  for (let f = 1; f <= shape.uiFiles; f++) {
    const scrRows = [];
    for (let i = 1; i <= shape.scrPerFile; i++)
      scrRows.push([`SCR-${pad(++scr, 3)}`, pick(next, fr, 6)]);
    const ucRows = [];
    for (let i = 1; i <= shape.ucPerFile; i++)
      ucRows.push([`UC-${f + 10}.${i}`, pick(next, fr, 8)]);
    files[`docs/SRS/srs-${pad(f + 40)}-giao-dien.vi.md`] = doc(
      `SRS-PERF-UI-${pad(f)}`,
      'SRS',
      2,
      `Giao diện ${f}`,
      [
        '## 1. Màn hình',
        '',
        ...table('SCR', add(scrRows)),
        '## 2. Use case',
        '',
        ...table('UC', add(ucRows)),
      ],
    );
  }

  return { files, codes, links };
}

function git(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

/** Ghi bộ dữ liệu vào `dir` và commit; trả mã commit. */
export function writeRepo(dir, files) {
  if (existsSync(dir) && readdirSync(dir).length > 0) throw new Error(`Thư mục không rỗng: ${dir}`);
  mkdirSync(dir, { recursive: true });
  git(dir, ['init', '-q', '-b', 'main']);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  git(dir, ['add', '-A']);
  git(dir, [
    '-c',
    'user.name=Perf',
    '-c',
    'user.email=perf@example.invalid',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '-q',
    '-m',
    'Bộ dữ liệu đo hiệu năng',
  ]);
  return git(dir, ['rev-parse', 'HEAD']);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2];
  if (!dir) {
    console.error('Cách dùng: node tools/dev/gen-perf-repo.mjs <thư mục đích>');
    process.exit(2);
  }
  const { files, codes, links } = generate();
  const head = writeRepo(dir, files);
  console.log(`${codes} mã, ${links} liên kết, ${Object.keys(files).length} tệp; commit ${head}`);
}
