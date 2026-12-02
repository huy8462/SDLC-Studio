/**
 * Tác tử của giai đoạn 5, phần lập kế hoạch (mục 2.2, 5.1 của DDD-05; TSK-123; FR-S5-01, FR-S5-02,
 * FR-S5-17): tác tử `plan` với skill `work-plan` ghi đúng một tệp `plan.json` trong cây làm việc của lần
 * chạy; CMP-25 kiểm lược đồ, kiểm mọi mã và mục thiết kế tồn tại, rồi tạo kế hoạch `draft` (`version`
 * 1, `baselineCommit` là commit đầu nhánh chính lúc chạy) và các TSK `new` với mã cấp theo bộ đếm `TSK`,
 * trong một commit. `plan.json` sai thì lần chạy lỗi và không tạo tệp nào.
 *
 * Đích (`target`) của lần chạy là mã đợt `P<pha>`; FR của đợt là FR có cột Pha bằng pha đó. Kế hoạch
 * của đợt đã có thì phải còn `draft`: lần chạy mới thay TSK cũ của đợt (chuyển `not_applicable`, mã không
 * tái sử dụng). Điều kiện trước: cổng 3 và cổng 4 Đã ký (ERR-GAT-01).
 *
 * Bảng tính sẵn (FR, mục thiết kế, CMP, TSK đã có, cây thư mục mã nguồn) ghi ra một tệp YAML trong thư
 * mục tạm riêng của lần chạy, ngoài repo, như bảng tính sẵn của giai đoạn 6.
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

import type { AgentDefinition, DefinitionContext } from '@sdlc-studio/core/agent';
import { COUNTERS_PATH, formatCounters, readCounters } from '@sdlc-studio/core/docstore';
import { buildGateSnapshot, gateView, type GateSnapshot } from '@sdlc-studio/core/gate';
import { commit, listFiles, type CommitFile } from '@sdlc-studio/core/git';
import { compileSchema, err, ok, stringifyYaml, type Result } from '@sdlc-studio/core/kernel';

import { CODE_DEFINITION } from './assign.js';
import { readOpenDefects, type OpenDefect } from './open-defects.js';
import { TASK_REVIEW_DEFINITION } from './review.js';
import {
  designItems,
  designKind,
  designModel,
  planCoverage,
  type DesignModel,
} from './coverage.js';
import {
  STEP_SCHEMA,
  TASK_LAYERS,
  WORK_PLAN_SCHEMA,
  type Task,
  type TaskLayer,
  type TaskStep,
  type WorkPlan,
} from './model.js';
import { applyPlanEdit, applyTaskEdits, live, numberOf, tskCode, without } from './plan-edit.js';
import { formatPlan, formatTask, planPath, readS5Data, S5_DIR, taskPath } from './store.js';

export const S5_SKILLS = ['work-plan', 'code-task', 'review-task'] as const;
export type S5Skill = (typeof S5_SKILLS)[number];

/** Nội dung `skills/<tên>/SKILL.md` của gói giai đoạn 5. */
export function readSkill(name: S5Skill): string {
  return readFileSync(new URL(`../skills/${name}/SKILL.md`, import.meta.url), 'utf8');
}

export const PLAN_AGENT = 'plan';
export const PLAN_FILE = 'plan.json';
export const PLAN_INPUT_FILE = 'bang-tinh-san-ke-hoach.yaml';
const DOC_DIRS = ['docs/SRS', 'docs/TSD', 'docs/DDD', 'docs/UIUX'];
const BATCH = /^P([0-9]+)$/;

// ---------------------------------------------------------------- plan.json (hàm thuần)

export interface PlanJsonTask {
  readonly ref: string;
  readonly description: string;
  readonly layer: TaskLayer;
  readonly milestone?: string;
  readonly cmp: string;
  readonly frCodes?: readonly string[];
  readonly defCodes?: readonly string[];
  readonly designRefs?: readonly string[];
  readonly dependsOn?: readonly string[];
  readonly steps: readonly TaskStep[];
  readonly doneCriteria: string;
}

export interface PlanJson {
  readonly approach: string;
  readonly buildOrder: readonly TaskLayer[];
  readonly milestones?: readonly string[];
  readonly risks?: string;
  readonly deferred?: WorkPlan['deferred'];
  readonly tasks: readonly PlanJsonTask[];
}

