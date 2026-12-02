/**
 * Kết quả TC theo bản build, TC không ổn định, tỷ lệ đạt, kết quả thủ công (mục 5.3, 5.4 của DDD-06;
 * BR-S6-23, BR-S6-24, FR-S6-09, FR-S6-17; TSK-135). Hàm thuần.
 *
 * `tcOutcome(tc, build)`: mọi kết quả của TC trên bản build theo thứ tự thời gian (đợt theo `seq`,
 * trong đợt theo thứ tự ghi), bỏ `not_run`. Rỗng: `not_run`. Có hai kết quả khác nhau: không ổn định,
 * trừ khi 3 kết quả gần nhất đều `pass`, khi đó là `pass`. Còn lại: kết quả gần nhất. Kết quả ghi trên
 * bản build khác không được tính (BR-S6-04).
 *
 * Tỷ lệ đạt: `truncate1(số TC có kết quả pass, số TC có kết quả khác not_run)`, cắt (không làm tròn)
 * tới một chữ số thập phân; TC không ổn định nằm ở mẫu số, không ở tử số.
 */
import { err, ok, type Result } from '@sdlc-studio/core/kernel';

import { STEP_MESSAGE, type StepResult, type TcResult, type TestRun } from './exec-model.js';

/** Kết quả tính của một TC trên một bản build. */
export type TcBuildOutcome = 'pass' | 'fail' | 'not_run' | 'flaky';

/** Số lần Đạt liên tiếp gần nhất để TC không ổn định trở lại Đạt. */
export const STABLE_PASSES = 3;

/** Mọi kết quả của `tc` trên `build` theo thứ tự thời gian. */
export function resultsOf(runs: readonly TestRun[], tc: string, build: string): TcResult[] {
  return [...runs]
    .sort((a, b) => a.seq - b.seq)
    .flatMap((r) => r.results.filter((x) => x.tc === tc && x.build === build));
}

/** Kết quả của một TC từ dãy kết quả theo thứ tự thời gian (BR-S6-24). */
export function outcomeOf(results: readonly Pick<TcResult, 'outcome'>[]): TcBuildOutcome {
  const seen = results.map((r) => r.outcome).filter((o) => o !== 'not_run');
  const last = seen[seen.length - 1];
  if (last === undefined) return 'not_run';
  if (new Set(seen).size === 1) return last;
  const tail = seen.slice(-STABLE_PASSES);
  return tail.length === STABLE_PASSES && tail.every((o) => o === 'pass') ? 'pass' : 'flaky';
}

/** `tcOutcome(tc, build)` của mục 5.4. */
export function tcOutcome(runs: readonly TestRun[], tc: string, build: string): TcBuildOutcome {
  return outcomeOf(resultsOf(runs, tc, build));
}

/** Cắt `n / d × 100` tới một chữ số thập phân; `d = 0` thì `undefined`. Ví dụ truncate1(188, 200) = 94. */
export function truncate1(n: number, d: number): number | undefined {
  if (d <= 0) return undefined;
  return Math.floor((n * 1000) / d) / 10;
}

export interface PassRate {
  readonly build: string;
  readonly pass: number;
  readonly fail: number;
  readonly flaky: number;
  readonly notRun: number;
  /** Phần trăm cắt một chữ số; không có TC đã chạy thì `undefined`. */
  readonly rate?: number;
  /** TC không ổn định trên bản build. */
  readonly flakyTcs: readonly string[];
}

/** Tỷ lệ đạt của bản build trên tập TC `tcs` (mặc định mọi TC có kết quả trên bản build). */
export function passRate(
  runs: readonly TestRun[],
  build: string,
  tcs?: readonly string[],
): PassRate {
  const codes = tcs ?? [
    ...new Set(runs.flatMap((r) => r.results.filter((x) => x.build === build).map((x) => x.tc))),
  ];
  let pass = 0;
  let fail = 0;
  let notRun = 0;
  const flakyTcs: string[] = [];
  for (const tc of codes) {
    const o = tcOutcome(runs, tc, build);
    if (o === 'pass') pass += 1;
    else if (o === 'fail') fail += 1;
    else if (o === 'flaky') flakyTcs.push(tc);
    else notRun += 1;
  }
  const rate = truncate1(pass, pass + fail + flakyTcs.length);
  return {
    build,
    pass,
    fail,
    flaky: flakyTcs.length,
    notRun,
    ...(rate === undefined ? {} : { rate }),
    flakyTcs: flakyTcs.sort(),
  };
}

const LINE_BREAK = /\r\n|[\r\n\u0085\u2028\u2029]/g;

/**
 * Kiểm và chuẩn hóa kết quả từng bước nhập tay (FR-S6-09, ERR-S6-06): số bước từ 1, không trùng,
 * sắp tăng; bước `fail` phải có nhận xét 5 đến 2.000 ký tự; nhận xét của bước `pass` không bắt buộc
 * nhưng không quá 2.000 ký tự. Danh sách rỗng là SYS-02.
 */
export function manualSteps(input: unknown): Result<StepResult[]> {
  if (!Array.isArray(input) || input.length === 0) return err('SYS-02', { field: 'steps' });
  const out: StepResult[] = [];
  for (const raw of input as unknown[]) {
    const s = raw as Partial<Record<keyof StepResult, unknown>> | null;
    const step = s?.step;
    const outcome = s?.outcome;
    if (typeof step !== 'number' || !Number.isInteger(step) || step < 1)
      return err('SYS-02', { field: 'steps.step' });
    if (outcome !== 'pass' && outcome !== 'fail') return err('SYS-02', { field: 'steps.outcome' });
    const message =
      typeof s?.message === 'string'
        ? s.message.normalize('NFC').replace(LINE_BREAK, ' ').trim()
        : '';
    const n = [...message].length;
    if (outcome === 'fail' && (n < STEP_MESSAGE.min || n > STEP_MESSAGE.max))
      return err('ERR-S6-06', { step, min: STEP_MESSAGE.min, max: STEP_MESSAGE.max });
    if (n > STEP_MESSAGE.max)
      return err('ERR-S6-06', { step, min: STEP_MESSAGE.min, max: STEP_MESSAGE.max });
    if (out.some((x) => x.step === step)) return err('SYS-02', { field: 'steps.step', step });
    out.push({ step, outcome, ...(n > 0 ? { message } : {}) });
  }
  return ok(out.sort((a, b) => a.step - b.step));
}

/**
 * Đặt kết quả thủ công của `tc` vào đợt `run`: kết quả TC là `fail` khi có bước `fail` (mục 5.3).
 * TC không có trong đợt là SYS-03. Giữ `evidence`, `def` của kết quả cũ.
 */
export function withManualResult(
  run: TestRun,
  tc: string,
  steps: readonly StepResult[],
): Result<{ run: TestRun; result: TcResult }> {
  const i = run.results.findIndex((r) => r.tc === tc);
  const old = run.results[i];
  if (old === undefined) return err('SYS-03', { tc });
  const result: TcResult = {
    ...old,
    build: run.build,
    outcome: steps.some((s) => s.outcome === 'fail') ? 'fail' : 'pass',
    steps: [...steps],
    manual: true,
  };
  return ok({
    run: { ...run, results: run.results.map((r, j) => (j === i ? result : r)) },
    result,
  });
}
