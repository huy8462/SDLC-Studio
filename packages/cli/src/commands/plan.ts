/**
 * Lệnh `sdlc plan import [repo] --accept <đợt>=<commit hoặc #số PR> ... [--dry-run]` (TSK-123): nạp kế
 * hoạch triển khai đã làm ngoài sản phẩm. TSK của các đợt trong `--accept` chuyển Đã nhận kèm commit gộp
 * (đọc từ lịch sử git khi cho số PR), bản đọc `plans/<đợt>.md` được sinh lại; mã TSK không đổi. Mã thoát:
 * 0 xong, 2 không chạy được.
 */
import { gitText, openRepo, type Repo } from '@sdlc-studio/core/git';
import { importPlans, type ImportedPlan } from '@sdlc-studio/stage-s5';
import type { Command } from 'commander';

import { renderTable, type CliIo } from '../output.js';
import { describeError, EXIT_FAILED, EXIT_OK } from './check.js';

export interface PlanImportOptions {
  readonly accept?: readonly string[];
  readonly dryRun?: boolean;
}

const STATUS: Record<string, string> = {
  draft: 'Chưa duyệt',
  approved: 'Đã duyệt',
  revising: 'Đang sửa đổi',
};

/** `P0=#4` thành cặp (đợt, giá trị); sai dạng thì `undefined`. */
export function parseAccept(value: string): [string, string] | undefined {
  const m = /^([^=\s]+)=(\S+)$/.exec(value.trim());
  return m ? [m[1] ?? '', m[2] ?? ''] : undefined;
}

/** Bảng kết quả cho người đọc. */
export function renderImport(plans: readonly ImportedPlan[]): string {
  return renderTable(
    ['ĐỢT', 'KẾ HOẠCH', 'TSK', 'ĐÃ NHẬN', 'COMMIT GỘP', 'TỶ LỆ PHỦ'],
    plans.map((p) => [
      p.batch,
      STATUS[p.status] ?? p.status,
      String(p.tasks),
      String(p.accepted),
      p.mergeCommit?.slice(0, 7) ?? '',
      `${p.coveragePercent.toFixed(1).replace('.', ',')} %`,
    ]),
  );
}

async function author(repo: Repo): Promise<{ name: string; email: string }> {
  const name = await gitText(repo.root, ['config', 'user.name']);
  const email = await gitText(repo.root, ['config', 'user.email']);
  return {
    name: name.ok && name.value.trim() !== '' ? name.value.trim() : 'SDLC Studio',
    email: email.ok && email.value.trim() !== '' ? email.value.trim() : 'sdlc-studio@localhost',
  };
}

/** Chạy `sdlc plan import`; trả mã thoát. */
export async function runPlanImport(
  repoPath: string,
  options: PlanImportOptions,
  io: CliIo,
): Promise<number> {
  const accept: Record<string, string> = {};
  for (const a of options.accept ?? []) {
    const pair = parseAccept(a);
    if (pair === undefined) {
      io.err(`SYS-02: --accept có dạng <đợt>=<commit hoặc #số PR> (nhận được "${a}")\n`);
      return EXIT_FAILED;
    }
    accept[pair[0]] = pair[1];
  }
  const repo = await openRepo(repoPath);
  if (!repo.ok) {
    io.err(describeError({ ...repo.error, params: { ...repo.error.params, path: repoPath } }));
    return EXIT_FAILED;
  }
  const r = await importPlans(repo.value, {
    accept,
    author: await author(repo.value),
    ...(options.dryRun ? { dryRun: true } : {}),
  });
  if (!r.ok) {
    io.err(describeError(r.error));
    return EXIT_FAILED;
  }
  io.out(`${renderImport(r.value.plans)}\n`);
  if (options.dryRun) io.out('\nChế độ --dry-run: chưa ghi gì vào repo.\n');
  else if (r.value.commit === undefined) io.out('\nKhông có gì thay đổi.\n');
  else io.out(`\nĐã ghi trong commit ${r.value.commit.slice(0, 12)}.\n`);
  return EXIT_OK;
}

const collect = (value: string, previous: string[] = []) => [...previous, value];

/** Thêm lệnh `plan import` vào chương trình. */
export function registerPlan(program: Command, io: CliIo, exit: (code: number) => void): void {
  const plan = program.command('plan').description('Kế hoạch triển khai của giai đoạn 5');
  plan
    .command('import')
    .description(
      'Nạp kế hoạch đã làm ngoài sản phẩm: TSK của đợt đã gộp sang Đã nhận, sinh lại bản đọc',
    )
    .argument('[repo]', 'Đường dẫn repo của dự án', '.')
    .option(
      '--accept <đợt=commit>',
      'Đợt đã gộp vào nhánh chính và commit gộp (mã commit hoặc #số PR); lặp lại cho nhiều đợt',
      collect,
    )
    .option('--dry-run', 'Chỉ in kết quả, không ghi vào repo')
    .action(async (repo: string, options: PlanImportOptions) => {
      exit(await runPlanImport(repo, options, io));
    });
}
