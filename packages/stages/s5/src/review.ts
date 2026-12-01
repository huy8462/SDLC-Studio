/**
 * Tác tử review của TSK (mục 2.2, 5.3 bước 4 của DDD-05; TSK-129 bước 1; CHK-S5-10, CHK-S5-11).
 *
 * Phiên riêng trên cây phụ bắt đầu từ commit đầu nhánh TSK, không có lịch sử của phiên làm TSK. Đầu vào
 * là mô tả TSK (`tsk.md`) và khác biệt của nhánh so với nhánh chính (`khac-biet.diff`), ghi trong thư
 * mục tạm ngoài repo. Tệp duy nhất được ghi là `review.json` (không chép sang nhánh chính); `finish`
 * kiểm lược đồ rồi ghi `reviews/<TSK>.yaml` (`TaskReview`, ghi đè lần trước) trong một commit
 * `s5.task.review`. Điểm gắn cờ không chặn việc nhận; chúng hiện trên SCR-54 và gom theo đợt cho
 * CHK-S5-11.
 *
 * Loại tác tử là `task-review` (khác `review` của cổng, dùng chung mọi giai đoạn, kể cả cổng 5).
 */
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  startRun,
  type AgentDefinition,
  type AgentDeps,
  type DefinitionContext,
  type RunProject,
  type StartedRun,
} from '@sdlc-studio/core/agent';
import { commit, gitText, headCommit, type Repo } from '@sdlc-studio/core/git';
import {
  compileSchema,
  err,
  ok,
  parseYamlValue,
  stringifyYaml,
  type Result,
} from '@sdlc-studio/core/kernel';
import type { Actor } from '@sdlc-studio/core/project';

import { branchHead } from './checks-run.js';
import type { Task } from './model.js';
import { readS5Data, S5_DIR } from './store.js';

export const TASK_REVIEW_AGENT = 'task-review';
export const TASK_REVIEW_FILE = 'review.json';
export const TASK_INPUT_FILE = 'tsk.md';
export const DIFF_INPUT_FILE = 'khac-biet.diff';
export const REVIEWS_DIR = `${S5_DIR}/reviews`;
export const reviewPath = (task: string): string => `${REVIEWS_DIR}/${task}.yaml`;

/** Điểm gắn cờ của review TSK (`TaskFlag`). */
export interface TaskFlag {
  readonly check: string;
  readonly file?: string;
  readonly line?: number;
  readonly content: string;
}

/** Kết quả review của TSK (`TaskReview`). */
export interface TaskReview {
  readonly task: string;
  readonly commit: string;
  readonly runId: string;
  readonly flags: readonly TaskFlag[];
}

export const REVIEW_FIELDS = {
  TaskReview: ['task', 'commit', 'runId', 'flags'],
  TaskFlag: ['check', 'file', 'line', 'content'],
} as const satisfies Record<string, readonly string[]>;

const FLAG_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['check', 'content'],
  properties: {
    check: { type: 'string', pattern: '^CHK-S5-[0-9]{2}$' },
    file: { type: 'string', minLength: 1 },
    line: { type: 'integer', minimum: 1 },
    content: { type: 'string', minLength: 1, maxLength: 2000 },
  },
} as const;
const validateFlags = compileSchema<TaskFlag[]>({ type: 'array', items: FLAG_SCHEMA });
const validateReview = compileSchema<TaskReview>({
  type: 'object',
  additionalProperties: false,
  required: ['task', 'commit', 'runId', 'flags'],
  properties: {
    task: { type: 'string', pattern: '^TSK-[0-9]{3,}$' },
    commit: { type: 'string', pattern: '^[0-9a-f]{7,64}$' },
    runId: { type: 'string', minLength: 1 },
    flags: { type: 'array', items: FLAG_SCHEMA },
  },
});

const HEADER = '# TaskReview theo DDD-05 mục 3.2; ghi bằng SDLC Studio.\n';

export function formatTaskReview(r: TaskReview): string {
  const flag = (f: TaskFlag) =>
    Object.fromEntries(
      REVIEW_FIELDS.TaskFlag.filter((k) => f[k] !== undefined).map((k) => [k, f[k]]),
    );
  return (
    HEADER +
    stringifyYaml({ task: r.task, commit: r.commit, runId: r.runId, flags: r.flags.map(flag) })
  );
}

/** Đọc và kiểm `review.json` trong cây phụ. Không có tệp, không phải JSON, sai lược đồ: SYS-01. */
export function readTaskFlags(dir: string): Result<TaskFlag[]> {
  const path = join(dir, TASK_REVIEW_FILE);
  if (!existsSync(path)) return err('SYS-01', { file: TASK_REVIEW_FILE, reason: 'missing' });
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(path, 'utf8')) as unknown;
  } catch {
    return err('SYS-01', { file: TASK_REVIEW_FILE, reason: 'json' });
  }
  return validateFlags(data, { code: 'SYS-01', file: TASK_REVIEW_FILE });
}

