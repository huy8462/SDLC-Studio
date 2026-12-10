/**
 * Kiểm tra của TSK (FR-S5-08 đến FR-S5-10, BR-S5-23, BR-S5-24; mục 5.4 của DDD-05; TSK-128 bước 1).
 *
 * `runTaskChecks` chạy lần lượt 8 loại kiểm tra Chặn theo `ToolConfig` của dự án qua `tools.run`
 * (API-09) trong cây làm việc của nhánh TSK, trên commit đầu nhánh (`{ref}`), rồi ghi một
 * `TaskCheckResult` cho mỗi loại vào `checks/<TSK>/<số>.yaml` (số tăng tiếp từ lần trước) trong một
 * commit. Loại chưa cấu hình, quá thời gian chờ hoặc không khởi chạy được: `not_run` (ERR-S5-05).
 * Với SARIF, không đạt khi có phát hiện ở mức `highLevel` trở lên; JUnit: có test không đạt; JSON có
 * ánh xạ: có khác biệt; mã thoát: khác 0 (bộ đọc của `core/tools`).
 *
 * Cây làm việc mới của dự án Node chưa có `node_modules`: trước khi kiểm, chạy `npm ci` một lần trong
 * cây đó (cây được giữ đến lúc nhận TSK). Cài không được thì mọi loại là `not_run`.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { ownBranchDir } from '@sdlc-studio/core/agent';
import {
  commit,
  gitText,
  headCommit,
  taskBranch,
  worktreeAttach,
  type CommitOptions,
  type Repo,
} from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import { authorize, type Actor, type OpenedProject } from '@sdlc-studio/core/project';
import {
  runTool,
  TASK_CHECK_TYPES,
  type RunToolOptions,
  type TaskCheckType,
  type ToolConfig,
  type ToolRun,
} from '@sdlc-studio/core/tools';

import type { Task, TaskCheckResult } from './model.js';
import { without } from './plan-edit.js';
import type { Ctx } from './plan-io.js';
import { checkPath, formatCheckResult, readS5Data, type S5Data } from './store.js';

/** Trạng thái chạy kiểm tra được: Đang làm (sau phiên tác tử) và Chờ nhận (kiểm lại). */
const CHECKABLE: readonly Task['status'][] = ['in_progress', 'awaiting_accept'];

export interface CheckRunOptions {
  readonly env?: NodeJS.ProcessEnv;
  readonly platform?: NodeJS.Platform;
  readonly signal?: AbortSignal;
  /** Bộ chạy công cụ; kiểm thử thay bằng bản giả. */
  readonly run?: (config: ToolConfig, options: RunToolOptions) => Promise<ToolRun>;
  /** Có chạy `npm ci` khi cây chưa có `node_modules`; mặc định có. */
  readonly install?: boolean;
}

/** Lệnh cài phụ thuộc cho cây làm việc mới của dự án Node. */
export const INSTALL_TOOL: ToolConfig = {
  checkType: 'build',
  tool: 'npm ci',
  command: ['npm', 'ci', '--no-audit', '--no-fund'],
  cwd: '.',
  timeoutSeconds: 1800,
  resultMode: 'exit_code',
};

/** Kết quả của một loại từ lần chạy công cụ (không có lần chạy: chưa cấu hình). Hàm thuần. */
export function checkResult(
  task: string,
  commitSha: string,
  checkType: TaskCheckType,
  run: ToolRun | undefined,
): TaskCheckResult {
  if (run === undefined)
    return {
      task,
      commit: commitSha,
      checkType,
      tool: '(chưa cấu hình)',
      outcome: 'not_run',
      findings: [
        {
          level: 'error',
          description: `Loại kiểm tra ${checkType} chưa có cấu hình công cụ (ERR-S5-05)`,
        },
      ],
    };
  return {
    task,
    commit: commitSha,
    checkType,
    tool: run.tool,
    outcome: run.outcome,
    findings: run.findings.map((f) => ({
      level: f.level,
      ...(f.location !== undefined ? { location: f.location } : {}),
      description: f.description,
    })),
    ...(run.coveragePercent !== undefined ? { coveragePercent: run.coveragePercent } : {}),
  };
}

/** Chạy 8 loại theo thứ tự của BR-S5-23 trong cây `dir`. */
export async function runChecksIn(
  dir: string,
  task: string,
  commitSha: string,
  tools: readonly ToolConfig[],
  options: CheckRunOptions = {},
): Promise<TaskCheckResult[]> {
  const run = options.run ?? runTool;
  const base: RunToolOptions = {
    root: dir,
    ref: commitSha,
    ...(options.env ? { env: options.env } : {}),
    ...(options.platform ? { platform: options.platform } : {}),
    ...(options.signal ? { signal: options.signal } : {}),
  };
  if (
    options.install !== false &&
    existsSync(join(dir, 'package-lock.json')) &&
    !existsSync(join(dir, 'node_modules'))
  ) {
    const installed = await run(INSTALL_TOOL, base);
    if (installed.outcome !== 'pass') {
      const reason = `Không cài được phụ thuộc trong cây làm việc (npm ci): ${installed.reason ?? installed.output.slice(-500)}`;
      return TASK_CHECK_TYPES.map((t) => ({
        task,
        commit: commitSha,
        checkType: t,
        tool: 'npm ci',
        outcome: 'not_run',
        findings: [{ level: 'error', description: reason }],
      }));
    }
  }
  const out: TaskCheckResult[] = [];
  for (const checkType of TASK_CHECK_TYPES) {
    const config = tools.find((t) => t.checkType === checkType);
    out.push(checkResult(task, commitSha, checkType, config ? await run(config, base) : undefined));
  }
  return out;
}

