/**
 * Quy ước commit trên nhánh của TSK (FR-S5-06, FR-S5-16; mục 5.3 của DDD-05; TSK-127 bước 3).
 *
 * - Dòng đầu `<TSK>: <tóm tắt>`.
 * - Đoạn cuối của thông điệp (khối trailer) có dòng `Refs: <FR hoặc DEF>[, <BR>...]`, với ít nhất một
 *   FR hoặc DEF của TSK. Dòng `Refs` không buộc là dòng cuối cùng: Claude Code và git thêm trailer khác
 *   (`Co-Authored-By`) sau nó, cùng đoạn hoặc ở đoạn riêng.
 * - Commit không chạm `docs/` và `.sdlc/` (BR-S5-05: tài liệu và hồ sơ chỉ đổi qua lõi). Chỉ tệp còn khác
 *   nhánh chính ở đầu nhánh TSK mới bị báo: tác tử sửa được bằng một commit trả tệp về như cũ, không cần
 *   viết lại lịch sử (tác tử không được đổi lịch sử).
 * - TSK có `defCodes`: mỗi DEF có ít nhất một tệp test đổi trên nhánh và chứa mã DEF đó.
 *
 * Phần đọc git lấy các commit có trên nhánh mà không có trên nhánh chính (`<chính>..<nhánh>`), cũ trước.
 */
import { git, gitText, type Repo } from '@sdlc-studio/core/git';
import { ok, type Result } from '@sdlc-studio/core/kernel';

import type { Task } from './model.js';

/** Một commit trên nhánh của TSK. */
export interface BranchCommit {
  readonly sha: string;
  readonly message: string;
  /** Tệp đổi so với commit cha, dấu `/`. */
  readonly files: readonly string[];
}

/** Commit vi phạm quy ước, kèm lý do đọc được. */
export interface CommitProblem {
  readonly sha: string;
  /** `ERR-PRJ-05` khi chạm `docs/` hoặc `.sdlc/`; `SYS-02` khi thông điệp sai quy ước. */
  readonly code: 'ERR-PRJ-05' | 'SYS-02';
  readonly reasons: readonly string[];
  readonly files: readonly string[];
}

export const COMMIT_CONVENTION =
  'Dòng đầu "<TSK>: <tóm tắt>"; đoạn cuối có dòng "Refs: <FR hoặc DEF>[, <BR>...]"';

