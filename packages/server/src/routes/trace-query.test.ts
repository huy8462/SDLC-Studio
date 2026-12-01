/** Điểm cuối ma trận truy vết, mã lân cận, tìm mã (TSK-039; FR-TRC-06, FR-TRC-07). */
import { fixtureFiles, type TempRepo } from '@sdlc-studio/core/testing';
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

const BASE = '/api/v1/projects/SDLC-STUDIO/trace';

async function get(op: string, url: string, expected = 200): Promise<unknown> {
  const r = await server.call({ method: 'GET', url });
  expect(r.statusCode, `${op}: ${r.body}`).toBe(expected);
  const body: unknown = r.json();
  expect(matchesContract(op, r.statusCode, body).errors, op).toBe('');
  return body;
}

interface Row {
  code: string;
  cells: string[][];
}

describe('ma trận, mã lân cận, tìm mã (TSK-039)', () => {
  it('ba điểm cuối theo hợp đồng; lọc pha, chỗ thiếu; mã không có trả 404', async () => {
    server = await createTestServer();
    repos.push(await setupProject(server, fixtureFiles('clean')));

    const all = (await get('getTraceMatrix', `${BASE}/matrix?layers=BO,BRQ,FR`)) as {
      rows: Row[];
      coverage: { upper: string; percent?: string }[];
    };
    expect(all.rows.map((r) => r.code)).toEqual(['BO-01', 'BO-02']);
    expect(all.rows[0]?.cells[1]).toEqual(['FR-PRJ-01', 'FR-PRJ-02', 'FR-PRJ-03']);
    expect(all.coverage.map((c) => c.upper)).toEqual(['BO', 'BRQ']);
    const p0 = (await get(
      'getTraceMatrix',
      `${BASE}/matrix?layers=BO,BRQ,FR&phase=0&onlyGaps=true`,
    )) as { rows: Row[] };
    // Pha 0 chỉ có FR-PRJ-01, 02 (của BRQ-COR-01, thuộc BO-01): BO-02 thiếu FR.
    expect(p0.rows.map((r) => r.code)).toEqual(['BO-02']);
    // Tầng không có trong chuỗi truy vết: SYS-02 chung của mọi điểm cuối (mục 7 của DDD tổng quan).
    const bad = await server.call({ method: 'GET', url: `${BASE}/matrix?layers=BO,CHK` });
    expect(bad.statusCode).toBe(400);
    expect((bad.json() as { code: string }).code).toBe('SYS-02');

    const n = (await get('getCodeNeighbors', `${BASE}/codes/FR-PRJ-01`)) as {
      entry: { code: string };
      upper: { code: string }[];
      lower: { code: string }[];
    };
    expect(n.entry.code).toBe('FR-PRJ-01');
    expect(n.upper.map((c) => c.code)).toEqual(['BRQ-COR-01']);
    expect(n.lower.map((c) => c.code)).toContain('BR-PRJ-01');
    // 404 theo sơ đồ UC-3.3 của DDD-00; openapi.yaml chưa khai báo, bổ sung qua CR-013.
    const missing = await server.call({ method: 'GET', url: `${BASE}/codes/FR-PRJ-99` });
    expect(missing.statusCode).toBe(404);
    expect((missing.json() as { code: string }).code).toBe('SYS-03');

    const byPrefix = (await get('searchCodes', `${BASE}/codes?q=fr-prj`)) as { code: string }[];
    // Mã bắt đầu bằng q đứng trước, sau đó mã có vùng khai báo nhắc tới q.
    expect(byPrefix.slice(0, 3).map((c) => c.code)).toEqual([
      'FR-PRJ-01',
      'FR-PRJ-02',
      'FR-PRJ-03',
    ]);
    const byText = (await get(
      'searchCodes',
      `${BASE}/codes?q=${encodeURIComponent('tên dự án')}`,
    )) as { code: string }[];
    expect(byText.map((c) => c.code)).toEqual(['BR-PRJ-01']);
  });
});