const TEXT = { type: 'string', minLength: 1 } as const;
const CODES = {
  type: 'array',
  items: { type: 'string', pattern: '^[A-Z][A-Z0-9]*(-[A-Z0-9]+)+$' },
};
const P = WORK_PLAN_SCHEMA.properties;

export const PLAN_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['approach', 'buildOrder', 'tasks'],
  properties: {
    approach: P.approach,
    buildOrder: P.buildOrder,
    milestones: P.milestones,
    risks: P.risks,
    deferred: P.deferred,
    tasks: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['ref', 'description', 'layer', 'cmp', 'steps', 'doneCriteria'],
        properties: {
          ref: { type: 'string', pattern: '^[A-Za-z0-9_-]{1,40}$' },
          description: TEXT,
          layer: { enum: [...TASK_LAYERS] },
          milestone: { type: 'string', minLength: 1, maxLength: 100 },
          cmp: { type: 'string', pattern: '^CMP-[0-9]{2,3}$' },
          frCodes: CODES,
          defCodes: CODES,
          designRefs: { type: 'array', items: TEXT },
          dependsOn: { type: 'array', items: TEXT },
          steps: { type: 'array', minItems: 1, items: STEP_SCHEMA },
          doneCriteria: TEXT,
        },
      },
    },
  },
} as const;
const validatePlanJson = compileSchema<PlanJson>(PLAN_JSON_SCHEMA);

/** Đọc và kiểm lược đồ `plan.json` trong cây làm việc. Không có, không phải JSON, sai lược đồ: SYS-01. */
export function readPlanJson(dir: string): Result<PlanJson> {
  const path = join(dir, PLAN_FILE);
  if (!existsSync(path)) return err('SYS-01', { file: PLAN_FILE, reason: 'missing' });
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(path, 'utf8')) as unknown;
  } catch {
    return err('SYS-01', { file: PLAN_FILE, reason: 'json' });
  }
  return validatePlanJson(data, { code: 'SYS-01', file: PLAN_FILE });
}

/** Mã đang có hiệu lực trong chỉ mục (để kiểm mã trong `plan.json`). */
export interface KnownCodes {
  has(code: string): boolean;
}

export interface PlanBuild {
  readonly plan: WorkPlan;
  /** TSK của đợt sau khi tạo (TSK cũ của kế hoạch nháp chuyển `not_applicable`). */
  readonly tasks: readonly Task[];
  readonly created: readonly string[];
  readonly lastNumber: number;
}

/**
 * Kế hoạch `draft` và TSK `new` từ `plan.json`: kiểm mã FR, DEF, CMP, BR trong bước, mục thiết kế,
 * phụ thuộc (tên tạm trong tệp hoặc mã TSK còn sống); sai thì SYS-02 kèm vị trí `tasks/<i>/<trường>`.
 * Tên tạm được đổi thành mã sẽ cấp (kế tiếp bộ đếm và mọi mã đã có, theo thứ tự trong tệp). Hàm thuần.
 */
