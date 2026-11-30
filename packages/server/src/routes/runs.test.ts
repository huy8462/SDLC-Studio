/** Nhóm điểm cuối "Tác tử" (TSK-055): 6 điểm cuối theo hợp đồng openapi.yaml, luồng SSE. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import {
  REVIEW_DEFINITION,
  RunManager,
  type AgentDefinition,
  type AgentRun,
} from '@sdlc-studio/core/agent';
import { fakeSpawn } from '@sdlc-studio/core/claude';
import { updateInstallConfig } from '@sdlc-studio/core/install';
import { ok } from '@sdlc-studio/core/kernel';
import type { TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import {
  createTestServer,
  matchesContract,
  setupProject,
  type TestServer,
} from '../__fixtures__/server.js';
import { closeOrphans } from '../app.js';

let server: TestServer;
const repos: TempRepo[] = [];
afterEach(async () => {
  await server.dispose();
  for (const r of repos.splice(0)) r.dispose();
});

const MODEL = 'claude-opus-5-5';
const P = '/api/v1/projects/SDLC-STUDIO';

const BRD = `---
sdlc: 1
id: BRD-01
type: BRD
stage: 1
title: Dự án mẫu
language: vi
version: "0.1"
---
# BRD-01. Dự án mẫu

## 1. Mục tiêu

<!-- sdlc:table declares=BO -->
| Mã | Mục tiêu | Chỉ số đo | Ngưỡng |
|---|---|---|---|
| BO-01 | Rút ngắn thời gian lập tài liệu | Số giờ lập một BRD | Dưới 8 giờ |

## 2. Phạm vi

### 2.1. Trong phạm vi

- Lập BRD.

### 2.2. Ngoài phạm vi

- Lập SRS.

## 3. Yêu cầu nghiệp vụ

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | BO | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-COR-01 | Lập BRD theo template | BO-01 | Bắt buộc | 1 |
`;

const COMPOSE: AgentDefinition = {
  agentType: 'compose',
  stages: [1],
  compose: true,
  skill: '# Skill\n',
  writeDirs: ['docs/BRD'],
  allowedTools: ['Read', 'Write'],
  inputs: () => Promise.resolve(ok(['docs/BRD/brd-01.vi.md'])),
};

const say = (text: string) =>
  JSON.stringify({
    type: 'assistant',
    message: { role: 'assistant', content: [{ type: 'text', text }] },
  });
const RESULT = JSON.stringify({
  type: 'result',
  subtype: 'success',
  is_error: false,
  terminal_reason: 'completed',
  usage: { input_tokens: 10, output_tokens: 5 },
});

async function call(op: string, method: 'GET' | 'POST' | 'PUT', url: string, payload?: object) {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  const body: unknown = r.json();
  expect(matchesContract(op, r.statusCode, body).errors, `${op}: ${r.body}`).toBe('');
  return { status: r.statusCode, body: body as Record<string, unknown> & unknown[] };
}

async function start(manager: RunManager) {
  server = await createTestServer({
    agents: { registry: [COMPOSE, REVIEW_DEFINITION], manager },
    claude: {
      env: {},
      sleep: () => Promise.resolve(),
      spawn: fakeSpawn((command) => {
        if (command.input.includes('Tác tử: review.')) {
          writeFileSync(
            join(command.cwd, 'review.json'),
            JSON.stringify([{ check: 'CHK-COR-07', docId: 'BRD-01', content: 'Thiếu số đo.' }]),
          );
          return { lines: [RESULT] };
        }
        const f = join(command.cwd, 'docs/BRD/brd-02.vi.md');
        mkdirSync(dirname(f), { recursive: true });
        writeFileSync(f, BRD.replaceAll('BRD-01', 'BRD-02'));
        return { lines: [say('<<unit-done: BRD-02>>'), RESULT] };
      }),
    },
  });
  const t = await setupProject(server, { 'docs/BRD/brd-01.vi.md': BRD });
  repos.push(t);
  await updateInstallConfig(server.paths, (c) =>
    ok({ ...c, connection: { mode: 'subscription', models: [MODEL], currency: 'USD' } }),
  );
  return t;
}

describe('điểm cuối tác tử (TSK-055)', () => {
  it('chạy, xem, danh sách, luồng SSE phát lại từ Last-Event-ID, chọn mô hình', async () => {
    const manager = new RunManager({ clock: { now: () => new Date('2026-11-30T09:00:00Z') } });
    await start(manager);

    const models = await call('saveAgentModels', 'PUT', `${P}/agent-models`, {
      agentModels: [{ stage: 1, agentType: 'compose', model: MODEL }],
    });
    expect(models.body['agentModels']).toEqual([{ stage: 1, agentType: 'compose', model: MODEL }]);
    const badModel = await server.call({
      method: 'PUT',
      url: `${P}/agent-models`,
      payload: { agentModels: [{ stage: 1, agentType: 'compose', model: 'khac' }] },
    });
    expect([badModel.statusCode, (badModel.json() as { code: string }).code]).toEqual([
      422,
      'ERR-AIC-04',
    ]);

    const started = await call('startRun', 'POST', `${P}/runs`, {
      stage: 1,
      agentType: 'compose',
      target: 'BRD-02',
    });
    expect(started.status).toBe(201);
    expect(started.body).toMatchObject({ outcome: 'running', model: MODEL, startedBy: 'huy' });
    const runId = String(started.body['runId']);
    const final = (await manager.done(runId)) as AgentRun;
    expect(final.outcome).toBe('completed');

    const got = await call('getRun', 'GET', `${P}/runs/${runId}`);
    expect(got.body).toMatchObject({ outcome: 'completed', costNote: 'subscription' });
    expect((got.body['units'] as unknown[]).length).toBe(1);
    const list = await call('listRuns', 'GET', `${P}/runs?stage=1&outcome=completed`);
    expect((list.body as { runId: string }[]).map((r) => r.runId)).toEqual([runId]);
    const none = await call('listRuns', 'GET', `${P}/runs?stage=2`);
    expect(none.body).toEqual([]);

    const sse = await server.call({ method: 'GET', url: `${P}/runs/${runId}/events` });
    expect(sse.statusCode).toBe(200);
    expect(sse.headers['content-type']).toContain('text/event-stream');
    const ids = [...sse.body.matchAll(/^id: (\d+)$/gm)].map((m) => Number(m[1]));
    expect(ids[0]).toBe(1);
    expect(sse.body).toContain('event: unit_committed');
    expect(sse.body.trimEnd().endsWith('"message":"completed"}')).toBe(true);
    // Nối lại sau sự kiện 2: chỉ nhận từ 3, không mất sự kiện nào.
    const again = await server.call({
      method: 'GET',
      url: `${P}/runs/${runId}/events`,
      headers: { 'last-event-id': '2' },
    });
    const ids2 = [...again.body.matchAll(/^id: (\d+)$/gm)].map((m) => Number(m[1]));
    expect(ids2).toEqual(ids.filter((n) => n > 2));

    const ws = await call('getStageWorkspace', 'GET', `${P}/stages/1`);
    expect(ws.body['agentTypes']).toEqual(['compose', 'review']);

    const notRunning = await server.call({ method: 'POST', url: `${P}/runs/${runId}/stop` });
    expect(notRunning.statusCode).toBe(404);
    const missing = await server.call({ method: 'GET', url: `${P}/runs/R20261130-000000-zzzz` });
    expect(missing.statusCode).toBe(404);
  }, 60_000);

  it('khởi động lại máy chủ đóng bản ghi running mồ côi', async () => {
    const manager = new RunManager({ clock: { now: () => new Date('2026-11-30T09:00:00Z') } });
    const t = await start(manager);
    await t.write({
      '.sdlc/runs/2026/R20261130-080000-orph.yaml': [
        'runId: R20261130-080000-orph',
        'stage: 1',
        'agentType: compose',
        `model: ${MODEL}`,
        'connectionMode: subscription',
        'startedBy: huy',
        "startedAt: '2026-11-30T08:00:00Z'",
        'outcome: running',
        'units: []',
        '',
      ].join('\n'),
    });
    const closed = await closeOrphans({
      paths: server.paths,
      clock: server.clock,
      agents: { registry: [], manager },
    });
    expect(closed).toEqual(['R20261130-080000-orph']);
    const got = await call('getRun', 'GET', `${P}/runs/R20261130-080000-orph`);
    expect(got.body).toMatchObject({ outcome: 'error', errorCode: 'SYS-01' });
  }, 60_000);

  it('nộp đạt thì tác tử review chạy; getReview có điểm gắn cờ; runReview lần hai ERR-GAT-02', async () => {
    const manager = new RunManager({ clock: { now: () => new Date('2026-11-30T09:00:00Z') } });
    const t = await start(manager);
    const signed = BRD.replace(
      '## 1. Mục tiêu',
      [
        '## Bảng ghi nhận thay đổi',
        '',
        '<!-- sdlc:changelog -->',
        '| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |',
        '|---|---|---|---|---|---|',
        '| (chưa có) | 30/11/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |',
        '',
        '## 1. Mục tiêu',
      ].join('\n'),
    );
    await t.write({
      'docs/BRD/brd-01.vi.md': signed,
      'docs/BRD/brd-01.en.md': signed.replace('language: vi', 'language: en'),
    });
    const sub = await call('submitToGate', 'POST', `${P}/gates/1/submissions`, {
      documents: ['BRD-01'],
    });
    expect(sub.status).toBe(201);
    expect(sub.body['result']).toBe('pass');
    const seq = Number(sub.body['seq']);
    const runId = manager.activeOn('SDLC-STUDIO', 1);
    expect(runId).toBeDefined();
    const final = (await manager.done(runId ?? '')) as AgentRun;
    expect(final).toMatchObject({ agentType: 'review', outcome: 'completed', target: `G1#${seq}` });
    const review = await call('getReview', 'GET', `${P}/gates/1/submissions/${seq}/review`);
    expect(review.body['runId']).toBe(final.runId);
    expect((review.body['flags'] as { content: string }[]).at(-1)?.content).toBe('Thiếu số đo.');
    const again = await server.call({
      method: 'POST',
      url: `${P}/gates/1/submissions/${seq}/review`,
    });
    expect([again.statusCode, (again.json() as { code: string }).code]).toEqual([
      422,
      'ERR-GAT-02',
    ]);
  }, 60_000);
});
