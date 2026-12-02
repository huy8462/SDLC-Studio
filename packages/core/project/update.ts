/**
 * Đọc và sửa cấu hình dự án (UC-1.2, UC-1.4; FR-PRJ-04, FR-PRJ-09, FR-PRJ-10; mục 5.5 của DDD-00).
 *
 * Mỗi lần sửa có thay đổi tạo đúng một commit kèm một dòng lưu vết `project_config` ghi giá trị cũ
 * và mới của các trường đã đổi (NFR-15). Sửa mà không đổi gì thì không có commit, không có dòng lưu
 * vết (yêu cầu thay đổi số 9). Mã dự án, đường dẫn repo và gói miền không sửa được (FR-PRJ-09).
 */
import { audit } from '../audit/index.js';
import { gateStates, readGateInputs, type GateState } from '../gate/index.js';
import { headCommit, openRepo } from '../git/index.js';
import { readInstallConfig } from '../install/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import { authorizeAndLog } from './authorize.js';
import type { OpenedProject, ProjectContext } from './context.js';
import {
  defaultGates,
  GATE_COUNT,
  RISK_LEVELS,
  type Actor,
  type AgentModelConfig,
  type GateConfig,
  type Project,
  type ProjectParams,
  type ProjectSummary,
  type RiskLevel,
} from './model.js';
import { readProject, readUsers, saveProjectFiles } from './store.js';
import { validateProject } from './schema.js';

/**
 * Giai đoạn đang làm: giai đoạn có số nhỏ nhất mà cổng đã mở và chưa Đã ký; mọi cổng đã ký thì
 * giai đoạn 8.
 */
export function activeStageOf(states: readonly GateState[]): {
  activeStage: number;
  gateStatus: GateState['status'];
} {
  const s =
    states.find((x) => x.status !== 'signed' && x.status !== 'not_open') ??
    states.find((x) => x.status !== 'signed') ??
    states.at(-1);
  return { activeStage: s?.gate ?? 1, gateStatus: s?.status ?? 'not_open' };
}

/**
 * Danh sách dự án mà người dùng có quyền (FR-PRJ-04): dự án trong sổ đăng ký mà người dùng có ít
 * nhất một quyền trong `users.yaml`. Dự án có repo không mở được hoặc tệp hỏng không được liệt kê.
 */
export async function listProjects(
  ctx: Pick<ProjectContext, 'paths'>,
  userId: string,
): Promise<Result<ProjectSummary[]>> {
  const config = await readInstallConfig(ctx.paths);
  if (!config.ok) return config;
  const out: ProjectSummary[] = [];
  for (const ref of config.value.projects) {
    const repo = await openRepo(ref.repoPath);
    if (!repo.ok) continue;
    const project = await readProject(repo.value);
    const users = await readUsers(repo.value);
    if (!project.ok || !users.ok) continue;
    const role = users.value.value.roles.find((r) => r.userId === userId);
    if (role === undefined || role.permissions.length === 0) continue;
    const inputs = await readGateInputs(repo.value, 'HEAD', project.value.value);
    if (!inputs.ok) continue;
    const states = gateStates(inputs.value);
    out.push({
      code: project.value.value.code,
      name: project.value.value.name,
      ...activeStageOf(states),
    });
  }
  return ok(out);
}

/** Cấu hình dự án (điểm cuối `getProject`). Cần quyền đọc. */
export function getProject(opened: OpenedProject, actor: Actor): Result<Project> {
  const allowed = authorizeAndLog({ repo: opened.repo }, actor, 'project.read', 'project');
  return allowed.ok ? ok(opened.project.value) : allowed;
}

/** Dữ liệu vào của `updateProject`: chỉ các trường sửa được. */
export interface ProjectPatch {
  readonly name?: string;
  readonly description?: string;
  readonly riskLevel?: RiskLevel;
  readonly currentPhase?: number;
  readonly params?: ProjectParams;
}

const PATCH_FIELDS = ['name', 'description', 'riskLevel', 'currentPhase', 'params'] as const;

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Commit đầu nhánh, ghi vào `baseCommit` của dòng lưu vết. */
async function baseCommitOf(opened: OpenedProject): Promise<string | undefined> {
  const head = await headCommit(opened.repo);
  return head.ok ? head.value : undefined;
}

