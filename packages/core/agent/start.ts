/**
 * `startRun` và phần chạy nền của một lần chạy tác tử (mục 5.6 của DDD-00; TSK-054; FR-AIC-04 đến
 * 07, FR-AIC-11; BR-COR-27, BR-COR-22).
 *
 * Bước 1 đến 7 chạy đồng bộ rồi trả `AgentRun` (`outcome = running`); phiên Claude Code chạy nền
 * trên cây làm việc phụ. Mỗi dòng `<<unit-done: ...>>` và lúc phiên kết thúc tốt đẹp, bộ điều phối
 * chạy `commitUnit`. Kết thúc: tính lượng sử dụng và chi phí, ghi bản ghi `agent.end`, gỡ cây phụ,
 * nhả khóa. Phiên bị dừng hoặc lỗi thì thay đổi chưa thành đơn vị bị bỏ cùng cây phụ.
 */
import { mkdirSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';

import {
  getConnection,
  runSession,
  type ClaudeConnection,
  type SessionDeps,
} from '../claude/index.js';
import { evaluateGates, missingPrerequisites, readGateInputs } from '../gate/stage-open.js';
import type { ActiveCr } from '../gate/state.js';
import {
  headCommit,
  runBranch,
  worktreeAdd,
  worktreeAttach,
  worktreeRemove,
  type CommitOptions,
  type Worktree,
} from '../git/index.js';
import type { InstallPaths } from '../install/index.js';
import { err, ok, timestamp, type AppError, type Clock, type Result } from '../kernel/index.js';
import { authorize } from '../project/authorize.js';
import type { Actor, Project } from '../project/model.js';
import type { Repo } from '../git/index.js';
import { runCost } from './cost.js';
import {
  definitionFor,
  unsafeTools,
  sessionPrompt,
  type AgentDefinition,
  type AgentRegistry,
  type DefinitionContext,
} from './definition.js';
import { newRunId, type AgentRun, type RunOutcome, type RunUnit } from './model.js';
import type { RunHandle, RunManager } from './run.js';
import { writeRun } from './store.js';
import { commitUnit, type UnitContext } from './unit.js';
import { checkRefs, snapshotRefs } from './ref-guard.js';

export interface AgentDeps {
  readonly paths: Pick<InstallPaths, 'config' | 'worktreesDir'>;
  readonly clock: Clock;
  readonly registry: AgentRegistry;
  readonly manager: RunManager;
  /** Phụ thuộc của bộ nối Claude (kho bí mật, nhật ký gọi mô hình, bản giả khi kiểm thử). */
  readonly session: Omit<SessionDeps, 'clock'>;
  readonly commitOptions?: CommitOptions;
  readonly activeCrs?: readonly ActiveCr[];
  /** 4 ký tự cuối của mã lần chạy; kiểm thử đặt cố định. */
  readonly random?: () => string;
}

/** Dự án đã mở mà lần chạy thuộc về. */
export interface RunProject {
  readonly code: string;
  readonly repo: Repo;
  readonly project: Project;
}

export interface StartInput {
  readonly stage: number;
  readonly agentType: string;
  readonly target?: string;
  readonly instruction?: string;
  /**
   * Commit mà cây phụ bắt đầu từ đó; mặc định đầu nhánh chính. Tác tử review dùng commit của lần
   * nộp (mục 5.4 bước 6 của DDD-00); không mở qua điểm cuối `startRun`.
   */
  readonly at?: string;
}

export interface StartedRun {
  readonly run: AgentRun;
  /** Kết thúc của phần chạy nền (bản ghi cuối). */
  readonly done: Promise<AgentRun>;
}

/** Mô hình của cặp (giai đoạn, loại tác tử): `Project.agentModels`, không có thì mô hình đầu tiên. */
export function modelFor(
  project: Pick<Project, 'agentModels'>,
  connection: Pick<ClaudeConnection, 'models'>,
  stage: number,
  agentType: string,
): string | undefined {
  return (
    project.agentModels?.find((m) => m.stage === stage && m.agentType === agentType)?.model ??
    connection.models[0]
  );
}

const projectDir = (deps: AgentDeps, code: string) => join(deps.paths.worktreesDir, code);
/** Thư mục cố định của cây phụ cho nhánh riêng `branch` (`tsk/TSK-001` thành `tsk-TSK-001`). */
export const ownBranchDir = (
  deps: Pick<AgentDeps, 'paths'>,
  code: string,
  branch: string,
): string => join(deps.paths.worktreesDir, code, branch.replace(/[\\/]/g, '-'));
export const composeLockPath = (worktreesDir: string, code: string, stage: number): string =>
  join(worktreesDir, code, `S${stage}.compose.lock`);

/** Giữ khóa tác tử soạn của giai đoạn; khóa của lần chạy không còn chạy thì được lấy lại. */
function takeLock(deps: AgentDeps, code: string, stage: number, runId: string): Result<string> {
  const path = composeLockPath(deps.paths.worktreesDir, code, stage);
  mkdirSync(dirname(path), { recursive: true });
  try {
    writeFileSync(path, runId, { flag: 'wx' });
    return ok(path);
  } catch {
    let holder = '';
    try {
      holder = readFileSync(path, 'utf8').trim();
    } catch {
      // Khóa vừa được nhả.
    }
    if (holder !== '' && deps.manager.isActive(holder)) {
      return err('ERR-AIC-06', { stage, runId: holder });
    }
    writeFileSync(path, runId);
    return ok(path);
  }
}

function releaseLock(path: string | undefined, runId: string): void {
  if (path === undefined) return;
  try {
    if (readFileSync(path, 'utf8').trim() === runId) unlinkSync(path);
  } catch {
    // Không còn khóa.
  }
}

/** Bước 1 đến 3: quyền, kết nối, mô hình, giai đoạn mở, khóa soạn (chưa giữ), điều kiện riêng. */
async function preflight(
  deps: AgentDeps,
  p: RunProject,
  actor: Actor,
  input: StartInput,
): Promise<
  Result<{ connection: ClaudeConnection; model: string; def: AgentDefinition; commit: string }>
> {
  const allowed = authorize(actor, 'agent.start');
  if (!allowed.ok) return allowed;
  const def = definitionFor(deps.registry, input.stage, input.agentType);
  if (def === undefined) return err('SYS-02', { agentType: input.agentType, stage: input.stage });
  const unsafe = unsafeTools(def.allowedTools);
  if (unsafe.length > 0) {
    return err('SYS-02', { agentType: input.agentType, unsafeTools: unsafe.join(', ') });
  }
  const connection = await getConnection(deps.paths as InstallPaths);
  if (!connection.ok) return connection;
  if (connection.value === undefined) return err('ERR-AIC-01', {});
  const model = modelFor(p.project, connection.value, input.stage, input.agentType);
  if (model === undefined || !connection.value.models.includes(model)) {
    return err('ERR-AIC-04', { model: model ?? '' });
  }
  if (def.compose) {
    const inputs = await readGateInputs(p.repo, 'HEAD', p.project, deps.activeCrs);
    if (!inputs.ok) return inputs;
    const evaluated = evaluateGates(inputs.value);
    const state = evaluated.states.find((g) => g.gate === input.stage);
    if (state === undefined || state.status === 'not_open') {
      // Kèm cổng còn thiếu (SRS-00 mục 9, ERR-GAT-01).
      const missing = missingPrerequisites(input.stage, state?.part ?? 'whole', evaluated.okOf);
      return err('ERR-GAT-01', { gate: input.stage, missingGates: missing.join(', ') });
    }
    const holder = deps.manager.activeCompose(p.code, input.stage);
    if (holder !== undefined) return err('ERR-AIC-06', { stage: input.stage, runId: holder });
  }
  if (def.ownBranch && input.target !== undefined) {
    const holder = deps.manager.activeTarget(p.code, input.agentType, input.target);
    if (holder !== undefined) return err('ERR-AIC-06', { target: input.target, runId: holder });
  }
  const head = input.at !== undefined ? ok(input.at) : await headCommit(p.repo);
  if (!head.ok) return head;
  if (def.precondition) {
    const pre = await def.precondition(ctxOf(p, input, head.value));
    if (!pre.ok) return pre;
  }
  return ok({ connection: connection.value, model, def, commit: head.value });
}

const ctxOf = (
  p: RunProject,
  input: StartInput,
  commit: string,
  extra: Pick<DefinitionContext, 'author' | 'commitOptions'> = {},
): DefinitionContext => ({
  ...extra,
  repo: p.repo,
  project: p.project,
  stage: input.stage,
  commit,
  ...(input.target !== undefined ? { target: input.target } : {}),
  ...(input.instruction !== undefined ? { instruction: input.instruction } : {}),
});

/** `startRun`: trả bản ghi `running` ngay, phần còn lại chạy nền. */
export async function startRun(
  deps: AgentDeps,
  p: RunProject,
  actor: Actor,
  input: StartInput,
): Promise<Result<StartedRun>> {
  const pre = await preflight(deps, p, actor, input);
  if (!pre.ok) return pre;
  const { connection, model, def, commit } = pre.value;
  const runId = newRunId(deps.clock, deps.random);
  let lock: string | undefined;
  if (def.compose) {
    const taken = takeLock(deps, p.code, input.stage, runId);
    if (!taken.ok) return taken;
    lock = taken.value;
  }
  const author = { name: actor.displayName, email: actor.email };
  const own = def.ownBranch?.(ctxOf(p, input, commit));
  const wt =
    own !== undefined
      ? await worktreeAttach(p.repo, ownBranchDir(deps, p.code, own), own, commit)
      : await worktreeAdd(p.repo, join(projectDir(deps, p.code), runId), runBranch(runId), commit);
  if (!wt.ok) {
    releaseLock(lock, runId);
    return wt;
  }
  const run: AgentRun = {
    runId,
    stage: input.stage,
    agentType: input.agentType,
    model,
    connectionMode: connection.mode,
    startedBy: actor.userId,
    startedAt: timestamp(deps.clock),
    outcome: 'running',
    ...(input.target !== undefined ? { target: input.target } : {}),
    units: [],
  };
  const started = await writeRun(p.repo, run, 'agent.start', author, deps.commitOptions);
  const ctx = ctxOf(p, input, commit, {
    author,
    ...(deps.commitOptions ? { commitOptions: deps.commitOptions } : {}),
  });
  const inputs = started.ok ? await def.inputs(ctx) : started;
  if (!inputs.ok) {
    if (own === undefined) await worktreeRemove(p.repo, wt.value);
    releaseLock(lock, runId);
    return inputs;
  }
  const handle = deps.manager.register({
    runId,
    projectCode: p.code,
    stage: input.stage,
    agentType: input.agentType,
    compose: def.compose,
    ...(input.target !== undefined ? { target: input.target } : {}),
  });
  const done = execute(deps, p, {
    run,
    def,
    connection,
    wt: wt.value,
    own,
    handle,
    lock,
    author,
    ctx,
    prompt: sessionPrompt(def, inputs.value, ctx),
    addDirs: [...new Set(inputs.value.filter((f) => isAbsolute(f)).map((f) => dirname(f)))],
  });
  deps.manager.setDone(runId, done);
  return ok({ run, done });
}

interface Execution {
  readonly run: AgentRun;
  readonly def: AgentDefinition;
  readonly connection: ClaudeConnection;
  readonly wt: Worktree;
  /** Nhánh riêng của tác tử tự commit (`AgentDefinition.ownBranch`). */
  readonly own: string | undefined;
  readonly handle: RunHandle;
  readonly lock: string | undefined;
  readonly author: { readonly name: string; readonly email: string };
  readonly ctx: DefinitionContext;
  readonly prompt: string;
  /** Thư mục ngoài cây phụ chứa tệp đầu vào (bảng thuật ngữ của gói miền), cho `--add-dir`. */
  readonly addDirs: readonly string[];
}

async function execute(deps: AgentDeps, p: RunProject, x: Execution): Promise<AgentRun> {
  const { run, def, handle } = x;
  const units: RunUnit[] = [];
  const unitCtx: UnitContext = {
    repo: p.repo,
    dir: x.wt.dir,
    def,
    runId: run.runId,
    author: x.author,
    ...(deps.commitOptions ? { commitOptions: deps.commitOptions } : {}),
    ...(def.beforeUnit
      ? {
          prepare: async (name: string) =>
            (await def.beforeUnit?.(x.wt.dir, name, x.ctx)) ?? ok(undefined),
        }
      : {}),
  };
  let unitError: AppError | undefined;
  let queue: Promise<void> = Promise.resolve();
  const enqueue = (name: string) => {
    queue = queue.then(async () => {
      if (unitError !== undefined) return;
      const r = await commitUnit(unitCtx, name);
      if (!r.ok) {
        unitError = r.error;
        return;
      }
      if (r.value === undefined) return;
      units.push(r.value.unit);
      handle.addUnit(r.value.unit);
      const u = r.value.unit;
      // DEF-P4-008: đơn vị commit kèm phần ngoài phạm vi đã bị loại thì báo cả mã và phần bị loại.
      if (u.status === 'committed')
        handle.emit(
          'unit_committed',
          u.warning === undefined ? name : `${name}: ${u.warning} ${u.warningDetail ?? ''}`.trim(),
        );
      else handle.emit('unit_rejected', `${name}: ${r.value.offending.join(', ')}`);
    });
  };

  let outcome: RunOutcome = 'error';
  let errorCode: string | undefined;
  let usage: { inputTokens?: number; outputTokens?: number } = {};
  const skillFile = `${x.wt.dir}.skill.md`;
  try {
    writeFileSync(skillFile, def.skill);
    // TSK-113: chụp ref trước phiên để phát hiện tác tử tự đổi nhánh chính hoặc ref khác.
    const refsBefore = await snapshotRefs(p.repo.root);
    const result = await runSession(
      x.connection,
      {
        prompt: x.prompt,
        cwd: x.wt.dir,
        ...(x.addDirs.length ? { addDirs: x.addDirs } : {}),
        model: run.model,
        allowedTools: def.allowedTools,
        ...(x.own !== undefined ? { gitAuthor: x.author } : {}),
        permissionMode: 'acceptEdits',
        systemPromptFile: skillFile,
        projectCode: p.code,
        stage: run.stage,
        runId: run.runId,
        signal: handle.signal,
        onEvent: (e) => {
          if (e.unitDone !== undefined) {
            handle.emit('step', e.message);
            if (x.own === undefined) enqueue(e.unitDone);
          } else if (e.kind === 'ended') {
            handle.emit('step', e.message);
          } else {
            handle.emit(e.kind, e.message);
          }
        },
      },
      { ...deps.session, clock: deps.clock },
    );
    if (!result.ok) {
      errorCode = result.error.code;
    } else {
      usage = result.value.usage;
      outcome = result.value.status;
      errorCode = result.value.errorCode;
      if (outcome === 'completed' && x.own === undefined) enqueue(run.target ?? def.agentType);
    }
    await queue;
    const ownRef = `refs/heads/${x.own ?? runBranch(run.runId)}`;
    const violations = await checkRefs(p.repo.root, refsBefore, (ref) => ref === ownRef);
    if (unitError !== undefined) {
      outcome = 'error';
      errorCode = unitError.code;
    }
    if (violations.length > 0) {
      outcome = 'error';
      errorCode = 'ERR-PRJ-05';
      for (const v of violations) {
        handle.emit(
          'step',
          `Tác tử đổi ref ${v.ref} (${v.before ?? 'chưa có'} → ${v.after ?? 'đã xóa'}); ${v.restored ? 'đã khôi phục' : 'chưa khôi phục, cần người dùng xem'}`,
        );
      }
    }
    if (outcome === 'completed' && def.finish) {
      const finished = await def.finish(x.wt.dir, { ...run, units }, x.ctx);
      if (!finished.ok) {
        outcome = 'error';
        errorCode = finished.error.code;
      } else if (finished.value) {
        for (const u of finished.value) {
          units.push(u);
          handle.addUnit(u);
          handle.emit(
            u.status === 'committed' ? 'unit_committed' : 'unit_rejected',
            u.rejectDetail ? `${u.name}: ${u.rejectDetail}` : u.name,
          );
        }
      }
    }
  } catch {
    outcome = 'error';
    errorCode = 'SYS-01';
  }
  const cost = runCost(x.connection, run.model, usage);
  const final: AgentRun = {
    ...run,
    endedAt: timestamp(deps.clock),
    ...(usage.inputTokens !== undefined ? { inputTokens: usage.inputTokens } : {}),
    ...(usage.outputTokens !== undefined ? { outputTokens: usage.outputTokens } : {}),
    ...(cost.cost !== undefined ? { cost: cost.cost } : {}),
    costNote: cost.costNote,
    outcome,
    ...(outcome === 'error' ? { errorCode: errorCode ?? 'SYS-01' } : {}),
    units,
  };
  await writeRun(p.repo, final, 'agent.end', x.author, deps.commitOptions);
  // Cây phụ của nhánh riêng được giữ: kiểm tra, review và lần giao lại dùng tiếp (TSK-127).
  if (x.own === undefined) await worktreeRemove(p.repo, x.wt);
  rmSync(skillFile, { force: true });
  releaseLock(x.lock, run.runId);
  handle.end(outcome);
  return final;
}

/** Nút Dừng (`stopRun`): kiểm quyền `agent.stop`; lần chạy không đang chạy thì SYS-03. */
export function stopRun(manager: RunManager, actor: Actor, runId: string): Result<void> {
  const allowed = authorize(actor, 'agent.stop');
  if (!allowed.ok) return allowed;
  return manager.stop(runId) ? ok(undefined) : err('SYS-03', { runId });
}
