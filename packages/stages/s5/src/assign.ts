/**
 * Giao TSK cho tác tử code (FR-S5-04, FR-S5-05, FR-S5-07, FR-S5-16, FR-S5-19; mục 5.3 của DDD-05;
 * TSK-127; API-08 `codeAgent.runTask`).
 *
 * `assignTask` kiểm theo thứ tự của mục 5.3: kế hoạch đã duyệt ít nhất một lần (ERR-S5-01); mọi TSK
 * phụ thuộc ở `accepted` (ERR-S5-02); TSK có bước thực hiện, không nằm trong bản sửa đổi chưa duyệt và
 * không mang dấu cần rà lại sau `checkDesignDrift` (ERR-S5-09); mọi loại kiểm tra Chặn đã có cấu hình
 * (ERR-S5-05); rồi kết nối Claude và mô hình (ERR-AIC-01, ERR-AIC-04) trong `startRun`.
 *
 * Tác tử `code` làm trên nhánh `tsk/<mã>` (cây làm việc cố định, lần giao lại dùng lại nhánh), không
 * giữ khóa "một tác tử soạn" và tự commit. Lúc bắt đầu, một commit chuyển TSK sang `in_progress`, ghi
 * nhánh và đóng băng gói ngữ cảnh. Lúc phiên hoàn tất, `finishCode` kiểm quy ước commit của nhánh
 * (`commit-rules.ts`): đạt thì chạy kiểm tra của TSK (`checks-run.ts`) rồi TSK sang `awaiting_accept`, không đạt thì các commit lỗi được ghi thành
 * đơn vị bị loại của lần chạy và TSK giữ `in_progress`.
 */
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  startRun,
  type AgentDefinition,
  type AgentDeps,
  type AgentRun,
  type DefinitionContext,
  type RunProject,
  type RunUnit,
  type StartedRun,
} from '@sdlc-studio/core/agent';
import { commit, headCommit, taskBranch, type CommitFile } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import { authorize, type Actor, type OpenedProject } from '@sdlc-studio/core/project';

import { branchHead, runChecksIn, writeCheckResults, type CheckRunOptions } from './checks-run.js';
import { checkBranch, COMMIT_CONVENTION, type BranchCheck } from './commit-rules.js';
import {
  contextInput,
  contextPath,
  formatContextPack,
  resolveContextPack,
  storedContextPack,
  systemItems,
  type ContextPack,
  type ResolvedItem,
} from './context.js';
import { checkDesignDrift } from './drift.js';
import type { Task, TaskStatus, WorkPlan } from './model.js';
import type { Ctx } from './plan-io.js';
import { startTaskReview } from './review.js';
import { draftOnlyTask, pendingTasks } from './revision.js';
import { formatTask, readS5Data, taskPath, type S5Data } from './store.js';
import { missingBlocking } from './tools-config.js';

export const CODE_AGENT = 'code';
export const ASSIGN_INPUT_FILE = 'giao-viec.md';

/** Trạng thái giao được: Sẵn sàng, hoặc Đang làm khi giao lại (lần chạy trước dừng, lỗi, bị trả lại). */
const ASSIGNABLE: readonly TaskStatus[] = ['ready', 'in_progress'];

// ---------------------------------------------------------------------------------------------
// Hàm thuần

