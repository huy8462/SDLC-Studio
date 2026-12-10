/**
 * Biên bản diễn tập rollback (FR-S7-11; mục 3.2, 5.5 của DDD-07; TSK-165).
 *
 * - `addRollbackDrill`: người ký giữ vai trò Vận hành của cổng 7. Môi trường phải là môi trường đã
 *   khai báo và không phải production (SYS-02 kèm trường `environment`); `actualMinutes` là số nguyên
 *   lớn hơn 0; `passed` do người thực hiện ghi. Lưu `drills/<nnn>.yaml` bằng một commit.
 * - `listRollbackDrills`: quyền đọc; theo số thứ tự.
 */
import { commit, headCommit } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  readEnvironments,
  type Actor,
  type OpenedProject,
  type ProjectContext,
} from '@sdlc-studio/core/project';

import { BUILD, validateDrill, type RollbackDrill } from './model.js';
import { authorizeOps } from './roles.js';
import { formatS7, nextDrillSeq, readS7Data, s7Path, s7Writes } from './store.js';

type Ctx = Pick<ProjectContext, 'clock' | 'commitOptions'>;

const author = (actor: Actor) => ({ name: actor.displayName, email: actor.email });

export interface DrillInput {
  readonly build?: unknown;
  readonly environment?: unknown;
  readonly performedBy?: unknown;
  readonly date?: unknown;
  readonly actualMinutes?: unknown;
  readonly passed?: unknown;
}

const strip = (d: RollbackDrill & { seq?: number }): RollbackDrill => {
  const { seq, ...rest } = d;
  void seq;
  return rest;
};

/** `addRollbackDrill` (FR-S7-11). */
export async function addRollbackDrill(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  input: DrillInput,
): Promise<Result<RollbackDrill>> {
  const allowed = authorizeOps(actor, opened.project.value);
  if (!allowed.ok) return allowed;
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const drill: RollbackDrill = {
    build: str(input.build),
    environment: str(input.environment),
    performedBy: str(input.performedBy),
    date: str(input.date),
    actualMinutes: typeof input.actualMinutes === 'number' ? input.actualMinutes : NaN,
    passed: input.passed as boolean,
  };
  if (!new RegExp(BUILD).test(drill.build)) return err('SYS-02', { field: 'build' });
  if (drill.performedBy === '') return err('SYS-02', { field: 'performedBy' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(drill.date) || !Number.isFinite(Date.parse(drill.date)))
    return err('SYS-02', { field: 'date' });
  if (!Number.isInteger(drill.actualMinutes) || drill.actualMinutes < 1)
    return err('SYS-02', { field: 'actualMinutes' });
  if (typeof input.passed !== 'boolean') return err('SYS-02', { field: 'passed' });
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const envs = await readEnvironments(opened.repo, head.value);
  if (!envs.ok) return envs;
  const env = envs.value.find((e) => e.name === drill.environment);
  if (env === undefined)
    return err('SYS-02', {
      field: 'environment',
      value: drill.environment,
      reason: 'chưa khai báo',
    });
  if (env.isProduction || env.kind === 'production')
    return err('SYS-02', { field: 'environment', value: env.name, reason: 'production' });
  const valid = validateDrill(drill, {});
  if (!valid.ok) return valid;
  const read = await readS7Data(opened.repo, head.value);
  if (!read.ok) return read;
  const seq = nextDrillSeq(read.value.data.drills);
  const files = s7Writes(read.value, [{ path: s7Path.drill(seq), content: formatS7.drill(drill) }]);
  if (!files.ok) return files;
  const done = await commit(
    opened.repo,
    {
      files: files.value,
      message: `Biên bản diễn tập rollback số ${seq}: bản build ${drill.build}, ${drill.environment}, ${drill.actualMinutes} phút, ${drill.passed ? 'đạt' : 'không đạt'}`,
      trailers: { 'Sdlc-Action': 's7.drill.add' },
      author: author(actor),
    },
    ctx.commitOptions,
  );
  return done.ok ? ok(drill) : done;
}

/** `listRollbackDrills` (FR-S7-11). */
export async function listRollbackDrills(
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<RollbackDrill[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS7Data(opened.repo, head.value);
  return read.ok ? ok(read.value.data.drills.map(strip)) : read;
}