async function saveProject(
  ctx: ProjectContext,
  opened: OpenedProject,
  actor: Actor,
  next: Project,
  fields: readonly string[],
  action: string,
  message: string,
): Promise<Result<Project>> {
  const old = opened.project.value as unknown as Record<string, unknown>;
  const neu = next as unknown as Record<string, unknown>;
  const pick = (o: Record<string, unknown>): string =>
    JSON.stringify(Object.fromEntries(fields.map((f) => [f, o[f] ?? null])));
  const baseCommit = await baseCommitOf(opened);
  const entry = audit(actor, 'project_config', fields.join(','), 'ok', {
    clock: ctx.clock,
    ...(baseCommit === undefined ? {} : { baseCommit }),
    oldValue: pick(old),
    newValue: pick(neu),
  });
  const saved = await saveProjectFiles(
    opened.repo,
    {
      project: { value: next, baseBlobHash: opened.project.blobHash },
      actor,
      message,
      action,
      audit: entry,
      ...(ctx.buffer ? { buffer: ctx.buffer } : {}),
    },
    ctx.commitOptions,
  );
  return saved.ok ? ok(next) : saved;
}

/**
 * Cấu hình cổng sau khi đổi mức rủi ro (FR-PRJ-10; TSK-158): cổng chưa Đã ký nhận cấu hình mặc định
 * của mức mới (bắt buộc hay không, vai trò ký); cổng Đã ký hoặc Mở lại giữ nguyên cấu hình để hồ sơ
 * ký đang có không đổi nghĩa. Hàm thuần.
 */
export function gatesForRiskChange(
  current: readonly GateConfig[],
  level: RiskLevel,
  states: readonly Pick<GateState, 'gate' | 'status'>[],
): GateConfig[] {
  const keep = new Set(
    states.filter((s) => s.status === 'signed' || s.status === 'reopened').map((s) => s.gate),
  );
  return defaultGates(level).map((d) => {
    const old = current.find((g) => g.gate === d.gate);
    return keep.has(d.gate) && old !== undefined ? old : d;
  });
}

/**
 * Sửa tên, mô tả, mức rủi ro, pha hiện tại, tham số (điểm cuối `updateProject`). Trường khác (mã,
 * đường dẫn repo, gói miền) bị từ chối với SYS-02. Đổi mức rủi ro áp cấu hình cổng mặc định của mức
 * mới cho các cổng chưa Đã ký (`gatesForRiskChange`), cùng một commit (FR-PRJ-10).
 */
export async function updateProject(
  ctx: ProjectContext,
  opened: OpenedProject,
  actor: Actor,
  patch: ProjectPatch,
): Promise<Result<Project>> {
  const allowed = authorizeAndLog(
    { repo: opened.repo, ...(ctx.buffer ? { buffer: ctx.buffer } : {}), clock: ctx.clock },
    actor,
    'project.update',
    Object.keys(patch).join(',') || 'project',
  );
  if (!allowed.ok) return allowed;
  for (const key of Object.keys(patch)) {
    if (!(PATCH_FIELDS as readonly string[]).includes(key)) return err('SYS-02', { field: key });
  }
  if (patch.riskLevel !== undefined && !RISK_LEVELS.includes(patch.riskLevel)) {
    return err('SYS-02', { field: 'riskLevel' });
  }
  const current = opened.project.value;
  let gates = current.gates;
  if (patch.riskLevel !== undefined && patch.riskLevel !== current.riskLevel) {
    const inputs = await readGateInputs(opened.repo, 'HEAD', current);
    if (!inputs.ok) return inputs;
    gates = gatesForRiskChange(current.gates, patch.riskLevel, gateStates(inputs.value));
  }
  const next: Project = {
    ...current,
    gates,
    ...(patch.name === undefined ? {} : { name: patch.name.trim() }),
    ...(patch.description === undefined ? {} : { description: patch.description }),
    ...(patch.riskLevel === undefined ? {} : { riskLevel: patch.riskLevel }),
    ...(patch.currentPhase === undefined ? {} : { currentPhase: patch.currentPhase }),
    ...(patch.params === undefined ? {} : { params: patch.params }),
  };
  if (next.description === '') delete (next as { description?: string }).description;
  const valid = validateProject(next);
  if (!valid.ok) return err('SYS-02', { field: String(valid.error.params['path'] ?? '') });
  const changed: string[] = PATCH_FIELDS.filter(
    (f) => !same((current as unknown as Record<string, unknown>)[f], next[f]),
  );
  if (!same(current.gates, next.gates)) changed.push('gates');
  if (changed.length === 0) return ok(current);
  return saveProject(
    ctx,
    opened,
    actor,
    next,
    changed,
    'project.update',
    `Sửa cấu hình dự án ${current.code}: ${changed.join(', ')}`,
  );
}

