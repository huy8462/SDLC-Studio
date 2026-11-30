/**
 * Lệnh `sdlc gate <n> [repo] [--format table|json]` (API-04, FR-GAT-15) và `sdlc collect <n>
 * [repo]` (mục 5.17 của DDD-00; TSK-049).
 *
 * `gate` chạy mọi CHK loại Chặn và Thống kê của cổng trên đầu nhánh, không chạy tác tử review,
 * không ghi gì vào repo; chỉ cần thư mục repo, không đọc `config.yaml` của bản cài đặt (NFR-19).
 * Gói miền lấy từ `.sdlc/project/project.yaml` khi có, không thì gói mặc định. Mã thoát theo
 * integrations.yaml: 0 mọi CHK Chặn đạt, 1 có CHK Chặn không đạt, 2 không chạy được.
 */
import {
  buildGateSnapshot,
  collectForGate,
  gateResult,
  runGate,
  type CheckResult,
} from '@sdlc-studio/core/gate';
import { gitText, openRepo, type Repo } from '@sdlc-studio/core/git';
import { systemClock } from '@sdlc-studio/core/kernel';
import { DEFAULT_DOMAIN_PACK, readProject, type Project } from '@sdlc-studio/core/project';
import { gateEngine } from '@sdlc-studio/server';
import type { Command } from 'commander';

import { renderTable, stableJson, type CliIo } from '../output.js';
import { CHECK_FORMATS, describeError, EXIT_FAILED, EXIT_OK, EXIT_VIOLATIONS } from './check.js';

export interface GateCommandOptions {
  readonly format?: string;
}

/** Kết quả của `sdlc gate` ở dạng JSON. */
export interface GateRun {
  readonly gate: number;
  readonly commit: string;
  readonly result: 'pass' | 'fail';
  readonly checks: readonly CheckResult[];
}

const OUTCOME: Readonly<Record<string, string>> = {
  pass: 'Đạt',
  fail: 'Không đạt',
  stat: 'Thống kê',
};
const KIND: Readonly<Record<string, string>> = { block: 'Chặn', stat: 'Thống kê', flag: 'Gắn cờ' };

/** Kết quả ở dạng bảng cho người đọc. */
export function renderGate(run: GateRun): string {
  const head =
    `Cổng ${run.gate} tại commit ${run.commit.slice(0, 12)}: ` +
    `${run.result === 'pass' ? 'mọi CHK Chặn đạt' : 'có CHK Chặn không đạt'}\n\n`;
  const table = renderTable(
    ['KIỂM TRA', 'LOẠI', 'KẾT QUẢ', 'GIÁ TRỊ', 'VI PHẠM'],
    run.checks.map((c) => [
      c.check,
      KIND[c.kind] ?? c.kind,
      OUTCOME[c.outcome] ?? c.outcome,
      c.value ?? '',
      String(c.violations.length),
    ]),
  );
  const violations = run.checks.flatMap((c) => c.violations);
  const detail =
    violations.length === 0
      ? ''
      : `\nVi phạm: ${violations.length}\n` +
        renderTable(
          ['KIỂM TRA', 'MÃ', 'TÀI LIỆU', 'DÒNG', 'NỘI DUNG'],
          violations.map((v) => [
            v.check ?? '',
            v.code ?? '',
            v.docId ?? '',
            v.line === undefined ? '' : String(v.line),
            v.message,
          ]),
        );
  return head + table + detail;
}

function parseGateNumber(value: string, io: CliIo): number | undefined {
  const n = Number(value);
  if (Number.isInteger(n) && n >= 1 && n <= 8) return n;
  io.err(`SYS-02: số cổng phải từ 1 đến 8 (nhận được "${value}")\n`);
  return undefined;
}

async function projectOf(repo: Repo): Promise<Partial<Project>> {
  const p = await readProject(repo);
  return p.ok ? p.value.value : {};
}

