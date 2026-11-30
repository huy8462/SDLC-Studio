import { gitText } from '@sdlc-studio/core/git';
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

const DOC = '/api/v1/projects/SDLC-STUDIO/documents/SRS-01';

interface View {
  sections: { id: string; hash: string; lineStart: number; lineEnd: number }[];
  source: string;
  violationCounts: Record<string, number>;
}

async function view(): Promise<View> {
  const r = await server.call({ method: 'GET', url: DOC });
  expect(r.statusCode).toBe(200);
  return r.json();
}

function sectionText(v: View, id: string): { text: string; hash: string } {
  const s = v.sections.find((x) => x.id === id);
  if (!s) throw new Error(`không có mục ${id}`);
  const lines = v.source.split('\n').slice(s.lineStart - 1, s.lineEnd);
  return { text: lines.join('\n'), hash: s.hash };
}

async function send(
  op: string,
  method: 'PUT' | 'POST',
  url: string,
  payload: object,
  expected: number,
): Promise<Record<string, unknown>> {
  const r = await server.call({ method, url, payload });
  expect(r.statusCode, `${op}: ${r.body}`).toBe(expected);
  const body = r.json() as Record<string, unknown>;
  expect(matchesContract(op, r.statusCode, body).errors, op).toBe('');
  return body;
}

async function commitCount(t: TempRepo): Promise<number> {
  const out = await gitText(t.repo.root, ['rev-list', '--count', 'HEAD']);
  if (!out.ok) throw new Error('rev-list');
  return Number(out.value.trim());
}

describe('điểm cuối nhóm tài liệu, phần ghi (TSK-022)', () => {
  it('saveSection tạo đúng 1 commit và trả vi phạm của tài liệu; 409 ERR-DOC-02 khi baseHash lệch', async () => {
    server = await createTestServer();
    const t = await setupProject(server, fixtureFiles('broken'));
    repos.push(t);
    const before = await view();
    expect(before.violationCounts['dangling']).toBe(1);
    const sec = sectionText(before, '2');
    const commits = await commitCount(t);

    const saved = await send(
      'saveSection',
      'PUT',
      `${DOC}/sections/2`,
      {
        content: `${sec.text}\n\nQuy tắc này cũng áp dụng cho FR-PRJ-77.`,
        baseHash: sec.hash,
        language: 'vi',
      },
      200,
    );
    expect(await commitCount(t)).toBe(commits + 1);
    const head = await gitText(t.repo.root, ['rev-parse', 'HEAD']);
    expect(saved['commit']).toBe(head.ok ? head.value.trim() : '');
    const violations = saved['violations'] as { kind: string; code?: string }[];
    expect(violations.filter((v) => v.kind === 'dangling').map((v) => v.code)).toEqual(
      expect.arrayContaining(['FR-PRJ-99', 'FR-PRJ-77']),
    );
    expect(violations.filter((v) => v.kind === 'dangling')).toHaveLength(2);
    expect((await view()).violationCounts['dangling']).toBe(2);

    // Gửi lại với mã băm cũ: mục đã đổi nên xung đột, không có commit mới.
    const stale = await send(
      'saveSection',
      'PUT',
      `${DOC}/sections/2`,
      { content: sec.text, baseHash: sec.hash, language: 'vi' },
      409,
    );
    expect(stale['code']).toBe('ERR-DOC-02');
    expect(await commitCount(t)).toBe(commits + 1);
  });

  it('allocateCode cấp mã kế tiếp; retireItem đòi lý do rồi ghi "Không áp dụng"', async () => {
    server = await createTestServer();
    repos.push(await setupProject(server, fixtureFiles('broken')));

    const a = await send('allocateCode', 'POST', `${DOC}/codes`, { prefix: 'FR-PRJ' }, 201);
    expect(a).toEqual({ code: 'FR-PRJ-05' });
    const b = await send('allocateCode', 'POST', `${DOC}/codes`, { prefix: 'FR-PRJ' }, 201);
    expect(b).toEqual({ code: 'FR-PRJ-06' });
    const bad = await server.call({
      method: 'POST',
      url: `${DOC}/codes`,
      payload: { prefix: 'ZZ' },
    });
    expect(bad.statusCode).toBe(400);
    expect(bad.json()).toMatchObject({ code: 'SYS-02' });

    const noReason = await send(
      'retireItem',
      'POST',
      `${DOC}/items/FR-PRJ-02/retire`,
      { reason: '  ' },
      422,
    );
    expect(noReason['code']).toBe('ERR-DOC-04');
    const done = await send(
      'retireItem',
      'POST',
      `${DOC}/items/FR-PRJ-02/retire`,
      { reason: 'Gộp vào FR-PRJ-01' },
      201,
    );
    expect(done['commit']).toMatch(/^[0-9a-f]{40}$/);
    expect((await view()).source).toContain(
      '| FR-PRJ-02 | Sửa dự án | BRQ-COR-01 | 0; Không áp dụng: Gộp vào FR-PRJ-01 |',
    );
    const r = await server.call({
      method: 'POST',
      url: `${DOC}/items/BR-PRJ-77/retire`,
      payload: { reason: 'x' },
    });
    expect(r.statusCode).toBe(404);
  });
});
