/**
 * Thao tác cổng trên một dự án đã mở (nhóm điểm cuối "Cổng" và `getStageWorkspace` ở mục 6 của
 * DDD-00; TSK-048): ghép kiểm quyền đọc của CMP-05 với bộ máy cổng CMP-04 và báo cáo CMP-11. Thao
 * tác ghi (nộp, ký, trả lại, xử lý điểm gắn cờ) tự kiểm quyền và vai trò ký trong CMP-04.
 */
import {
  approveSubmission,
  flagsOf,
  gateStates,
  listSignoffs,
  readGateInputs,
  resolveFlag,
  returnSubmission,
  STAGE_PREREQUISITES,
  submitToGate,
  type ApproveInput,
  type Flag,
  type GateEngine,
  type GateRecords,
  type GateState,
  type ResolveInput,
  type ReturnInput,
  type SignOptions,
  type Review,
  type SignoffView,
  type StageWorkspace,
  type SubmitInput,
  type Submission,
} from '../gate/index.js';
import { headCommit } from '../git/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import { gateReport, type GateReportRow } from '../report/gates.js';
import { authorize } from './authorize.js';
import type { OpenedProject, ProjectContext } from './context.js';
import { listProjectDocuments } from './documents.js';
import type { Actor } from './model.js';

type Ctx = Pick<ProjectContext, 'paths' | 'clock' | 'buffer' | 'commitOptions'>;

const options = (ctx: Ctx) => ({
  ...ctx.commitOptions,
  clock: ctx.clock,
  ...(ctx.buffer ? { buffer: ctx.buffer } : {}),
});

/** Số cổng hoặc giai đoạn từ tham số đường dẫn; ngoài 1..8 là SYS-02. */
export function parseGate(value: unknown, name = 'gate'): Result<number> {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 8 ? ok(n) : err('SYS-02', { [name]: String(value) });
}

/** Trạng thái 8 cổng tại đầu nhánh (`listGates`). Cần quyền đọc. */
export async function listProjectGates(
  opened: OpenedProject,
  actor: Actor,
  engine: Pick<GateEngine, 'activeCrs'> = {},
): Promise<Result<GateState[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const inputs = await readGateInputs(opened.repo, 'HEAD', opened.project.value, engine.activeCrs);
  return inputs.ok ? ok(gateStates(inputs.value)) : inputs;
}

/**
 * Không gian làm việc của giai đoạn (`getStageWorkspace`): trạng thái cổng, tài liệu của giai đoạn,
 * tài liệu Đã ký của các giai đoạn đứng ngay trước làm đầu vào. Cần quyền đọc.
 */
export async function getProjectStageWorkspace(
  ctx: Pick<ProjectContext, 'paths'>,
  opened: OpenedProject,
  actor: Actor,
  stage: number,
  engine: Pick<GateEngine, 'activeCrs'> & { readonly agentTypes?: readonly string[] } = {},
): Promise<Result<StageWorkspace>> {
  const gates = await listProjectGates(opened, actor, engine);
  if (!gates.ok) return gates;
  const gate = gates.value.find((g) => g.gate === stage);
  if (gate === undefined) return err('SYS-02', { stage });
  const docs = await listProjectDocuments(ctx, opened, actor);
  if (!docs.ok) return docs;
  const before = new Set(
    Object.entries(STAGE_PREREQUISITES)
      .filter(([k]) => Number(k.split('.')[0]) === stage)
      .flatMap(([, v]) => v),
  );
  return ok({
    stage,
    gate,
    inputs: docs.value.filter((d) => before.has(d.stage) && d.status === 'signed'),
    documents: docs.value.filter((d) => d.stage === stage),
    agentTypes: [...(engine.agentTypes ?? [])],
  });
}

/** Nộp vào cổng (`submitToGate`). */
export function submitProjectGate(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  input: SubmitInput,
  engine: GateEngine,
): Promise<Result<Submission>> {
  return submitToGate(opened.repo, opened.project.value, actor, input, engine, options(ctx)).then(
    (r) => (r.ok ? ok(r.value.submission) : r),
  );
}

async function recordsOf(opened: OpenedProject, actor: Actor, gate: number) {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const inputs = await readGateInputs(opened.repo, 'HEAD', opened.project.value);
  if (!inputs.ok) return inputs;
  const i = inputs.value.find((x) => x.gate === gate);
  return i ? ok(i.records) : err('SYS-02', { gate });
}

/** Các lần nộp của một cổng, mới nhất trước (`listSubmissions`). Cần quyền đọc. */
export async function listProjectSubmissions(
  opened: OpenedProject,
  actor: Actor,
  gate: number,
): Promise<Result<Submission[]>> {
  const r = await recordsOf(opened, actor, gate);
  return r.ok ? ok([...r.value.submissions].reverse().map((s) => withReturn(s, r.value))) : r;
}

/** Lần nộp kèm bản ghi trả lại khi có (FR-GAT-08: người soạn thấy lý do trả lại). */
function withReturn(s: Submission, records: GateRecords): Submission {
  const returned = records.returns.get(s.seq);
  return returned ? { ...s, returned } : s;
}

/** Một lần nộp (`getSubmission`). Không có thì SYS-03. */
export async function getProjectSubmission(
  opened: OpenedProject,
  actor: Actor,
  gate: number,
  seq: number,
): Promise<Result<Submission>> {
  const r = await recordsOf(opened, actor, gate);
  if (!r.ok) return r;
  const s = r.value.submissions.find((x) => x.seq === seq);
  return s ? ok(withReturn(s, r.value)) : err('SYS-03', { gate, seq });
}

/** Điểm gắn cờ của lần nộp kèm cách xử lý hiện tại (`getReview`). Chưa có review thì SYS-03. */
export async function getProjectReview(
  opened: OpenedProject,
  actor: Actor,
  gate: number,
  seq: number,
): Promise<Result<Review>> {
  const r = await recordsOf(opened, actor, gate);
  if (!r.ok) return r;
  const review = r.value.reviews.get(seq);
  return review
    ? ok({ runId: review.runId, flags: flagsOf(r.value, seq) })
    : err('SYS-03', { gate, seq });
}

export function approveProjectSubmission(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  input: ApproveInput,
  extra: Pick<SignOptions, 'flagApplies'> = {},
) {
  return approveSubmission(opened.repo, opened.project.value, actor, input, {
    ...options(ctx),
    ...extra,
  });
}

export function returnProjectSubmission(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  input: ReturnInput,
) {
  return returnSubmission(opened.repo, opened.project.value, actor, input, options(ctx));
}

export function resolveProjectFlag(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  input: ResolveInput,
): Promise<Result<Flag>> {
  return resolveFlag(opened.repo, opened.project.value, actor, input, options(ctx)).then((r) =>
    r.ok ? ok(r.value.flag) : r,
  );
}

/** Lịch sử hồ sơ ký kèm hiệu lực (`listSignoffs`). Cần quyền đọc. */
export async function listProjectSignoffs(
  opened: OpenedProject,
  actor: Actor,
  gate: number,
): Promise<Result<SignoffView[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  return listSignoffs(opened.repo, opened.project.value, gate);
}

/** Báo cáo cổng (`getGateReport`). Cần quyền đọc. */
export async function getProjectGateReport(
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<{ rows: GateReportRow[] }>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  return gateReport(opened.repo, opened.project.value, undefined, head.value);
}
