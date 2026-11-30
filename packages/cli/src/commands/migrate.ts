/**
 * Lệnh `sdlc migrate [repo] [--dry-run]` (mục 5.17 của DDD-00; mục 3.9 của DDD tổng quan):
 * chuyển tệp Markdown trong `docs/` sang định dạng tệp nguồn, tạo đúng một commit. Nội dung chỉ
 * đổi ở địa chỉ của liên kết tới tệp bị đổi tên (CR-007); liên kết trong tệp Markdown ngoài
 * `docs/` cũng được sửa. `--dry-run` chỉ in kế hoạch. Việc chuyển lược đồ `.sdlc` (mục 4.8) thuộc pha sau.
 */
import { planMigration, type MigrationPlan } from '@sdlc-studio/core/docstore';
import {
  commit,
  gitText,
  headCommit,
  listFiles,
  openRepo,
  readBlobs,
  type Repo,
} from '@sdlc-studio/core/git';
import type { Command } from 'commander';

import { renderTable, type CliIo } from '../output.js';
import { describeError, EXIT_FAILED, EXIT_OK } from './check.js';

export interface MigrateOptions {
  readonly dryRun?: boolean;
}

async function author(repo: Repo): Promise<{ name: string; email: string }> {
  const name = await gitText(repo.root, ['config', 'user.name']);
  const email = await gitText(repo.root, ['config', 'user.email']);
  return {
    name: name.ok && name.value !== '' ? name.value : 'SDLC Studio',
    email: email.ok && email.value !== '' ? email.value : 'sdlc-studio@localhost',
  };
}

/** Kế hoạch chuyển đổi ở dạng văn bản cho người đọc. */
export function renderPlan(plan: MigrationPlan): string {
  const migrated = plan.outcomes.filter((o) => o.kind === 'migrated');
  const changed = migrated.filter((o) => o.changed);
  const skipped = plan.outcomes.filter((o) => o.kind === 'skipped');
  const uncertain = migrated.flatMap((o) =>
    o.uncertain.map((u) => [o.path, String(u.line), u.reason]),
  );
  let out = `Tệp cần chuyển: ${changed.length}; đã đúng định dạng: ${migrated.length - changed.length}; bỏ qua: ${skipped.length}\n`;
  if (changed.length > 0) {
    out +=
      '\n' +
      renderTable(
        ['TỆP', 'TÊN MỚI', 'PHẦN ĐẦU YAML', 'BẢNG KHAI BÁO MÃ', 'SỐ MÃ', 'BẢNG THAY ĐỔI'],
        changed.map((o) => [
          o.path,
          o.newPath === o.path ? '(giữ)' : (o.newPath.split('/').pop() ?? ''),
          o.frontMatterAdded ? 'thêm' : '(có sẵn)',
          String(o.tables.length),
          String(o.tables.reduce((n, t) => n + t.rows, 0)),
          o.changelogAdded ? 'thêm' : '',
        ]),
      );
  }
  if (skipped.length > 0) {
    out +=
      '\nTệp bỏ qua\n' +
      renderTable(
        ['TỆP', 'LÝ DO'],
        skipped.map((o) => [o.path, o.reason]),
      );
  }
  if (plan.links.length > 0) {
    const total = plan.links.reduce((n, l) => n + l.count, 0);
    out +=
      `\nLiên kết tới tệp bị đổi tên được sửa sang tên mới: ${total}\n` +
      renderTable(
        ['TỆP', 'SỐ LIÊN KẾT'],
        plan.links.map((l) => [l.path, String(l.count)]),
      );
  }
  if (uncertain.length > 0) {
    out +=
      '\nBảng có cột "Mã" mà lệnh không chắc, cần người quyết định\n' +
      renderTable(['TỆP', 'DÒNG', 'LÝ DO'], uncertain);
  }
  return out;
}

/** Chạy chuyển đổi; trả mã thoát 0 khi xong, 2 khi không chạy được. */
export async function runMigrate(
  repoPath: string,
  options: MigrateOptions,
  io: CliIo,
): Promise<number> {
  const repo = await openRepo(repoPath);
  if (!repo.ok) {
    io.err(describeError({ ...repo.error, params: { ...repo.error.params, path: repoPath } }));
    return EXIT_FAILED;
  }
  const head = await headCommit(repo.value);
  if (!head.ok) {
    io.err(describeError(head.error));
    return EXIT_FAILED;
  }
  // Mọi tệp Markdown của repo: tệp ngoài docs/ chỉ được sửa liên kết tới tệp bị đổi tên.
  const listed = await listFiles(repo.value, head.value, []);
  if (!listed.ok) {
    io.err(describeError(listed.error));
    return EXIT_FAILED;
  }
  const entries = listed.value.filter((e) => e.path.endsWith('.md'));
  const blobs = await readBlobs(
    repo.value,
    entries.map((e) => e.blobHash),
  );
  if (!blobs.ok) {
    io.err(describeError(blobs.error));
    return EXIT_FAILED;
  }
  const plan = planMigration(
    entries.map((e, i) => ({
      path: e.path,
      content: Buffer.from(blobs.value[i] ?? new Uint8Array()).toString('utf8'),
    })),
  );
  io.out(renderPlan(plan));
  if (options.dryRun) {
    io.out('\nChế độ --dry-run: chưa ghi gì vào repo.\n');
    return EXIT_OK;
  }
  if (plan.writes.length === 0) {
    io.out('\nKhông có gì để chuyển.\n');
    return EXIT_OK;
  }
  const done = await commit(repo.value, {
    files: plan.writes.map((w) => ({ path: w.path, content: w.content })),
    deletes: plan.deletes,
    message: 'Chuyển tài liệu sang định dạng tệp nguồn (sdlc migrate)',
    trailers: { 'Sdlc-Action': 'migrate.format' },
    author: await author(repo.value),
  });
  if (!done.ok) {
    io.err(describeError(done.error));
    return EXIT_FAILED;
  }
  io.out(`\nĐã ghi ${plan.writes.length} tệp trong commit ${done.value.commit.slice(0, 12)}.\n`);
  return EXIT_OK;
}

export function registerMigrate(program: Command, io: CliIo, exit: (code: number) => void): void {
  program
    .command('migrate')
    .description(
      'Chuyển tệp Markdown trong docs/ sang định dạng tệp nguồn, sửa liên kết sang tên tệp mới',
    )
    .argument('[repo]', 'Đường dẫn repo của dự án', '.')
    .option('--dry-run', 'Chỉ in kế hoạch, không ghi vào repo')
    .action(async (repo: string, options: MigrateOptions) => {
      exit(await runMigrate(repo, options, io));
    });
}
