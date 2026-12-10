/**
 * Quy tắc thuần của SCR-60 đến SCR-64 (mục 4, 5.4 đến 5.6 của DDD-06; TSK-139). Các quy tắc chép từ
 * gói giai đoạn 6 của máy chủ (`outcome.ts`, `defects.ts`) để màn hình hiện đúng như máy chủ tính;
 * máy chủ vẫn là nơi kiểm cuối cùng.
 */
import type {
  Defect,
  DefectStatus,
  Severity,
  StepResult,
  TcResult,
  TestRun,
  UatResult,
  UatScript,
} from '../../api/s6.js';
import type { TestCaseRow } from './s6-text.js';

// ------------------------------------------------------------------- kết quả TC (BR-S6-24)

export type TcBuildOutcome = 'pass' | 'fail' | 'not_run' | 'flaky';

/** Số lần Đạt liên tiếp gần nhất để TC không ổn định trở lại Đạt. */
export const STABLE_PASSES = 3;

/** Mọi kết quả của `tc` trên `build` theo thứ tự đợt chạy. */
export function resultsOf(runs: readonly TestRun[], tc: string, build: string): TcResult[] {
  return [...runs]
    .sort((a, b) => a.seq - b.seq)
    .flatMap((r) => r.results.filter((x) => x.tc === tc && x.build === build));
}

/** Số TC theo kết quả trên một bản build (FR-S6-06, FR-S6-21; DEF-P4-018). */
export interface BuildCounts {
  readonly pass: number;
  readonly fail: number;
  readonly flaky: number;
  readonly notRun: number;
}

/** Kết quả gộp của từng TC trên `build` (mọi đợt chạy); TC chưa chạy trên build là Chưa chạy. */
export function buildOutcomes(
  runs: readonly TestRun[],
  tcs: readonly string[],
  build: string,
): {
  readonly rows: readonly { tc: string; outcome: TcBuildOutcome }[];
  readonly counts: BuildCounts;
} {
  const rows = tcs.map((tc) => ({ tc, outcome: outcomeOf(resultsOf(runs, tc, build)) }));
  const n = (o: TcBuildOutcome) => rows.filter((r) => r.outcome === o).length;
  return {
    rows,
    counts: { pass: n('pass'), fail: n('fail'), flaky: n('flaky'), notRun: n('not_run') },
  };
}

/** Kết quả của một TC từ dãy kết quả theo thời gian: đổi qua lại là Không ổn định (BR-S6-24). */
export function outcomeOf(results: readonly Pick<TcResult, 'outcome'>[]): TcBuildOutcome {
  const seen = results.map((r) => r.outcome).filter((o) => o !== 'not_run');
  const last = seen[seen.length - 1];
  if (last === undefined) return 'not_run';
  if (new Set(seen).size === 1) return last;
  const tail = seen.slice(-STABLE_PASSES);
  return tail.length === STABLE_PASSES && tail.every((o) => o === 'pass') ? 'pass' : 'flaky';
}

/** Cắt `n / d × 100` tới một chữ số thập phân; `d = 0` thì `undefined`. */
export function truncate1(n: number, d: number): number | undefined {
  if (d <= 0) return undefined;
  return Math.floor((n * 1000) / d) / 10;
}

export interface RunRow {
  readonly tc: string;
  /** Kết quả gộp của TC trên bản build của đợt, tính trên mọi đợt tới đợt này. */
  readonly outcome: TcBuildOutcome;
  readonly manual: boolean;
  /** TC thủ công chưa nhập kết quả trong đợt. */
  readonly pending: boolean;
  readonly evidence: readonly string[];
  readonly def?: string;
  /** Dãy kết quả của TC trên bản build (để giải thích Không ổn định). */
  readonly history: readonly TcResult['outcome'][];
}

export interface RunSummary {
  readonly rows: readonly RunRow[];
  readonly pass: number;
  readonly fail: number;
  readonly flaky: number;
  readonly pending: number;
  /** TC đã có kết quả (đạt, không đạt, không ổn định). */
  readonly executed: number;
  /** Tỷ lệ đạt cắt một chữ số; chưa có TC nào chạy thì `undefined`. */
  readonly rate?: number;
}

