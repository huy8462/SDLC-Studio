/**
 * Chi tiết một TSK cho SCR-54 (`getTask`; mục 6 của DDD-05; TSK-131): TSK, gói ngữ cảnh (đã ghi hoặc
 * lập mới, chưa ghi), kết quả gần nhất của từng loại kiểm tra và kết quả review gần nhất nếu có.
 */
import { headCommit } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import type { Actor, OpenedProject } from '@sdlc-studio/core/project';

import { latestChecks } from './checks-run.js';
import { getContextPack, type ContextPack } from './context.js';
import type { Task, TaskCheckResult } from './model.js';
import { storedTaskReview, type TaskReview } from './review.js';
import { readS5Data } from './store.js';

export interface TaskView {
  readonly task: Task;
  readonly context: ContextPack;
  readonly checks: readonly TaskCheckResult[];
  readonly review?: TaskReview;
}

/** `getTask`. Cần quyền đọc. */
export async function getTask(
  opened: OpenedProject,
  actor: Actor,
  code: string,
): Promise<Result<TaskView>> {
  const context = await getContextPack(opened, actor, code);
  if (!context.ok) return context;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const data = await readS5Data(opened.repo, head.value);
  if (!data.ok) return data;
  const task = data.value.tasks.get(code);
  if (task === undefined) return err('SYS-03', { tsk: code });
  const review = await storedTaskReview(opened.repo, head.value, code);
  if (!review.ok) return review;
  return ok({
    task,
    context: context.value.pack,
    checks: latestChecks(data.value, code),
    ...(review.value ? { review: review.value } : {}),
  });
}
