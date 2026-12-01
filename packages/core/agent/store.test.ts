import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

import { gitText } from '../git/index.js';
import { createTempRepo, TEST_AUTHOR, type TempRepo } from '../git/temp-repo.js';
import { parseYamlValue } from '../kernel/index.js';
import {
  AGENT_FIELDS,
  AGENT_RUN_SCHEMA,
  isRunId,
  newRunId,
  RUN_EVENT_SCHEMA,
  RUN_UNIT_SCHEMA,
  runPath,
  type AgentRun,
} from './model.js';
import { closeOrphanRuns, listRuns, readRun, writeRun } from './store.js';

const spec = parseYamlValue(
  readFileSync(
    fileURLToPath(new URL('../../../docs/DDD/api/openapi.yaml', import.meta.url)),
    'utf8',
  ),
);
const schemas = (spec.ok ? spec.value : {}) as {
  components: { schemas: Record<string, { properties: object; required?: string[] }> };
};

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

const clock = { now: () => new Date('2026-11-30T07:08:09.123Z') };

const RUN: AgentRun = {
  runId: 'R20261130-070809-ab12',
  stage: 2,
  agentType: 'compose',
  model: 'claude-opus-5-5',
  connectionMode: 'subscription',
  startedBy: 'huy',
  startedAt: '2026-11-30T07:08:09Z',
  outcome: 'running',
  target: 'SRS-01',
  units: [],
};

describe('bản ghi lần chạy (TSK-052)', () => {
  it.each([
    ['AgentRun', AGENT_RUN_SCHEMA],
    ['RunUnit', RUN_UNIT_SCHEMA],
    ['RunEvent', RUN_EVENT_SCHEMA],
  ] as const)('%s khớp openapi.yaml', (name, ours) => {
    const theirs = schemas.components.schemas[name];
    expect(Object.keys(ours.properties)).toEqual(Object.keys(theirs?.properties ?? {}));
    expect(Object.keys(ours.properties)).toEqual([...AGENT_FIELDS[name]]);
    expect([...ours.required].sort()).toEqual([...(theirs?.required ?? [])].sort());
  });

  it('mã lần chạy theo mẫu, đường dẫn theo năm', () => {
    const id = newRunId(clock, () => 'x9z0');
    expect(id).toBe('R20261130-070809-x9z0');
    expect(isRunId(id)).toBe(true);
    expect(isRunId(newRunId(clock))).toBe(true);
    expect(runPath(id)).toBe('.sdlc/runs/2026/R20261130-070809-x9z0.yaml');
  });

  it('ghi hai lần (bắt đầu, kết thúc), đọc lại đúng; commit mang Sdlc-Run', async () => {
    const t = await createTempRepo();
    repos.push(t);
    await t.write({ 'README.md': '# A\n' });
    const start = await writeRun(t.repo, RUN, 'agent.start', TEST_AUTHOR);
    expect(start.ok).toBe(true);
    expect(await readRun(t.repo, RUN.runId)).toEqual({ ok: true, value: RUN });
    const end: AgentRun = {
      ...RUN,
      outcome: 'completed',
      endedAt: '2026-11-30T07:20:00Z',
      inputTokens: 120_000,
      outputTokens: 30_000,
      costNote: 'subscription',
      units: [
        { name: 'Mục 3', status: 'committed', commit: 'a'.repeat(40), files: ['docs/SRS/a.md'] },
        { name: 'Mục 4', status: 'rejected', files: ['.sdlc/x'], rejectReason: 'ERR-AIC-07' },
      ],
    };
    expect((await writeRun(t.repo, end, 'agent.end', TEST_AUTHOR)).ok).toBe(true);
    const all = await listRuns(t.repo);
    expect(all.ok && all.value).toEqual([end]);
    const msg = await gitText(t.repo.root, ['log', '-2', '--format=%B%x00']);
    expect(msg.ok && msg.value).toContain(
      'Sdlc-Action: agent.end\nSdlc-Run: R20261130-070809-ab12',
    );
    expect(msg.ok && msg.value).toContain('Sdlc-Action: agent.start');
    // Giá trị sai lược đồ không được ghi.
    const bad = await writeRun(t.repo, { ...RUN, stage: 9 }, 'agent.start', TEST_AUTHOR);
    expect(bad.ok ? '' : bad.error.code).toBe('SYS-01');
  });

  it('khởi động lại đóng bản ghi running mồ côi với SYS-01, giữ lần chạy đang chạy', async () => {
    const t = await createTempRepo();
    repos.push(t);
    await t.write({ 'README.md': '# A\n' });
    const other = { ...RUN, runId: 'R20261130-070810-cd34', stage: 3 };
    await writeRun(t.repo, RUN, 'agent.start', TEST_AUTHOR);
    await writeRun(t.repo, other, 'agent.start', TEST_AUTHOR);
    const closed = await closeOrphanRuns(t.repo, new Set([other.runId]), TEST_AUTHOR, clock);
    expect(closed.ok && closed.value).toEqual([RUN.runId]);
    const r = await readRun(t.repo, RUN.runId);
    expect(r.ok && r.value).toMatchObject({
      outcome: 'error',
      errorCode: 'SYS-01',
      endedAt: '2026-11-30T07:08:09Z',
    });
    const stage3 = await listRuns(t.repo, 'HEAD', { stage: 3 });
    expect(stage3.ok && stage3.value.map((x) => x.outcome)).toEqual(['running']);
  });
});