/** Tóm tắt một đợt chạy: mỗi TC của đợt với kết quả gộp trên bản build của đợt. */
export function runSummary(runs: readonly TestRun[], run: TestRun): RunSummary {
  const upTo = runs.filter((r) => r.seq <= run.seq);
  const rows = run.results.map((r): RunRow => {
    const all = resultsOf(upTo, r.tc, run.build);
    return {
      tc: r.tc,
      outcome: outcomeOf(all),
      manual: r.manual,
      pending: r.manual && r.outcome === 'not_run',
      evidence: r.evidence ?? [],
      ...(r.def === undefined ? {} : { def: r.def }),
      history: all.map((x) => x.outcome).filter((o) => o !== 'not_run'),
    };
  });
  const count = (o: TcBuildOutcome) => rows.filter((r) => r.outcome === o).length;
  const pass = count('pass');
  const fail = count('fail');
  const flaky = count('flaky');
  const rate = truncate1(pass, pass + fail + flaky);
  return {
    rows,
    pass,
    fail,
    flaky,
    pending: rows.filter((r) => r.pending).length,
    executed: pass + fail + flaky,
    ...(rate === undefined ? {} : { rate }),
  };
}

export interface RequirementRow {
  readonly code: string;
  readonly tcCount: number;
  readonly pass: number;
  readonly fail: number;
  readonly outcome: 'pass' | 'fail' | 'not_run';
}

/** Kết quả theo mã yêu cầu (FR, BR, SCR, API) từ cột Yêu cầu nguồn của các TC trong đợt. */
export function byRequirement(
  rows: readonly RunRow[],
  cases: readonly Pick<TestCaseRow, 'code' | 'sources'>[],
): RequirementRow[] {
  const byTc = new Map(rows.map((r) => [r.tc, r]));
  const codes = new Map<string, RunRow[]>();
  for (const c of cases) {
    const row = byTc.get(c.code);
    if (row === undefined) continue;
    for (const s of c.sources) codes.set(s, [...(codes.get(s) ?? []), row]);
  }
  return [...codes.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([code, list]) => {
      const pass = list.filter((r) => r.outcome === 'pass').length;
      const fail = list.filter((r) => r.outcome === 'fail' || r.outcome === 'flaky').length;
      return {
        code,
        tcCount: list.length,
        pass,
        fail,
        outcome: fail > 0 ? 'fail' : pass === list.length ? 'pass' : 'not_run',
      };
    });
}

/** Các giá trị đã dùng ở các đợt trước (gợi ý cho ô bản build, môi trường), mới nhất trước. */
export function usedValues(runs: readonly TestRun[], pick: (r: TestRun) => string): string[] {
  return [...new Set([...runs].sort((a, b) => b.seq - a.seq).map(pick))];
}

/** Đợt mới nhất. */
export const latestRun = (runs: readonly TestRun[]): TestRun | undefined =>
  [...runs].sort((a, b) => b.seq - a.seq)[0];

// --------------------------------------------------------------- kết quả từng bước (ERR-S6-06)

export const STEP_MESSAGE = { min: 5, max: 2000 } as const;

/** Số ký tự (điểm mã), như máy chủ đếm. */
export const charCount = (s: string) => [...s.trim()].length;

export interface StepDraft {
  readonly outcome?: StepResult['outcome'];
  readonly message: string;
}

/** Lỗi của một bước nhập: chưa chọn kết quả, hoặc nhận xét sai độ dài. */
export function stepProblem(d: StepDraft): 'outcome' | 'message' | undefined {
  if (d.outcome === undefined) return 'outcome';
  const n = charCount(d.message);
  if (n > STEP_MESSAGE.max) return 'message';
  if (d.outcome === 'fail' && n < STEP_MESSAGE.min) return 'message';
  return undefined;
}

/** Các bước đã chọn kết quả thành `StepResult` gửi máy chủ. */
export function stepResultsOf(drafts: ReadonlyMap<number, StepDraft>): StepResult[] {
  return [...drafts.entries()]
    .filter(([, d]) => d.outcome !== undefined)
    .sort(([a], [b]) => a - b)
    .map(([step, d]) => ({
      step,
      outcome: d.outcome as StepResult['outcome'],
      ...(d.message.trim() === '' ? {} : { message: d.message.trim() }),
    }));
}

/** Nháp ban đầu từ kết quả đã ghi. */
export function draftsOf(steps: readonly StepResult[]): Map<number, StepDraft> {
  return new Map(steps.map((s) => [s.step, { outcome: s.outcome, message: s.message ?? '' }]));
}

// ------------------------------------------------------------------------ sổ lỗi (mục 4, 5.5)

