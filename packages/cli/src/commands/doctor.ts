/**
 * Lệnh `sdlc doctor [--format table|json]` (mục 5.17 và 5.13 của DDD-00): bảng kiểm Node.js, git,
 * Claude Code, Chromium của Playwright, quyền ghi thư mục dữ liệu, kho bí mật.
 *
 * Không cần máy chủ, không cần mạng. Mã thoát: 0 khi mọi mục bắt buộc đạt, 1 khi có mục bắt buộc
 * không đạt, 2 khi không chạy được.
 */
import { checkAuditHistory } from '@sdlc-studio/core/audit';
import { openRepo } from '@sdlc-studio/core/git';
import {
  createKeyringStore,
  doctorPassed,
  installPaths,
  readInstallConfig,
  resolveDataDir,
  runDoctor,
  type DoctorCheck,
  type DoctorDeps,
  type DoctorReport,
  type ProjectRef,
} from '@sdlc-studio/core/install';
import type { Command } from 'commander';

import { renderTable, stableJson, type CliIo } from '../output.js';
import { EXIT_FAILED, EXIT_OK, EXIT_VIOLATIONS } from './check.js';

export const DOCTOR_FORMATS = ['table', 'json'] as const;

const LABEL: Readonly<Record<string, string>> = {
  node: 'Node.js',
  git: 'git',
  claude_code: 'Claude Code',
  chromium: 'Chromium của Playwright',
  data_dir: 'Thư mục dữ liệu',
  secret_store: 'Kho bí mật',
  config: 'Cấu hình bản cài đặt',
};

/** Tên hiển thị của một mục; mục `audit:<mã dự án>` là lịch sử lưu vết của dự án đó. */
export function checkLabel(name: string): string {
  if (name.startsWith('audit:')) return `Lưu vết của ${name.slice(6)}`;
  return LABEL[name] ?? name;
}

/** Bảng kiểm ở dạng văn bản cho người đọc. */
export function renderDoctor(report: DoctorReport): string {
  const table = renderTable(
    ['MỤC', 'THẤY', 'CẦN', 'BẮT BUỘC', 'KẾT QUẢ', 'GHI CHÚ'],
    report.checks.map((c: DoctorCheck) => [
      checkLabel(c.name),
      c.found ?? '',
      c.required ? `${c.required} trở lên` : '',
      c.mandatory ? 'Có' : 'Không',
      c.ok ? 'Đạt' : 'Không đạt',
      c.detail ?? '',
    ]),
  );
  const failed = report.checks.filter((c) => c.mandatory && !c.ok).length;
  const summary =
    failed === 0
      ? '\nMọi mục bắt buộc đều đạt.\n'
      : `\nCó ${failed} mục bắt buộc không đạt (SYS-07).\n`;
  return table + summary;
}

/**
 * Kiểm lịch sử lưu vết của từng dự án đã đăng ký: dòng lưu vết bị sửa hoặc xóa thì báo không đạt
 * (mục 9 của DDD tổng quan). Không bắt buộc: bản cài đặt vẫn chạy được.
 */
export async function auditChecks(projects: readonly ProjectRef[]): Promise<DoctorCheck[]> {
  const out: DoctorCheck[] = [];
  for (const p of projects) {
    const name = `audit:${p.code}`;
    const repo = await openRepo(p.repoPath);
    if (!repo.ok) {
      out.push({ name, mandatory: false, ok: false, detail: `${repo.error.code}: ${p.repoPath}` });
      continue;
    }
    const history = await checkAuditHistory(repo.value);
    if (!history.ok) {
      out.push({ name, mandatory: false, ok: false, detail: history.error.code });
    } else if (history.value.ok) {
      out.push({ name, mandatory: false, ok: true });
    } else {
      out.push({
        name,
        mandatory: false,
        ok: false,
        detail: `Dòng lưu vết bị sửa hoặc xóa trong lịch sử git: ${history.value.files.join(', ')}`,
      });
    }
  }
  return out;
}

/** Dựng phụ thuộc mặc định: thư mục dữ liệu, `claudePath` từ config.yaml, kho bí mật của máy. */
export async function defaultDoctorDeps(): Promise<DoctorDeps> {
  const paths = installPaths(resolveDataDir());
  const config = await readInstallConfig(paths);
  const extra: DoctorCheck[] = config.ok
    ? []
    : [
        {
          name: 'config',
          mandatory: true,
          ok: false,
          detail: `${config.error.code}: ${paths.config}`,
        },
      ];
  return {
    dataDir: paths.root,
    secretStore: createKeyringStore(),
    ...(config.ok && config.value.claudePath ? { claudePath: config.value.claudePath } : {}),
    extraChecks: async () => [
      ...extra,
      ...(config.ok ? await auditChecks(config.value.projects) : []),
    ],
  };
}

export interface DoctorOptions {
  readonly format?: string;
}

/** Chạy bảng kiểm và ghi kết quả; trả mã thoát. */
export async function runDoctorCommand(
  options: DoctorOptions,
  io: CliIo,
  deps: () => Promise<DoctorDeps> = defaultDoctorDeps,
): Promise<number> {
  const format = options.format ?? 'table';
  if (!(DOCTOR_FORMATS as readonly string[]).includes(format)) {
    io.err(`SYS-02: --format chỉ nhận table hoặc json (nhận được "${format}")\n`);
    return EXIT_FAILED;
  }
  let report: DoctorReport;
  try {
    report = await runDoctor(await deps());
  } catch (e) {
    io.err(`SYS-01: ${e instanceof Error ? e.message : String(e)}\n`);
    return EXIT_FAILED;
  }
  io.out(format === 'json' ? stableJson(report) : renderDoctor(report));
  return doctorPassed(report) ? EXIT_OK : EXIT_VIOLATIONS;
}

/** Thêm lệnh `doctor` vào chương trình. */
export function registerDoctor(
  program: Command,
  io: CliIo,
  exit: (code: number) => void,
  deps?: () => Promise<DoctorDeps>,
): void {
  program
    .command('doctor')
    .description(
      'Kiểm tra bản cài đặt: Node.js, git, Claude Code, Chromium, thư mục dữ liệu, kho bí mật',
    )
    .option('--format <dạng>', 'Dạng đầu ra: table hoặc json', 'table')
    .action(async (options: DoctorOptions) => {
      exit(await runDoctorCommand(options, io, deps));
    });
}
