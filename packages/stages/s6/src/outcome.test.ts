import { describe, expect, it } from 'vitest';

import { withLastResults, type TestCoverageRow } from './coverage.js';
import type { TcResult, TestRun } from './exec-model.js';
import {
  manualSteps,
  outcomeOf,
  passRate,
  tcOutcome,
  truncate1,
  withManualResult,
} from './outcome.js';

const B = 'build-a';
const res = (tc: string, outcome: TcResult['outcome'], build = B): TcResult => ({
  tc,
  build,
  outcome,
  steps: [],
  manual: false,
});
const run = (seq: number, results: TcResult[], build = B): TestRun => ({
  seq,
  build,
  environment: 'SIT',
  runBy: 'huy',
  startedAt: '2026-12-02T01:00:00Z',
  results,
});

describe('kết quả TC theo bản build (BR-S6-24)', () => {
  it('BR-S6-24: pass, fail, pass, pass, pass trên cùng build thì pass', () => {
    expect(
      outcomeOf(['pass', 'fail', 'pass', 'pass', 'pass'].map((o) => ({ outcome: o as 'pass' }))),
    ).toBe('pass');
  });

  it('BR-S6-24: hai kết quả khác nhau mà chưa đủ 3 lần Đạt liên tiếp thì không ổn định', () => {
    const o = (xs: string[]) => outcomeOf(xs.map((x) => ({ outcome: x as 'pass' })));
    expect(o(['pass', 'fail'])).toBe('flaky');
    expect(o(['fail', 'pass', 'pass'])).toBe('flaky');
    expect(o(['pass', 'pass', 'pass', 'fail'])).toBe('flaky');
    expect(o(['fail', 'fail'])).toBe('fail');
    expect(o([])).toBe('not_run');
    expect(o(['not_run', 'pass', 'not_run'])).toBe('pass');
  });

  it('BR-S6-04: kết quả trên bản build khác không được tính; thứ tự theo seq', () => {
    const runs = [
      run(2, [res('TC-A-001', 'pass')]),
      run(1, [res('TC-A-001', 'fail')]),
      run(3, [res('TC-A-001', 'fail', 'build-b')], 'build-b'),
    ];
    expect(tcOutcome(runs, 'TC-A-001', B)).toBe('flaky');
    expect(tcOutcome(runs, 'TC-A-001', 'build-b')).toBe('fail');
    expect(tcOutcome(runs, 'TC-A-001', 'build-c')).toBe('not_run');
  });
});

describe('tỷ lệ đạt (BR-S6-23)', () => {
  it('BR-S6-23: truncate1(188, 200) = 94,0; cắt, không làm tròn', () => {
    expect(truncate1(188, 200)).toBe(94);
    expect(truncate1(2, 3)).toBe(66.6);
    expect(truncate1(1, 3)).toBe(33.3);
    expect(truncate1(0, 0)).toBeUndefined();
    expect(truncate1(200, 200)).toBe(100);
  });

  it('BR-S6-23: TC không ổn định ở mẫu số, không ở tử số; not_run không tính', () => {
    const runs = [
      run(1, [
        res('TC-A-001', 'pass'),
        res('TC-A-002', 'fail'),
        res('TC-A-003', 'pass'),
        res('TC-A-004', 'not_run'),
      ]),
      run(2, [res('TC-A-003', 'fail')]),
    ];
    const r = passRate(runs, B);
    expect(r).toMatchObject({ pass: 1, fail: 1, flaky: 1, notRun: 1, rate: 33.3 });
    expect(r.flakyTcs).toEqual(['TC-A-003']);
    expect(passRate(runs, B, ['TC-A-001', 'TC-A-009'])).toMatchObject({ rate: 100, notRun: 1 });
  });
});

