/**
 * Lệnh `sdlc eval [bộ đề] [--stage n]... [--format table|json]` (API-05; mục 5.12, 5.17 của
 * DDD-00). Chấm lỗi truy vết (giai đoạn 0), lỗi cài sẵn theo CHK của cổng (`runGate` với sổ CHK của
 * bản cài đặt và gói miền mặc định) và CR mẫu theo BR-COR-24; kết quả lưu ở
 * `<bộ đề>/results/<runId>.yaml` kèm phiên bản bản cài đặt và mã băm thư mục skill, bảng có cột so
 * với lần chạy trước. Mã thoát theo integrations.yaml: 0 chạy xong, 2 không chạy được. Không cần
 * máy chủ web, không cần mạng.
 */
import {
  bundledSuiteDir,
  compareRuns,
  listEvalRuns,
  runEval,
  type EvalRun,
} from '@sdlc-studio/core/eval';
import { systemClock } from '@sdlc-studio/core/kernel';
import { DEFAULT_DOMAIN_PACK } from '@sdlc-studio/core/project';
import { gateEngine, stageSkillDirs } from '@sdlc-studio/server';
import type { Command } from 'commander';

import { formatPercent, renderTable, stableJson, type CliIo } from '../output.js';
import { CODE_LOADERS, describeError, EXIT_FAILED, EXIT_OK } from './check.js';

export const EVAL_FORMATS = ['table', 'json'] as const;

export interface EvalOptions {
  readonly format?: string;
  readonly stage?: readonly string[];
}

export { stageSkillDirs };

const pct = (p: string | undefined): string => (p === undefined ? '' : formatPercent(p));

/** Kết quả ở dạng bảng cho người đọc; `previous` là lần chạy trước để so. */
export function renderEval(run: EvalRun, file: string | undefined, previous?: EvalRun): string {
  const head = `Bộ đề phiên bản ${run.suiteVersion}, lần chạy ${run.runId}\n\n`;
  const diff = previous ? compareRuns(run, previous) : undefined;
  const table = renderTable(
    [
      'GIAI ĐOẠN',
      'LỖI CÀI SẴN',
      'PHÁT HIỆN',
      'TỶ LỆ',
      'TÁC ĐỘNG CR',
      'DÒNG THỪA',
      'LẦN TRƯỚC',
      'GHI CHÚ',
    ],
    run.stages.map((s) => {
      const before = diff?.find((d) => d.stage === s.stage)?.previous;
      return [
        s.stage === 0 ? '0 (lõi)' : String(s.stage),
        String(s.seededTotal),
        String(s.seededFound),
        pct(s.detectionPercent),
        s.impactExpected === undefined
          ? ''
          : `${s.impactMatched ?? 0}/${s.impactExpected} ${pct(s.impactPercent)}`.trim(),
        s.extraLines === undefined ? '' : String(s.extraLines),
        before === undefined
          ? ''
          : [pct(before.detectionPercent), pct(before.impactPercent)].filter(Boolean).join(', '),
        s.note ?? '',
      ];
    }),
  );
  const prev = previous ? `So với lần chạy ${previous.runId}\n` : '';
  return head + table + prev + (file ? `\nĐã lưu kết quả: ${file}\n` : '');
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
  const engine = await gateEngine(DEFAULT_DOMAIN_PACK);
  if (!engine.ok) {
    io.err(describeError(engine.error));
    return EXIT_FAILED;
  }
  const before = await listEvalRuns(suitePath);
  const done = await runEval(suitePath, {
    clock: systemClock,
    appVersion,
    stages,
    skillDirs: stageSkillDirs(),
    loaders: CODE_LOADERS,
    engine: engine.value,
  });
  if (!done.ok) {
    io.err(describeError(done.error));
    return EXIT_FAILED;
  }
  io.out(
    format === 'json'
      ? stableJson({ stages: done.value.run.stages })
      : renderEval(done.value.run, done.value.file, before.ok ? before.value[0] : undefined),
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
    .description('Chạy bộ đề đánh giá: lỗi cài sẵn theo giai đoạn và CR mẫu')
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
