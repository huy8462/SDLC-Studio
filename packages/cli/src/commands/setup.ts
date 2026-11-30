/**
 * Lệnh `sdlc setup browsers` (cài Chromium của Playwright cho CMP-19) và `sdlc diagram <tệp>` (vẽ sơ
 * đồ Mermaid thành SVG và PNG từ dòng lệnh) (mục 5.17 và 5.18 của DDD-00; FR-S2-11; TSK-058).
 *
 * Mã thoát: 0 khi xong, 2 khi không chạy được (thiếu tệp, lỗi cú pháp sơ đồ, chưa có Chromium).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';

import {
  installChromium,
  mermaidBlocks,
  renderDiagrams,
  SETUP_HINT,
  type Diagram,
  type RenderOptions,
  type RunInherit,
} from '@sdlc-studio/core/browser';
import type { AppError } from '@sdlc-studio/core/kernel';
import type { Command } from 'commander';

import type { CliIo } from '../output.js';
import { describeError, EXIT_FAILED, EXIT_OK } from './check.js';

export interface SetupDeps {
  readonly run?: RunInherit;
  readonly render?: RenderOptions;
}

/** Câu báo lỗi; thiếu Chromium thì kèm lệnh cài. */
export function describeRenderError(error: AppError): string {
  if (error.params['reason'] === 'no_browser') {
    return `${error.code}: Máy chưa có Chromium của Playwright. Chạy \`${SETUP_HINT}\` rồi thử lại.\n`;
  }
  const diagram = error.params['diagram'];
  const line = error.params['line'];
  const at =
    diagram === undefined
      ? ''
      : `Sơ đồ ${String(diagram)}${line === undefined ? '' : `, dòng ${String(line)}`}: `;
  return at === ''
    ? describeError(error)
    : `${error.code}: ${at}${String(error.params['reason'] ?? '')}\n`;
}

export async function runSetupBrowsers(io: CliIo, deps: SetupDeps = {}): Promise<number> {
  io.out('Cài Chromium của Playwright...\n');
  const r = await installChromium(deps.run);
  if (!r.ok) {
    io.err(describeError(r.error));
    return EXIT_FAILED;
  }
  io.out('Đã cài Chromium của Playwright.\n');
  return EXIT_OK;
}

/** Sơ đồ trong tệp: `.md` lấy mọi khối mermaid, tệp khác là một sơ đồ. */
export function diagramsOf(path: string, text: string): Diagram[] {
  const name = basename(path, extname(path));
  return extname(path).toLowerCase() === '.md'
    ? mermaidBlocks(text, name)
    : [{ id: `${name}#1`, source: text }];
}

export async function runDiagram(
  file: string,
  options: { readonly out?: string },
  io: CliIo,
  deps: SetupDeps = {},
): Promise<number> {
  const path = resolve(file);
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    io.err(`SYS-03: Không đọc được tệp ${file}\n`);
    return EXIT_FAILED;
  }
  const diagrams = diagramsOf(path, text);
  if (diagrams.length === 0) {
    io.err(`SYS-02: Tệp ${file} không có sơ đồ Mermaid nào\n`);
    return EXIT_FAILED;
  }
  const r = await renderDiagrams(diagrams, { ...deps.render, png: true });
  if (!r.ok) {
    io.err(describeRenderError(r.error));
    return EXIT_FAILED;
  }
  const outDir = resolve(options.out ?? '.');
  mkdirSync(outDir, { recursive: true });
  const base = basename(path, extname(path));
  for (const [i, d] of r.value.entries()) {
    const stem = join(outDir, `${base}-${i + 1}`);
    writeFileSync(`${stem}.svg`, d.svg);
    if (d.png) writeFileSync(`${stem}.png`, d.png);
    io.out(`${d.id}: ${stem}.svg, ${stem}.png\n`);
  }
  return EXIT_OK;
}

export function registerSetup(
  program: Command,
  io: CliIo,
  exit: (code: number) => void,
  deps: SetupDeps = {},
): void {
  const setup = program.command('setup').description('Cài thành phần phụ của bản cài đặt');
  setup
    .command('browsers')
    .description('Cài Chromium của Playwright (vẽ sơ đồ, chụp màn hình, kiểm khả năng truy cập)')
    .action(async () => exit(await runSetupBrowsers(io, deps)));
  program
    .command('diagram')
    .description('Vẽ sơ đồ Mermaid (tệp .mmd, hoặc mọi khối mermaid của tệp .md) thành SVG và PNG')
    .argument('<file>', 'Tệp sơ đồ')
    .option('--out <dir>', 'Thư mục ghi ảnh', '.')
    .action(async (file: string, opts: { out?: string }) =>
      exit(await runDiagram(file, opts, io, deps)),
    );
}