/** Review đã ghi của TSK ở `at`; chưa có thì `undefined`. */
export async function storedTaskReview(
  repo: Repo,
  at: string,
  task: string,
): Promise<Result<TaskReview | undefined>> {
  const text = await gitText(repo.root, ['show', `${at}:${reviewPath(task)}`]);
  if (!text.ok) return ok(undefined);
  const value = parseYamlValue(text.value, reviewPath(task));
  if (!value.ok) return value;
  return validateReview(value.value, { file: reviewPath(task) });
}

/** Mô tả TSK cho tác tử review. Hàm thuần. */
export function taskBrief(task: Task): string {
  const steps = [...(task.steps ?? [])]
    .sort((a, b) => a.order - b.order)
    .map((s) => `${s.order}. ${s.action}${s.files?.length ? ` (tệp: ${s.files.join(', ')})` : ''}`);
  return [
    `# ${task.code}`,
    '',
    task.description,
    '',
    `- FR: ${(task.frCodes ?? []).join(', ') || '(không có)'}`,
    ...(task.defCodes?.length ? [`- DEF: ${task.defCodes.join(', ')}`] : []),
    ...(task.designRefs?.length ? [`- Mục thiết kế: ${task.designRefs.join(', ')}`] : []),
    `- Điều kiện hoàn thành: ${task.doneCriteria}`,
    '',
    '## Các bước thực hiện',
    '',
    ...steps,
    '',
  ].join('\n');
}

const INPUT_DIRS = new Map<string, string>();
function dropInput(task: string): void {
  const dir = INPUT_DIRS.get(task);
  if (dir !== undefined) rmSync(dir, { recursive: true, force: true });
  INPUT_DIRS.delete(task);
}

async function taskOf(ctx: DefinitionContext): Promise<Result<Task>> {
  const head = await headCommit(ctx.repo);
  if (!head.ok) return head;
  const data = await readS5Data(ctx.repo, head.value);
  if (!data.ok) return data;
  const task = data.value.tasks.get(ctx.target ?? '');
  if (task === undefined) return err('SYS-03', { tsk: ctx.target ?? '' });
  if (task.branch === undefined) return err('SYS-02', { tsk: task.code, reason: 'TSK chưa giao' });
  return ok(task);
}

async function reviewInputs(ctx: DefinitionContext): Promise<Result<string[]>> {
  const task = await taskOf(ctx);
  if (!task.ok) return task;
  const head = await headCommit(ctx.repo);
  if (!head.ok) return head;
  const diff = await gitText(ctx.repo.root, ['diff', `${head.value}...${ctx.commit}`]);
  if (!diff.ok) return diff;
  dropInput(task.value.code);
  const dir = realpathSync.native(
    mkdtempSync(join(tmpdir(), `sdlc-s5-review-${task.value.code}-`)),
  );
  INPUT_DIRS.set(task.value.code, dir);
  writeFileSync(join(dir, TASK_INPUT_FILE), taskBrief(task.value));
  writeFileSync(join(dir, DIFF_INPUT_FILE), `${diff.value}\n`);
  return ok([join(dir, TASK_INPUT_FILE), join(dir, DIFF_INPUT_FILE)]);
}

export const TASK_REVIEW_DEFINITION: AgentDefinition = {
  agentType: TASK_REVIEW_AGENT,
  stages: [5],
  compose: false,
  skill: readFileSync(new URL('../skills/review-task/SKILL.md', import.meta.url), 'utf8'),
  writeDirs: [],
  writeFiles: [TASK_REVIEW_FILE],
  keepOut: [TASK_REVIEW_FILE],
  allowedTools: ['Read', 'Glob', 'Grep', 'Write'],
  precondition: async (ctx) => {
    const t = await taskOf(ctx);
    return t.ok ? ok(undefined) : t;
  },
  inputs: reviewInputs,
  finish: async (dir, run, ctx) => {
    const code = ctx.target ?? '';
    dropInput(code);
    const flags = readTaskFlags(dir);
    if (!flags.ok) return flags;
    const review: TaskReview = {
      task: code,
      commit: ctx.commit,
      runId: run.runId,
      flags: flags.value,
    };
    const done = await commit(
      ctx.repo,
      {
        files: [{ path: reviewPath(code), content: formatTaskReview(review) }],
        message: `Review ${code} trên ${ctx.commit.slice(0, 7)}: ${flags.value.length} điểm gắn cờ`,
        trailers: { 'Sdlc-Action': 's5.task.review', 'Sdlc-Run': run.runId, 'Sdlc-Task': code },
        author: ctx.author ?? { name: 'SDLC Studio', email: 'sdlc-studio@localhost' },
      },
      ctx.commitOptions,
    );
    return done.ok ? ok(undefined) : done;
  },
};

/** Chạy tác tử review trên commit đầu nhánh của TSK. */
export async function startTaskReview(
  agent: AgentDeps,
  p: RunProject,
  actor: Actor,
  task: Pick<Task, 'code' | 'branch'>,
): Promise<Result<StartedRun>> {
  if (task.branch === undefined) return err('SYS-02', { tsk: task.code, reason: 'TSK chưa giao' });
  const tip = await branchHead(p.repo, task.branch);
  if (!tip.ok) return tip;
  return startRun(agent, p, actor, {
    stage: 5,
    agentType: TASK_REVIEW_AGENT,
    target: task.code,
    at: tip.value,
  });
}
