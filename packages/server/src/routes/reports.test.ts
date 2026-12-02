/** `getUsageReport` (TSK-116): hợp đồng openapi.yaml, khoảng ngày, SYS-02 khi from sau to. */
import { writeRun, type AgentRun } from '@sdlc-studio/core/agent';
import type { TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import {
  createTestServer,
  matchesContract,
  setupProject,
  type TestServer,
} from '../__fixtures__/server.js';

let server: TestServer;
const repos: TempRepo[] = [];
afterEach(async () => {
  await server.dispose();
  for (const r of repos.splice(0)) r.dispose();
});

const P = '/api/v1/projects/SDLC-STUDIO';
const AUTHOR = { name: 'Huy', email: 'huy@example.invalid' };

const run = (runId: string, over: Partial<AgentRun>): AgentRun => ({
  runId,
  stage: 1,
  agentType: 'compose',
  model: 'claude-opus-5-5',
  connectionMode: 'api_key',
  startedBy: 'huy',
  startedAt: '2026-12-01T08:00:00Z',
  endedAt: '2026-12-01T08:01:40Z',
  outcome: 'completed',
  units: [],
  ...over,
});

describe('getUsageReport (TSK-116)', () => {
  it('gom theo giai đoạn và loại tác tử, đúng hợp đồng; lọc khoảng ngày; from sau to là SYS-02; DEF-P4-049: dòng chéo giai đoạn × loại tác tử', async () => {
    server = await createTestServer();
    const t = await setupProject(server, {});
    repos.push(t);
    for (const r of [
      run('R20261201-080000-aaaa', {
        inputTokens: 1_000_000,
        outputTokens: 0,
        cost: '3.00',
        costNote: 'priced',
      }),
      run('R20261201-090000-bbbb', {
        stage: 2,
        inputTokens: 1_000_000,
        outputTokens: 0,
        cost: '3.00',
        costNote: 'priced',
      }),
      run('R20261202-090000-cccc', {
        startedAt: '2026-12-02T09:00:00Z',
        endedAt: '2026-12-02T09:00:10Z',
        agentType: 'review',
        connectionMode: 'subscription',
        inputTokens: 50,
        costNote: 'subscription',
      }),
      run('R20261202-100000-dddd', {
        startedAt: '2026-12-02T10:00:00Z',
        endedAt: '2026-12-02T10:00:10Z',
        model: 'khac',
        costNote: 'no_price',
        outcome: 'error',
      }),
    ]) {
      const w = await writeRun(t.repo, r, 'agent.end', AUTHOR);
      expect(w.ok).toBe(true);
    }

    const all = await server.call({ method: 'GET', url: `${P}/reports/usage` });
    expect(all.statusCode).toBe(200);
    const body: unknown = all.json();
    expect(matchesContract('getUsageReport', 200, body).errors).toBe('');
    const report = body as {
      rows: Record<string, unknown>[];
      totalCost?: string;
      unpricedRuns: number;
    };
    expect(report.totalCost).toBe('6.00');
    expect(report.unpricedRuns).toBe(1);
    expect(report.rows.map((r) => [r['stage'], r['agentType'], r['runs']])).toEqual([
      [1, undefined, 3],
      [2, undefined, 1],
      [undefined, 'compose', 3],
      [undefined, 'review', 1],
      // DEF-P4-049: dòng chéo giai đoạn × loại tác tử trước dòng tổng.
      [1, 'compose', 2],
      [1, 'review', 1],
      [2, 'compose', 1],
      [undefined, undefined, 4],
    ]);
    expect(report.rows.at(-1)).toMatchObject({
      durationSeconds: 220,
      inputTokens: 2_000_050,
      pricedRuns: 2,
      subscriptionRuns: 1,
      unpricedRuns: 1,
      completed: 3,
    });

    const day = await server.call({
      method: 'GET',
      url: `${P}/reports/usage?from=2026-12-02&to=2026-12-02`,
    });
    const dayBody = day.json() as { rows: { runs: number }[]; totalCost?: string };
    expect(matchesContract('getUsageReport', 200, dayBody).errors).toBe('');
    expect(dayBody.rows.at(-1)?.runs).toBe(2);
    expect(dayBody.totalCost).toBeUndefined();

    const bad = await server.call({
      method: 'GET',
      url: `${P}/reports/usage?from=2026-12-03&to=2026-12-01`,
    });
    expect([bad.statusCode, (bad.json() as { code: string }).code]).toEqual([400, 'SYS-02']);
    expect(matchesContract('getUsageReport', 400, bad.json()).errors).toBe('');
    const malformed = await server.call({
      method: 'GET',
      url: `${P}/reports/usage?from=1-12-2026`,
    });
    expect(malformed.statusCode).toBe(400);
  });
});