/** Chuyển trạng thái DEF hợp lệ (sơ đồ DEF ở mục 4 của DDD-06). */
export const DEFECT_TRANSITIONS: Readonly<Record<DefectStatus, readonly DefectStatus[]>> = {
  new: ['fixing', 'not_a_defect', 'deferred'],
  fixing: ['awaiting_retest', 'deferred'],
  awaiting_retest: ['closed', 'fixing'],
  deferred: ['fixing'],
  closed: [],
  not_a_defect: [],
};

export const SEVERITIES: readonly Severity[] = ['critical', 'high', 'medium', 'low'];
export const DEFECT_STATUSES: readonly DefectStatus[] = [
  'new',
  'fixing',
  'awaiting_retest',
  'deferred',
  'closed',
  'not_a_defect',
];
export const DECISION_REASON = { min: 10, max: 2000 } as const;

/** Độ dài tối đa (điểm mã) của tiêu đề DEF trên bảng SCR-62, kể cả dấu ba chấm. */
export const DEFECT_TITLE_MAX = 80;

/** Độ dài tiêu đề và bước tái hiện khi ghi DEF (SRS-06 mục 7.2; DEF-P4-016). */
export const TITLE_LEN = { min: 5, max: 150 } as const;
export const REPRO_LEN = { min: 10, max: 5000 } as const;
export const inRange = (v: string, r: { readonly min: number; readonly max: number }): boolean =>
  v.length >= r.min && v.length <= r.max;

/**
 * Tiêu đề của DEF trên bảng SCR-62: dòng đầu không rỗng của Bước tái hiện; dài quá
 * `DEFECT_TITLE_MAX` ký tự thì cắt và thêm "…" (tổng không quá `DEFECT_TITLE_MAX`). Thực thể DEF
 * không có trường tiêu đề riêng, nên tiêu đề được tính, không lưu.
 */
export function defectTitle(reproSteps: string): string {
  const line = reproSteps
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l !== '');
  if (line === undefined) return '';
  const chars = [...line];
  return chars.length <= DEFECT_TITLE_MAX
    ? line
    : `${chars
        .slice(0, DEFECT_TITLE_MAX - 1)
        .join('')
        .trimEnd()}…`;
}

/** Trạng thái kết thúc của DEF. */
export const isClosed = (s: DefectStatus) => s === 'closed' || s === 'not_a_defect';

/** DEF chặn UAT và cổng 6 (BR-S6-03): mức Nghiêm trọng hoặc Cao, chưa Đã đóng hay Không phải lỗi. */
export const isBlocking = (d: Pick<Defect, 'severity' | 'status'>): boolean =>
  (d.severity === 'critical' || d.severity === 'high') && !isClosed(d.status);

/** Chuyển cần lý do (ERR-S6-03). */
export const needsReason = (to: DefectStatus) => to === 'not_a_defect' || to === 'deferred';

export interface DefectFilter {
  readonly status: '' | 'open' | 'closed';
  readonly severity: Severity | '';
  readonly requirement: string;
}

export function filterDefects(defs: readonly Defect[], f: DefectFilter): Defect[] {
  const q = f.requirement.trim().toUpperCase();
  return defs.filter(
    (d) =>
      (f.status === '' || (f.status === 'closed') === isClosed(d.status)) &&
      (f.severity === '' || d.severity === f.severity) &&
      (q === '' ||
        (d.requirement ?? '').toUpperCase().includes(q) ||
        (d.crCode ?? '').toUpperCase().includes(q)),
  );
}

/**
 * Lỗi lọt từ SIT sang UAT (BR-S6-22): DEF nguồn `uat` mà mã yêu cầu có ít nhất một TC Đạt trong SIT
 * trên cùng bản build.
 */
export function leakedDefects(
  defs: readonly Defect[],
  runs: readonly TestRun[],
  cases: readonly Pick<TestCaseRow, 'code' | 'sources'>[],
): string[] {
  return defs
    .filter((d) => {
      const req = d.requirement;
      if (d.source !== 'uat' || req === undefined) return false;
      return cases.some(
        (c) => c.sources.includes(req) && outcomeOf(resultsOf(runs, c.code, d.build)) === 'pass',
      );
    })
    .map((d) => d.code);
}

/** Bước UAT của DEF: `<mã UC>#<số bước>`. */
export const uatStepRef = (uc: string, step: number) => `${uc}#${step}`;

