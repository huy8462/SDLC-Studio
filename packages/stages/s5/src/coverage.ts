/**
 * Bảng phủ thiết kế của kế hoạch (`planCoverage`; FR-S5-20, BR-S5-09, BR-S5-26; mục 5.1 của DDD-05;
 * TSK-121) và cảnh báo cỡ TSK (BR-S5-27). Hàm thuần: chỉ đọc chỉ mục của CMP-03 và hai tệp
 * `docs/DDD/_data/entities.yaml`, `endpoints.yaml` ở cùng một commit, nên hai lần chạy cho cùng kết quả
 * (NFR-11).
 *
 * Tập mục thiết kế của đợt (như `tools/plan/gen.py`, đáp án so sánh):
 *
 * - Pha của đợt là pha nhỏ nhất của các FR trong `WorkPlan.frCodes` (cột Pha của bảng khai báo FR).
 * - Điểm cuối: các điểm cuối có pha bằng pha của đợt; pha của điểm cuối là pha của FR đầu tiên (FR
 *   chính) có pha trong cột `fr` của nó (không FR nào có pha thì pha 0). Mỗi điểm cuối thuộc đúng một
 *   đợt.
 * - Thực thể: các thực thể mà điểm cuối của đợt tham chiếu ở đầu vào hoặc đầu ra, đi theo kiểu của
 *   thuộc tính một mức; cộng các thực thể không điểm cuối nào tham chiếu (cấu hình, nhật ký) mà một TSK
 *   của đợt khai báo.
 * - Màn hình (SCR), tích hợp (API): pha ở cột Pha của bảng khai báo, không có thì pha nhỏ nhất của các
 *   FR liên kết với mã đó; thuộc đợt khi pha bằng pha của đợt.
 *
 * Mỗi mục: `tasks` là TSK của đợt không ở `not_applicable` khai báo mục trong `designRefs`; `earlier`
 * là TSK `accepted` của đợt khác khai báo mục; `deferred` là lý do để lại. Mục được phủ khi một trong ba
 * không rỗng. Tỷ lệ phủ làm tròn 1 chữ số thập phân; đợt không có mục nào là 100,0.
 */
import type { Index } from '@sdlc-studio/core/trace';

import type { Task, WorkPlan } from './model.js';

/** Ngưỡng cỡ TSK (BR-S5-27; Open item 58). */
export const TASK_SIZE_LIMITS = { steps: 10, files: 15 } as const;

export const DESIGN_KINDS = ['entity', 'endpoint', 'screen', 'integration'] as const;
export type DesignKind = (typeof DESIGN_KINDS)[number];

/** Dữ liệu thiết kế đã đọc, dùng chung cho mọi đợt của một commit. */
export interface DesignModel {
  /** Pha của FR (cột Pha). */
  readonly frPhase: ReadonlyMap<string, number>;
  /** Điểm cuối theo thứ tự trong `endpoints.yaml`: `operationId`, pha, thực thể tham chiếu. */
  readonly endpoints: readonly {
    readonly op: string;
    readonly phase: number;
    readonly entities: ReadonlySet<string>;
  }[];
  readonly entities: ReadonlySet<string>;
  /** Thực thể không điểm cuối nào tham chiếu. */
  readonly unreferenced: ReadonlySet<string>;
  /** Pha của SCR, API (mã không xác định được pha thì không có). */
  readonly screens: ReadonlyMap<string, number>;
  readonly integrations: ReadonlyMap<string, number>;
}

export interface CoverageRow {
  readonly kind: DesignKind;
  readonly ref: string;
  readonly tasks: readonly string[];
  readonly earlier: readonly string[];
  readonly deferred?: string;
  readonly covered: boolean;
}

export interface PlanCoverage {
  readonly rows: readonly CoverageRow[];
  readonly covered: number;
  readonly total: number;
  readonly coveragePercent: number;
}

export interface SizeWarning {
  readonly task: string;
  readonly steps: number;
  readonly files: number;
}

const ENTITY_TOKEN = /[A-Z][A-Za-z0-9]+/g;
const FR_CODE = /FR-[A-Z0-9]+-[0-9]+/g;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** Danh sách trong tệp `_data`: `{<key>: [...]}` hoặc mảng trần. */
export function listOf(data: unknown, key: string): unknown[] {
  const v = isRecord(data) ? data[key] : data;
  return Array.isArray(v) ? v : [];
}

