/**
 * Nhận và trả lại TSK (FR-S5-05, FR-S5-06, FR-S5-15; mục 5.5 của DDD-05; TSK-129 bước 2).
 *
 * - `acceptTask`: người ký giữ vai trò ký Lập trình viên hoặc Trưởng nhóm kỹ thuật của cổng 5; TSK ở
 *   `awaiting_accept`; kết quả kiểm tra gần nhất của mọi loại Chặn là `pass` trên đúng commit đầu nhánh
 *   TSK (ERR-S5-06). Gộp bằng `mergeTask` với thông điệp `<TSK>: merge` và dòng `Refs` gom từ các commit
 *   của nhánh; xung đột thì nhánh chính không đổi, TSK giữ Chờ nhận và ERR-S5-04 kèm tệp. Thành công: một
 *   commit ghi `mergeCommit` và chuyển `accepted`, rồi gỡ cây làm việc phụ và xóa nhánh.
 * - `returnTask`: cùng quyền; lý do 10 đến 2.000 ký tự (ERR-S5-03); tăng `returnCount`, ghi
 *   `lastReturnReason`. Ở `awaiting_accept` thì về `in_progress`; ở `in_progress` (TSK-150) thì dừng
 *   tác tử đang làm trên TSK trước (`stopAgents`) rồi về `ready`, giữ nhánh để lần giao sau làm tiếp.
 *   Lần giao kế đưa lý do vào tệp giao việc.
 */
import { ownBranchDir } from '@sdlc-studio/core/agent';
import { headCommit, mergeTask, taskBranch, worktreeRemove } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import { authorize, type Actor, type OpenedProject } from '@sdlc-studio/core/project';

import { branchHead, failingChecks } from './checks-run.js';
import { branchCommits, branchFailures, checkBranch, refsOf } from './commit-rules.js';
import type { Task } from './model.js';
import { developerSignRoles, writeS5, type Ctx } from './plan-io.js';
import { formatTask, readS5Data, taskPath } from './store.js';

export const RETURN_REASON = { min: 10, max: 2000 } as const;

export interface AcceptOptions {
  /** Lần chạy tác tử đang làm trên TSK (`code`, `task-review`); có thì ERR-AIC-06. */
  readonly busy?: (task: string) => string | undefined;
}

export interface ReturnOptions {
  /** Dừng và chờ kết thúc các lần chạy tác tử đang làm trên TSK (trả lại ở Đang làm). */
  readonly stopAgents?: (task: string) => Promise<void>;
}

/** Trạng thái sau khi trả lại, theo trạng thái hiện tại; `undefined` là không trả lại được. */
const RETURN_TO: Partial<Record<Task['status'], Task['status']>> = {
  awaiting_accept: 'in_progress',
  in_progress: 'ready',
};

const allowedFor = (actor: Actor, opened: OpenedProject) =>
  authorize(actor, 'gate.approve', { signRoles: developerSignRoles(opened.project.value) });

/** Mã trong dòng `Refs` của mọi commit, theo thứ tự gặp, không trùng. Hàm thuần. */
export function gatherRefs(messages: readonly string[]): string[] {
  return [...new Set(messages.flatMap((m) => refsOf(m) ?? []))];
}

async function current(opened: OpenedProject, code: string) {
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const data = await readS5Data(opened.repo, head.value);
  if (!data.ok) return data;
  const task = data.value.tasks.get(code);
  if (task === undefined) return err('SYS-03', { tsk: code });
  return ok({ head: head.value, data: data.value, task });
}

