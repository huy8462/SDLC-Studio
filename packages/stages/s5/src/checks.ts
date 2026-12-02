/**
 * Kiểm tra CHK-S5 của cổng 5 (mục 10 của SRS-05, mục 8 của DDD-05; TSK-130): CHK-S5-01 đến 09 và 13
 * (Chặn), 10, 11, 14 (Gắn cờ), 12 (Thống kê). "Đợt" là pha hiện tại của dự án (`currentPhase`); kế
 * hoạch của đợt là kế hoạch có pha (`planPhase`) bằng pha đó, không có thì kế hoạch `P<pha>`.
 *
 * Cổng 5 không có tài liệu văn bản: dữ liệu của CHK nằm ngoài ảnh chụp và do hai hàm thu thập của gói
 * giai đoạn (`pack.ts`) ghi vào `.sdlc/stages/S5/collected/`:
 * - `task-checks`: 8 loại kiểm tra chạy lại trên commit nội dung của cổng 5 (CHK-S5-03 đến 08).
 * - `s5-state`: commit kể từ lần ký cổng 5 gần nhất, kế hoạch, TSK, review, mã BR trong tệp test, thay
 *   đổi bỏ qua hay xóa test, tệp đổi trong commit gộp của TSK (các CHK còn lại).
 *
 * Mỗi CHK là hàm thuần trên ảnh chụp; kết quả thu thập sai dạng làm CHK ném lỗi để bộ máy cổng báo "CHK
 * không chạy được".
 */
import type { CheckDefinition, GateSnapshot } from '@sdlc-studio/core/gate';
import { compileSchema, type Result } from '@sdlc-studio/core/kernel';
import { TASK_CHECK_TYPES, type TaskCheckType, type ToolFinding } from '@sdlc-studio/core/tools';
import type { Violation } from '@sdlc-studio/core/trace';

import { designModel, planCoverage, planPhase, type DesignModel } from './coverage.js';
import type { CheckOutcome, Task, WorkPlan } from './model.js';
import { KIND_NAMES, STATUS_NAMES } from './render.js';
import type { TaskFlag } from './review.js';

export const TASK_CHECKS_KIND = 'task-checks';
export const S5_STATE_KIND = 's5-state';

// ---------------------------------------------------------------- dữ liệu thu thập

/** Một loại kiểm tra chạy trên commit nội dung của cổng 5. */
export interface MainCheck {
  readonly checkType: TaskCheckType;
  readonly tool: string;
  readonly outcome: CheckOutcome;
  readonly findings: readonly ToolFinding[];
  readonly coveragePercent?: number;
}

export interface TaskChecksCollected {
  readonly results: readonly MainCheck[];
}

/** Commit cần xét của CHK-S5-01: không phải commit gộp, không được miễn theo BR-S5-21. */
export interface CommitInfo {
  readonly sha: string;
  readonly subject: string;
  /** Mã TSK ở dòng đầu hoặc dòng `Sdlc-Task`. */
  readonly task?: string;
  /** Mã ở dòng `Refs` của đoạn cuối; không có dòng thì vắng. */
  readonly refs?: readonly string[];
}

/** Thay đổi bỏ qua, vô hiệu hóa hoặc xóa test (CHK-S5-10). */
export interface TestChange {
  readonly commit: string;
  readonly file: string;
  readonly change: 'deleted' | 'disabled';
  /** Dòng thêm có mẫu bỏ qua test. */
  readonly text?: string;
}

export interface S5StateCollected {
  /** Commit mốc: lần ký cổng 5 gần nhất, không có thì commit `project.create`; vắng là cả lịch sử. */
  readonly since?: string;
  /** Số commit không phải commit gộp trong khoảng. */
  readonly commitCount: number;
  readonly commits: readonly CommitInfo[];
  readonly plans: readonly WorkPlan[];
  /** Đợt có bản sửa đổi chưa duyệt. */
  readonly pendingRevisions: readonly string[];
  readonly tasks: readonly Task[];
  readonly reviews: readonly { task: string; commit: string; flags: readonly TaskFlag[] }[];
  readonly testFiles: number;
  /** Mã BR có trong tệp test ở commit nội dung, kèm tệp. */
  readonly brTests: Readonly<Record<string, readonly string[]>>;
  readonly testChanges: readonly TestChange[];
  /** Tệp đổi theo commit gộp của TSK `accepted`. */
  readonly mergeFiles: Readonly<Record<string, readonly string[]>>;
}