export function planFromJson(
  json: PlanJson,
  base: {
    readonly batch: string;
    readonly frCodes: readonly string[];
    /** DEF đang mở của dự án mà đợt nhận (TSK-150). */
    readonly defCodes?: readonly string[];
    readonly baselineCommit: string;
    readonly all: readonly Task[];
    readonly counter: number;
    readonly codes: KnownCodes;
    readonly model: DesignModel;
  },
): Result<PlanBuild> {
  const bad = (field: string, reason: string) => err('SYS-02', { file: PLAN_FILE, field, reason });
  const start = Math.max(base.counter, ...base.all.map((t) => numberOf(t.code)), 0);
  const refs = new Map<string, string>();
  for (const [i, t] of json.tasks.entries()) {
    if (refs.has(t.ref)) return bad(`tasks/${i}/ref`, `${t.ref} trùng`);
    refs.set(t.ref, tskCode(start + i + 1));
  }
  const liveCodes = new Set(base.all.filter(live).map((t) => t.code));
  const input: Record<string, unknown>[] = [];
  for (const [i, t] of json.tasks.entries()) {
    const unknown = (xs: readonly string[] | undefined) =>
      (xs ?? []).filter((c) => !base.codes.has(c));
    for (const field of ['frCodes', 'defCodes'] as const) {
      const u = unknown(t[field]);
      if (u.length > 0) return bad(`tasks/${i}/${field}`, `mã không có: ${u.join(', ')}`);
    }
    if (!base.codes.has(t.cmp)) return bad(`tasks/${i}/cmp`, `mã không có: ${t.cmp}`);
    for (const [j, s] of t.steps.entries()) {
      const u = unknown(s.brCodes);
      if (u.length > 0) return bad(`tasks/${i}/steps/${j}/brCodes`, `mã không có: ${u.join(', ')}`);
    }
    const refsBad = (t.designRefs ?? []).filter((r) => designKind(base.model, r) === undefined);
    if (refsBad.length > 0)
      return bad(`tasks/${i}/designRefs`, `mục thiết kế không có: ${refsBad.join(', ')}`);
    const deps: string[] = [];
    for (const d of t.dependsOn ?? []) {
      const code = refs.get(d) ?? (liveCodes.has(d) ? d : undefined);
      if (code === undefined) return bad(`tasks/${i}/dependsOn`, `${d} không có`);
      deps.push(code);
    }
    input.push({
      ...without(t, ['ref', 'dependsOn']),
      ...(deps.length > 0 ? { dependsOn: deps } : {}),
    });
  }
  const draft: WorkPlan = {
    batch: base.batch,
    frCodes: base.frCodes,
    ...(base.defCodes !== undefined && base.defCodes.length > 0 ? { defCodes: base.defCodes } : {}),
    version: 1,
    status: 'draft',
    approach: json.approach,
    buildOrder: json.buildOrder,
    baselineCommit: base.baselineCommit,
  };
  const plan = applyPlanEdit(
    draft,
    {
      approach: json.approach,
      buildOrder: json.buildOrder,
      ...(json.milestones !== undefined ? { milestones: json.milestones } : {}),
      ...(json.risks !== undefined ? { risks: json.risks } : {}),
      ...(json.deferred !== undefined ? { deferred: json.deferred } : {}),
    },
    base.model,
  );
  if (!plan.ok) return plan;
  const edits = applyTaskEdits(plan.value, base.all, input, base.counter);
  if (!edits.ok) return edits;
  return ok({
    plan: plan.value,
    tasks: edits.value.tasks,
    created: edits.value.created,
    lastNumber: edits.value.lastNumber,
  });
}

// ---------------------------------------------------------------- bảng tính sẵn (hàm thuần)

export interface PlanInputs {
  readonly commit: string;
  readonly batch: string;
  readonly phase: number;
  readonly frCodes: readonly string[];
  readonly designItems: readonly { kind: string; ref: string; covered: boolean }[];
  readonly cmps: readonly { code: string; frs: readonly string[] }[];
  readonly tasks: readonly { code: string; batch: string; status: string; description: string }[];
  /** DEF đang mở của dự án (TSK-150): đợt nhận vào `defCodes`, mỗi DEF cần sửa có TSK. */
  readonly defects: readonly OpenDefect[];
  readonly sourceTree: readonly string[];
}

/** FR của đợt: FR còn hiệu lực có cột Pha bằng pha của đợt, theo thứ tự khai báo. */
export function batchFrCodes(model: DesignModel, phase: number): string[] {
  return [...model.frPhase].filter(([, p]) => p === phase).map(([c]) => c);
}

/** Thư mục mã nguồn (tối đa hai mức) từ danh sách tệp; bỏ `docs/`, `.sdlc/`, thư mục ẩn. */
export function sourceTreeOf(paths: readonly string[]): string[] {
  const dirs = new Set<string>();
  for (const p of paths) {
    const parts = p.split('/');
    if (parts.length < 2 || parts[0] === 'docs' || (parts[0] ?? '').startsWith('.')) continue;
    dirs.add(`${parts[0]}/`);
    if (parts.length > 2) dirs.add(`${parts[0]}/${parts[1]}/`);
  }
  return [...dirs].sort();
}

