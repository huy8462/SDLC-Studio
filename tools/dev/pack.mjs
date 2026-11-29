#!/usr/bin/env node
// Đóng SDLC Studio thành một gói npm duy nhất (TSK-033; TSD mục 9.2; Open item 55).
//
// Cách dùng: npm run build && node tools/dev/pack.mjs [thư mục ra, mặc định dist-pack]
//
// Gói gồm các gói của workspace đã build (core, server, cli, web, stages/s1 đến s8) đặt trong
// `node_modules/@sdlc-studio/` dưới dạng bundleDependencies, cộng gói miền mặc định, bộ đề, đặc tả
// API. Thư viện bên thứ ba khai báo ở `dependencies` của gói chính để npm cài khi cài gói. Mã đã
// build tìm tệp dữ liệu bằng `findUp` nên chạy được cả trong repo lẫn trong gói.
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const root = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

/** Tên gói trên npm (Open item 55): `sdlc-studio`, còn trống trên kho npm ngày 29/11/2026. */
export const PACKAGE_NAME = 'sdlc-studio';
export const VERSION = root.version;

/** Gói của workspace đưa vào: thư mục trong `packages/` và các mục cần chép. */
const WORKSPACES = [
  { dir: 'core', include: ['dist'] },
  { dir: 'server', include: ['dist', 'public'] },
  { dir: 'cli', include: ['bin', 'dist'] },
  // Giao diện web chỉ cần bản build; thư viện của nó đã nằm trong bản build.
  { dir: 'web', include: ['dist'], runtimeDeps: false },
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ dir: `stages/s${n}`, include: ['dist', 'skills'] })),
];

/** Tệp dữ liệu của bản cài đặt, chép giữ nguyên đường dẫn tương đối. */
const DATA = ['packs/default', 'evals', 'docs/DDD/api/openapi.yaml', 'LICENSE', 'THIRD-PARTY.md'];

/** Bỏ khi chép: kết quả chạy bộ đề, tệp test, bộ đệm biên dịch, bản đồ mã nguồn. */
const SKIP = (path) =>
  /(^|[\\/])results([\\/]|$)/.test(path) ||
  /\.test\.[cm]?[jt]sx?$/.test(path) ||
  /\.tsbuildinfo$/.test(path) ||
  /\.map$/.test(path);

function copy(from, to) {
  cpSync(from, to, { recursive: true, filter: (src) => !SKIP(relative(ROOT, src)) });
}

/** Dựng thư mục gói tại `out/<tên gói>`; trả đường dẫn thư mục. */
export function stage(out) {
  const dir = join(out, PACKAGE_NAME);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });

  const dependencies = {};
  const bundled = [];
  for (const ws of WORKSPACES) {
    const src = join(ROOT, 'packages', ws.dir);
    const pkg = JSON.parse(readFileSync(join(src, 'package.json'), 'utf8'));
    if (!existsSync(join(src, 'dist')))
      throw new Error(`Chưa build ${pkg.name}: chạy npm run build`);
    const dest = join(dir, 'node_modules', ...pkg.name.split('/'));
    mkdirSync(dest, { recursive: true });
    for (const item of ws.include)
      if (existsSync(join(src, item))) copy(join(src, item), join(dest, item));
    if (ws.runtimeDeps !== false) {
      for (const [name, version] of Object.entries(pkg.dependencies ?? {})) {
        if (name.startsWith('@sdlc-studio/')) continue;
        if (dependencies[name] !== undefined && dependencies[name] !== version) {
          throw new Error(`${name} có hai phiên bản: ${dependencies[name]} và ${version}`);
        }
        dependencies[name] = version;
      }
    }
    // Gói con chỉ còn thông tin để Node.js phân giải `exports`; phụ thuộc nằm ở gói chính.
    const { name, type, exports, bin, imports } = pkg;
    writeFileSync(
      join(dest, 'package.json'),
      `${JSON.stringify({ name, version: VERSION, private: true, type, exports, imports, bin }, null, 2)}\n`,
    );
    bundled.push(name);
  }

  for (const item of DATA) copy(join(ROOT, item), join(dir, item));
  mkdirSync(join(dir, 'bin'));
  writeFileSync(
    join(dir, 'bin', 'sdlc.js'),
    [
      '#!/usr/bin/env node',
      '// Điểm vào của lệnh `sdlc` trong gói đã đóng: chạy dòng lệnh của gói @sdlc-studio/cli đi kèm.',
      "await import(new URL('../node_modules/@sdlc-studio/cli/dist/main.js', import.meta.url).href);",
      '',
    ].join('\n'),
  );
  writeFileSync(join(dir, 'README.md'), readFileSync(join(ROOT, 'README.md'), 'utf8'));

  const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
  const manifest = {
    name: PACKAGE_NAME,
    version: VERSION,
    description: root.description,
    license: root.license,
    type: 'module',
    engines: root.engines,
    bin: { sdlc: 'bin/sdlc.js' },
    files: ['bin', 'packs', 'evals', 'docs', 'LICENSE', 'THIRD-PARTY.md', 'README.md'],
    dependencies: sorted({
      ...dependencies,
      ...Object.fromEntries(bundled.map((n) => [n, VERSION])),
    }),
    bundleDependencies: bundled.sort(),
  };
  writeFileSync(join(dir, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  return dir;
}

/**
 * Lệnh gọi npm cho `execFileSync`. Trên Windows `npm.cmd` phải chạy qua shell; shell ghép đối số
 * bằng dấu cách nên đối số có dấu cách (ví dụ `C:\SDLC Studio\dist-pack`) được bọc nháy kép.
 */
export function npmCommand(args, platform = process.platform) {
  if (platform !== 'win32') return { file: 'npm', args, shell: false };
  const quote = (a) => (/[\s"]/.test(a) ? `"${a.replaceAll('"', '""')}"` : a);
  return { file: 'npm.cmd', args: args.map(quote), shell: true };
}

/** Chạy `npm pack` trên thư mục gói; trả đường dẫn tệp `.tgz`. */
export function pack(dir, out) {
  const cmd = npmCommand(['pack', '--json', '--pack-destination', out]);
  const stdout = execFileSync(cmd.file, cmd.args, { cwd: dir, encoding: 'utf8', shell: cmd.shell });
  const [info] = JSON.parse(stdout);
  return { file: join(out, info.filename), size: info.size, entries: info.entryCount };
}

if (process.argv[1] && basename(process.argv[1]) === 'pack.mjs') {
  const out = join(ROOT, process.argv[2] ?? 'dist-pack');
  mkdirSync(out, { recursive: true });
  for (const f of readdirSync(out)) if (f.endsWith('.tgz')) rmSync(join(out, f));
  const dir = stage(out);
  const { file, size, entries } = pack(dir, out);
  console.log(`${relative(ROOT, file)}: ${entries} tệp, ${(size / 2 ** 20).toFixed(1)} MB`);
}