describe('kết quả thủ công (FR-S6-09)', () => {
  it('ERR-S6-06: bước Không đạt thiếu nhận xét hoặc nhận xét dưới 5 ký tự', () => {
    const e = manualSteps([{ step: 1, outcome: 'fail' }]);
    expect(e.ok ? '' : e.error.code).toBe('ERR-S6-06');
    const short = manualSteps([{ step: 1, outcome: 'fail', message: ' abc ' }]);
    expect(short.ok ? '' : short.error.code).toBe('ERR-S6-06');
    const long = manualSteps([{ step: 1, outcome: 'pass', message: 'x'.repeat(2001) }]);
    expect(long.ok ? '' : long.error.code).toBe('ERR-S6-06');
    expect(manualSteps([]).ok).toBe(false);
    expect(manualSteps([{ step: 0, outcome: 'pass' }]).ok).toBe(false);
    expect(
      manualSteps([
        { step: 1, outcome: 'pass' },
        { step: 1, outcome: 'pass' },
      ]).ok,
    ).toBe(false);
  });

  it('kết quả TC là fail khi có bước fail; bước sắp tăng; giữ bằng chứng cũ', () => {
    const steps = manualSteps([
      { step: 2, outcome: 'fail', message: 'Không hiện\nthông báo' },
      { step: 1, outcome: 'pass' },
    ]);
    expect(steps.ok && steps.value).toEqual([
      { step: 1, outcome: 'pass' },
      { step: 2, outcome: 'fail', message: 'Không hiện thông báo' },
    ]);
    if (!steps.ok) return;
    const base = run(1, [
      { ...res('TC-A-001', 'not_run'), evidence: ['.sdlc/stages/S6/evidence/x'] },
    ]);
    const done = withManualResult(base, 'TC-A-001', steps.value);
    expect(done.ok && done.value.result).toMatchObject({
      outcome: 'fail',
      manual: true,
      evidence: ['.sdlc/stages/S6/evidence/x'],
    });
    const pass = withManualResult(base, 'TC-A-001', [{ step: 1, outcome: 'pass' }]);
    expect(pass.ok && pass.value.result.outcome).toBe('pass');
    const missing = withManualResult(base, 'TC-A-404', steps.value);
    expect(missing.ok ? '' : missing.error.code).toBe('SYS-03');
  });
});

describe('kết quả lần chạy gần nhất của ma trận độ phủ (SCR-59)', () => {
  const row = (code: string, tcs: string[]): TestCoverageRow => ({
    code,
    kind: 'FR',
    docId: 'SRS-01',
    tcCount: tcs.length,
    tcs,
    missing: tcs.length === 0,
    belowMinimum: false,
  });

  it('lấy đợt mới nhất có TC của mã, trên bản build của đợt đó', () => {
    const runs = [
      run(1, [res('TC-A-001', 'fail'), res('TC-A-002', 'pass')]),
      run(2, [res('TC-A-001', 'pass', 'build-b')], 'build-b'),
      { ...run(3, [res('TC-A-003', 'not_run')]), endedAt: '2026-12-02T02:00:00Z' },
    ];
    const rows = withLastResults(
      [
        row('FR-A-01', ['TC-A-001']),
        row('FR-A-02', ['TC-A-002']),
        row('FR-A-03', ['TC-A-001', 'TC-A-002']),
        row('FR-A-04', ['TC-A-003']),
        row('FR-A-05', []),
      ],
      runs,
    );
    expect(rows.map((r) => [r.code, r.lastResult, r.lastRunAt])).toEqual([
      // Đợt 2 trên build-b: TC-A-001 Đạt.
      ['FR-A-01', 'pass', '2026-12-02T01:00:00Z'],
      ['FR-A-02', 'pass', '2026-12-02T01:00:00Z'],
      // Đợt 2 có TC-A-001; TC-A-002 chưa chạy trên build-b.
      ['FR-A-03', 'not_run', '2026-12-02T01:00:00Z'],
      ['FR-A-04', 'not_run', '2026-12-02T02:00:00Z'],
      ['FR-A-05', undefined, undefined],
    ]);
    // Không đạt hoặc không ổn định là fail.
    const flaky = withLastResults(
      [row('FR-A-01', ['TC-A-001'])],
      [run(1, [res('TC-A-001', 'pass')]), run(2, [res('TC-A-001', 'fail')])],
    );
    expect(flaky[0]?.lastResult).toBe('fail');
  });
});