/** `FR-A-01..03` thành ba mã; mã khác giữ nguyên. */
export function expandCodes(text: string): string[] {
  const out: string[] = [];
  for (const part of text.split(',')) {
    const m = /^\s*([A-Z0-9-]+-)([0-9]+)\.\.([0-9]+)\s*$/.exec(part);
    if (m) {
      const [, pre = '', a = '0', b = '0'] = m;
      for (let i = Number(a); i <= Number(b); i++)
        out.push(`${pre}${String(i).padStart(a.length, '0')}`);
    } else out.push(...(part.match(FR_CODE) ?? []));
  }
  return out;
}

const tokens = (text: string, names: ReadonlySet<string>) =>
  new Set((text.match(ENTITY_TOKEN) ?? []).filter((n) => names.has(n)));

const minOf = (xs: readonly number[]) => (xs.length === 0 ? undefined : Math.min(...xs));

/**
 * Dựng `DesignModel` từ chỉ mục (bản ngôn ngữ gốc) và nội dung đã đọc YAML của `entities.yaml`,
 * `endpoints.yaml` (`{entities: [...]}`, `{endpoints: [...]}` của `docs/DDD/_data`; vắng thì rỗng).
 */
export function designModel(
  index: Index,
  entitiesData: unknown,
  endpointsData: unknown,
): DesignModel {
  const active = index.codes.filter((c) => c.status === 'active');
  const frPhase = new Map<string, number>();
  for (const c of active)
    if (c.type === 'FR' && c.phase !== undefined) frPhase.set(c.code, c.phase);

  const entityFields = new Map<string, string>();
  for (const e of listOf(entitiesData, 'entities')) {
    if (!isRecord(e) || typeof e['name'] !== 'string') continue;
    const fields = Array.isArray(e['fields']) ? e['fields'] : [];
    entityFields.set(e['name'], fields.map((f) => (isRecord(f) ? str(f['type']) : '')).join(' '));
  }
  const names = new Set(entityFields.keys());
  const endpoints: DesignModel['endpoints'][number][] = [];
  const referenced = new Set<string>();
  for (const ep of listOf(endpointsData, 'endpoints')) {
    if (!isRecord(ep) || typeof ep['operation'] !== 'string') continue;
    // FR đầu tiên có pha là FR chính của điểm cuối (startRun: FR-AIC-05 chạy tác tử, Pha 1; FR-AIC-10
    // ghi lượng dùng, Pha 0).
    const phase = expandCodes(str(ep['fr']))
      .map((f) => frPhase.get(f))
      .find((p) => p !== undefined);
    const direct = tokens(`${str(ep['input'])} ${str(ep['output'])}`, names);
    const all = new Set(direct);
    for (const n of direct) for (const m of tokens(entityFields.get(n) ?? '', names)) all.add(m);
    for (const n of all) referenced.add(n);
    endpoints.push({ op: ep['operation'], phase: phase ?? 0, entities: all });
  }

  // FR liên kết với một mã theo cả hai chiều (dòng SCR nêu FR, dòng FR nêu SCR).
  const linkedFrs = new Map<string, Set<string>>();
  const addLink = (code: string, fr: string) => {
    const set = linkedFrs.get(code) ?? new Set<string>();
    set.add(fr);
    linkedFrs.set(code, set);
  };
  for (const l of index.links) {
    if (frPhase.has(l.to)) addLink(l.from, l.to);
    if (frPhase.has(l.from)) addLink(l.to, l.from);
  }
  const phaseOf = (type: string) => {
    const out = new Map<string, number>();
    for (const c of active) {
      if (c.type !== type || out.has(c.code)) continue;
      const p =
        c.phase ?? minOf([...(linkedFrs.get(c.code) ?? [])].map((f) => frPhase.get(f) ?? Infinity));
      if (p !== undefined && Number.isFinite(p)) out.set(c.code, p);
    }
    return out;
  };
  return {
    frPhase,
    endpoints,
    entities: names,
    unreferenced: new Set([...names].filter((n) => !referenced.has(n))),
    screens: phaseOf('SCR'),
    integrations: phaseOf('API'),
  };
}

/** Loại của một phần tử `designRefs`; không thuộc bốn dạng thì `undefined`. */
export function designKind(model: DesignModel, ref: string): DesignKind | undefined {
  if (model.entities.has(ref)) return 'entity';
  if (model.endpoints.some((e) => e.op === ref)) return 'endpoint';
  if (model.screens.has(ref)) return 'screen';
  if (model.integrations.has(ref)) return 'integration';
  return undefined;
}