const LIST = { type: 'array' } as const;
const validateTaskChecks = compileSchema<TaskChecksCollected>({
  type: 'object',
  required: ['results'],
  properties: {
    results: {
      type: 'array',
      items: {
        type: 'object',
        required: ['checkType', 'tool', 'outcome', 'findings'],
        properties: {
          checkType: { enum: [...TASK_CHECK_TYPES] },
          tool: { type: 'string' },
          outcome: { enum: ['pass', 'fail', 'not_run'] },
          findings: LIST,
          coveragePercent: { type: 'number', minimum: 0, maximum: 100 },
        },
      },
    },
  },
});
const validateState = compileSchema<S5StateCollected>({
  type: 'object',
  required: [
    'commitCount',
    'commits',
    'plans',
    'pendingRevisions',
    'tasks',
    'reviews',
    'testFiles',
    'brTests',
    'testChanges',
    'mergeFiles',
  ],
  properties: {
    since: { type: 'string' },
    commitCount: { type: 'integer', minimum: 0 },
    commits: LIST,
    plans: LIST,
    pendingRevisions: LIST,
    tasks: LIST,
    reviews: LIST,
    testFiles: { type: 'integer', minimum: 0 },
    brTests: { type: 'object' },
    testChanges: LIST,
    mergeFiles: { type: 'object' },
  },
});

/** Kết quả lỗi thành ngoại lệ để bộ máy cổng báo "CHK không chạy được". */
function must<T>(r: Result<T>): T {
  if (r.ok) return r.value;
  const p = r.error.params;
  const where = [p['file'], p['path']].filter((x) => x !== undefined && x !== '').join(' ');
  throw new Error(`${where}: ${String(p['reason'] ?? r.error.code)}`);
}

export const taskChecksOf = (snap: GateSnapshot): TaskChecksCollected =>
  must(
    validateTaskChecks(snap.collected.get(TASK_CHECKS_KIND)?.result, { file: TASK_CHECKS_KIND }),
  );

export const stateOf = (snap: GateSnapshot): S5StateCollected =>
  must(validateState(snap.collected.get(S5_STATE_KIND)?.result, { file: S5_STATE_KIND }));

// ---------------------------------------------------------------- phần dùng chung

const v = (
  message: string,
  at: { docId?: string; line?: number; code?: string } = {},
): Violation => ({
  kind: 'rule',
  ...(at.docId === undefined ? {} : { docId: at.docId }),
  ...(at.line === undefined ? {} : { line: at.line }),
  ...(at.code === undefined ? {} : { code: at.code }),
  message,
});

/** Vị trí khai báo của mã trong bản ngôn ngữ gốc. */
function declared(
  snap: GateSnapshot,
  code: string,
): { docId?: string; line?: number; code: string } {
  const c =
    snap.index.codes.find((x) => x.code === code && x.language === snap.index.sourceLanguage) ??
    snap.index.codes.find((x) => x.code === code);
  return c ? { docId: c.docId, line: c.line, code } : { code };
}

const modelOf = (snap: GateSnapshot): DesignModel =>
  designModel(
    snap.index,
    snap.data.get('docs/DDD/_data/entities.yaml'),
    snap.data.get('docs/DDD/_data/endpoints.yaml'),
  );

/** Kế hoạch của đợt `phase`. Hàm thuần. */
export function batchPlan(
  plans: readonly WorkPlan[],
  model: DesignModel,
  phase: number,
): WorkPlan | undefined {
  return (
    plans.find((p) => planPhase(p, model) === phase) ?? plans.find((p) => p.batch === `P${phase}`)
  );
}

/** FR còn hiệu lực có cột Pha bằng `phase`. */
const phaseFrs = (snap: GateSnapshot, phase: number): string[] =>
  [
    ...new Set(
      snap.index.codes
        .filter((c) => c.type === 'FR' && c.status === 'active' && c.phase === phase)
        .map((c) => c.code),
    ),
  ].sort();

const one = (code: string, kind: 'block' | 'flag' | 'stat', needs: readonly string[]) => ({
  code,
  kind: () => kind,
  gates: [5] as const,
  needs,
});

const short = (sha: string) => sha.slice(0, 7);

// ---------------------------------------------------------------- CHK-S5-01

/** Mã TSK ở dòng đầu (`TSK-nnn: ...`) hoặc dòng `Sdlc-Task`. Hàm thuần. */
export function taskOfMessage(message: string): string | undefined {
  const subject = /^(TSK-\d{3,})\b/.exec(message.trim());
  if (subject) return subject[1];
  return /^Sdlc-Task:\s*(TSK-\d{3,})\s*$/m.exec(message)?.[1];
}