/**
 * Sửa vai trò ký và cổng bắt buộc của từng cổng (điểm cuối `saveGateConfig`). Phải đủ 8 cổng. Từ
 * Pha 4 cổng nhận `required: false` (FR-PRJ-10; TSK-158), ví dụ tắt cổng 4 của dự án không có giao
 * diện ở mức Trung bình. Cổng không bắt buộc vẫn giữ vai trò ký (dùng khi bật lại hoặc vẫn nộp).
 */
export async function saveGateConfig(
  ctx: ProjectContext,
  opened: OpenedProject,
  actor: Actor,
  gates: readonly GateConfig[],
): Promise<Result<Project>> {
  const allowed = authorizeAndLog(
    { repo: opened.repo, ...(ctx.buffer ? { buffer: ctx.buffer } : {}), clock: ctx.clock },
    actor,
    'project.gateConfig',
    'gates',
  );
  if (!allowed.ok) return allowed;
  if (gates.length !== GATE_COUNT) return err('SYS-02', { field: 'gates' });
  const sorted = [...gates].sort((a, b) => a.gate - b.gate);
  const cleaned = sorted.map((g) => ({
    gate: g.gate,
    required: g.required,
    signRoles: g.signRoles.map((r) => r.trim()),
  }));
  const current = opened.project.value;
  const next: Project = { ...current, gates: cleaned };
  const valid = validateProject(next);
  if (!valid.ok) return err('SYS-02', { field: String(valid.error.params['path'] ?? 'gates') });
  if (same(current.gates, cleaned)) return ok(current);
  return saveProject(
    ctx,
    opened,
    actor,
    next,
    ['gates'],
    'project.gateConfig',
    `Sửa vai trò ký của các cổng, dự án ${current.code}`,
  );
}

/**
 * Chọn mô hình cho từng loại tác tử (`saveAgentModels`; FR-AIC-04). Mỗi mô hình phải thuộc
 * `ClaudeConnection.models` (`models`), nếu không: ERR-AIC-04. Một cặp (giai đoạn, loại tác tử)
 * chỉ có một dòng (SYS-02).
 */
export async function saveAgentModels(
  ctx: ProjectContext,
  opened: OpenedProject,
  actor: Actor,
  agentModels: readonly AgentModelConfig[],
  models: readonly string[],
): Promise<Result<Project>> {
  const allowed = authorizeAndLog(
    { repo: opened.repo, ...(ctx.buffer ? { buffer: ctx.buffer } : {}), clock: ctx.clock },
    actor,
    'project.update',
    'agentModels',
  );
  if (!allowed.ok) return allowed;
  const cleaned = [...agentModels]
    .map((m) => ({ stage: m.stage, agentType: m.agentType.trim(), model: m.model.trim() }))
    .sort((a, b) => a.stage - b.stage || (a.agentType < b.agentType ? -1 : 1));
  const keys = cleaned.map((m) => `${m.stage}:${m.agentType}`);
  if (new Set(keys).size !== keys.length) return err('SYS-02', { field: 'agentModels' });
  const outside = cleaned.find((m) => !models.includes(m.model));
  if (outside !== undefined) return err('ERR-AIC-04', { model: outside.model });
  const current = opened.project.value;
  const next: Project = { ...current, agentModels: cleaned };
  const valid = validateProject(next);
  if (!valid.ok) {
    return err('SYS-02', { field: String(valid.error.params['path'] ?? 'agentModels') });
  }
  if (same(current.agentModels ?? [], cleaned)) return ok(current);
  return saveProject(
    ctx,
    opened,
    actor,
    next,
    ['agentModels'],
    'project.update',
    `Chọn mô hình cho tác tử, dự án ${current.code}`,
  );
}
