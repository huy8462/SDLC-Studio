/**
 * Phần đọc, ghi dùng chung của kế hoạch triển khai (`plan.ts`), bản sửa đổi (`revision.ts`) và dấu cần
 * rà lại (`drift.ts`): dữ liệu giai đoạn 5 kèm mô hình thiết kế ở đầu nhánh, vai trò ký, một commit.
 */
import type { AuditEntry } from '@sdlc-studio/core/audit';
import { buildGateSnapshot } from '@sdlc-studio/core/gate';
import { commit, headCommit, type CommitFile } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import {
  projectCache,
  type Actor,
  type OpenedProject,
  type Project,
  type ProjectContext,
} from '@sdlc-studio/core/project';

import type { Link } from '@sdlc-studio/core/trace';

import { designModel, type DesignModel } from './coverage.js';
import type { Task, WorkPlan } from './model.js';
import { readS5Data, type S5Data } from './store.js';

export type Ctx = Pick<ProjectContext, 'paths' | 'commitOptions'>;

const TECH_LEAD = /trưởng nhóm kỹ thuật|tech(nical)? lead/i;
const DEVELOPER = /lập trình viên|developer/i;

/** Vai trò ký của cổng 5 khớp `pattern`; không vai trò nào khớp thì mọi vai trò ký của cổng 5. */
function gate5Roles(project: Pick<Project, 'gates'>, pattern: RegExp): string[] {
  const roles = project.gates.find((g) => g.gate === 5)?.signRoles ?? [];
  const matched = roles.filter((r) => pattern.test(r));
  return matched.length > 0 ? matched : [...roles];
}

/** Vai trò ký được duyệt kế hoạch: Trưởng nhóm kỹ thuật của cổng 5, không có thì mọi vai trò ký của cổng 5. */
export const techLeadSignRoles = (project: Pick<Project, 'gates'>): string[] =>
  gate5Roles(project, TECH_LEAD);

/** Vai trò ký được nhận, trả lại TSK và xác nhận đã rà: Lập trình viên hoặc Trưởng nhóm kỹ thuật. */
export const developerSignRoles = (project: Pick<Project, 'gates'>): string[] =>
  gate5Roles(project, new RegExp(`${TECH_LEAD.source}|${DEVELOPER.source}`, 'i'));

export interface PlanContext {
  readonly head: string;
  readonly data: S5Data;
  readonly model: DesignModel;
  readonly cmps: ReadonlySet<string>;
  /** Liên kết của chỉ mục (truy vết FR xuống BR). */
  readonly links: readonly Pick<Link, 'from' | 'to'>[];
}

/** Dữ liệu giai đoạn 5, mô hình thiết kế và mã CMP ở đầu nhánh. */
export async function planContext(ctx: Ctx, opened: OpenedProject): Promise<Result<PlanContext>> {
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const data = await readS5Data(opened.repo, head.value);
  if (!data.ok) return data;
  const snap = await buildGateSnapshot(opened.repo, head.value, 5, projectCache(ctx, opened));
  if (!snap.ok) return snap;
  const s = snap.value;
  const model = designModel(
    s.index,
    s.data.get('docs/DDD/_data/entities.yaml'),
    s.data.get('docs/DDD/_data/endpoints.yaml'),
  );
  const cmps = new Set(
    s.index.codes.filter((c) => c.type === 'CMP' && c.status === 'active').map((c) => c.code),
  );
  return ok({ head: head.value, data: data.value, model, cmps, links: s.index.links });
}

export const tasksOf = (data: S5Data): Task[] => [...data.tasks.values()];

export function planOf(data: S5Data, batch: string): Result<WorkPlan> {
  const plan = data.plans.get(batch);
  return plan ? ok(plan) : err('SYS-03', { planId: batch });
}

/** Thời điểm theo RFC 3339 không phần nghìn giây. */
export const isoSeconds = (d: Date): string => d.toISOString().replace(/\.\d{3}Z$/, 'Z');

export interface S5Write {
  readonly files: readonly CommitFile[];
  readonly deletes?: readonly string[];
  readonly audit?: readonly AuditEntry[];
  readonly message: string;
  readonly action: string;
  readonly trailers?: Readonly<Record<string, string>>;
}

/** Một commit của giai đoạn 5 với `Sdlc-Action`; trả commit đầu nhánh sau khi ghi. */
export async function writeS5(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  w: S5Write,
): Promise<Result<string>> {
  const byPath = new Map<string, string>();
  for (const e of w.audit ?? []) byPath.set(e.path, (byPath.get(e.path) ?? '') + e.line);
  const done = await commit(
    opened.repo,
    {
      files: w.files,
      ...(w.deletes && w.deletes.length > 0 ? { deletes: w.deletes } : {}),
      ...(byPath.size > 0 ? { appends: [...byPath].map(([path, text]) => ({ path, text })) } : {}),
      message: w.message,
      trailers: { 'Sdlc-Action': w.action, ...w.trailers },
      author: { name: actor.displayName, email: actor.email },
    },
    ctx.commitOptions,
  );
  return done.ok ? ok(done.value.commit) : done;
}
