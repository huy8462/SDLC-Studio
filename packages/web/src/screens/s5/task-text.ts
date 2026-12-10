/** Phần thuần của SCR-54 và SCR-55 (TSK-132): nút theo trạng thái, kiểm tra chưa đạt, lý do trả lại. */
import type { AgentRun } from '../../api/endpoints.js';
import type { Task, TaskCheckResult } from '../../api/s5.js';

export const CHECK_TYPES = [
  'build',
  'unit_test',
  'lint',
  'api_contract',
  'migration',
  'sast',
  'secrets',
  'dependencies',
] as const;
export type CheckType = (typeof CHECK_TYPES)[number];

/** Lý do trả lại: 10 đến 2.000 ký tự (ERR-S5-03). */
export const RETURN_REASON = { min: 10, max: 2000 } as const;

const len = (s: string) => [...s.trim()].length;

export const reasonOk = (s: string): boolean => {
  const n = len(s);
  return n >= RETURN_REASON.min && n <= RETURN_REASON.max;
};

/** Loại kiểm tra Chặn chưa đạt trên commit của lần kiểm gần nhất (thiếu kết quả cũng là chưa đạt). */
export function failingTypes(checks: readonly TaskCheckResult[]): CheckType[] {
  return CHECK_TYPES.filter((t) => checks.find((c) => c.checkType === t)?.outcome !== 'pass');
}

/** Nút được hiện theo trạng thái TSK và lần chạy đang làm. */
export interface TaskActions {
  readonly assign: boolean;
  readonly stop: boolean;
  readonly runChecks: boolean;
  readonly decide: boolean;
  /** Trả lại ở Đang làm (TSK-150): dừng tác tử đang làm, TSK về Sẵn sàng. */
  readonly giveBack: boolean;
  readonly editContext: boolean;
}

export function taskActions(task: Pick<Task, 'status'>, running: boolean): TaskActions {
  const s = task.status;
  return {
    assign: !running && (s === 'ready' || s === 'in_progress'),
    stop: running,
    runChecks: !running && (s === 'in_progress' || s === 'awaiting_accept'),
    decide: !running && s === 'awaiting_accept',
    giveBack: s === 'in_progress',
    editContext: !running && (s === 'new' || s === 'ready' || s === 'in_progress'),
  };
}

/** Lần chạy của TSK (tác tử code, review của TSK), mới nhất trước. */
export function taskRuns(runs: readonly AgentRun[] | undefined, tsk: string): AgentRun[] {
  return (runs ?? [])
    .filter((r) => r.target === tsk && (r.agentType === 'code' || r.agentType === 'task-review'))
    .sort((a, b) => (a.startedAt < b.startedAt ? 1 : a.startedAt > b.startedAt ? -1 : 0));
}

/** Mã điền sẵn khi mở CR từ TSK: FR đầu tiên, không có thì DEF, không có thì mục thiết kế. */
export function crCode(task: Pick<Task, 'code' | 'frCodes' | 'defCodes' | 'designRefs'>): string {
  return task.frCodes?.[0] ?? task.defCodes?.[0] ?? task.designRefs?.[0] ?? task.code;
}

/**
 * Ngữ cảnh tạo CR từ SCR-54 (DEF-P4-021, TC-S5-053): mọi FR, DEF và mục thiết kế có dạng mã
 * (SCR, API) là mã bị thay đổi; các mục thiết kế (cả operationId, tên thực thể) ghi vào mô tả.
 */
export function crPrefillOfTask(task: Pick<Task, 'code' | 'frCodes' | 'defCodes' | 'designRefs'>): {
  readonly codes: string[];
  readonly designRefs: string[];
} {
  const refs = task.designRefs ?? [];
  const codeLike = refs.filter((r) => /^[A-Z]{2,4}(-[A-Z0-9]+)?-[0-9]+(\.[0-9]+)?$/.test(r));
  const codes = [...(task.frCodes ?? []), ...(task.defCodes ?? []), ...codeLike];
  return { codes: codes.length > 0 ? codes : [crCode(task)], designRefs: refs };
}

/** Đường dẫn SCR-54, SCR-55. */
const enc = encodeURIComponent;
export const taskLink = (projectId: string, tsk: string) =>
  `/p/${enc(projectId)}/stage/5/tasks/${enc(tsk)}`;
export const codeTraceLink = (projectId: string, fr?: string) =>
  `/p/${enc(projectId)}/stage/5/trace${fr ? `?fr=${enc(fr)}` : ''}`;
