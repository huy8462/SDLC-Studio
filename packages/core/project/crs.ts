/**
 * Yêu cầu thay đổi của một dự án đã mở (nhóm điểm cuối "Thay đổi" ở mục 6 của DDD-00; TSK-071):
 * ghép kiểm quyền của CMP-05 với CMP-10. Máy chủ web và dòng lệnh gọi các hàm này.
 *
 * Duyệt, từ chối: người không có quyền `signer` bị từ chối ERR-PRJ-05 kèm dòng lưu vết `denied`;
 * có quyền mà không giữ vai trò ký của cổng gốc thì CMP-10 trả ERR-GAT-05.
 */
import {
  approveCr,
  createCr,
  CR_STATUSES,
  editImpact,
  listCrViews,
  previewImpact,
  rejectCr,
  type Cr,
  type CrStatus,
  type CreateCrInput,
  type ImpactLine,
} from '../change/index.js';
import { headCommit } from '../git/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import { authorize, authorizeAndLog } from './authorize.js';
import type { OpenedProject, ProjectContext } from './context.js';
import { projectCache, type TraceOptions } from './documents.js';
import type { Actor } from './model.js';

type Ctx = Pick<ProjectContext, 'paths' | 'clock' | 'buffer' | 'commitOptions' | 'events'>;

async function crsAt(opened: OpenedProject): Promise<Result<Cr[]>> {
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  return listCrViews(opened.repo, head.value, opened.project.value);
}

async function crOf(opened: OpenedProject, code: string): Promise<Result<Cr>> {
  const list = await crsAt(opened);
  if (!list.ok) return list;
  const cr = list.value.find((c) => c.code === code);
  return cr ? ok(cr) : err('SYS-03', { crCode: code });
}

/** `listCrs`: mọi CR kèm trạng thái tính, mới nhất trước; lọc theo trạng thái. Cần quyền đọc. */
export async function listProjectCrs(
  opened: OpenedProject,
  actor: Actor,
  status?: string,
): Promise<Result<Cr[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  if (status !== undefined && !(CR_STATUSES as readonly string[]).includes(status)) {
    return err('SYS-02', { field: 'status' });
  }
  const list = await crsAt(opened);
  if (!list.ok) return list;
  return ok(
    list.value.filter((c) => status === undefined || c.status === (status as CrStatus)).reverse(),
  );
}

/** `getCr`. Không có: SYS-03. Cần quyền đọc. */
export async function getProjectCr(
  opened: OpenedProject,
  actor: Actor,
  code: string,
): Promise<Result<Cr>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  return crOf(opened, code);
}

/** `previewImpact` tại đầu nhánh. Cần quyền `cr.create`. */
export async function previewProjectImpact(
  ctx: Pick<ProjectContext, 'paths'>,
  opened: OpenedProject,
  actor: Actor,
  changedCodes: readonly string[],
  trace: TraceOptions,
): Promise<Result<{ impact: ImpactLine[] }>> {
  const allowed = authorize(actor, 'cr.create');
  if (!allowed.ok) return allowed;
  const r = await previewImpact({ repo: opened.repo, commit: 'HEAD' }, changedCodes, {
    ...trace,
    ...projectCache(ctx, opened),
  });
  return r.ok ? ok({ impact: r.value }) : r;
}

/** `createCr`. Cần quyền `cr.create`. */
export async function createProjectCr(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  input: CreateCrInput,
  trace: TraceOptions,
): Promise<Result<Cr>> {
  const allowed = authorize(actor, 'cr.create');
  if (!allowed.ok) return allowed;
  const r = await createCr(opened.repo, actor, input, {
    ...ctx.commitOptions,
    clock: ctx.clock,
    trace: { ...trace, ...projectCache(ctx, opened) },
  });
  return r.ok ? crOf(opened, r.value.cr.code) : r;
}

/** `editImpact` khi CR còn Mới. Cần quyền `cr.editImpact`. */
export async function editProjectImpact(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  code: string,
  impact: readonly ImpactLine[],
): Promise<Result<Cr>> {
  const allowed = authorize(actor, 'cr.editImpact');
  if (!allowed.ok) return allowed;
  const r = await editImpact(opened.repo, actor, code, impact, ctx.commitOptions);
  return r.ok ? crOf(opened, code) : r;
}

function decider(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  action: 'cr.approve' | 'cr.reject',
  code: string,
) {
  if (actor.roles.includes('signer')) return ok();
  return authorizeAndLog(
    { repo: opened.repo, clock: ctx.clock, ...(ctx.buffer ? { buffer: ctx.buffer } : {}) },
    actor,
    action,
    code,
    { signRoles: actor.signRoles },
  );
}

const decisionOptions = (ctx: Ctx) => ({
  ...ctx.commitOptions,
  clock: ctx.clock,
  ...(ctx.buffer ? { buffer: ctx.buffer } : {}),
});

/** `approveCr` (UC-6.2). */
export async function approveProjectCr(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  code: string,
): Promise<Result<Cr>> {
  const allowed = decider(ctx, opened, actor, 'cr.approve', code);
  if (!allowed.ok) return allowed;
  const r = await approveCr(opened.repo, opened.project.value, actor, code, decisionOptions(ctx));
  if (!r.ok) return r;
  // Sự kiện `cr.approved` (mục 5.8 của DDD-05): lỗi của bộ nghe không làm hỏng việc duyệt.
  await ctx.events?.emitCrApproved({ ctx, opened, actor, cr: r.value.cr, commit: r.value.commit });
  return crOf(opened, code);
}

/** `rejectCr` (UC-6.2). */
export async function rejectProjectCr(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  code: string,
  reason: string,
): Promise<Result<Cr>> {
  const allowed = decider(ctx, opened, actor, 'cr.reject', code);
  if (!allowed.ok) return allowed;
  const r = await rejectCr(
    opened.repo,
    opened.project.value,
    actor,
    code,
    reason,
    decisionOptions(ctx),
  );
  return r.ok ? crOf(opened, code) : r;
}
