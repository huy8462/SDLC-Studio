/**
 * Ma trận độ phủ của phần thiết kế test (FR-S6-06, BR-S6-01, SCR-59; TSK-106) và phần đọc ảnh chụp mà
 * ma trận, các CHK-S6 và điểm cuối `getTestCoverage` dùng chung.
 *
 * Yêu cầu là mã FR, BR, SCR, API còn hiệu lực của chỉ mục (bản ngôn ngữ gốc). Pha của FR lấy ở chỉ mục;
 * pha của BR, SCR, API là pha nhỏ nhất của các FR liên kết với nó (hai chiều); không đọc được pha thì
 * vẫn xét, như CHK-S3-08. TC đọc từ bảng `declares=TC` của tài liệu TEST ngôn ngữ gốc, liên kết lên
 * theo cột "Yêu cầu nguồn". Số TC tối thiểu: BR theo BR-S6-21 (câu quy tắc của SRS và
 * `br-thresholds.yaml`), API theo FR-S6-04. Kết quả lần chạy gần nhất thuộc phần SIT (Pha 3): ở đây
 * chưa có, ô để trống.
 */
import type { DocumentFile } from '@sdlc-studio/core/docstore';
import type { GateSnapshot } from '@sdlc-studio/core/gate';
import { ok, type Result } from '@sdlc-studio/core/kernel';

import type { TestRun } from './exec-model.js';
import type { BrThreshold } from './model.js';
import { tcOutcome } from './outcome.js';
import {
  apiCases,
  brMinimum,
  readApiSpecs,
  readBrRules,
  readNumericExamples,
  readTcTables,
  TC_SOURCE_KINDS,
  type BrMinimum,
  type BrRule,
  type NumericExampleBlock,
  type SrsApiSpec,
  type TcSourceKind,
  type TcTable,
  type TestCase,
} from './rules.js';
import { s6DataFrom, type S6Data } from './store.js';

/** Một mã yêu cầu mà TC phải phủ. */
export interface Requirement {
  readonly code: string;
  readonly kind: TcSourceKind;
  readonly docId: string;
  readonly line: number;
  /** Pha (FR: cột Pha; mã khác: pha nhỏ nhất của FR liên kết); vắng khi không đọc được. */
  readonly phase?: number;
  /** FR liên kết với mã (với BR, SCR, API). */
  readonly frs: readonly string[];
}

/** Giá trị kèm tệp chứa nó. */
export interface At<T> {
  readonly file: DocumentFile;
  readonly row: T;
}

/** Phần của ảnh chụp mà ma trận và các CHK-S6 dùng chung; tính một lần cho mỗi ảnh chụp. */
export interface S6View {
  readonly srs: readonly DocumentFile[];
  readonly tests: readonly DocumentFile[];
  readonly requirements: readonly Requirement[];
  readonly brRules: ReadonlyMap<string, At<BrRule>>;
  readonly tcTables: readonly At<TcTable>[];
  /** Mọi TC của các bảng (mã đầu tiên gặp). */
  readonly tcs: readonly At<TestCase>[];
  readonly examples: readonly At<NumericExampleBlock>[];
  readonly apis: ReadonlyMap<string, SrsApiSpec>;
  /** Dữ liệu của giai đoạn trong ảnh chụp (bảng ngưỡng; bản ghi duyệt không nằm trong ảnh chụp). */
  readonly data: Result<S6Data>;
}

const VIEWS = new WeakMap<GateSnapshot, S6View>();

const isSource = (f: DocumentFile) => !f.meta.translationOf;
const textOf = (snap: GateSnapshot, f: DocumentFile) => snap.texts.get(f.path) ?? '';

/** BR có vùng khai báo chứa dòng `line`, hoặc BR khai báo gần nhất phía trước. */
function brAtOf(file: DocumentFile): (line: number) => string | undefined {
  const brs = file.parsed.declarations.filter((d) => d.kind === 'BR');
  return (line) => {
    const inside = brs.find((d) => d.regionStart <= line && line <= d.regionEnd);
    if (inside) return inside.code;
    const before = brs.filter((d) => d.line < line).sort((a, b) => b.line - a.line)[0];
    return before?.code;
  };
}