/** Pha của đợt: pha nhỏ nhất của các FR của kế hoạch; không FR nào có pha thì `undefined`. */
export function planPhase(plan: Pick<WorkPlan, 'frCodes'>, model: DesignModel): number | undefined {
  return minOf(
    plan.frCodes.map((f) => model.frPhase.get(f)).filter((p): p is number => p !== undefined),
  );
}

const byCode = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Mục thiết kế của đợt theo bốn nhóm, thứ tự: thực thể (tên), điểm cuối (tệp), SCR, API (mã). */
export function designItems(
  plan: Pick<WorkPlan, 'batch' | 'frCodes'>,
  tasks: readonly Task[],
  model: DesignModel,
): { kind: DesignKind; ref: string }[] {
  const p = planPhase(plan, model);
  if (p === undefined) return [];
  const ops = model.endpoints.filter((e) => e.phase === p);
  const entities = new Set<string>();
  for (const e of ops) for (const n of e.entities) entities.add(n);
  for (const t of tasks)
    if (t.batch === plan.batch)
      for (const r of t.designRefs ?? []) if (model.unreferenced.has(r)) entities.add(r);
  const inPhase = (m: ReadonlyMap<string, number>) =>
    [...m]
      .filter(([, ph]) => ph === p)
      .map(([c]) => c)
      .sort(byCode);
  return [
    ...[...entities].sort(byCode).map((ref) => ({ kind: 'entity' as const, ref })),
    ...ops.map((e) => ({ kind: 'endpoint' as const, ref: e.op })),
    ...inPhase(model.screens).map((ref) => ({ kind: 'screen' as const, ref })),
    ...inPhase(model.integrations).map((ref) => ({ kind: 'integration' as const, ref })),
  ];
}

/**
 * Tỷ lệ phủ làm tròn 1 chữ số thập phân; không có mục thì 100. Còn mục chưa phủ thì không bao giờ
 * là 100 (1999/2000 hiện 99,9 %, không làm tròn lên; DEF-P4-005).
 */
export const coveragePercent = (covered: number, total: number) => {
  if (total === 0) return 100;
  const p = Math.round((covered / total) * 1000) / 10;
  return covered < total ? Math.min(p, 99.9) : p;
};

/** `planCoverage` (BR-S5-26). `tasks`: mọi TSK của mọi đợt. */
export function planCoverage(
  plan: Pick<WorkPlan, 'batch' | 'frCodes' | 'deferred'>,
  tasks: readonly Task[],
  model: DesignModel,
): PlanCoverage {
  const deferred = new Map((plan.deferred ?? []).map((d) => [d.ref, d.reason]));
  const rows = designItems(plan, tasks, model).map(({ kind, ref }): CoverageRow => {
    const declares = (t: Task) => (t.designRefs ?? []).includes(ref);
    const here = tasks
      .filter((t) => t.batch === plan.batch && t.status !== 'not_applicable' && declares(t))
      .map((t) => t.code);
    const earlier = tasks
      .filter((t) => t.batch !== plan.batch && t.status === 'accepted' && declares(t))
      .map((t) => t.code);
    const reason = deferred.get(ref);
    return {
      kind,
      ref,
      tasks: here,
      earlier,
      ...(reason !== undefined ? { deferred: reason } : {}),
      covered: here.length > 0 || earlier.length > 0 || reason !== undefined,
    };
  });
  const covered = rows.filter((r) => r.covered).length;
  return {
    rows,
    covered,
    total: rows.length,
    coveragePercent: coveragePercent(covered, rows.length),
  };
}

/** TSK quá cỡ (BR-S5-27): hơn 10 bước hoặc hơn 15 tệp dự kiến khác nhau. */
export function sizeWarnings(tasks: readonly Task[]): SizeWarning[] {
  return tasks
    .filter((t) => t.status !== 'not_applicable')
    .map((t) => ({
      task: t.code,
      steps: t.steps?.length ?? 0,
      files: new Set((t.steps ?? []).flatMap((s) => s.files ?? [])).size,
    }))
    .filter((w) => w.steps > TASK_SIZE_LIMITS.steps || w.files > TASK_SIZE_LIMITS.files);
}
