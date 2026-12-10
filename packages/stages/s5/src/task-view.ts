/**
 * Chi tiết một TSK cho SCR-54 (`getTask`; mục 6 của DDD-05; TSK-131, TSK-132): TSK, gói ngữ cảnh (đã
 * ghi hoặc lập mới, chưa ghi), kết quả gần nhất của từng loại kiểm tra, kết quả review gần nhất nếu có,
 * và thay đổi mã theo tệp: TSK Đã nhận theo commit gộp (so với cha thứ nhất), TSK có nhánh theo khác
 * biệt của nhánh so với nhánh chính; mỗi tệp đánh dấu có nằm trong tệp dự kiến của các bước không.
 */
import { gitText, headCommit, type Repo } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import { authorize, type Actor, type OpenedProject } from '@sdlc-studio/core/project';

import { branchHead, latestChecks } from './checks-run.js';
import { outOfPlanFiles } from './checks.js';
import { getContextPack, type ContextPack, type SnapshotOptions } from './context.js';
import type { Task, TaskCheckResult } from './model.js';
import { storedTaskReview, type TaskReview } from './review.js';
import { draftOnlyTask } from './revision.js';
import { readS5Data } from './store.js';

/** Một tệp đổi của TSK. `added`, `removed` vắng với tệp nhị phân. */
export interface TaskChange {
  readonly path: string;
  readonly added?: number;
  readonly removed?: number;
  /** Nằm trong tệp dự kiến của các bước (TSK không khai báo tệp nào thì luôn đúng). */
  readonly planned: boolean;
}

export interface TaskView {
  readonly task: Task;
  readonly context: ContextPack;
  readonly checks: readonly TaskCheckResult[];
  readonly review?: TaskReview;
  readonly changes: readonly TaskChange[];
  /** Số bản sửa đổi chưa duyệt khi TSK mới chỉ có trong bản sửa đổi đó (DEF-P4-010). */
  readonly pendingRevision?: number;
}

/** Đọc `git diff --numstat`. Hàm thuần. */
export function parseNumstat(text: string, task: Task): TaskChange[] {
  return text
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => {
      const [a = '-', r = '-', ...rest] = l.split('\t');
      const path = rest.join('\t');
      return {
        path,
        ...(a === '-' ? {} : { added: Number(a) }),
        ...(r === '-' ? {} : { removed: Number(r) }),
        planned: outOfPlanFiles(task, [path]).length === 0,
      };
    });
}

/** Thay đổi mã của TSK; chưa có nhánh hay commit gộp thì rỗng. */
export async function taskChanges(repo: Repo, head: string, task: Task): Promise<TaskChange[]> {
  let range: string[] | undefined;
  if (task.mergeCommit !== undefined) range = [`${task.mergeCommit}^1`, task.mergeCommit];
  else if (task.branch !== undefined) {
    const tip = await branchHead(repo, task.branch);
    if (tip.ok) range = [`${head}...${tip.value}`];
  }
  if (range === undefined) return [];
  const diff = await gitText(repo.root, ['diff', '--numstat', '--no-renames', ...range]);
  return diff.ok ? parseNumstat(diff.value, task) : [];
}

/** `getTask`. Cần quyền đọc. */
export async function getTask(
  opened: OpenedProject,
  actor: Actor,
  code: string,
  options?: SnapshotOptions,
): Promise<Result<TaskView>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const data = await readS5Data(opened.repo, head.value);
  if (!data.ok) return data;
  // DEF-P4-010: TSK mới trong bản sửa đổi chưa duyệt mở được (chưa có gói ngữ cảnh, kiểm tra, thay đổi).
  const drafted = draftOnlyTask(data.value, code);
  if (drafted !== undefined)
    return ok({
      task: drafted.task,
      context: { task: code, items: [] },
      checks: [],
      changes: [],
      pendingRevision: drafted.draft.number,
    });
  const context = await getContextPack(opened, actor, code, options);
  if (!context.ok) return context;
  const task = data.value.tasks.get(code);
  if (task === undefined) return err('SYS-03', { tsk: code });
  const review = await storedTaskReview(opened.repo, head.value, code);
  if (!review.ok) return review;
  return ok({
    task,
    context: context.value.pack,
    checks: latestChecks(data.value, code),
    ...(review.value ? { review: review.value } : {}),
    changes: await taskChanges(opened.repo, head.value, task),
  });
}
