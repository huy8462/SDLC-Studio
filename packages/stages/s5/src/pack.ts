/**
 * Gói giai đoạn 5 đăng ký với lõi (mục 8 của DDD-05, `StagePack` ở mục 5 của DDD tổng quan; TSK-130):
 * không có loại tài liệu; tầng TSK cho CHK-COR-04; 14 CHK-S5 và hai hàm thu thập:
 *
 * - `task-checks`: gắn một cây làm việc tạm (tách rời, không nhánh) ở commit nội dung của cổng 5, chạy
 *   lại 8 loại kiểm tra theo `tools.yaml` (cùng bộ chạy với kiểm tra của TSK), rồi gỡ cây. Cây tạm dùng
 *   chung `node_modules` của cây chính khi tệp khóa giống nhau (`shareDeps`), nếu không thì `npm ci`.
 * - `s5-state`: commit kể từ lần ký cổng 5 gần nhất (không có thì từ commit `project.create`), dữ liệu
 *   giai đoạn 5 ở đầu nhánh (hồ sơ `.sdlc` không đổi commit nội dung), review của TSK, mã BR trong tệp
 *   test ở commit nội dung, thay đổi bỏ qua hay xóa test, tệp đổi trong commit gộp của TSK đã nhận.
 *
 * Lõi không nạp gói giai đoạn (ADR-011): máy chủ và dòng lệnh lấy gói này rồi truyền vào bộ máy cổng.
 */
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { DocType } from '@sdlc-studio/core/docstore';
import type { CheckDefinition, Collector } from '@sdlc-studio/core/gate';
import { git, gitText, listFiles, shareDeps, unshareDeps, type Repo } from '@sdlc-studio/core/git';
import { ok, type Result } from '@sdlc-studio/core/kernel';

import { runChecksIn, type CheckRunOptions } from './checks-run.js';
import {
  exemptCommit,
  S5_CHECKS,
  S5_STATE_KIND,
  TASK_CHECKS_KIND,
  taskOfMessage,
  type CommitInfo,
  type S5StateCollected,
  type TaskChecksCollected,
  type TestChange,
} from './checks.js';
import { mergeFilesOf, PROTECTED_PATH, testTextsAt } from './code-trace.js';
import { isTestFile, refsOf } from './commit-rules.js';
import { REVIEWS_DIR, storedTaskReview } from './review.js';
import { readS5Data } from './store.js';

/** Phần mà một gói giai đoạn đăng ký với bộ máy cổng (cùng dạng với gói giai đoạn 1, 2, 3, 4, 6). */
export interface StagePack {
  readonly stage: number;
  readonly docTypes: readonly DocType[];
  readonly layers: readonly string[];
  readonly checks: readonly CheckDefinition[];
  readonly collectors: Readonly<Record<string, Collector>>;
}

const LONG_GIT = { timeoutMs: 300_000 };

// ---------------------------------------------------------------- task-checks

/** Hàm thu thập `task-checks`. `options` như của kiểm tra TSK (bộ chạy giả cho test). */
export function taskChecksCollector(options: CheckRunOptions = {}): Collector {
  return async ({ repo, contentCommit }) => {
    const data = await readS5Data(repo, 'HEAD');
    if (!data.ok) return data;
    const dir = realpathSync.native(mkdtempSync(join(tmpdir(), 'sdlc-s5-main-')));
    try {
      const added = await git(repo.root, ['worktree', 'add', '-q', '--detach', dir, contentCommit]);
      if (!added.ok) return added;
      // Dùng chung node_modules của cây chính thay cho `npm ci` (TSK-151): lần nộp cổng 5 nhanh hơn.
      try {
        shareDeps(repo.root, dir);
      } catch {
        unshareDeps(dir);
      }
      const results = await runChecksIn(dir, 'main', contentCommit, data.value.tools, options);
      return ok({
        results: results.map((r) => ({
          checkType: r.checkType,
          tool: r.tool,
          outcome: r.outcome,
          findings: r.findings,
          ...(r.coveragePercent !== undefined ? { coveragePercent: r.coveragePercent } : {}),
        })),
      } satisfies TaskChecksCollected);
    } finally {
      unshareDeps(dir);
      await git(repo.root, ['worktree', 'remove', '--force', '--force', dir]);
      rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      await git(repo.root, ['worktree', 'prune']);
    }
  };
}

