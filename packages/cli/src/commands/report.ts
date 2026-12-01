/**
 * Lệnh `sdlc report usage [repo] [--from YYYY-MM-DD] [--to YYYY-MM-DD] [--format table|json]`
 * (FR-AIC-08, FR-AIC-09; TSK-116): báo cáo thời gian và chi phí của các lần chạy tác tử ở đầu nhánh,
 * cùng số liệu với SCR-17 (`usageReport` của CMP-11). Chỉ đọc repo. Mã thoát: 0 có báo cáo, 2 không
 * chạy được (khoảng ngày sai, repo không đọc được).
 */
import { listRuns } from '@sdlc-studio/core/agent';
import { openRepo } from '@sdlc-studio/core/git';
import {
  usageReport,
  validUsageRange,
  type UsageRange,
  type UsageReport,
  type UsageReportRow,
} from '@sdlc-studio/core/report';
import type { Command } from 'commander';

import { renderTable, stableJson, type CliIo } from '../output.js';
import { CHECK_FORMATS, describeError, EXIT_FAILED, EXIT_OK } from './check.js';

export interface ReportUsageOptions {
  readonly from?: string;
  readonly to?: string;
  readonly format?: string;
}

/** "3725" giây thành "1 giờ 02 phút"; dưới một phút là "0 phút". */
export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h} giờ ${String(m).padStart(2, '0')} phút` : `${m} phút`;
}

/** Chi phí của một dòng: số có dấu phẩy thập phân, "Thuê bao" khi mọi lần chạy là thuê bao. */
export function costCell(r: UsageReportRow): string {
  if (r.cost !== undefined) return r.cost.replace('.', ',');
  if (r.runs > 0 && r.subscriptionRuns === r.runs) return 'Thuê bao';
  return '–';
}

const label = (r: UsageReportRow) =>
  r.stage !== undefined
    ? `Giai đoạn ${r.stage}`
    : r.agentType !== undefined
      ? `Tác tử ${r.agentType}`
      : 'Tổng';

/** Báo cáo ở dạng bảng cho người đọc. */
export function renderUsage(report: UsageReport, range: UsageRange): string {
  const span =
    range.from === undefined && range.to === undefined
      ? 'mọi thời điểm'
      : `${range.from ?? '…'} đến ${range.to ?? '…'}`;
  const table = renderTable(
    ['NHÓM', 'LẦN CHẠY', 'THỜI GIAN', 'TOKEN VÀO', 'TOKEN RA', 'CHI PHÍ', 'CHƯA CÓ ĐƠN GIÁ'],
    report.rows.map((r) => [
      label(r),
      String(r.runs),
      formatDuration(r.durationSeconds),
      String(r.inputTokens),
      String(r.outputTokens),
      costCell(r),
      String(r.unpricedRuns),
    ]),
  );
  const note =
    report.unpricedRuns > 0
      ? `\n${report.unpricedRuns} lần chạy dùng mô hình chưa có đơn giá, không cộng vào chi phí.\n`
      : '';
  return `Báo cáo thời gian và chi phí (${span})\n\n${table}${note}`;
}

/** Chạy `sdlc report usage`; trả mã thoát. */
export async function runReportUsage(
  repoPath: string,
  options: ReportUsageOptions,
  io: CliIo,
): Promise<number> {
  const format = options.format ?? 'table';
  if (!(CHECK_FORMATS as readonly string[]).includes(format)) {
    io.err(`SYS-02: --format chỉ nhận table hoặc json (nhận được "${format}")\n`);
    return EXIT_FAILED;
  }
  const range: UsageRange = {
    ...(options.from !== undefined ? { from: options.from } : {}),
    ...(options.to !== undefined ? { to: options.to } : {}),
  };
  if (!validUsageRange(range)) {
    io.err('SYS-02: --from, --to có dạng YYYY-MM-DD và --from không sau --to\n');
    return EXIT_FAILED;
  }
  const repo = await openRepo(repoPath);
  if (!repo.ok) {
    io.err(describeError({ ...repo.error, params: { ...repo.error.params, path: repoPath } }));
    return EXIT_FAILED;
  }
  const runs = await listRuns(repo.value, 'HEAD');
  if (!runs.ok) {
    io.err(describeError(runs.error));
    return EXIT_FAILED;
  }
  const report = usageReport(runs.value, range);
  io.out(format === 'json' ? stableJson(report) : renderUsage(report, range));
  return EXIT_OK;
}

/** Thêm lệnh `report usage` vào chương trình. */
export function registerReport(program: Command, io: CliIo, exit: (code: number) => void): void {
  const report = program.command('report').description('Báo cáo của dự án');
  report
    .command('usage')
    .description('Thời gian chạy, token và chi phí của tác tử theo giai đoạn và loại tác tử')
    .argument('[repo]', 'Đường dẫn repo của dự án', '.')
    .option('--from <ngày>', 'Từ ngày (YYYY-MM-DD), tính cả ngày này')
    .option('--to <ngày>', 'Đến ngày (YYYY-MM-DD), tính cả ngày này')
    .option('--format <dạng>', 'Dạng đầu ra: table hoặc json', 'table')
    .action(async (repo: string, options: ReportUsageOptions) => {
      exit(await runReportUsage(repo, options, io));
    });
}