const CODE = /\b[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*-\d+\b/g;
const PROTECTED = /^(docs|\.sdlc)\//;
const TEST_FILE = /(^|\/)(__tests__|tests?|e2e)\/|\.(test|spec)\.[a-z0-9]+$/i;

export const isTestFile = (path: string): boolean => TEST_FILE.test(path);

/** Mã trong dòng `Refs:` của đoạn cuối thông điệp; không có dòng thì `undefined`. */
export function refsOf(message: string): string[] | undefined {
  const paragraphs = message.trim().split(/\n\s*\n/);
  // Khối trailer: các đoạn cuối chỉ gồm dòng "Khóa: giá trị" (không tính đoạn đầu là dòng tiêu đề).
  // Claude Code tách `Co-Authored-By` thành một đoạn riêng sau `Refs` (test Windows Pha 3), nên xét
  // mọi đoạn trailer liền nhau ở cuối, không chỉ đoạn cuối cùng.
  const trailer: string[] = [];
  for (let i = paragraphs.length - 1; i >= 1; i -= 1) {
    const lines = (paragraphs[i] ?? '').split('\n').map((l) => l.trim());
    if (!lines.every((l) => /^[A-Za-z][A-Za-z0-9-]*:\s?\S/.test(l))) break;
    trailer.unshift(...lines);
  }
  const line = trailer.find((l) => /^Refs:/i.test(l));
  if (line === undefined) return undefined;
  return line.slice(5).match(CODE) ?? [];
}

/**
 * Lỗi quy ước của một commit; đạt thì `undefined`. `net`: tệp còn khác nhánh chính ở đầu nhánh (mặc
 * định mọi tệp của commit). Hàm thuần.
 */
export function commitProblem(
  task: Task,
  c: BranchCommit,
  net?: ReadonlySet<string>,
): CommitProblem | undefined {
  const reasons: string[] = [];
  const subject = c.message.split('\n')[0]?.trim() ?? '';
  const prefix = `${task.code}: `;
  if (!subject.startsWith(prefix) || subject.slice(prefix.length).trim() === '')
    reasons.push(`dòng đầu phải là "${task.code}: <tóm tắt>"`);
  const refs = refsOf(c.message);
  const own = new Set([...(task.frCodes ?? []), ...(task.defCodes ?? [])]);
  if (refs === undefined) reasons.push('thiếu dòng "Refs: <FR hoặc DEF>" ở đoạn cuối');
  else if (!refs.some((r) => own.has(r)))
    reasons.push(`dòng Refs cần ít nhất một mã của TSK: ${[...own].join(', ')}`);
  const touched = c.files.filter((f) => PROTECTED.test(f) && (net?.has(f) ?? true));
  if (touched.length > 0) reasons.push(`chạm tệp do lõi quản lý: ${touched.join(', ')}`);
  if (reasons.length === 0) return undefined;
  return {
    sha: c.sha,
    code: touched.length > 0 ? 'ERR-PRJ-05' : 'SYS-02',
    reasons,
    files: c.files,
  };
}

/**
 * DEF của TSK chưa có tệp test đổi chứa mã (FR-S5-16). `contentOf` đọc tệp ở đầu nhánh; tệp đã xóa
 * trả `undefined`. Hàm thuần.
 */
export function missingDefTests(
  task: Task,
  commits: readonly BranchCommit[],
  contentOf: (path: string) => string | undefined,
): string[] {
  const defs = task.defCodes ?? [];
  if (defs.length === 0) return [];
  const tests = [...new Set(commits.flatMap((c) => c.files))].filter(isTestFile);
  const texts = tests.map(contentOf).filter((t): t is string => t !== undefined);
  // Biên là ký tự không phải chữ, số, gạch ngang: tên test nối bằng "_" (kiem_tra_DEF-901_x) vẫn
  // được nhận; `\b` coi "_" là ký tự từ nên không khớp (DEF-P4-006).
  const esc = (d: string) => d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return defs.filter(
    (d) => !texts.some((t) => new RegExp(`(?<![A-Za-z0-9-])${esc(d)}(?![0-9])`).test(t)),
  );
}

/** Kết quả kiểm quy ước của cả nhánh. */
export interface BranchCheck {
  readonly commits: readonly BranchCommit[];
  readonly problems: readonly CommitProblem[];
  readonly missingDefTests: readonly string[];
}

export const branchOk = (b: BranchCheck): boolean =>
  b.commits.length > 0 && b.problems.length === 0 && b.missingDefTests.length === 0;

/**
 * Kiểm tra loại Chặn của BR-S5-23 không đạt trên nhánh: "quy ước commit" (có commit sai quy ước) và
 * "test ghi mã DEF" (FR-S5-16). TSK vẫn sang Chờ nhận; nhận báo ERR-S5-06 kèm tên các kiểm tra này
 * (DEF-P4-047). Hàm thuần.
 */
export function branchFailures(b: BranchCheck): string[] {
  return [
    ...(b.problems.some((p) => p.code !== 'ERR-PRJ-05') ? ['quy ước commit'] : []),
    ...(b.problems.some((p) => p.code === 'ERR-PRJ-05') ? ['phạm vi ghi'] : []),
    ...(b.missingDefTests.length > 0 ? ['test ghi mã DEF'] : []),
  ];
}

/** Các commit của `branch` chưa có trên `base`, cũ trước. */
export async function branchCommits(
  repo: Repo,
  base: string,
  branch: string,
): Promise<Result<BranchCommit[]>> {
  const list = await gitText(repo.root, ['rev-list', '--reverse', `${base}..refs/heads/${branch}`]);
  if (!list.ok) return list;
  const out: BranchCommit[] = [];
  for (const sha of list.value.split('\n').filter((s) => s !== '')) {
    const message = await gitText(repo.root, ['show', '-s', '--format=%B', sha]);
    if (!message.ok) return message;
    const files = await git(repo.root, [
      'diff-tree',
      '--no-commit-id',
      '--name-only',
      '-r',
      '-z',
      '--root',
      sha,
    ]);
    if (!files.ok) return files;
    out.push({
      sha,
      message: message.value,
      files: files.value
        .toString('utf8')
        .split('\0')
        .filter((f) => f !== ''),
    });
  }
  return ok(out);
}

/** Kiểm quy ước mọi commit của nhánh TSK so với `base` (đầu nhánh chính). */
export async function checkBranch(
  repo: Repo,
  base: string,
  task: Task,
  branch: string,
): Promise<Result<BranchCheck>> {
  const commits = await branchCommits(repo, base, branch);
  if (!commits.ok) return commits;
  const diff = await git(repo.root, [
    'diff',
    '--name-only',
    '-z',
    `${base}...refs/heads/${branch}`,
  ]);
  if (!diff.ok) return diff;
  const net = new Set(
    diff.value
      .toString('utf8')
      .split('\0')
      .filter((f) => f !== ''),
  );
  const problems = commits.value
    .map((c) => commitProblem(task, c, net))
    .filter((p): p is CommitProblem => p !== undefined);
  const contents = new Map<string, string | undefined>();
  for (const f of new Set(commits.value.flatMap((c) => c.files)))
    if (isTestFile(f)) {
      const r = await gitText(repo.root, ['show', `refs/heads/${branch}:${f}`]);
      contents.set(f, r.ok ? r.value : undefined);
    }
  return ok({
    commits: commits.value,
    problems,
    missingDefTests: missingDefTests(task, commits.value, (p) => contents.get(p)),
  });
}
