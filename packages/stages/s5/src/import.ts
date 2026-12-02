/**
 * Nạp kế hoạch đã làm ngoài sản phẩm (`sdlc plan import`; TSK-123): TSK của các đợt đã gộp vào nhánh
 * chính chuyển `accepted` kèm `mergeCommit`, sinh lại bản đọc `plans/<đợt>.md` của mọi kế hoạch, trong
 * một commit. Mã TSK, phần tổng quan và trạng thái kế hoạch không đổi. Commit gộp của một đợt cho theo
 * mã commit hoặc theo số PR (`#6`): lõi tìm trong lịch sử của đầu nhánh commit có tiêu đề
 * "Merge pull request #6 ..." hoặc kết thúc bằng "(#6)" (gộp kiểu squash).
 */
import { buildGateSnapshot } from '@sdlc-studio/core/gate';
import { commit, gitText, headCommit, type CommitFile, type Repo } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';

import { designModel, planCoverage, type DesignModel } from './coverage.js';
import type { Task, WorkPlan } from './model.js';
import { numberOf, without } from './plan-edit.js';
import { renderPlan } from './render.js';
import { formatTask, planPath, readS5Data, taskPath } from './store.js';

// ---------------------------------------------------------------------------------------------
// Hàm thuần

/**
 * TSK còn sống của đợt chuyển `accepted` với `mergeCommit`; TSK đã đúng thì không trả. TSK đã nhận
 * trên sản phẩm (có commit gộp riêng) giữ commit gộp và nhánh, chỉ gỡ dấu cần rà lại (L12 của test
 * Windows Pha 3).
 */
export function acceptBatch(tasks: readonly Task[], batch: string, mergeCommit: string): Task[] {
  const own = (t: Task) => t.status === 'accepted' && t.mergeCommit !== undefined;
  return tasks
    .filter((t) => t.batch === batch && t.status !== 'not_applicable')
    .filter((t) =>
      own(t) ? t.needsReview === true : t.mergeCommit !== mergeCommit || t.needsReview,
    )
    .map((t) =>
      own(t)
        ? { ...without(t, ['reviewCauses']), needsReview: false }
        : {
            ...without(t, ['reviewCauses', 'branch']),
            status: 'accepted' as const,
            needsReview: false,
            mergeCommit,
          },
    )
    .sort((a, b) => numberOf(a.code) - numberOf(b.code));
}

/** Commit trong `log` (dòng `<mã>\t<tiêu đề>`, mới trước) gộp PR số `pr`. */
export function mergeCommitOfPr(log: string, pr: number): string | undefined {
  const merge = new RegExp(`^Merge pull request #${pr}(?![0-9])`);
  const squash = new RegExp(`\\(#${pr}\\)$`);
  for (const line of log.split('\n')) {
    const tab = line.indexOf('\t');
    if (tab < 0) continue;
    const subject = line.slice(tab + 1).trim();
    if (merge.test(subject) || squash.test(subject)) return line.slice(0, tab);
  }
  return undefined;
}

// ---------------------------------------------------------------------------------------------
// Đọc và ghi

/** `#6` thành commit gộp của PR số 6 trong lịch sử của `ref`; mã commit thì kiểm là có thật. */
export async function resolveMerge(repo: Repo, ref: string, spec: string): Promise<Result<string>> {
  const pr = /^#([0-9]+)$/.exec(spec.trim());
  if (pr) {
    const log = await gitText(repo.root, ['log', '--format=%H%x09%s', ref]);
    if (!log.ok) return log;
    const found = mergeCommitOfPr(log.value, Number(pr[1]));
    return found ? ok(found) : err('SYS-03', { pr: spec, reason: 'không thấy commit gộp' });
  }
  const sha = await gitText(repo.root, ['rev-parse', '--verify', '--quiet', `${spec}^{commit}`]);
  return sha.ok && /^[0-9a-f]{40,64}$/.test(sha.value.trim())
    ? ok(sha.value.trim())
    : err('SYS-03', { commit: spec });
}

export interface ImportedPlan {
  readonly batch: string;
  readonly status: WorkPlan['status'];
  readonly tasks: number;
  readonly accepted: number;
  readonly mergeCommit?: string;
  readonly coveragePercent: number;
}

export interface ImportResult {
  readonly plans: readonly ImportedPlan[];
  /** Commit đã tạo; `undefined` khi không có gì đổi. */
  readonly commit?: string;
}

export interface ImportOptions {
  /** Đợt và commit gộp (mã commit hoặc `#<số PR>`). */
  readonly accept: Readonly<Record<string, string>>;
  readonly author: { readonly name: string; readonly email: string };
  /** Chỉ tính, không ghi. */
  readonly dryRun?: boolean;
}

/**
 * Nạp kế hoạch ở đầu nhánh. Đợt trong `accept` phải có kế hoạch `approved` (không thì SYS-02). Bản đọc
 * của mọi kế hoạch được sinh lại theo dữ liệu sau khi nạp.
 */
export async function importPlans(
  repo: Repo,
  options: ImportOptions,
): Promise<Result<ImportResult>> {
  const head = await headCommit(repo);
  if (!head.ok) return head;
  const data = await readS5Data(repo, head.value);
  if (!data.ok) return data;
  const merges = new Map<string, string>();
  for (const [batch, spec] of Object.entries(options.accept)) {
    const plan = data.value.plans.get(batch);
    if (plan === undefined) return err('SYS-03', { planId: batch });
    if (plan.status !== 'approved')
      return err('SYS-02', { planId: batch, reason: 'kế hoạch chưa duyệt' });
    const sha = await resolveMerge(repo, head.value, spec);
    if (!sha.ok) return sha;
    merges.set(batch, sha.value);
  }
  const before = [...data.value.tasks.values()];
  const changed = new Map<string, Task>();
  for (const [batch, sha] of merges)
    for (const t of acceptBatch(before, batch, sha)) changed.set(t.code, t);
  const all = before.map((t) => changed.get(t.code) ?? t);

  const snap = await buildGateSnapshot(repo, head.value, 5);
  if (!snap.ok) return snap;
  const model: DesignModel = designModel(
    snap.value.index,
    snap.value.data.get('docs/DDD/_data/entities.yaml'),
    snap.value.data.get('docs/DDD/_data/endpoints.yaml'),
  );
  const plans = [...data.value.plans.values()];
  const summary = plans.map((p): ImportedPlan => {
    const own = all.filter((t) => t.batch === p.batch && t.status !== 'not_applicable');
    const sha = merges.get(p.batch);
    return {
      batch: p.batch,
      status: p.status,
      tasks: own.length,
      accepted: own.filter((t) => t.status === 'accepted').length,
      ...(sha ? { mergeCommit: sha } : {}),
      coveragePercent: planCoverage(p, all, model).coveragePercent,
    };
  });
  if (options.dryRun) return ok({ plans: summary });
  const files: CommitFile[] = [
    ...[...changed.values()].map((t) => ({ path: taskPath(t.code), content: formatTask(t) })),
    ...plans
      .filter((p) => p.status !== 'draft')
      .map((p) => ({
        path: planPath(p.batch).replace(/\.yaml$/, '.md'),
        content: renderPlan(p, all, model),
      })),
  ];
  const done = await commit(repo, {
    files,
    message: `Nạp kế hoạch: ${[...merges.keys()].join(', ') || 'sinh lại bản đọc'}`,
    trailers: { 'Sdlc-Action': 's5.plan.import' },
    author: options.author,
  });
  if (!done.ok) return done;
  return ok({ plans: summary, ...(done.value.created ? { commit: done.value.commit } : {}) });
}