/** Bảng tính sẵn từ ảnh chụp cổng 5 và TSK hiện có. Hàm thuần. */
export function planInputsOf(
  snap: Pick<GateSnapshot, 'commit' | 'index' | 'data'>,
  batch: string,
  tasks: readonly Task[],
  paths: readonly string[],
  defects: readonly OpenDefect[] = [],
): PlanInputs {
  const model = designModel(
    snap.index,
    snap.data.get('docs/DDD/_data/entities.yaml'),
    snap.data.get('docs/DDD/_data/endpoints.yaml'),
  );
  const phase = Number(BATCH.exec(batch)?.[1] ?? -1);
  const frCodes = batchFrCodes(model, phase);
  const plan = { batch, frCodes, deferred: [] };
  const rows = planCoverage(plan, tasks, model).rows;
  const items = designItems(plan, tasks, model).map((i) => ({
    ...i,
    covered: (rows.find((r) => r.ref === i.ref)?.earlier.length ?? 0) > 0,
  }));
  const cmps = snap.index.codes
    .filter(
      (c) => c.type === 'CMP' && c.status === 'active' && c.language === snap.index.sourceLanguage,
    )
    .map((c) => ({
      code: c.code,
      frs: [
        ...new Set(
          snap.index.links
            .filter((l) => l.from === c.code && l.to.startsWith('FR-'))
            .map((l) => l.to),
        ),
      ],
    }));
  return {
    commit: snap.commit,
    batch,
    phase,
    frCodes,
    designItems: items,
    cmps,
    tasks: tasks
      .filter((t) => t.batch !== batch)
      .map((t) => ({ code: t.code, batch: t.batch, status: t.status, description: t.description })),
    defects,
    sourceTree: sourceTreeOf(paths),
  };
}

const INPUT_HEADER = [
  '# Bảng tính sẵn cho tác tử plan (mục 5.1 của DDD-05). Chỉ đọc.',
  '# frCodes: FR của đợt; mỗi FR phải có TSK.',
  '# designItems: mục thiết kế của đợt; covered: true khi đã có TSK Đã nhận ở đợt khác.',
  '# cmps: thành phần CMP kèm FR được gán; tasks: TSK của các đợt khác; sourceTree: thư mục mã nguồn.',
  '# defects: DEF đang mở của dự án; đợt nhận các DEF này (defCodes), DEF cần sửa có TSK với defCodes.',
];

export const formatPlanInputs = (p: PlanInputs): string =>
  `${INPUT_HEADER.join('\n')}\n${stringifyYaml(p)}`;

// ---------------------------------------------------------------- tệp tạm của lần chạy

const INPUT_DIRS = new WeakMap<DefinitionContext, string>();
const LIVE = new Set<string>();
let exitHook = false;

function dropInput(ctx: DefinitionContext): void {
  const dir = INPUT_DIRS.get(ctx);
  if (dir === undefined) return;
  rmSync(dir, { recursive: true, force: true });
  LIVE.delete(dir);
  INPUT_DIRS.delete(ctx);
}

async function writePlanInput(ctx: DefinitionContext): Promise<Result<string>> {
  const batch = ctx.target ?? '';
  const snap = await buildGateSnapshot(ctx.repo, ctx.commit, 5);
  if (!snap.ok) return snap;
  const data = await readS5Data(ctx.repo, ctx.commit);
  if (!data.ok) return data;
  const files = await listFiles(ctx.repo, ctx.commit, []);
  if (!files.ok) return files;
  const defects = await readOpenDefects(ctx.repo, ctx.commit);
  if (!defects.ok) return defects;
  const inputs = planInputsOf(
    snap.value,
    batch,
    [...data.value.tasks.values()],
    files.value.map((f) => f.path),
    defects.value,
  );
  dropInput(ctx);
  if (!exitHook) {
    exitHook = true;
    process.once('exit', () => {
      for (const d of LIVE) rmSync(d, { recursive: true, force: true });
    });
  }
  // Dạng dài: `%TEMP%` trên Windows có thể ở dạng 8.3, còn `--add-dir` luôn dạng dài.
  const dir = realpathSync.native(mkdtempSync(join(tmpdir(), `sdlc-s5-${process.pid}-`)));
  INPUT_DIRS.set(ctx, dir);
  LIVE.add(dir);
  const path = join(dir, PLAN_INPUT_FILE);
  writeFileSync(path, formatPlanInputs(inputs));
  return ok(path);
}

// ---------------------------------------------------------------- điều kiện trước, kết thúc

/** Đích là mã đợt; cổng 3, 4 Đã ký (ERR-GAT-01); kế hoạch của đợt chưa có hoặc còn `draft` (ERR-S5-10). */
export async function planPrecondition(ctx: DefinitionContext): Promise<Result<void>> {
  const batch = ctx.target ?? '';
  if (!BATCH.test(batch)) return err('SYS-02', { target: batch, reason: 'đích là mã đợt P<pha>' });
  const view = await gateView(ctx.repo, ctx.project, undefined, ctx.commit);
  if (!view.ok) return view;
  const missing = [3, 4].filter((g) => !view.value.okOf(g));
  if (missing.length > 0) return err('ERR-GAT-01', { gate: 5, missingGates: missing.join(', ') });
  const data = await readS5Data(ctx.repo, ctx.commit);
  if (!data.ok) return data;
  const plan = data.value.plans.get(batch);
  if (plan !== undefined && plan.status !== 'draft')
    return err('ERR-S5-10', { batch, reason: 'kế hoạch của đợt đã duyệt; mở bản sửa đổi để sửa' });
  return ok(undefined);
}

