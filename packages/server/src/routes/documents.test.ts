import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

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
  const contract = matchesContract(op, r.statusCode, body);
  expect(contract.errors, op).toBe('');
  return body;
}

/** Số tiêu đề Markdown của một tệp nguồn, bỏ phần đầu YAML và khối mã. */
function countHeadings(text: string): number {
  let inFence = false;
  let inFront = false;
  let n = 0;
  for (const [i, line] of text.split('\n').entries()) {
    if (i === 0 && line === '---') {
      inFront = true;
      continue;
    }
    if (inFront) {
      if (line === '---') inFront = false;
      continue;
    }
    if (/^(```|~~~)/.test(line)) inFence = !inFence;
    else if (!inFence && /^#{1,6} /.test(line)) n += 1;
  }
  return n;
}

describe('điểm cuối nhóm tài liệu, phần đọc (TSK-022)', () => {
  it('listDocuments, getDocument theo hợp đồng; số vi phạm theo loại của tài liệu', async () => {
    server = await createTestServer();
    repos.push(await setupProject(server, fixtureFiles('broken')));

    const docs = (await get('listDocuments', `${BASE}/documents`)) as { docId: string }[];
    expect(docs.map((d) => d.docId)).toEqual(['BRD-01', 'SRS-01']);
    const stage2 = (await get('listDocuments', `${BASE}/documents?stage=2&language=vi`)) as {
      docId: string;
    }[];
    expect(stage2.map((d) => d.docId)).toEqual(['SRS-01']);

    const view = (await get('getDocument', `${BASE}/documents/SRS-01`)) as {
      sections: { id: string; hash: string }[];
      blob: string;
      violationCounts: Record<string, number>;
      source: string;
      openItems: number[];
    };
    expect(view.sections.map((s) => s.id)).toContain('3/uc-1.1.-tao-du-an');
    expect(view.blob).toMatch(/^[0-9a-f]{64}$/);
    expect(view.source.startsWith('---\nsdlc: 1\nid: SRS-01')).toBe(true);
    expect(view.violationCounts).toEqual({
      bad_format: 0,
      duplicate: 1,
      dangling: 1,
      orphan: 1,
      rule: 0,
    });
    expect(view.openItems).toEqual([]);

    const missing = await server.call({ method: 'GET', url: `${BASE}/documents/SRS-99` });
    expect(missing.statusCode).toBe(404);

    // Thời gian theo phần trong tiêu đề Server-Timing (TSK-114; NFR-09).
    const timed = await server.call({ method: 'GET', url: `${BASE}/documents/SRS-01` });
    expect(String(timed.headers['server-timing'])).toMatch(/(^|, )view;dur=\d+\.\d/);
  });

  it('mở SRS-00 của repo SDLC-Studio trả đủ số mục đếm được trong tệp', async () => {
    const dir = fileURLToPath(new URL('../../../../docs/SRS/', import.meta.url));
    const name = readdirSync(dir).find((f) => f.startsWith('SRS-00') && f.endsWith('.vi.md'));
    expect(name).toBeDefined();
    const text = readFileSync(`${dir}${name}`, 'utf8').replaceAll('\r\n', '\n');
    server = await createTestServer();
    repos.push(await setupProject(server, { [`docs/SRS/${name}`]: text }));
    const view = (await get('getDocument', `${BASE}/documents/SRS-00`)) as {
      sections: unknown[];
      source: string;
    };
    expect(view.sections.length).toBe(countHeadings(text));
    expect(view.sections.length).toBeGreaterThan(30);
    expect(view.source).toBe(text);
  });
});