/** BR-S5-21: commit chỉ đổi tệp trong `docs/` và `.sdlc/` (hoặc không đổi tệp nào) được miễn. */
export const exemptCommit = (files: readonly string[]): boolean =>
  files.every((f) => /^(docs|\.sdlc)\//.test(f));

/** Phần còn thiếu của một commit theo CHK-S5-01. Hàm thuần. */
export function commitGaps(
  c: CommitInfo,
  tasks: ReadonlySet<string>,
  codes: ReadonlySet<string>,
): string[] {
  const gaps: string[] = [];
  if (c.task === undefined) gaps.push('thiếu mã TSK ở dòng đầu hoặc dòng Sdlc-Task');
  else if (!tasks.has(c.task)) gaps.push(`mã ${c.task} không tồn tại`);
  if (c.refs === undefined) gaps.push('thiếu dòng "Refs" có mã FR hoặc DEF');
  else if (!c.refs.some((r) => /^(FR|DEF)-/.test(r) && codes.has(r)))
    gaps.push('dòng "Refs" không có mã FR hoặc DEF tồn tại');
  return gaps;
}

const chk01: CheckDefinition = {
  ...one('CHK-S5-01', 'block', [S5_STATE_KIND]),
  run: (snap) => {
    const s = stateOf(snap);
    const tasks = new Set(s.tasks.map((t) => t.code));
    const codes = new Set(snap.index.codes.map((c) => c.code));
    const out: Violation[] = [];
    for (const c of s.commits) {
      const gaps = commitGaps(c, tasks, codes);
      if (gaps.length > 0)
        out.push(v(`Commit ${short(c.sha)} "${c.subject}": ${gaps.join('; ')} (BR-S5-01)`));
    }
    return { violations: out };
  },
};

// ---------------------------------------------------------------- CHK-S5-02, 13

const NO_PLAN = (phase: number) =>
  v(`Đợt P${phase} chưa có kế hoạch triển khai (.sdlc/stages/S5/plans/)`);

const chk02: CheckDefinition = {
  ...one('CHK-S5-02', 'block', [S5_STATE_KIND]),
  run: (snap, ctx) => {
    const s = stateOf(snap);
    const plan = batchPlan(s.plans, modelOf(snap), ctx.currentPhase);
    if (plan === undefined) return { violations: [NO_PLAN(ctx.currentPhase)] };
    const accepted = s.tasks.filter((t) => t.status === 'accepted');
    const out = [...plan.frCodes]
      .sort()
      .filter((fr) => !accepted.some((t) => (t.frCodes ?? []).includes(fr)))
      .map((fr) => v(`${fr} chưa có TSK nào ở Đã nhận (BR-S5-02)`, declared(snap, fr)));
    return { violations: out };
  },
};

/** Mục thiết kế chưa phủ khi chỉ tính TSK `accepted` của đợt (BR-S5-26, BR-S5-09). Hàm thuần. */
export function strictCoverage(plan: WorkPlan, tasks: readonly Task[], model: DesignModel) {
  const counted = tasks.filter((t) => t.batch !== plan.batch || t.status === 'accepted');
  return planCoverage(plan, counted, model);
}

const chk13: CheckDefinition = {
  ...one('CHK-S5-13', 'block', [S5_STATE_KIND]),
  run: (snap, ctx) => {
    const s = stateOf(snap);
    const model = modelOf(snap);
    const plan = batchPlan(s.plans, model, ctx.currentPhase);
    if (plan === undefined) return { violations: [NO_PLAN(ctx.currentPhase)] };
    const out: Violation[] = [];
    if (plan.status !== 'approved')
      out.push(
        v(
          `Kế hoạch ${plan.batch} ở ${plan.status === 'revising' ? 'Đang sửa đổi' : 'Chưa duyệt'}, cần Đã duyệt`,
        ),
      );
    if (s.pendingRevisions.includes(plan.batch))
      out.push(v(`Kế hoạch ${plan.batch} có bản sửa đổi chưa duyệt`));
    for (const r of strictCoverage(plan, s.tasks, model).rows)
      if (!r.covered)
        out.push(
          v(
            `${KIND_NAMES[r.kind]} ${r.ref} chưa có TSK Đã nhận khai báo và không được ghi để lại (BR-S5-09, BR-S5-26)`,
            /^[A-Z]+-/.test(r.ref) ? declared(snap, r.ref) : {},
          ),
        );
    return { violations: out };
  },
};

// ---------------------------------------------------------------- CHK-S5-03 đến 08

/** Loại kiểm tra của từng CHK (mục 8 của DDD-05). */
export const CHECK_TYPES_OF: Readonly<Record<string, readonly TaskCheckType[]>> = {
  'CHK-S5-03': ['build'],
  'CHK-S5-04': ['unit_test', 'lint'],
  'CHK-S5-05': ['api_contract'],
  'CHK-S5-06': ['migration'],
  'CHK-S5-07': ['sast', 'dependencies'],
  'CHK-S5-08': ['secrets'],
};

/** Số phát hiện tối đa ghi thành vi phạm cho một loại; phần còn lại gộp một dòng. */
export const FINDING_LIMIT = 50;

/**
 * Vi phạm của các loại `types` từ kết quả trên commit nội dung. Loại không đạt có phát hiện: mỗi phát
 * hiện một vi phạm; không có phát hiện: một vi phạm. `hideDetail`: không ghi mô tả (thông tin bí mật).
 * Hàm thuần.
 */
export function checkViolations(
  results: readonly MainCheck[],
  types: readonly TaskCheckType[],
  hideDetail = false,
): Violation[] {
  const out: Violation[] = [];
  for (const t of types) {
    const r = results.find((x) => x.checkType === t);
    if (r === undefined) {
      out.push(v(`${t}: chưa có kết quả trên commit nội dung`));
      continue;
    }
    if (r.outcome === 'pass') continue;
    const head = `${t} (${r.tool})${r.outcome === 'not_run' ? ' chưa chạy' : ''}`;
    if (r.findings.length === 0) {
      out.push(v(`${head}: không đạt`));
      continue;
    }
    for (const f of r.findings.slice(0, FINDING_LIMIT)) {
      const where = f.location === undefined ? '' : ` ${f.location}`;
      out.push(
        v(
          // Chưa chạy (chưa cấu hình, quá thời gian): mô tả là lý do, không phải phát hiện bí mật.
          hideDetail && r.outcome === 'fail'
            ? `${head}: ${f.level}${where}: phát hiện thông tin bí mật`
            : `${head}: ${f.level}${where}: ${f.description}`,
        ),
      );
    }
    if (r.findings.length > FINDING_LIMIT)
      out.push(v(`${head}: và ${r.findings.length - FINDING_LIMIT} phát hiện khác`));
  }
  return out;
}

const toolCheck = (code: string): CheckDefinition => ({
  ...one(code, 'block', [TASK_CHECKS_KIND]),
  run: (snap) => ({
    violations: checkViolations(
      taskChecksOf(snap).results,
      CHECK_TYPES_OF[code] ?? [],
      code === 'CHK-S5-08',
    ),
  }),
});

// ---------------------------------------------------------------- CHK-S5-09

/** BR còn hiệu lực mà các FR của đợt liên kết xuống. */
export function batchBrs(snap: GateSnapshot, phase: number): string[] {
  const frs = new Set(phaseFrs(snap, phase));
  const active = new Set(
    snap.index.codes.filter((c) => c.type === 'BR' && c.status === 'active').map((c) => c.code),
  );
  return [
    ...new Set(
      snap.index.links.filter((l) => frs.has(l.from) && active.has(l.to)).map((l) => l.to),
    ),
  ].sort();
}

const chk09: CheckDefinition = {
  ...one('CHK-S5-09', 'block', [S5_STATE_KIND]),
  run: (snap, ctx) => {
    const s = stateOf(snap);
    const out = batchBrs(snap, ctx.currentPhase)
      .filter((br) => (s.brTests[br] ?? []).length === 0)
      .map((br) => v(`${br} chưa có unit test nào ghi mã BR`, declared(snap, br)));
    return { violations: out };
  },
};

// ---------------------------------------------------------------- CHK-S5-10, 11, 14

const chk10: CheckDefinition = {
  ...one('CHK-S5-10', 'flag', [S5_STATE_KIND]),
  run: (snap) => ({
    violations: stateOf(snap).testChanges.map((c) =>
      v(
        c.change === 'deleted'
          ? `Commit ${short(c.commit)}: xóa tệp test ${c.file} (BR-S5-06)`
          : `Commit ${short(c.commit)}: ${c.file}: bỏ qua hoặc vô hiệu hóa test: ${c.text ?? ''} (BR-S5-06)`,
      ),
    ),
  }),
};

/** TSK của kế hoạch đợt hiện tại; chưa có kế hoạch thì rỗng. */
function batchTasks(snap: GateSnapshot, s: S5StateCollected, phase: number): Task[] {
  const plan = batchPlan(s.plans, modelOf(snap), phase);
  return plan ? s.tasks.filter((t) => t.batch === plan.batch) : [];
}

const chk11: CheckDefinition = {
  ...one('CHK-S5-11', 'flag', [S5_STATE_KIND]),
  run: (snap, ctx) => {
    const s = stateOf(snap);
    const codes = new Set(
      batchTasks(snap, s, ctx.currentPhase)
        .filter((t) => t.status !== 'not_applicable')
        .map((t) => t.code),
    );
    const out: Violation[] = [];
    for (const r of s.reviews) {
      if (!codes.has(r.task)) continue;
      for (const f of r.flags) {
        const where =
          f.file === undefined ? '' : ` ${f.file}${f.line === undefined ? '' : `:${f.line}`}`;
        out.push(v(`${r.task}${where}: ${f.check}: ${f.content}`, { code: r.task }));
      }
    }
    return { violations: out };
  },
};

const normalize = (p: string) => p.replaceAll('\\', '/').replace(/^\.\//, '');

/** Tệp đổi trong commit gộp nằm ngoài tệp dự kiến của TSK (CHK-S5-14). Hàm thuần. */
export function outOfPlanFiles(task: Task, changed: readonly string[]): string[] {
  const planned = (task.steps ?? []).flatMap((st) => st.files ?? []).map(normalize);
  if (planned.length === 0) return [];
  const inside = (f: string) =>
    planned.some((p) => p === f || (p.endsWith('/') && f.startsWith(p)));
  return changed.map(normalize).filter((f) => !inside(f));
}

const chk14: CheckDefinition = {
  ...one('CHK-S5-14', 'flag', [S5_STATE_KIND]),
  run: (snap, ctx) => {
    const s = stateOf(snap);
    const out: Violation[] = [];
    for (const t of batchTasks(snap, s, ctx.currentPhase)) {
      if (t.status !== 'accepted' || t.mergeCommit === undefined) continue;
      for (const f of outOfPlanFiles(t, s.mergeFiles[t.mergeCommit] ?? []))
        out.push(v(`${t.code}: ${f} không nằm trong tệp dự kiến của các bước`, { code: t.code }));
    }
    return { violations: out };
  },
};

// ---------------------------------------------------------------- CHK-S5-12

/** Tỷ lệ phủ dòng của kiểm thử đơn vị trên nhánh chính (dấu phẩy thập phân), chưa có thì ghi rõ. */
function coverageText(results: readonly MainCheck[]): string {
  const pct = results.find((r) => r.checkType === 'unit_test')?.coveragePercent;
  return pct === undefined ? '(chưa có báo cáo độ phủ)' : `${String(pct).replace('.', ',')} %`;
}

/** Giá trị thống kê của CHK-S5-12. Hàm thuần. */
export function s5Stats(
  s: S5StateCollected,
  results: readonly MainCheck[],
  plan: WorkPlan | undefined,
): string {
  const tasks = plan ? s.tasks.filter((t) => t.batch === plan.batch) : [];
  const byStatus = new Map<string, number>();
  for (const t of tasks) byStatus.set(t.status, (byStatus.get(t.status) ?? 0) + 1);
  const statuses = [...byStatus].map(([k, n]) => `${STATUS_NAMES[k] ?? k} ${n}`).join(', ');
  const levels = new Map<string, number>();
  for (const r of results)
    for (const f of r.findings) levels.set(f.level, (levels.get(f.level) ?? 0) + 1);
  const findings = [...levels]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, n]) => `${k} ${n}`)
    .join(', ');
  return [
    `Đợt: ${plan?.batch ?? '(chưa có kế hoạch)'}`,
    `TSK: ${tasks.length}${statuses ? ` (${statuses})` : ''}`,
    `Lần trả lại: ${tasks.reduce((n, t) => n + t.returnCount, 0)}`,
    `Commit: ${s.commitCount}`,
    `Tệp test: ${s.testFiles}`,
    `Tỷ lệ phủ dòng: ${coverageText(results)}`,
    `Phát hiện: ${findings || '0'}`,
    `Bản sửa đổi của kế hoạch: ${plan ? plan.version - 1 : 0}`,
    `Mục thiết kế để lại: ${plan?.deferred?.length ?? 0}`,
  ].join('; ');
}

const chk12: CheckDefinition = {
  ...one('CHK-S5-12', 'stat', [S5_STATE_KIND, TASK_CHECKS_KIND]),
  run: (snap, ctx) => {
    const s = stateOf(snap);
    const plan = batchPlan(s.plans, modelOf(snap), ctx.currentPhase);
    return { violations: [], value: s5Stats(s, taskChecksOf(snap).results, plan) };
  },
};

/** 14 CHK-S5 của cổng 5. */
export const S5_CHECKS: readonly CheckDefinition[] = [
  chk01,
  chk02,
  ...Object.keys(CHECK_TYPES_OF).map(toolCheck),
  chk09,
  chk10,
  chk11,
  chk12,
  chk13,
  chk14,
];