/** Đọc ảnh chụp của cổng 6 (cache theo ảnh chụp). */
export function s6ViewOf(snap: GateSnapshot): S6View {
  const cached = VIEWS.get(snap);
  if (cached) return cached;
  const srs = snap.files.filter(
    (f) => f.meta.type === 'SRS' && isSource(f) && snap.texts.has(f.path),
  );
  const tests = snap.docs.filter((f) => f.meta.type === 'TEST' && isSource(f));

  // Mã yêu cầu còn hiệu lực của chỉ mục, bản ngôn ngữ gốc, mã đầu tiên gặp.
  const kinds = new Set<string>(TC_SOURCE_KINDS);
  const entries = new Map<string, (typeof snap.index.codes)[number]>();
  const inactive = new Set<string>();
  for (const c of snap.index.codes) {
    if (c.status === 'not_applicable') inactive.add(c.code);
    if (!kinds.has(c.type) || c.language !== snap.index.sourceLanguage) continue;
    if (!entries.has(c.code)) entries.set(c.code, c);
  }
  const frsOf = new Map<string, Set<string>>();
  const relate = (a: string, b: string) => {
    if (!a.startsWith('FR-') || b.startsWith('FR-')) return;
    const s = frsOf.get(b) ?? new Set<string>();
    s.add(a);
    frsOf.set(b, s);
  };
  for (const l of snap.index.links) {
    relate(l.from, l.to);
    relate(l.to, l.from);
  }
  const frPhase = new Map<string, number>();
  for (const e of entries.values())
    if (e.type === 'FR' && e.phase !== undefined) frPhase.set(e.code, e.phase);
  const requirements: Requirement[] = [];
  for (const e of entries.values()) {
    if (inactive.has(e.code)) continue;
    const frs = e.type === 'FR' ? [] : [...(frsOf.get(e.code) ?? [])].sort();
    const phases = frs.flatMap((f) => {
      const p = frPhase.get(f);
      return p === undefined ? [] : [p];
    });
    const phase = e.type === 'FR' ? e.phase : phases.length > 0 ? Math.min(...phases) : undefined;
    requirements.push({
      code: e.code,
      kind: e.type as TcSourceKind,
      docId: e.docId,
      line: e.line,
      ...(phase === undefined ? {} : { phase }),
      frs,
    });
  }

  const brRules = new Map<string, At<BrRule>>();
  const examples: At<NumericExampleBlock>[] = [];
  for (const file of srs) {
    const text = textOf(snap, file);
    for (const row of readBrRules(text))
      if (!brRules.has(row.code)) brRules.set(row.code, { file, row });
    for (const row of readNumericExamples(text, brAtOf(file))) examples.push({ file, row });
  }
  const tcTables = tests.flatMap((file) =>
    readTcTables(textOf(snap, file)).map((row) => ({ file, row })),
  );
  const seen = new Set<string>();
  const tcs: At<TestCase>[] = [];
  for (const t of tcTables)
    for (const row of t.row.cases) {
      if (seen.has(row.code)) continue;
      seen.add(row.code);
      tcs.push({ file: t.file, row });
    }
  const view: S6View = {
    srs,
    tests,
    requirements,
    brRules,
    tcTables,
    tcs,
    examples,
    apis: new Map(readApiSpecs(srs.map((f) => textOf(snap, f))).map((a) => [a.code, a])),
    data: s6DataFrom(snap.data),
  };
  VIEWS.set(snap, view);
  return view;
}

/** Mã thuộc đợt `phase`: pha nhỏ hơn hoặc bằng, hoặc không đọc được pha. */
export const inPhase = (r: Requirement, phase: number) => r.phase === undefined || r.phase <= phase;

/** TC liên kết lên từng mã yêu cầu. */
export function tcsByRequirement(tcs: readonly TestCase[]): Map<string, TestCase[]> {
  const out = new Map<string, TestCase[]>();
  for (const t of tcs)
    for (const s of t.sources) {
      const list = out.get(s) ?? [];
      list.push(t);
      out.set(s, list);
    }
  return out;
}

/** Ngưỡng của mọi BR của view; BR không có câu quy tắc trong SRS thì đếm 0, 0 (trừ khi đã sửa). */
export function brMinimumsOf(
  view: S6View,
  thresholds: readonly BrThreshold[],
): Map<string, BrMinimum> {
  const overrides = new Map(thresholds.map((t) => [t.br, t]));
  const out = new Map<string, BrMinimum>();
  for (const r of view.requirements)
    if (r.kind === 'BR')
      out.set(
        r.code,
        brMinimum(r.code, view.brRules.get(r.code)?.row.condition, overrides.get(r.code)),
      );
  return out;
}

