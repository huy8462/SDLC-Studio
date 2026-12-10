/**
 * Lệnh `sdlc check [repo] [--format table|json] [--commit c]` (API-03, FR-TRC-04).
 *
 * Chỉ cần thư mục repo: không đọc `config.yaml` của bản cài đặt, không cần máy chủ web, không gọi
 * mô hình AI, không cần mạng (NFR-04, NFR-19). Mã thoát theo integrations.yaml: 0 không có vi
 * phạm, 1 có ít nhất một vi phạm, 2 không chạy được.
 */
import { loadCrCodes } from '@sdlc-studio/core/change';
import { openRepo } from '@sdlc-studio/core/git';
import { formatError } from '@sdlc-studio/core/i18n';
import type { AppError } from '@sdlc-studio/core/kernel';
import { checkTrace, type CodeLoader, type TraceReport } from '@sdlc-studio/core/trace';
import { loadTaskCodes } from '@sdlc-studio/stage-s5';
import { loadDefectCodes } from '@sdlc-studio/stage-s6';
import { loadReleaseCodes } from '@sdlc-studio/stage-s7';
import type { Command } from 'commander';

import { formatPercent, renderTable, stableJson, type CliIo } from '../output.js';

export const EXIT_OK = 0;
export const EXIT_VIOLATIONS = 1;
export const EXIT_FAILED = 2;

/** Bộ chuyển nạp mã khai báo bằng tệp YAML trong `.sdlc`; hiện có mã TSK của giai đoạn 5 (CR-007). */
export const CODE_LOADERS: readonly CodeLoader[] = [
  loadTaskCodes,
  loadDefectCodes,
  loadReleaseCodes,
  loadCrCodes,
];

export const CHECK_FORMATS = ['table', 'json'] as const;
export type CheckFormat = (typeof CHECK_FORMATS)[number];

export interface CheckOptions {
  readonly format?: string;
  readonly commit?: string;
}

const KIND_LABEL: Readonly<Record<string, string>> = {
  bad_format: 'Mã sai định dạng',
  duplicate: 'Mã trùng',
  dangling: 'Tham chiếu tới mã không tồn tại',
  orphan: 'Mã mồ côi',
  rule: 'Quy tắc',
};

/** Câu báo lỗi của một AppError kèm mã và chi tiết (tệp, dòng, lý do) để người dùng sửa được. */
export function describeError(error: AppError): string {
  const { file, line, reason, path } = error.params;
  const where = [file ?? path, line].filter((x) => x !== undefined && x !== '').join(':');
  const detail = [where, reason].filter((x) => x !== undefined && x !== '').join(' ');
  return `${error.code}: ${formatError(error)}${detail === '' ? '' : ` (${detail})`}\n`;
}

/** Kết quả kiểm tra ở dạng bảng cho người đọc. */
export function renderReport(report: TraceReport): string {
  const head = `Kiểm tra truy vết tại commit ${report.commit.slice(0, 12)}\n\n`;
  const violations =
    report.violations.length === 0
      ? 'Không có vi phạm.\n'
      : `Vi phạm: ${report.violations.length}\n` +
        renderTable(
          ['LOẠI', 'KIỂM TRA', 'MÃ', 'TÀI LIỆU', 'MỤC', 'DÒNG', 'NỘI DUNG'],
          report.violations.map((v) => [
            KIND_LABEL[v.kind] ?? v.kind,
            v.check ?? '',
            v.code ?? '',
            v.docId ?? '',
            v.sectionId ?? '',
            v.line === undefined ? '' : String(v.line),
            v.message,
          ]),
        );
  const coverage =
    '\nTỷ lệ phủ từng cặp tầng\n' +
    renderTable(
      ['TẦNG TRÊN', 'TẦNG DƯỚI', 'SỐ MÃ', 'ĐÃ PHỦ', 'TỶ LỆ'],
      report.coverage.map((c) => [
        c.upper,
        c.lower,
        String(c.total),
        String(c.covered),
        formatPercent(c.percent),
      ]),
    );
  return head + violations + coverage;
}

/** Chạy kiểm tra truy vết và ghi kết quả; trả mã thoát. */
export async function runCheck(
  repoPath: string,
  options: CheckOptions,
  io: CliIo,
): Promise<number> {
  const format = options.format ?? 'table';
  if (!(CHECK_FORMATS as readonly string[]).includes(format)) {
    io.err(`SYS-02: --format chỉ nhận table hoặc json (nhận được "${format}")\n`);
    return EXIT_FAILED;
  }
  const repo = await openRepo(repoPath);
  if (!repo.ok) {
    io.err(describeError({ ...repo.error, params: { ...repo.error.params, path: repoPath } }));
    return EXIT_FAILED;
  }
  const report = await checkTrace(
    { repo: repo.value, commit: options.commit ?? 'HEAD' },
    { loaders: CODE_LOADERS },
  );
  if (!report.ok) {
    io.err(describeError(report.error));
    return EXIT_FAILED;
  }
  io.out(format === 'json' ? stableJson(report.value) : renderReport(report.value));
  return report.value.violations.length === 0 ? EXIT_OK : EXIT_VIOLATIONS;
}

/** Thêm lệnh `check` vào chương trình. `exit` nhận mã thoát của lệnh. */
export function registerCheck(program: Command, io: CliIo, exit: (code: number) => void): void {
  program
    .command('check')
    .description(
      'Kiểm tra truy vết: mã sai định dạng, mã trùng, tham chiếu hỏng, mã mồ côi, tỷ lệ phủ',
    )
    .argument('[repo]', 'Đường dẫn repo của dự án', '.')
    .option('--format <dạng>', 'Dạng đầu ra: table hoặc json', 'table')
    .option('--commit <mã>', 'Commit hoặc nhánh cần kiểm; mặc định là đầu nhánh hiện tại')
    .action(async (repo: string, options: CheckOptions) => {
      exit(await runCheck(repo, options, io));
    });
}