/** Điều kiện giao của mục 5.3 trên dữ liệu (trừ đối chiếu thiết kế và kết nối Claude). */
export function assignProblem(data: S5Data, code: string): Result<{ task: Task; plan: WorkPlan }> {
  const task = data.tasks.get(code);
  // DEF-P4-010: TSK mới chỉ có trong bản sửa đổi chưa duyệt thì ERR-S5-09 kèm nguyên nhân.
  if (task === undefined && draftOnlyTask(data, code) !== undefined)
    return err('ERR-S5-09', { tsk: code, reason: 'TSK nằm trong bản sửa đổi chưa duyệt' });
  if (task === undefined) return err('SYS-03', { tsk: code });
  const plan = data.plans.get(task.batch);
  if (plan === undefined) return err('SYS-03', { planId: task.batch });
  if (plan.approvedAt === undefined) return err('ERR-S5-01', { tsk: code, batch: task.batch });
  if (!ASSIGNABLE.includes(task.status))
    return err('ERR-DOC-01', { code, from: task.status, to: 'in_progress' });
  const waiting = (task.dependsOn ?? []).filter((d) => data.tasks.get(d)?.status !== 'accepted');
  if (waiting.length > 0) return err('ERR-S5-02', { tsk: code, tasks: waiting.join(', ') });
  if ((task.steps ?? []).length === 0)
    return err('ERR-S5-09', { tsk: code, reason: 'TSK chưa có bước thực hiện' });
  const draft = data.revisions.get(task.batch);
  if (plan.status === 'revising' && draft !== undefined && pendingTasks(draft).includes(code))
    return err('ERR-S5-09', { tsk: code, reason: 'TSK nằm trong bản sửa đổi chưa duyệt' });
  if (task.needsReview)
    return err('ERR-S5-09', {
      tsk: code,
      reason: `TSK mang dấu cần rà lại: ${(task.reviewCauses ?? []).join('; ')}`,
    });
  const missing = missingBlocking(data.tools);
  if (missing.length > 0) return err('ERR-S5-05', { checkTypes: missing.join(', ') });
  return ok({ task, plan });
}

