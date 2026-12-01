import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { runEval } from '@sdlc-studio/core/eval';
import { FakeClock } from '@sdlc-studio/core/kernel';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createTestServer, matchesContract, type TestServer } from '../__fixtures__/server.js';
import { DEFAULT_EVALS_DIR } from './eval.js';

const EVALS = fileURLToPath(new URL('../../../../evals/', import.meta.url));

let server: TestServer;
let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'sdlc-eval-srv-'));
  await cp(EVALS, dir, { recursive: true, filter: (src) => !src.includes('results') });
});
afterEach(async () => {
  await server.dispose();
  await rm(dir, { recursive: true, force: true });
});

async function ready(): Promise<void> {
  server = await createTestServer();
  await server.login();
  await server.call({
    method: 'POST',
    url: '/api/v1/setup',
    payload: { displayName: 'Huy', uiLanguage: 'vi' },
  });
}

describe('listEvalRuns (TSK-029)', () => {
  it('trả các lần chạy, mới nhất trước, đúng hợp đồng; tệp hỏng bị bỏ qua', async () => {
    await ready();
    for (const at of ['2026-11-29T10:00:00Z', '2026-11-29T11:00:00Z']) {
      const r = await runEval(dir, { clock: new FakeClock(at), appVersion: '0.1.0' });
      expect(r.ok).toBe(true);
    }
    await writeFile(join(dir, 'results', 'hong.yaml'), 'runId: [');
    const r = await server.call({
      method: 'GET',
      url: `/api/v1/evals?suitePath=${encodeURIComponent(dir)}`,
    });
    expect(r.statusCode, r.body).toBe(200);
    const body = r.json<{ at: string; stages: unknown[] }[]>();
    expect(matchesContract('listEvalRuns', 200, body).errors).toBe('');
    expect(body.map((x) => x.at)).toEqual(['2026-11-29T11:00:00Z', '2026-11-29T10:00:00Z']);
    expect(body[0]?.stages[0]).toEqual({
      stage: 0,
      seededTotal: 3,
      seededFound: 3,
      detectionPercent: '100.0',
    });
  });

  it('chưa chạy lần nào: danh sách rỗng; không phải bộ đề: 404 SYS-03', async () => {
    await ready();
    const empty = await server.call({
      method: 'GET',
      url: `/api/v1/evals?suitePath=${encodeURIComponent(dir)}`,
    });
    expect(empty.json()).toEqual([]);
    const missing = await server.call({
      method: 'GET',
      url: `/api/v1/evals?suitePath=${encodeURIComponent(join(dir, 'x'))}`,
    });
    expect(missing.statusCode).toBe(404);
  });

  it('mặc định dùng bộ đề đi kèm bản cài đặt', async () => {
    expect(DEFAULT_EVALS_DIR.replaceAll('\\', '/')).toMatch(/\/evals$/);
    await ready();
    const r = await server.call({ method: 'GET', url: '/api/v1/evals' });
    expect(r.statusCode).toBe(200);
  });
});

describe('startEvalRun, getEvalRun (TSK-073)', () => {
  const STAGES = [
    { stage: 0, seededTotal: 3, seededFound: 3, detectionPercent: '100.0' },
    {
      stage: 1,
      seededTotal: 1,
      seededFound: 1,
      detectionPercent: '100.0',
      impactExpected: 8,
      impactMatched: 8,
      impactPercent: '100.0',
      extraLines: 0,
    },
    { stage: 2, seededTotal: 2, seededFound: 2, detectionPercent: '100.0' },
  ];

  it('chạy bộ đề với sổ CHK của bản cài đặt, ghi kết quả; đọc lại một lần chạy', async () => {
    await ready();
    const r = await server.call({
      method: 'POST',
      url: '/api/v1/evals',
      payload: { suitePath: dir },
    });
    expect(r.statusCode, r.body).toBe(201);
    const run = r.json<{ runId: string; stages: unknown[]; appVersion: string }>();
    expect(matchesContract('startEvalRun', 201, run).errors).toBe('');
    expect(run.stages).toEqual(STAGES);
    const one = await server.call({
      method: 'GET',
      url: `/api/v1/evals/${run.runId}?suitePath=${encodeURIComponent(dir)}`,
    });
    expect(one.statusCode).toBe(200);
    expect(matchesContract('getEvalRun', 200, one.json()).errors).toBe('');
    expect(one.json()).toEqual(run);
    const only = await server.call({
      method: 'POST',
      url: '/api/v1/evals',
      payload: { suitePath: dir, stages: [2] },
    });
    expect(only.json<{ stages: { stage: number }[] }>().stages.map((s) => s.stage)).toEqual([0, 2]);
  });

  it('không có bộ đề, không có lần chạy: 404 SYS-03; giai đoạn sai: 400 SYS-02', async () => {
    await ready();
    const missing = await server.call({
      method: 'POST',
      url: '/api/v1/evals',
      payload: { suitePath: join(dir, 'x') },
    });
    expect([missing.statusCode, missing.json<{ code: string }>().code]).toEqual([404, 'SYS-03']);
    const bad = await server.call({
      method: 'POST',
      url: '/api/v1/evals',
      payload: { suitePath: dir, stages: [9] },
    });
    expect([bad.statusCode, bad.json<{ code: string }>().code]).toEqual([400, 'SYS-02']);
    const none = await server.call({
      method: 'GET',
      url: `/api/v1/evals/khong-co?suitePath=${encodeURIComponent(dir)}`,
    });
    expect(none.statusCode).toBe(404);
  });
});