// ---------------------------------------------------------------- s5-state

/** Commit mốc của khoảng xét: lần ký cổng 5 gần nhất, không có thì `project.create`. */
export async function sinceCommit(repo: Repo, at: string): Promise<Result<string | undefined>> {
  const sign = await gitText(repo.root, [
    'log',
    '-1',
    '--format=%H',
    '-E',
    '--all-match',
    '--grep=^Sdlc-Action: gate\\.sign$',
    '--grep=^Sdlc-Gate: 5$',
    at,
  ]);
  if (!sign.ok) return sign;
  if (sign.value.trim() !== '') return ok(sign.value.trim());
  const created = await gitText(repo.root, [
    'log',
    '-1',
    '--format=%H',
    '-E',
    '--grep=^Sdlc-Action: project\\.create$',
    at,
  ]);
  if (!created.ok) return created;
  return ok(created.value.trim() === '' ? undefined : created.value.trim());
}

const range = (since: string | undefined, to: string) => (since ? `${since}..${to}` : to);

/** Đọc đầu ra `git log --format=%x1e%H%x1f%B%x1f --name-only`. Hàm thuần. */
export function parseCommitLog(text: string): { sha: string; message: string; files: string[] }[] {
  return text
    .split('\x1e')
    .filter((chunk) => chunk.trim() !== '')
    .map((chunk) => {
      const [sha = '', message = '', files = ''] = chunk.split('\x1f');
      return {
        sha: sha.trim(),
        message: message.trim(),
        files: files.split('\n').filter((f) => f.trim() !== ''),
      };
    });
}

/**
 * Mã ở các dòng `Refs:` sau dòng đầu, ở bất kỳ đoạn nào (khối trailer của lõi có thể đứng sau đoạn có
 * `Refs`); không có dòng thì `undefined`. Hàm thuần.
 */
export function refsAnywhere(message: string): string[] | undefined {
  const lines = message
    .split('\n')
    .slice(1)
    .map((l) => l.trim())
    .filter((l) => /^Refs:/i.test(l));
  if (lines.length === 0) return undefined;
  return lines.flatMap((l) => refsOf(`x\n\n${l}`) ?? []);
}

/** Commit cần xét của CHK-S5-01 từ các commit không phải commit gộp. Hàm thuần. */
export function commitInfos(
  commits: readonly { sha: string; message: string; files: readonly string[] }[],
): CommitInfo[] {
  return commits
    .filter((c) => !exemptCommit(c.files))
    .map((c) => {
      const task = taskOfMessage(c.message);
      const refs = refsAnywhere(c.message);
      return {
        sha: c.sha,
        subject: c.message.split('\n')[0] ?? '',
        ...(task === undefined ? {} : { task }),
        ...(refs === undefined ? {} : { refs }),
      };
    });
}

