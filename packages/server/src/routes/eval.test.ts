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
    expect(body[0]?.stages).toEqual([
      { stage: 0, seededTotal: 3, seededFound: 3, detectionPercent: '100.0' },
    ]);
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
    expect(DEFAULT_EVALS_DIR.replaceAll('\\', '/')).toMatch(/\/evals\/$/);
    await ready();
    const r = await server.call({ method: 'GET', url: '/api/v1/evals' });
    expect(r.statusCode).toBe(200);
  });
});