/** `acceptTask`. Xem đầu tệp. */
export async function acceptTask(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  code: string,
  options: AcceptOptions = {},
): Promise<Result<Task>> {
  const allowed = allowedFor(actor, opened);
  if (!allowed.ok) return allowed;
  const now = await current(opened, code);
  if (!now.ok) return now;
  const { task, data, head } = now.value;
  if (task.status !== 'awaiting_accept')
    return err('ERR-DOC-01', { code, from: task.status, to: 'accepted' });
  const holder = options.busy?.(code);
  if (holder !== undefined) return err('ERR-AIC-06', { target: code, runId: holder });
  const branch = task.branch ?? taskBranch(code);
  const tip = await branchHead(opened.repo, branch);
  if (!tip.ok) return tip;
  // DEF-P4-047: cùng các kiểm tra Chặn của tệp cấu hình, xét "quy ước commit" và "test ghi mã DEF".
  const rules = await checkBranch(opened.repo, head, task, branch);
  if (!rules.ok) return rules;
  const failing = [...failingChecks(data, code, tip.value), ...branchFailures(rules.value)];
  if (failing.length > 0) return err('ERR-S5-06', { tsk: code, checkTypes: failing.join(', ') });
  const commits = await branchCommits(opened.repo, head, branch);
  if (!commits.ok) return commits;
  const refs = gatherRefs(commits.value.map((c) => c.message));
  const author = { name: actor.displayName, email: actor.email };
  const merged = await mergeTask(
    opened.repo,
    {
      branch,
      message: `${code}: merge`,
      trailers: {
        'Sdlc-Action': 's5.task.merge',
        'Sdlc-Task': code,
        ...(refs.length > 0 ? { Refs: refs.join(', ') } : {}),
      },
      author,
    },
    ctx.commitOptions?.lock ? { lock: ctx.commitOptions.lock } : {},
  );
  if (!merged.ok) return merged;
  if (!merged.value.merged)
    return err('ERR-S5-04', { tsk: code, files: merged.value.conflicts.join(', ') });
  const next: Task = { ...task, status: 'accepted', mergeCommit: merged.value.commit };
  const done = await writeS5(ctx, opened, actor, {
    files: [{ path: taskPath(code), content: formatTask(next) }],
    message: `Nhận ${code}: gộp nhánh ${branch} vào nhánh chính`,
    action: 's5.task.accept',
    trailers: { 'Sdlc-Task': code },
  });
  if (!done.ok) return done;
  // Gỡ cây làm việc phụ và xóa nhánh; lỗi ở đây không đổi kết quả nhận.
  await worktreeRemove(opened.repo, {
    dir: ownBranchDir(ctx, opened.project.value.code, branch),
    branch,
  });
  return ok(next);
}

/** `returnTask`. Xem đầu tệp. */
export async function returnTask(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  code: string,
  reason: unknown,
  options: ReturnOptions = {},
): Promise<Result<Task>> {
  const allowed = allowedFor(actor, opened);
  if (!allowed.ok) return allowed;
  const text = typeof reason === 'string' ? reason.trim() : '';
  const n = [...text].length;
  if (n < RETURN_REASON.min || n > RETURN_REASON.max)
    return err('ERR-S5-03', { tsk: code, min: RETURN_REASON.min, max: RETURN_REASON.max });
  const now = await current(opened, code);
  if (!now.ok) return now;
  const to = RETURN_TO[now.value.task.status];
  if (to === undefined)
    return err('ERR-DOC-01', { code, from: now.value.task.status, to: 'in_progress' });
  let task = now.value.task;
  if (to === 'ready' && options.stopAgents) {
    await options.stopAgents(code);
    // Tác tử có thể đã ghi TSK trước khi dừng: đọc lại và xét lại.
    const again = await current(opened, code);
    if (!again.ok) return again;
    task = again.value.task;
    if (RETURN_TO[task.status] === undefined)
      return err('ERR-DOC-01', { code, from: task.status, to: 'in_progress' });
  }
  const next: Task = {
    ...task,
    status: RETURN_TO[task.status] ?? to,
    returnCount: task.returnCount + 1,
    lastReturnReason: text,
  };
  const done = await writeS5(ctx, opened, actor, {
    files: [{ path: taskPath(code), content: formatTask(next) }],
    message: `Trả lại ${code} (lần ${next.returnCount})`,
    action: 's5.task.return',
    trailers: { 'Sdlc-Task': code },
  });
  return done.ok ? ok(next) : done;
}
