import { describe, expect, it } from 'vitest';

import { runCost, sumCosts } from '../agent/cost.js';
import type { AgentRun } from '../agent/model.js';
import { usageReport, validUsageRange } from './usage.js';

const API = {
  mode: 'api_key' as const,
  prices: [{ model: 'm', inputPerMTok: '3', outputPerMTok: '15' }],
};

function run(over: Partial<AgentRun> & Pick<AgentRun, 'runId'>): AgentRun {
  return {
    stage: 2,
    agentType: 'compose',
    model: 'm',
    connectionMode: 'api_key',
    startedBy: 'huy',
    startedAt: '2026-12-01T08:00:00Z',
    endedAt: '2026-12-01T08:10:00Z',
    outcome: 'completed',
    units: [],
    ...over,
  };
}

const priced = (
  runId: string,
  inputTokens: number,
  outputTokens = 0,
  extra: Partial<AgentRun> = {},
) =>
  run({
    runId,
    inputTokens,
    outputTokens,
    ...runCost(API, 'm', { inputTokens, outputTokens }),
    ...extra,
  });

describe('usageReport (TSK-116; BR-COR-22)', () => {
  it('2 lần chạy 1.000.000 token vào, giá 3: chi phí 6.00; thuê bao không cộng chi phí', () => {
    const r = usageReport([
      priced('R20261201-080000-aaaa', 1_000_000),
      priced('R20261201-090000-bbbb', 1_000_000),
      run({
        runId: 'R20261201-100000-cccc',
        connectionMode: 'subscription',
        inputTokens: 5_000_000,
        outputTokens: 10,
        costNote: 'subscription',
      }),
    ]);
    expect(r.totalCost).toBe('6.00');
    expect(r.unpricedRuns).toBe(0);
    const total = r.rows.at(-1);
    expect(total).toEqual({
      runs: 3,
      completed: 3,
      durationSeconds: 1800,
      inputTokens: 7_000_000,
      outputTokens: 10,
      cost: '6.00',
      pricedRuns: 2,
      subscriptionRuns: 1,
      unpricedRuns: 0,
    });
  });

  it('dòng theo giai đoạn, theo loại tác tử, dòng tổng; tổng khớp tổng các lần chạy', () => {
    const running = { ...run({ runId: 'R20261201-110000-dddd', outcome: 'running' }) };
    delete (running as { endedAt?: string }).endedAt;
    const runs = [
      priced('R20261201-080000-aaaa', 120_000, 30_000, { stage: 3 }),
      priced('R20261201-090000-bbbb', 120_000, 30_000, { stage: 1, agentType: 'review' }),
      run({
        runId: 'R20261201-100000-cccc',
        stage: 3,
        model: 'khac',
        inputTokens: 10,
        costNote: 'no_price',
        outcome: 'error',
      }),
      running,
    ];
    const r = usageReport(runs);
    expect(r.rows.map((x) => [x.stage, x.agentType, x.runs, x.cost])).toEqual([
      [1, undefined, 1, '0.81'],
      [3, undefined, 2, '0.81'],
      [undefined, 'compose', 2, '0.81'],
      [undefined, 'review', 1, '0.81'],
      [undefined, undefined, 3, '1.62'],
    ]);
    expect(r.totalCost).toBe('1.62');
    expect(r.unpricedRuns).toBe(1);
    expect(r.rows.at(-1)?.completed).toBe(2);
    const stages = r.rows.filter((x) => x.stage !== undefined);
    expect(stages.reduce((n, x) => n + x.inputTokens, 0)).toBe(r.rows.at(-1)?.inputTokens);
  });

  it('khoảng ngày tính cả hai đầu; không lần nào priced thì không có chi phí', () => {
    const runs = [
      run({
        runId: 'R20261130-080000-aaaa',
        startedAt: '2026-11-30T23:59:00Z',
        costNote: 'subscription',
      }),
      run({
        runId: 'R20261202-080000-bbbb',
        startedAt: '2026-12-02T00:00:00Z',
        costNote: 'subscription',
      }),
    ];
    expect(usageReport(runs, { from: '2026-12-01', to: '2026-12-02' }).rows.at(-1)?.runs).toBe(1);
    expect(usageReport(runs, { to: '2026-11-30' }).rows.at(-1)?.runs).toBe(1);
    const r = usageReport(runs);
    expect(r.totalCost).toBeUndefined();
    expect(r.rows.at(-1)?.cost).toBeUndefined();
    expect(usageReport([]).rows).toEqual([
      {
        runs: 0,
        completed: 0,
        durationSeconds: 0,
        inputTokens: 0,
        outputTokens: 0,
        pricedRuns: 0,
        subscriptionRuns: 0,
        unpricedRuns: 0,
      },
    ]);
  });

  it('validUsageRange: from sau to, sai dạng là không hợp lệ', () => {
    expect(validUsageRange({})).toBe(true);
    expect(validUsageRange({ from: '2026-12-01', to: '2026-12-01' })).toBe(true);
    expect(validUsageRange({ from: '2026-12-02', to: '2026-12-01' })).toBe(false);
    expect(validUsageRange({ from: '1/12/2026' })).toBe(false);
  });

  it('sumCosts cộng bằng số nguyên', () => {
    expect(sumCosts(['0.1', '0.2'])).toBe('0.30');
    expect(sumCosts([])).toBe('0.00');
    expect(sumCosts(['0.0001', '1.9999'])).toBe('2.00');
  });
});