/** Một dòng của ma trận độ phủ (`CoverageRow` của `getTestCoverage`, SCR-59). */
export interface TestCoverageRow {
  readonly code: string;
  readonly kind: TcSourceKind;
  readonly docId: string;
  readonly phase?: number;
  readonly tcCount: number;
  readonly tcs: readonly string[];
  /** Số TC tối thiểu: BR theo BR-S6-21, API theo FR-S6-04. */
  readonly minimum?: number;
  /** Chưa có TC nào (tô đỏ trên SCR-59). */
  readonly missing: boolean;
  /** Dưới số TC tối thiểu. */
  readonly belowMinimum: boolean;
  /** Kết quả lần chạy gần nhất (`withLastResults`): `pass`, `fail`, `not_run`. */
  readonly lastResult?: string;
  readonly lastRunAt?: string;
}

/** Đầu vào thuần của ma trận độ phủ. */
export interface CoverageInput {
  readonly requirements: readonly Requirement[];
  readonly tcs: readonly TestCase[];
  readonly minimums?: ReadonlyMap<string, number>;
}

const KIND_ORDER: Readonly<Record<TcSourceKind, number>> = { FR: 0, BR: 1, SCR: 2, API: 3 };

/** Ma trận độ phủ: mỗi mã một dòng, sắp theo loại (FR, BR, SCR, API) rồi theo mã. Hàm thuần. */
export function coverageMatrix(input: CoverageInput): TestCoverageRow[] {
  const by = tcsByRequirement(input.tcs);
  return [...input.requirements]
    .sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.code.localeCompare(b.code))
    .map((r) => {
      const tcs = (by.get(r.code) ?? []).map((t) => t.code);
      const minimum = input.minimums?.get(r.code);
      return {
        code: r.code,
        kind: r.kind,
        docId: r.docId,
        ...(r.phase === undefined ? {} : { phase: r.phase }),
        tcCount: tcs.length,
        tcs,
        ...(minimum === undefined ? {} : { minimum }),
        missing: tcs.length === 0,
        belowMinimum: tcs.length < (minimum ?? 1),
      };
    });
}

/**
 * Kết quả lần chạy gần nhất của từng dòng (SCR-59): đợt SIT mới nhất có TC của mã, trên bản build của
 * đợt đó; có TC Không đạt hoặc không ổn định thì `fail`, mọi TC Đạt thì `pass`, còn lại `not_run`.
 * Hàm thuần.
 */
export function withLastResults(
  rows: readonly TestCoverageRow[],
  runs: readonly TestRun[],
): TestCoverageRow[] {
  const latest = [...runs].sort((a, b) => b.seq - a.seq);
  return rows.map((r) => {
    const run = latest.find((x) => x.results.some((y) => r.tcs.includes(y.tc)));
    if (run === undefined) return r;
    const outcomes = r.tcs.map((tc) => tcOutcome(runs, tc, run.build));
    const lastResult = outcomes.some((o) => o === 'fail' || o === 'flaky')
      ? 'fail'
      : outcomes.every((o) => o === 'pass')
        ? 'pass'
        : 'not_run';
    return { ...r, lastResult, lastRunAt: run.endedAt ?? run.startedAt };
  });
}

/** Ma trận độ phủ của ảnh chụp cổng 6 cho đợt `phase`. Bảng ngưỡng sai lược đồ thì ERR-TRC-01. */
export function coverageOf(snap: GateSnapshot, phase: number): Result<TestCoverageRow[]> {
  const view = s6ViewOf(snap);
  if (!view.data.ok) return view.data;
  const minimums = new Map<string, number>();
  for (const [br, m] of brMinimumsOf(view, view.data.value.thresholds)) minimums.set(br, m.minimum);
  for (const [code, api] of view.apis) minimums.set(code, apiCases(api).length);
  return ok(
    coverageMatrix({
      requirements: view.requirements.filter((r) => inPhase(r, phase)),
      tcs: view.tcs.map((t) => t.row),
      minimums,
    }),
  );
}

/** Tóm tắt theo loại: số mã có TC trên tổng số mã (thẻ trên SCR-59). */
export function coverageSummary(
  rows: readonly TestCoverageRow[],
): Record<TcSourceKind, { readonly covered: number; readonly total: number }> {
  const out = {} as Record<TcSourceKind, { covered: number; total: number }>;
  for (const k of TC_SOURCE_KINDS) out[k] = { covered: 0, total: 0 };
  for (const r of rows) {
    out[r.kind].total += 1;
    if (!r.missing) out[r.kind].covered += 1;
  }
  return out;
}