/** Mẫu bỏ qua, vô hiệu hóa test (BR-S5-06). */
export const DISABLED_TEST = /\.skip\(|\.only\(|\bxit\(|\bxdescribe\(|@Disabled\b|@Ignore\b/;

/** Mẫu đường dẫn tệp test cho `git log` (cùng tập với `isTestFile`). */
const TEST_PATHSPEC = [
  ':(glob)**/__tests__/**',
  ':(glob)**/test/**',
  ':(glob)**/tests/**',
  ':(glob)**/e2e/**',
  ':(glob)**/*.test.*',
  ':(glob)**/*.spec.*',
];

/**
 * Thay đổi xóa hoặc bỏ qua test từ đầu ra `git log --format=%x1e%H -p --unified=0`. Chỉ xét tệp test
 * ngoài `docs/`, `.sdlc/`. Hàm thuần.
 */
export function testChangesOf(text: string): TestChange[] {
  const out: TestChange[] = [];
  for (const chunk of text.split('\x1e')) {
    const lines = chunk.split('\n');
    const commit = lines[0]?.trim() ?? '';
    if (commit === '') continue;
    let file = '';
    let deleted = false;
    const relevant = (f: string) => isTestFile(f) && !PROTECTED_PATH.test(f);
    for (const line of lines.slice(1)) {
      const head = /^diff --git a\/(.*) b\/(.*)$/.exec(line);
      if (head) {
        file = head[1] ?? '';
        deleted = false;
        continue;
      }
      if (line.startsWith('deleted file mode')) {
        deleted = true;
        if (relevant(file)) out.push({ commit, file, change: 'deleted' });
        continue;
      }
      if (line.startsWith('+++ b/')) {
        file = line.slice(6);
        continue;
      }
      if (deleted || line.startsWith('+++') || !line.startsWith('+')) continue;
      if (relevant(file) && DISABLED_TEST.test(line))
        out.push({ commit, file, change: 'disabled', text: line.slice(1).trim().slice(0, 200) });
    }
  }
  return out;
}

const BR_CODE = /(?<![A-Za-z0-9-])BR-(?:[A-Z0-9]+-)*\d+(?![0-9])/g;

/** Mã BR có trong tệp test, kèm tệp, sắp theo mã. Hàm thuần. */
export function brTestsOf(tests: ReadonlyMap<string, string>): Record<string, string[]> {
  const by = new Map<string, Set<string>>();
  for (const [path, text] of tests)
    for (const br of text.match(BR_CODE) ?? []) {
      const set = by.get(br) ?? new Set<string>();
      set.add(path);
      by.set(br, set);
    }
  return Object.fromEntries(
    [...by].sort(([a], [b]) => (a < b ? -1 : 1)).map(([br, files]) => [br, [...files].sort()]),
  );
}

/** Hàm thu thập `s5-state`. */
export const s5StateCollector: Collector = async ({ repo, contentCommit }) => {
  const since = await sinceCommit(repo, 'HEAD');
  if (!since.ok) return since;
  const span = range(since.value, contentCommit);
  const log = await gitText(
    repo.root,
    ['log', '--no-merges', '--no-renames', '--format=%x1e%H%x1f%B%x1f', '--name-only', span],
    LONG_GIT,
  );
  if (!log.ok) return log;
  const commits = parseCommitLog(log.value);
  const patches = await gitText(
    repo.root,
    [
      'log',
      '--no-merges',
      '--no-renames',
      '--no-color',
      '--format=%x1e%H',
      '-p',
      '--unified=0',
      span,
      '--',
      ...TEST_PATHSPEC,
    ],
    LONG_GIT,
  );
  if (!patches.ok) return patches;
  const data = await readS5Data(repo, 'HEAD');
  if (!data.ok) return data;
  const tasks = [...data.value.tasks.values()];
  const listed = await listFiles(repo, 'HEAD', [REVIEWS_DIR]);
  if (!listed.ok) return listed;
  const reviews: S5StateCollected['reviews'][number][] = [];
  for (const f of listed.value) {
    const code = /\/(TSK-\d{3,})\.yaml$/.exec(f.path)?.[1];
    if (code === undefined) continue;
    const r = await storedTaskReview(repo, 'HEAD', code);
    if (r.ok && r.value)
      reviews.push({ task: r.value.task, commit: r.value.commit, flags: r.value.flags });
  }
  const tests = await testTextsAt(repo, contentCommit);
  if (!tests.ok) return tests;
  const merges = await mergeFilesOf(repo, tasks);
  return ok({
    ...(since.value === undefined ? {} : { since: since.value }),
    commitCount: commits.length,
    commits: commitInfos(commits),
    plans: [...data.value.plans.values()],
    pendingRevisions: [...data.value.revisions.keys()],
    tasks,
    reviews,
    testFiles: tests.value.size,
    brTests: brTestsOf(tests.value),
    testChanges: testChangesOf(patches.value),
    mergeFiles: Object.fromEntries(merges),
  } satisfies S5StateCollected);
};

/** Gói giai đoạn 5. `checks`: tùy chọn của bước chạy 8 loại kiểm tra (bộ chạy giả cho test). */
export function s5Pack(options: { readonly checks?: CheckRunOptions } = {}): StagePack {
  return {
    stage: 5,
    docTypes: [],
    layers: ['TSK'],
    checks: S5_CHECKS,
    collectors: {
      [TASK_CHECKS_KIND]: taskChecksCollector(options.checks),
      [S5_STATE_KIND]: s5StateCollector,
    },
  };
}
