/**
 * Lệnh `sdlc eval [bộ đề] [--stage n]... [--format table|json]` (API-05; mục 5.12, 5.17 của
 * DDD-00). Pha 0 chấm phần lỗi truy vết; kết quả lưu ở `<bộ đề>/results/<runId>.yaml` kèm phiên bản
 * bản cài đặt và mã băm thư mục skill. Mã thoát theo integrations.yaml: 0 chạy xong, 2 không chạy
 * được. Không cần máy chủ web, không cần mạng.
 */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { bundledSuiteDir, runEval, type EvalRun } from '@sdlc-studio/core/eval';
import { systemClock } from '@sdlc-studio/core/kernel';
import type { Command } from 'commander';

import { formatPercent, renderTable, stableJson, type CliIo } from '../output.js';
import { CODE_LOADERS, describeError, EXIT_FAILED, EXIT_OK } from './check.js';

export const EVAL_FORMATS = ['table', 'json'] as const;

export interface EvalOptions {
  readonly format?: string;
  readonly stage?: readonly string[];
}

/**
 * Thư mục skill của các gói giai đoạn có trong bản cài đặt, theo tên `s<n>`. Trong repo là
 * `packages/stages/s<n>/skills`; trong gói npm đã đóng (TSK-033) là
 * `node_modules/@sdlc-studio/stage-s<n>/skills`. `packagesDir` là `packages/` hoặc
 * `node_modules/@sdlc-studio/`, tức thư mục chứa gói cli.
 */
export function stageSkillDirs(
  packagesDir: string = fileURLToPath(new URL('../../../', import.meta.url)),
): Record<string, string> {
  const stagesDir = join(packagesDir, 'stages');
  const inRepo = existsSync(stagesDir);
  const parent = inRepo ? stagesDir : packagesDir;
  const out: Record<string, string> = {};
  for (const e of readdirSync(parent, { withFileTypes: true })) {
    const name = inRepo ? e.name : /^stage-(s\d+)$/.exec(e.name)?.[1];
    const skills = join(parent, e.name, 'skills');
    if (name !== undefined && e.isDirectory() && existsSync(skills)) out[name] = skills;
  }
  return out;
}

/** Kết quả ở dạng bảng cho người đọc. */
export function renderEval(run: EvalRun, file: string | undefined): string {
  const head = `Bộ đề phiên bản ${run.suiteVersion}, lần chạy ${run.runId}\n\n`;
  const table = renderTable(
    ['GIAI ĐOẠN', 'LỖI CÀI SẴN', 'PHÁT HIỆN', 'TỶ LỆ', 'GHI CHÚ'],
    run.stages.map((s) => [
      s.stage === 0 ? '0 (lõi)' : String(s.stage),
      String(s.seededTotal),
      String(s.seededFound),
      s.note !== undefined ? '' : formatPercent(s.detectionPercent),
      s.note ?? '',
    ]),
  );
  return head + table + (file ? `\nĐã lưu kết quả: ${file}\n` : '');
}

/** Chạy bộ đề và ghi kết quả; trả mã thoát. */
export async function runEvalCommand(
  suitePath: string,
  options: EvalOptions,
  io: CliIo,
  appVersion: string,
): Promise<number> {
  const format = options.format ?? 'table';
  if (!(EVAL_FORMATS as readonly string[]).includes(format)) {
    io.err(`SYS-02: --format chỉ nhận table hoặc json (nhận được "${format}")\n`);
    return EXIT_FAILED;
  }
  const stages: number[] = [];
  for (const s of options.stage ?? []) {
    const n = Number(s);
    if (!Number.isInteger(n) || n < 1 || n > 8) {
      io.err(`SYS-02: --stage nhận số giai đoạn 1 đến 8 (nhận được "${s}")\n`);
      return EXIT_FAILED;
    }
    stages.push(n);
  }
  const done = await runEval(suitePath, {
    clock: systemClock,
    appVersion,
    stages,
    skillDirs: stageSkillDirs(),
    loaders: CODE_LOADERS,
  });
  if (!done.ok) {
    io.err(describeError(done.error));
    return EXIT_FAILED;
  }
  io.out(
    format === 'json'
      ? stableJson({ stages: done.value.run.stages })
      : renderEval(done.value.run, done.value.file),
  );
  return EXIT_OK;
}

/** Thêm lệnh `eval` vào chương trình. */
export function registerEval(
  program: Command,
  io: CliIo,
  exit: (code: number) => void,
  appVersion: string,
): void {
  program
    .command('eval')
    .description('Chạy bộ đề đánh giá; Pha 0 chấm phần lỗi truy vết cài sẵn')
    .argument('[suite]', 'Đường dẫn bộ đề (thư mục có suite.yaml); bỏ trống là bộ đề đi kèm')
    .option(
      '--stage <n>',
      'Giai đoạn cần chạy (1 đến 8), lặp lại được; bỏ trống là tất cả',
      (v: string, prev: string[] = []) => [...prev, v],
    )
    .option('--format <dạng>', 'Dạng đầu ra: table hoặc json', 'table')
    .action(async (suite: string | undefined, options: EvalOptions) => {
      exit(await runEvalCommand(suite ?? bundledSuiteDir(), options, io, appVersion));
    });
}