/** Số kế tiếp của tệp kết quả cho TSK. */
export const nextCheckSeq = (data: Pick<S5Data, 'checks'>, task: string): number =>
  Math.max(0, ...(data.checks.get(task) ?? []).map((c) => c.seq)) + 1;

/** Kết quả gần nhất của mỗi loại (theo số tệp), theo thứ tự của BR-S5-23. Hàm thuần. */
export function latestChecks(data: Pick<S5Data, 'checks'>, task: string): TaskCheckResult[] {
  const list = data.checks.get(task) ?? [];
  const out: TaskCheckResult[] = [];
  for (const t of TASK_CHECK_TYPES) {
    const last = list.filter((c) => c.checkType === t).at(-1);
    if (last) out.push(without(last, ['seq']));
  }
  return out;
}

/**
 * Mọi loại Chặn đạt trên đúng `commitSha` (điều kiện của `acceptTask`, ERR-S5-06). Trả loại chưa đạt
 * hoặc chưa chạy trên commit đó. Hàm thuần.
 */
export function failingChecks(
  data: Pick<S5Data, 'checks'>,
  task: string,
  commitSha: string,
): TaskCheckType[] {
  const latest = latestChecks(data, task);
  return TASK_CHECK_TYPES.filter((t) => {
    const r = latest.find((c) => c.checkType === t);
    return r === undefined || r.commit !== commitSha || r.outcome !== 'pass';
  });
}

/** Ghi kết quả trong một commit (`s5.task.checks`, `Sdlc-Task`). */
export async function writeCheckResults(
  repo: Repo,
  results: readonly TaskCheckResult[],
  w: {
    readonly author: { readonly name: string; readonly email: string };
    readonly commitOptions?: CommitOptions;
    readonly runId?: string;
  },
): Promise<Result<string>> {
  const task = results[0]?.task ?? '';
  const head = await headCommit(repo);
  if (!head.ok) return head;
  const data = await readS5Data(repo, head.value);
  if (!data.ok) return data;
  const first = nextCheckSeq(data.value, task);
  const failed = results.filter((r) => r.outcome !== 'pass').map((r) => r.checkType);
  const done = await commit(
    repo,
    {
      files: results.map((r, i) => ({
        path: checkPath(task, first + i),
        content: formatCheckResult(r),
      })),
      message: `Kiểm tra ${task} trên ${results[0]?.commit.slice(0, 7) ?? ''}: ${failed.length === 0 ? 'mọi loại đạt' : `chưa đạt ${failed.join(', ')}`}`,
      trailers: {
        'Sdlc-Action': 's5.task.checks',
        'Sdlc-Task': task,
        ...(w.runId !== undefined ? { 'Sdlc-Run': w.runId } : {}),
      },
      author: w.author,
    },
    w.commitOptions,
  );
  return done.ok ? ok(done.value.commit) : done;
}

/** Commit đầu nhánh của TSK. */
export async function branchHead(repo: Repo, branch: string): Promise<Result<string>> {
  const r = await gitText(repo.root, ['rev-parse', '--verify', '-q', `refs/heads/${branch}`]);
  return r.ok ? ok(r.value.trim()) : err('SYS-03', { branch });
}

/**
 * `runTaskChecks` (điểm cuối): quyền Người soạn; TSK Đang làm hoặc Chờ nhận và đã có nhánh; không có
 * lần chạy tác tử nào đang làm trên TSK (`busy`). Chạy trong cây làm việc cố định của nhánh (gắn lại
 * nếu đã gỡ) và ghi kết quả.
 */
export async function runTaskChecks(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  code: string,
  options: CheckRunOptions & { readonly busy?: (task: string) => string | undefined } = {},
): Promise<Result<TaskCheckResult[]>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const data = await readS5Data(opened.repo, head.value);
  if (!data.ok) return data;
  const task = data.value.tasks.get(code);
  if (task === undefined) return err('SYS-03', { tsk: code });
  if (!CHECKABLE.includes(task.status) || task.branch === undefined)
    return err('SYS-02', { tsk: code, reason: `TSK ở trạng thái ${task.status}, chưa giao` });
  const holder = options.busy?.(code);
  if (holder !== undefined) return err('ERR-AIC-06', { target: code, runId: holder });
  const branch = task.branch ?? taskBranch(code);
  const tip = await branchHead(opened.repo, branch);
  if (!tip.ok) return tip;
  const dir = ownBranchDir(ctx, opened.project.value.code, branch);
  const wt = await worktreeAttach(opened.repo, dir, branch);
  if (!wt.ok) return wt;
  const results = await runChecksIn(dir, code, tip.value, data.value.tools, options);
  const done = await writeCheckResults(opened.repo, results, {
    author: { name: actor.displayName, email: actor.email },
    ...(ctx.commitOptions ? { commitOptions: ctx.commitOptions } : {}),
  });
  return done.ok ? ok(results) : done;
}