/** Chạy CHK Chặn và Thống kê của cổng `gate` trên đầu nhánh; trả mã thoát. */
export async function runGateCommand(
  gateArg: string,
  repoPath: string,
  options: GateCommandOptions,
  io: CliIo,
): Promise<number> {
  const format = options.format ?? 'table';
  if (!(CHECK_FORMATS as readonly string[]).includes(format)) {
    io.err(`SYS-02: --format chỉ nhận table hoặc json (nhận được "${format}")\n`);
    return EXIT_FAILED;
  }
  const gate = parseGateNumber(gateArg, io);
  if (gate === undefined) return EXIT_FAILED;
  const repo = await openRepo(repoPath);
  if (!repo.ok) {
    io.err(describeError({ ...repo.error, params: { ...repo.error.params, path: repoPath } }));
    return EXIT_FAILED;
  }
  const project = await projectOf(repo.value);
  const engine = await gateEngine(project.domainPack ?? DEFAULT_DOMAIN_PACK);
  if (!engine.ok) {
    io.err(describeError(engine.error));
    return EXIT_FAILED;
  }
  const snap = await buildGateSnapshot(repo.value, 'HEAD', gate, engine.value.trace ?? {});
  if (!snap.ok) {
    io.err(describeError(snap.error));
    return EXIT_FAILED;
  }
  const checks = runGate(
    snap.value,
    {
      gate,
      currentPhase: project.currentPhase ?? 0,
      ...engine.value.context?.(gate),
      ...(project.code ? { project: project as Project } : {}),
      domain: engine.value.domain,
    },
    engine.value.registry,
  ).filter((c) => c.kind !== 'flag');
  const run: GateRun = { gate, commit: snap.value.commit, result: gateResult(checks), checks };
  io.out(format === 'json' ? stableJson(run) : renderGate(run));
  return run.result === 'pass' ? EXIT_OK : EXIT_VIOLATIONS;
}

/** Tác giả commit của bước thu thập: cấu hình git của repo, không có thì tên sản phẩm. */
async function gitAuthor(repo: Repo): Promise<{ name: string; email: string }> {
  const name = await gitText(repo.root, ['config', 'user.name']);
  const email = await gitText(repo.root, ['config', 'user.email']);
  return {
    name: name.ok && name.value.trim() !== '' ? name.value.trim() : 'SDLC Studio',
    email: email.ok && email.value.trim() !== '' ? email.value.trim() : 'sdlc@localhost',
  };
}

/** Chạy bước thu thập của cổng `gate` (commit `gate.collect`); trả mã thoát. */
export async function runCollectCommand(
  gateArg: string,
  repoPath: string,
  io: CliIo,
): Promise<number> {
  const gate = parseGateNumber(gateArg, io);
  if (gate === undefined) return EXIT_FAILED;
  const repo = await openRepo(repoPath);
  if (!repo.ok) {
    io.err(describeError({ ...repo.error, params: { ...repo.error.params, path: repoPath } }));
    return EXIT_FAILED;
  }
  const project = await projectOf(repo.value);
  const engine = await gateEngine(project.domainPack ?? DEFAULT_DOMAIN_PACK);
  if (!engine.ok) {
    io.err(describeError(engine.error));
    return EXIT_FAILED;
  }
  const done = await collectForGate(
    repo.value,
    gate,
    engine.value.registry,
    engine.value.collectors ?? {},
    await gitAuthor(repo.value),
    { clock: systemClock },
  );
  if (!done.ok) {
    io.err(describeError(done.error));
    return EXIT_FAILED;
  }
  io.out(
    done.value.kinds.length === 0
      ? `Cổng ${gate} không có CHK cần thu thập dữ liệu ngoài.\n`
      : `Đã thu thập ${done.value.kinds.join(', ')} cho cổng ${gate} tại commit ${done.value.commit.slice(0, 12)}.\n`,
  );
  return EXIT_OK;
}

/** Thêm lệnh `gate` và `collect` vào chương trình. */
export function registerGate(program: Command, io: CliIo, exit: (code: number) => void): void {
  program
    .command('gate')
    .description('Chạy CHK loại Chặn và Thống kê của một cổng trên đầu nhánh, không chạy review')
    .argument('<n>', 'Số cổng, từ 1 đến 8')
    .argument('[repo]', 'Đường dẫn repo của dự án', '.')
    .option('--format <dạng>', 'Dạng đầu ra: table hoặc json', 'table')
    .action(async (n: string, repo: string, options: GateCommandOptions) => {
      exit(await runGateCommand(n, repo, options, io));
    });
  program
    .command('collect')
    .description('Thu thập dữ liệu ngoài cho các CHK của một cổng và commit kết quả')
    .argument('<n>', 'Số cổng, từ 1 đến 8')
    .argument('[repo]', 'Đường dẫn repo của dự án', '.')
    .action(async (n: string, repo: string) => {
      exit(await runCollectCommand(n, repo, io));
    });
}