/** Rào mã của khối văn bản: dài hơn chuỗi dấu huyền dài nhất trong văn bản. */
function fence(text: string): string {
  const longest = Math.max(2, ...[...text.matchAll(/`+/g)].map((m) => m[0].length));
  return '`'.repeat(longest + 1);
}

/** Tệp giao việc (đầu vào của API-08) dạng Markdown. Hàm thuần. */
export function assignInput(task: Task, branch: string, context: readonly ResolvedItem[]): string {
  const lines: string[] = [
    `# Giao việc ${task.code}`,
    '',
    `- Nhánh: \`${branch}\` (đã checkout trong thư mục làm việc)`,
    `- Quy ước commit: ${COMMIT_CONVENTION}`,
    `- FR: ${(task.frCodes ?? []).join(', ') || '(không có)'}`,
    ...(task.defCodes?.length ? [`- DEF: ${task.defCodes.join(', ')}`] : []),
    `- Thành phần: ${task.cmp}; lớp: ${task.layer}`,
    ...(task.designRefs?.length
      ? [`- Mục thiết kế phải hiện thực: ${task.designRefs.join(', ')}`]
      : []),
    '',
    '## Mô tả',
    '',
    task.description,
    '',
    '## Điều kiện hoàn thành',
    '',
    task.doneCriteria,
    '',
  ];
  if (task.lastReturnReason !== undefined) {
    lines.push(
      `## Lý do trả lại của lần trước (lần ${task.returnCount})`,
      '',
      task.lastReturnReason,
      '',
    );
  }
  lines.push('## Các bước thực hiện', '');
  for (const s of [...(task.steps ?? [])].sort((a, b) => a.order - b.order)) {
    lines.push(`### Bước ${s.order}`, '', `- Việc làm: ${s.action}`);
    if (s.files?.length) lines.push(`- Tệp dự kiến: ${s.files.join(', ')}`);
    if (s.brCodes?.length) lines.push(`- BR mà test phải ghi mã: ${s.brCodes.join(', ')}`);
    lines.push(`- Cách kiểm tra: ${s.verify}`, '');
  }
  lines.push('## Gói ngữ cảnh', '');
  for (const r of context) {
    const { docId, sectionId, commit: at } = r.item;
    lines.push(`### ${docId} › ${sectionId} (commit ${at.slice(0, 7)})`, '');
    if (r.missing) lines.push('(không đọc được ở commit này)', '');
    else if (r.text === undefined) lines.push(`(tệp nhị phân: \`${docId}\`)`, '');
    else {
      const f = fence(r.text);
      lines.push(`${f}text`, r.text, f, '');
    }
  }
  return `${lines.join('\n').trimEnd()}\n`;
}

// ---------------------------------------------------------------------------------------------
// Định nghĩa tác tử

const INPUT_DIRS = new Map<string, string>();

function dropInput(task: string): void {
  const dir = INPUT_DIRS.get(task);
  if (dir !== undefined) rmSync(dir, { recursive: true, force: true });
  INPUT_DIRS.delete(task);
}

const authorOf = (ctx: DefinitionContext) =>
  ctx.author ?? { name: 'SDLC Studio', email: 'sdlc-studio@localhost' };

/** Điều kiện trước của tác tử `code` (khi gọi `startRun` trực tiếp cũng được kiểm). */
export async function codePrecondition(ctx: DefinitionContext): Promise<Result<void>> {
  const data = await readS5Data(ctx.repo, ctx.commit);
  if (!data.ok) return data;
  const r = assignProblem(data.value, ctx.target ?? '');
  return r.ok ? ok(undefined) : r;
}

/**
 * Đầu vào của lần chạy: một commit chuyển TSK sang `in_progress`, ghi nhánh, đóng băng gói ngữ cảnh
 * nếu chưa có (mục 5.2); rồi tệp giao việc trong thư mục tạm riêng, ngoài repo.
 */
export async function startTask(ctx: DefinitionContext): Promise<Result<string[]>> {
  const code = ctx.target ?? '';
  const head = await headCommit(ctx.repo);
  if (!head.ok) return head;
  const data = await readS5Data(ctx.repo, head.value);
  if (!data.ok) return data;
  const checked = assignProblem(data.value, code);
  if (!checked.ok) return checked;
  const task = checked.value.task;
  const branch = taskBranch(code);
  const stored = await storedContextPack(ctx.repo, head.value, code);
  if (!stored.ok) return stored;
  let pack: ContextPack | undefined = stored.value;
  const files: CommitFile[] = [];
  if (pack === undefined) {
    const input = await contextInput(ctx.repo, head.value);
    if (!input.ok) return input;
    pack = { task: code, items: systemItems(task, input.value) };
    files.push({ path: contextPath(code), content: formatContextPack(pack) });
  }
  const next: Task = { ...task, status: 'in_progress', branch };
  if (formatTask(next) !== formatTask(task))
    files.push({ path: taskPath(code), content: formatTask(next) });
  if (files.length > 0) {
    const done = await commit(
      ctx.repo,
      {
        files,
        message: `Giao ${code} cho tác tử code trên nhánh ${branch}`,
        trailers: { 'Sdlc-Action': 's5.task.assign', 'Sdlc-Task': code },
        author: authorOf(ctx),
      },
      ctx.commitOptions,
    );
    if (!done.ok) return done;
  }
  const resolved = await resolveContextPack(ctx.repo, pack, ctx.project.sourceLanguage);
  dropInput(code);
  // Dạng dài: `%TEMP%` trên Windows có thể ở dạng 8.3, còn `--add-dir` luôn dạng dài.
  const dir = realpathSync.native(mkdtempSync(join(tmpdir(), `sdlc-s5-${code}-`)));
  INPUT_DIRS.set(code, dir);
  const path = join(dir, ASSIGN_INPUT_FILE);
  writeFileSync(path, assignInput(next, branch, resolved));
  return ok([path]);
}

/** Đơn vị của lần chạy từ kết quả kiểm quy ước: commit đạt và commit bị loại kèm lý do. */
export function branchUnits(check: BranchCheck): RunUnit[] {
  const units: RunUnit[] = check.commits.map((c): RunUnit => {
    const p = check.problems.find((x) => x.sha === c.sha);
    return p
      ? {
          name: c.sha.slice(0, 7),
          status: 'rejected',
          files: c.files,
          rejectReason: p.code,
          rejectDetail: p.reasons.join('; '),
        }
      : { name: c.sha.slice(0, 7), status: 'committed', commit: c.sha, files: c.files };
  });
  if (check.commits.length === 0)
    units.push({
      name: 'tsk',
      status: 'rejected',
      files: [],
      rejectReason: 'SYS-02',
      rejectDetail: 'nhánh của TSK chưa có commit nào',
    });
  if (check.missingDefTests.length > 0)
    units.push({
      name: 'tsk',
      status: 'rejected',
      files: [],
      rejectReason: 'SYS-02',
      rejectDetail: `chưa có tệp test đổi chứa mã ${check.missingDefTests.join(', ')} (FR-S5-16)`,
    });
  return units;
}

/**
 * Bước 4 của mục 5.3 khi phiên hoàn tất: kiểm quy ước commit của nhánh; đạt thì TSK sang
 * `awaiting_accept` trong một commit (`Sdlc-Task`, `Sdlc-Run`). Trả đơn vị của lần chạy.
 */
export async function finishCode(
  dir: string,
  run: AgentRun,
  ctx: DefinitionContext,
  options: CodeOptions = {},
): Promise<Result<RunUnit[]>> {
  const code = ctx.target ?? '';
  dropInput(code);
  const head = await headCommit(ctx.repo);
  if (!head.ok) return head;
  const data = await readS5Data(ctx.repo, head.value);
  if (!data.ok) return data;
  const task = data.value.tasks.get(code);
  if (task === undefined) return err('SYS-03', { tsk: code });
  const branch = task.branch ?? taskBranch(code);
  const check = await checkBranch(ctx.repo, head.value, task, branch);
  if (!check.ok) return check;
  const units = branchUnits(check.value);
  // DEF-P4-047 (BR-S5-23): commit sai quy ước hay thiếu test ghi mã DEF không giữ TSK ở Đang làm; TSK
  // sang Chờ nhận và việc nhận báo ERR-S5-06. Nhánh chưa có commit nào, hoặc commit ghi ngoài phạm vi
  // (ERR-PRJ-05), thì giữ Đang làm như cũ.
  const outside = check.value.problems.some((p) => p.code === 'ERR-PRJ-05');
  if (check.value.commits.length === 0 || outside || task.status !== 'in_progress')
    return ok(units);
  // Mục 5.3 bước 4: chạy kiểm tra trên commit đầu nhánh rồi mới sang Chờ nhận; kết quả không đạt
  // không chặn Chờ nhận mà chặn việc nhận (ERR-S5-06).
  const tip = await branchHead(ctx.repo, branch);
  if (!tip.ok) return tip;
  const results = await runChecksIn(dir, code, tip.value, data.value.tools, options.checks);
  const written = await writeCheckResults(ctx.repo, results, {
    author: authorOf(ctx),
    runId: run.runId,
    ...(ctx.commitOptions ? { commitOptions: ctx.commitOptions } : {}),
  });
  if (!written.ok) return written;
  const next: Task = { ...task, status: 'awaiting_accept' };
  const done = await commit(
    ctx.repo,
    {
      files: [{ path: taskPath(code), content: formatTask(next) }],
      message: `${code} chờ nhận: ${check.value.commits.length} commit trên nhánh ${branch}`,
      trailers: { 'Sdlc-Action': 's5.task.done', 'Sdlc-Task': code, 'Sdlc-Run': run.runId },
      author: authorOf(ctx),
    },
    ctx.commitOptions,
  );
  return done.ok ? ok(units) : done;
}

/**
 * Lệnh shell tác tử được chạy: lệnh git của `ALLOWED_GIT` và lệnh build, test, lint thường gặp của dự
 * án Node (dự án mẫu, ADR-016). Lệnh ghép bị Claude Code từ chối khi không khớp quy tắc.
 */
export const CODE_TOOLS: readonly string[] = [
  'Read',
  'Glob',
  'Grep',
  'Write',
  'Edit',
  ...['status', 'diff', 'add', 'commit', 'log', 'show', 'ls-files', 'rm', 'mv'].map(
    (c) => `Bash(git ${c}:*)`,
  ),
  'Bash(npm run:*)',
  'Bash(npm test:*)',
  'Bash(npx vitest:*)',
  'Bash(npx tsc:*)',
  'Bash(npx eslint:*)',
  'Bash(npx prettier:*)',
];

/** Tùy chọn của tác tử code (kiểm thử thay bộ chạy công cụ). */
export interface CodeOptions {
  readonly checks?: CheckRunOptions;
}

/** Định nghĩa tác tử `code`. */
export const codeDefinition = (options: CodeOptions = {}): AgentDefinition => ({
  agentType: CODE_AGENT,
  stages: [5],
  compose: false,
  skill: readFileSync(new URL('../skills/code-task/SKILL.md', import.meta.url), 'utf8'),
  writeDirs: ['. (trừ docs/ và .sdlc/)'],
  allowedTools: CODE_TOOLS,
  ownBranch: (ctx) => taskBranch(ctx.target ?? ''),
  precondition: codePrecondition,
  inputs: startTask,
  finish: (dir, run, ctx) => finishCode(dir, run, ctx, options),
});

export const CODE_DEFINITION: AgentDefinition = codeDefinition();

// ---------------------------------------------------------------------------------------------
// Điểm vào

/**
 * `assignTask`: quyền Người soạn; đối chiếu thiết kế của đợt (có thể gắn dấu cần rà lại); kiểm điều
 * kiện giao; rồi `startRun` với tác tử `code` (kết nối Claude, mô hình, nhánh và cây làm việc).
 */
export async function assignTask(
  ctx: Ctx,
  opened: OpenedProject,
  agent: AgentDeps,
  actor: Actor,
  code: string,
): Promise<Result<StartedRun>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const before = await readS5Data(opened.repo, head.value);
  if (!before.ok) return before;
  const task = before.value.tasks.get(code);
  if (task === undefined) {
    // DEF-P4-057: TSK chỉ có trong bản sửa đổi chưa duyệt báo ERR-S5-09 kèm nguyên nhân (bổ sung
    // DEF-P4-010: điều kiện đã có ở `assignProblem` nhưng hàm giao dừng ở SYS-03 trước khi gọi tới).
    const why = assignProblem(before.value, code);
    if (!why.ok) return why;
    return err('SYS-03', { tsk: code });
  }
  const drift = await checkDesignDrift(ctx, opened, actor, task.batch);
  if (!drift.ok) return drift;
  const now = drift.value.marked.length > 0 ? await headCommit(opened.repo) : head;
  if (!now.ok) return now;
  const data = drift.value.marked.length > 0 ? await readS5Data(opened.repo, now.value) : before;
  if (!data.ok) return data;
  const checked = assignProblem(data.value, code);
  if (!checked.ok) return checked;
  const project = opened.project.value;
  const p: RunProject = { code: project.code, repo: opened.repo, project };
  const started = await startRun(agent, p, actor, {
    stage: 5,
    agentType: CODE_AGENT,
    target: code,
  });
  if (!started.ok) return started;
  return ok({
    run: started.value.run,
    done: started.value.done.then((run) => reviewAfter(agent, p, actor, run)),
  });
}

/**
 * Sau lần chạy `code` hoàn tất mà TSK đã sang Chờ nhận: chạy tác tử review trên commit đầu nhánh
 * (mục 5.3 bước 4). Lỗi của review không đổi trạng thái TSK; trả lần chạy `code`.
 */
async function reviewAfter(
  agent: AgentDeps,
  p: RunProject,
  actor: Actor,
  run: AgentRun,
): Promise<AgentRun> {
  if (run.outcome !== 'completed' || run.target === undefined) return run;
  const head = await headCommit(p.repo);
  if (!head.ok) return run;
  const data = await readS5Data(p.repo, head.value);
  const task = data.ok ? data.value.tasks.get(run.target) : undefined;
  if (task?.status !== 'awaiting_accept') return run;
  const review = await startTaskReview(agent, p, actor, task);
  if (review.ok) await review.value.done;
  return run;
}
