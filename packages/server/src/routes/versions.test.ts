/** Điểm cuối phiên bản, so sánh, điểm mở (TSK-036; FR-DOC-07 đến 09). */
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

const BASE = '/api/v1/projects/SDLC-STUDIO';

async function get(op: string, url: string, expected = 200): Promise<unknown> {
  const r = await server.call({ method: 'GET', url });
  expect(r.statusCode, `${op}: ${r.body}`).toBe(expected);
  const body: unknown = r.json();
  expect(matchesContract(op, r.statusCode, body).errors, op).toBe('');
  return body;
}

const OPEN_ITEMS = `items:
  - no: 1
    content: Ngưỡng hiệu năng
    options: [2 giây, 3 giây]
    blocking: none
  - no: 2
    content: Máy tham chiếu
    options: [Máy chủ sản phẩm, Máy CI]
    blocking: none
    decision: Máy chủ sản phẩm
`;

describe('phiên bản, so sánh, điểm mở (TSK-036)', () => {
  it('listVersions, compareVersions theo hợp đồng; phiên bản không có trả 404', async () => {
    server = await createTestServer();
    const t = await setupProject(server, fixtureFiles('clean'));
    repos.push(t);
    const docs = (await get('listDocuments', `${BASE}/documents`)) as {
      docId: string;
      version: string;
    }[];
    const doc = docs[0];
    if (!doc) throw new Error('không có tài liệu');
    const listed = (await get('listVersions', `${BASE}/documents/${doc.docId}/versions`)) as {
      versions: { version: string }[];
    };
    expect(listed.versions.map((v) => v.version)).toEqual([doc.version]);
    const same = (await get(
      'compareVersions',
      `${BASE}/documents/${doc.docId}/diff?from=${doc.version}&to=${doc.version}`,
    )) as { sections: { status: string }[] };
    expect(same.sections.every((s) => s.status === 'same')).toBe(true);
    const r = await server.call({
      method: 'GET',
      url: `${BASE}/documents/${doc.docId}/diff?from=${doc.version}&to=9.9`,
    });
    expect(r.statusCode).toBe(404);
  });

  it('listOpenItems lọc theo trạng thái', async () => {
    server = await createTestServer();
    const t = await setupProject(server, {
      ...fixtureFiles('clean'),
      'docs/SRS/_data/open-items.yaml': OPEN_ITEMS,
    });
    repos.push(t);
    const all = (await get('listOpenItems', `${BASE}/open-items`)) as { no: number }[];
    expect(all.map((i) => i.no)).toEqual([1, 2]);
    const open = (await get('listOpenItems', `${BASE}/open-items?status=open`)) as {
      no: number;
    }[];
    expect(open.map((i) => i.no)).toEqual([1]);
  });
});
