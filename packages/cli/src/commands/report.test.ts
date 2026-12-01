import { writeRun, type AgentRun } from '@sdlc-studio/core/agent';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createProgram } from '../program.js';
import { costCell, formatDuration } from './report.js';

async function sdlc(...args: string[]) {
  let out = '';
  let err = '';
  let code: number | undefined;
  const program = createProgram({
    version: '0.0.0',
    io: { out: (s) => (out += s), err: (s) => (err += s) },
    exit: (c) => (code = c),
  });
  await program.parseAsync(['node', 'sdlc', ...args]);
  return { code, out, err };
}

const run = (runId: string, over: Partial<AgentRun>): AgentRun => ({
  runId,
  stage: 1,
  agentType: 'compose',
  model: 'm',
  connectionMode: 'api_key',
  startedBy: 'huy',
  startedAt: '2026-12-01T08:00:00Z',
  endedAt: '2026-12-01T09:02:00Z',
  outcome: 'completed',
  units: [],
  ...over,
});

describe('sdlc report usage (TSK-116)', () => {
  let t: TempRepo;
  beforeAll(async () => {
    t = await createTempRepo();
    const author = { name: 'Huy', email: 'huy@example.invalid' };
    await writeRun(
      t.repo,
      run('R20261201-080000-aaaa', { inputTokens: 1_000_000, cost: '3.00', costNote: 'priced' }),
      'agent.end',
      author,
    );
    await writeRun(
      t.repo,
      run('R20261202-080000-bbbb', {
        startedAt: '2026-12-02T08:00:00Z',
        endedAt: '2026-12-02T08:00:30Z',
        model: 'khac',
        costNote: 'no_price',
      }),
      'agent.end',
      author,
    );
  });
  afterAll(() => t.dispose());

  it('bảng theo giai đoạn, loại tác tử, dòng tổng; ghi chú lần chạy chưa có đơn giá', async () => {
    const r = await sdlc('report', 'usage', t.repo.root);
    expect(r.code).toBe(0);
    expect(r.out).toContain('Báo cáo thời gian và chi phí (mọi thời điểm)');
    expect(r.out).toMatch(/^Tổng\s+2\s+1 giờ 02 phút\s+1000000\s+0\s+3,00\s+1$/m);
    expect(r.out).toContain('1 lần chạy dùng mô hình chưa có đơn giá');
  });

  it('JSON theo khoảng ngày; from sau to là SYS-02, mã thoát 2', async () => {
    const r = await sdlc(
      'report',
      'usage',
      t.repo.root,
      '--from',
      '2026-12-02',
      '--format',
      'json',
    );
    expect(r.code).toBe(0);
    const body = JSON.parse(r.out) as { unpricedRuns: number; totalCost?: string };
    expect(body).toMatchObject({ unpricedRuns: 1 });
    expect(body.totalCost).toBeUndefined();
    const bad = await sdlc(
      'report',
      'usage',
      t.repo.root,
      '--from',
      '2026-12-03',
      '--to',
      '2026-12-01',
    );
    expect(bad.code).toBe(2);
    expect(bad.err).toContain('SYS-02');
  });

  it('định dạng thời gian và chi phí', () => {
    expect(formatDuration(3725)).toBe('1 giờ 02 phút');
    expect(formatDuration(30)).toBe('0 phút');
    const base = { runs: 2, completed: 2, durationSeconds: 0, inputTokens: 0, outputTokens: 0 };
    expect(costCell({ ...base, pricedRuns: 0, subscriptionRuns: 2, unpricedRuns: 0 })).toBe(
      'Thuê bao',
    );
    expect(costCell({ ...base, pricedRuns: 0, subscriptionRuns: 1, unpricedRuns: 1 })).toBe('–');
  });
});
