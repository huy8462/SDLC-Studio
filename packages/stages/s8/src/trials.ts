/**
 * Kết quả chạy thử runbook (mục 4, 5.2 của DDD-08; FR-S8-04, FR-S8-15; BR-S8-21; TSK-170).
 *
 * - `addTrialRun`: người ký giữ vai trò Vận hành của cổng 8. Mục OPS phải tồn tại và là loại thao tác
 *   (SYS-02 trường `ops`); môi trường đã khai báo và không phải production (ERR-S8-02); kết quả Không
 *   đạt cần ghi chú. Hệ thống tự ghi `contentHash` (mã băm hiện tại của mục) và `runBy` (người gọi).
 *   Không sửa, không xóa; chạy lại thì ghi bản mới.
 * - `trialState`: bản ghi mới nhất (ngày lớn nhất, cùng ngày thì số lớn nhất) quyết định trạng thái;
 *   còn hiệu lực khi Đạt và mã băm trùng mã băm hiện tại.
 * - `listTrialRuns` trả kèm cờ "đã lệch mã băm" (`stale`); `listOpsItems` trả mục OPS kèm trạng thái.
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

import {
  BUILD,
  validateTrialRun,
  type ListedTrialRun,
  type TrialRun,
  type TrialState,
} from './model.js';
import { readOpsItems, type OpsItem } from './ops.js';
import { authorizeOps8 } from './roles.js';
import {
  formatS8,
  nextTrialSeq,
  readS8Data,
  s8Path,
  s8Writes,
  type NumberedTrial,
} from './store.js';

type Ctx = Pick<ProjectContext, 'clock' | 'commitOptions'>;

const author = (actor: Actor) => ({ name: actor.displayName, email: actor.email });

/** Bản ghi mới nhất của một mục: ngày lớn nhất, cùng ngày thì số thứ tự lớn nhất. Hàm thuần. */
export function latestTrial(
  trials: readonly NumberedTrial[],
  ops: string,
): NumberedTrial | undefined {
  return trials
    .filter((t) => t.ops === ops)
    .sort((a, b) => a.date.localeCompare(b.date) || a.seq - b.seq)
    .at(-1);
}

/** Trạng thái chạy thử của mục OPS loại thao tác (mục 4 của DDD-08; BR-S8-21). Hàm thuần. */
export function trialState(
  trials: readonly NumberedTrial[],
  ops: string,
  currentHash: string,
): TrialState {
  const last = latestTrial(trials, ops);
  if (last === undefined) return 'not_run';
  if (!last.passed) return 'failed';
  return last.contentHash === currentHash ? 'passed' : 'rerun_needed';
}

/** `trialValid(ops)` của mục 5.2. */
export const trialValid = (
  trials: readonly NumberedTrial[],
  ops: string,
  currentHash: string,
): boolean => trialState(trials, ops, currentHash) === 'passed';

/** Mục OPS kèm trạng thái chạy thử. Hàm thuần. */
export function withTrialState(
  items: readonly OpsItem[],
  trials: readonly NumberedTrial[],
): OpsItem[] {
  return items.map((i) =>
    i.kind === 'operation' ? { ...i, trialState: trialState(trials, i.code, i.hash) } : i,
  );
}

export interface TrialInput {
  readonly ops?: unknown;
  readonly environment?: unknown;
  readonly build?: unknown;
  readonly date?: unknown;
  readonly passed?: unknown;
  readonly note?: unknown;
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** `addTrialRun` (FR-S8-04, FR-S8-15). */
export async function addTrialRun(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  input: TrialInput,
): Promise<Result<ListedTrialRun>> {
  const allowed = authorizeOps8(actor, opened.project.value);
  if (!allowed.ok) return allowed;
  const opsCode = str(input.ops);
  const build = str(input.build);
  const date = str(input.date);
  const note = str(input.note);
  if (!new RegExp(BUILD).test(build)) return err('SYS-02', { field: 'build' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)))
    return err('SYS-02', { field: 'date' });
  if (typeof input.passed !== 'boolean') return err('SYS-02', { field: 'passed' });
  if (!input.passed && note === '')
    return err('SYS-02', { field: 'note', reason: 'bắt buộc khi Không đạt' });
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const envs = await readEnvironments(opened.repo, head.value);
  if (!envs.ok) return envs;
  const env = envs.value.find((e) => e.name === str(input.environment));
  if (env === undefined)
    return err('SYS-02', {
      field: 'environment',
      value: str(input.environment),
      reason: 'chưa khai báo',
    });
  if (env.isProduction || env.kind === 'production')
    return err('ERR-S8-02', { environment: env.name });
  const items = await readOpsItems(opened.repo, head.value, opened.project.value.sourceLanguage);
  if (!items.ok) return items;
  const item = items.value.find((i) => i.code === opsCode);
  if (item === undefined)
    return err('SYS-02', { field: 'ops', value: opsCode, reason: 'không có mục OPS' });
  if (item.kind !== 'operation')
    return err('SYS-02', {
      field: 'ops',
      value: opsCode,
      reason: 'mục loại tham khảo không chạy thử',
    });
  const trial: TrialRun = {
    ops: opsCode,
    contentHash: item.hash,
    runBy: actor.userId,
    date,
    environment: env.name,
    build,
    passed: input.passed,
    ...(note === '' ? {} : { note }),
  };
  const valid = validateTrialRun(trial, {});
  if (!valid.ok) return valid;
  const read = await readS8Data(opened.repo, head.value);
  if (!read.ok) return read;
  const seq = nextTrialSeq(read.value.data.trials);
  const files = s8Writes(read.value, [{ path: s8Path.trial(seq), content: formatS8.trial(trial) }]);
  if (!files.ok) return files;
  const done = await commit(
    opened.repo,
    {
      files: files.value,
      message: `Kết quả chạy thử ${opsCode} số ${seq}: bản build ${build}, ${env.name}, ${trial.passed ? 'đạt' : 'không đạt'}`,
      trailers: { 'Sdlc-Action': 's8.trial.add' },
      author: author(actor),
    },
    ctx.commitOptions,
  );
  return done.ok ? ok({ ...trial, seq, stale: false }) : done;
}

/** `listTrialRuns` (FR-S8-04): kết quả theo số thứ tự, kèm cờ đã lệch mã băm. */
export async function listTrialRuns(
  opened: OpenedProject,
  actor: Actor,
  opsCode?: string,
): Promise<Result<ListedTrialRun[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS8Data(opened.repo, head.value);
  if (!read.ok) return read;
  const items = await readOpsItems(opened.repo, head.value, opened.project.value.sourceLanguage);
  if (!items.ok) return items;
  const hash = new Map(items.value.map((i) => [i.code, i.hash]));
  return ok(
    read.value.data.trials
      .filter((t) => opsCode === undefined || opsCode === '' || t.ops === opsCode)
      .map((t) => ({ ...t, stale: t.contentHash !== hash.get(t.ops) })),
  );
}

/** `listOpsItems`: mục OPS của bản ngôn ngữ gốc kèm trạng thái chạy thử (SCR-74, SCR-76). */
export async function listOpsItems(
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<OpsItem[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const items = await readOpsItems(opened.repo, head.value, opened.project.value.sourceLanguage);
  if (!items.ok) return items;
  const read = await readS8Data(opened.repo, head.value);
  if (!read.ok) return read;
  return ok(withTrialState(items.value, read.value.data.trials));
}