/** Giá trị điền sẵn cho biểu mẫu Ghi DEF, đọc từ địa chỉ trang. */
export interface DefectPrefill {
  readonly tc: string;
  readonly uatStep: string;
  readonly requirement: string;
  readonly build: string;
  readonly reproSteps: string;
  readonly source: Defect['source'];
  readonly evidence: readonly string[];
}

export function defectPrefill(params: URLSearchParams): DefectPrefill {
  const get = (k: string) => params.get(k)?.trim() ?? '';
  const source = get('source');
  return {
    tc: get('tc'),
    uatStep: get('uatStep'),
    requirement: get('requirement'),
    build: get('build'),
    reproSteps: get('repro'),
    source:
      source === 'uat' || source === 'performance' || source === 'security'
        ? source
        : get('uatStep') !== ''
          ? 'uat'
          : 'sit',
    evidence: params.getAll('evidence').filter((e) => e.trim() !== ''),
  };
}

/** Địa chỉ mở biểu mẫu Ghi DEF với giá trị điền sẵn. */
export function newDefectQuery(p: Partial<DefectPrefill>): string {
  const q = new URLSearchParams({ new: '1' });
  const set = (k: string, v: string | undefined) => {
    if (v) q.set(k, v);
  };
  set('tc', p.tc);
  set('uatStep', p.uatStep);
  set('requirement', p.requirement);
  set('build', p.build);
  set('repro', p.reproSteps);
  set('source', p.source);
  for (const e of p.evidence ?? []) q.append('evidence', e);
  return `?${q.toString()}`;
}

/** Bước tái hiện dựng từ các bước không đạt: "Bước n: thao tác; nhận xét". */
export function reproOf(
  steps: readonly { readonly n: number; readonly action: string }[],
  results: readonly StepResult[],
): string {
  return results
    .filter((r) => r.outcome === 'fail')
    .map((r) => {
      const action = steps.find((s) => s.n === r.step)?.action ?? '';
      return `${r.step}. ${action}${r.message ? ` (${r.message})` : ''}`.trim();
    })
    .join('\n');
}

// ------------------------------------------------------------------------------- UAT (mục 5.6)

export type UatState = 'passed' | 'failed' | 'inProgress' | 'notStarted';

/** Trạng thái UAT của một UC trên bản build. */
export function uatState(script: UatScript, result: UatResult | undefined): UatState {
  if (result === undefined || result.steps.length === 0) return 'notStarted';
  if (result.steps.some((s) => s.outcome === 'fail')) return 'failed';
  const done = new Set(result.steps.map((s) => s.step));
  return script.steps.length > 0 && script.steps.every((s) => done.has(s.step))
    ? 'passed'
    : 'inProgress';
}

/**
 * Vai trò ký được ghi kết quả UAT: vai trò ký của cổng 6 có chữ "nghiệp vụ" hoặc "business"; không có
 * thì mọi vai trò ký của cổng 6 (như máy chủ, `businessSignRoles`).
 */
export function businessRoles(
  gates: readonly { readonly gate: number; readonly signRoles: readonly string[] }[],
): string[] {
  const roles = gates.find((g) => g.gate === 6)?.signRoles ?? [];
  const business = roles.filter((r) => /nghiệp vụ|business/i.test(r));
  return business.length > 0 ? business : [...roles];
}

// ------------------------------------------------------------------- biên bản nghiệm thu (SCR-64)

/** Mã tài liệu biên bản nghiệm thu (máy chủ: `ACCEPTANCE_ID`). */
export const ACCEPTANCE_ID = 'TEST-NGHIEM-THU';

/** Bản build ghi ở phần đầu (front matter) của biên bản; không có thì `undefined`. */
export function acceptanceBuild(source: string): string | undefined {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(source);
  const line = m?.[1] ? /^build:\s*["']?([^"'\r\n]+?)["']?\s*$/m.exec(m[1]) : null;
  return line?.[1];
}

/**
 * Nội dung hiển thị của biên bản: bỏ phần đầu, tiêu đề cấp 1 và mục Bảng ghi nhận thay đổi, còn lại
 * 5 mục của biên bản.
 */
export function acceptanceBody(source: string): string {
  const lines = source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').split(/\r?\n/);
  const out: string[] = [];
  let skip = false;
  for (const l of lines) {
    if (/^#\s/.test(l)) continue;
    if (/^##\s/.test(l)) skip = /^##\s+(Bảng ghi nhận thay đổi|Change log)\s*$/.test(l);
    if (!skip) out.push(l);
  }
  return out.join('\n').trim();
}