/** Đọc `plan.json`, tạo kế hoạch và TSK trong một commit trên nhánh chính. */
export async function finishPlan(
  dir: string,
  runId: string,
  ctx: DefinitionContext,
): Promise<Result<PlanBuild>> {
  const json = readPlanJson(dir);
  if (!json.ok) return json;
  const batch = ctx.target ?? '';
  const snap = await buildGateSnapshot(ctx.repo, 'HEAD', 5);
  if (!snap.ok) return snap;
  const data = await readS5Data(ctx.repo, snap.value.commit);
  if (!data.ok) return data;
  const existing = data.value.plans.get(batch);
  if (existing !== undefined && existing.status !== 'draft')
    return err('ERR-S5-10', { batch, reason: 'kế hoạch của đợt đã duyệt' });
  const counters = await readCounters(ctx.repo, snap.value.commit);
  if (!counters.ok) return counters;
  const model = designModel(
    snap.value.index,
    snap.value.data.get('docs/DDD/_data/entities.yaml'),
    snap.value.data.get('docs/DDD/_data/endpoints.yaml'),
  );
  const defects = await readOpenDefects(ctx.repo, snap.value.commit);
  if (!defects.ok) return defects;
  const defCodes = defects.value.map((d) => d.code);
  const active = new Set([
    ...snap.value.index.codes.filter((c) => c.status === 'active').map((c) => c.code),
    ...defCodes,
  ]);
  const phase = Number(BATCH.exec(batch)?.[1] ?? -1);
  const built = planFromJson(json.value, {
    batch,
    frCodes: batchFrCodes(model, phase),
    defCodes,
    baselineCommit: ctx.commit,
    all: [...data.value.tasks.values()],
    counter: counters.value.counters['TSK'] ?? 0,
    codes: active,
    model,
  });
  if (!built.ok) return built;
  const before = data.value.tasks;
  const files: CommitFile[] = [
    { path: planPath(batch), content: formatPlan(built.value.plan) },
    ...built.value.tasks
      .filter((t) => {
        const old = before.get(t.code);
        return old === undefined || formatTask(old) !== formatTask(t);
      })
      .map((t) => ({ path: taskPath(t.code), content: formatTask(t) })),
    {
      path: COUNTERS_PATH,
      content: formatCounters({ ...counters.value.counters, TSK: built.value.lastNumber }),
      ...(counters.value.blobHash ? { baseBlobHash: counters.value.blobHash } : {}),
    },
  ];
  const done = await commit(
    ctx.repo,
    {
      files,
      message: `Lập kế hoạch triển khai đợt ${batch}`,
      trailers: { 'Sdlc-Action': 's5.plan.create', 'Sdlc-Run': runId },
      author: ctx.author ?? { name: 'SDLC Studio', email: 'sdlc-studio@localhost' },
    },
    ctx.commitOptions,
  );
  return done.ok ? built : done;
}

// ---------------------------------------------------------------- định nghĩa

export const PLAN_DEFINITION: AgentDefinition = {
  agentType: PLAN_AGENT,
  stages: [5],
  compose: true,
  skill: readSkill('work-plan'),
  writeDirs: [],
  writeFiles: [PLAN_FILE],
  keepOut: [PLAN_FILE],
  allowedTools: ['Read', 'Glob', 'Grep', 'Write'],
  precondition: planPrecondition,
  inputs: async (ctx) => {
    const files = await listFiles(ctx.repo, ctx.commit, [...DOC_DIRS, `${S5_DIR}/plans`]);
    if (!files.ok) return files;
    const computed = await writePlanInput(ctx);
    return computed.ok ? ok([...files.value.map((f) => f.path), computed.value]) : computed;
  },
  finish: async (dir, run, ctx) => {
    const done = await finishPlan(dir, run.runId, ctx);
    dropInput(ctx);
    return done.ok ? ok(undefined) : done;
  },
};

/** Tác tử của gói giai đoạn 5. */
export const S5_AGENTS: readonly AgentDefinition[] = [
  PLAN_DEFINITION,
  CODE_DEFINITION,
  TASK_REVIEW_DEFINITION,
];
