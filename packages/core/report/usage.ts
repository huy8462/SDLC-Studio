/**
 * Báo cáo thời gian và chi phí (CMP-11; `getUsageReport`; FR-AIC-08, FR-AIC-09; SCR-17; TSK-116):
 * gom các lần chạy tác tử đã kết thúc theo giai đoạn và theo loại tác tử (mục 5.11 của DDD-00).
 *
 * Tổng chi phí chỉ cộng các lần `priced` (BR-COR-22), bằng số nguyên như `runCost`; lần chạy bằng
 * thuê bao (`subscription`) và lần chạy mà mô hình chưa có đơn giá (`no_price`) được đếm riêng, không
 * cộng vào tổng. Lần chạy còn `running` không vào báo cáo. Hàm thuần.
 */
import { sumCosts } from '../agent/cost.js';
import type { AgentRun } from '../agent/model.js';

/** Khoảng ngày `YYYY-MM-DD`, tính cả hai đầu, so với ngày (UTC) của `startedAt`. */
export interface UsageRange {
  readonly from?: string;
  readonly to?: string;
}

/**
 * Một dòng của báo cáo. Dòng theo giai đoạn có `stage`, dòng theo loại tác tử có `agentType`, dòng
 * tổng không có cả hai.
 */
export interface UsageReportRow {
  readonly stage?: number;
  readonly agentType?: string;
  readonly runs: number;
  /** Lần chạy kết thúc `completed`. */
  readonly completed: number;
  /** Tổng số giây từ `startedAt` tới `endedAt`. */
  readonly durationSeconds: number;
  readonly inputTokens: number;
  readonly outputTokens: number;
  /** Tổng chi phí của các lần `priced`; không có lần nào `priced` thì vắng. */
  readonly cost?: string;
  readonly pricedRuns: number;
  readonly subscriptionRuns: number;
  readonly unpricedRuns: number;
}

export interface UsageReport {
  readonly rows: readonly UsageReportRow[];
  /** Chi phí của dòng tổng; không có lần nào `priced` thì vắng. */
  readonly totalCost?: string;
  readonly unpricedRuns: number;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Khoảng ngày hợp lệ: đúng dạng, `from` không sau `to`. */
export function validUsageRange(range: UsageRange): boolean {
  if (range.from !== undefined && !DATE.test(range.from)) return false;
  if (range.to !== undefined && !DATE.test(range.to)) return false;
  return range.from === undefined || range.to === undefined || range.from <= range.to;
}

const seconds = (r: AgentRun) =>
  r.endedAt === undefined
    ? 0
    : Math.max(
        0,
        Math.round((new Date(r.endedAt).getTime() - new Date(r.startedAt).getTime()) / 1000),
      );

function row(runs: readonly AgentRun[], key: Pick<UsageReportRow, 'stage' | 'agentType'>) {
  const priced = runs.filter((r) => r.costNote === 'priced' && r.cost !== undefined);
  const out: UsageReportRow = {
    ...key,
    runs: runs.length,
    completed: runs.filter((r) => r.outcome === 'completed').length,
    durationSeconds: runs.reduce((n, r) => n + seconds(r), 0),
    inputTokens: runs.reduce((n, r) => n + (r.inputTokens ?? 0), 0),
    outputTokens: runs.reduce((n, r) => n + (r.outputTokens ?? 0), 0),
    ...(priced.length > 0 ? { cost: sumCosts(priced.map((r) => r.cost ?? '0')) } : {}),
    pricedRuns: priced.length,
    subscriptionRuns: runs.filter((r) => r.costNote === 'subscription').length,
    unpricedRuns: runs.filter((r) => r.costNote === 'no_price').length,
  };
  return out;
}

function groupBy<K>(runs: readonly AgentRun[], key: (r: AgentRun) => K): Map<K, AgentRun[]> {
  const m = new Map<K, AgentRun[]>();
  for (const r of runs) {
    const k = key(r);
    const list = m.get(k);
    if (list) list.push(r);
    else m.set(k, [r]);
  }
  return m;
}

/**
 * `usageReport` (mục 5.11 của DDD-00): dòng theo giai đoạn (tăng dần), dòng theo loại tác tử (theo
 * tên), rồi dòng tổng. Khoảng ngày giả định đã qua `validUsageRange`.
 */
export function usageReport(runs: readonly AgentRun[], range: UsageRange = {}): UsageReport {
  const picked = runs.filter((r) => {
    if (r.outcome === 'running') return false;
    const day = r.startedAt.slice(0, 10);
    return (
      (range.from === undefined || day >= range.from) && (range.to === undefined || day <= range.to)
    );
  });
  const byStage = [...groupBy(picked, (r) => r.stage)].sort(([a], [b]) => a - b);
  const byType = [...groupBy(picked, (r) => r.agentType)].sort(([a], [b]) =>
    a < b ? -1 : a > b ? 1 : 0,
  );
  const total = row(picked, {});
  return {
    rows: [
      ...byStage.map(([stage, rs]) => row(rs, { stage })),
      ...byType.map(([agentType, rs]) => row(rs, { agentType })),
      total,
    ],
    ...(total.cost !== undefined ? { totalCost: total.cost } : {}),
    unpricedRuns: total.unpricedRuns,
  };
}
