import { fixtureFiles, type TempRepo } from '@sdlc-studio/core/testing';
import { strFromU8, unzipSync } from 'fflate';
import { afterEach, describe, expect, it } from 'vitest';

import { attachmentHeader } from '../app.js';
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

const BASE = '/api/v1/projects/SDLC-STUDIO/exports';

interface ExportFile {
  id: string;
  docId?: string;
  format: string;
  commit: string;
  version?: string;
  draft: boolean;
  fileName: string;
}

async function create(payload: Record<string, unknown>, expected = 201) {
  const r = await server.call({ method: 'POST', url: BASE, payload });
  expect(r.statusCode, r.body).toBe(expected);
  if (expected === 201) {
    expect(matchesContract('createExport', 201, r.json()).errors).toBe('');
  }
  // Mỗi bản xuất một giây khác nhau để thứ tự theo thời gian là xác định.
  server.clock.advance(1000);
  return r.json() as ExportFile & { code?: string };
}

async function download(id: string) {
  return server.call({ method: 'GET', url: `${BASE}/${id}/file` });
}

describe('điểm cuối xuất bản (TSK-062)', () => {
  it('createExport, listExports, downloadExport theo hợp đồng; tải được tệp đúng kiểu', async () => {
    server = await createTestServer();
    repos.push(await setupProject(server, fixtureFiles('clean')));

    const empty = await server.call({ method: 'GET', url: BASE });
    expect(empty.statusCode).toBe(200);
    expect(empty.json()).toEqual([]);

    const html = await create({
      kind: 'document',
      docId: 'SRS-01',
      format: 'html',
      language: 'vi',
    });
    expect(html).toMatchObject({
      docId: 'SRS-01',
      version: '0.1',
      format: 'html',
      language: 'vi',
      draft: true,
      fileName: 'SRS-01-0.1.vi-draft.html',
    });
    expect(html.commit).toMatch(/^[0-9a-f]{40}$/);
    const docx = await create({
      kind: 'document',
      docId: 'BRD-01',
      format: 'docx',
      language: 'vi',
    });
    expect(docx.fileName).toBe('BRD-01-0.1.vi-draft.docx');
    const table = await create({
      kind: 'spec_table',
      docId: 'SRS-01',
      table: 'FR',
      format: 'xlsx',
      language: 'vi',
    });
    expect(table.fileName).toBe('SRS-01-0.1.vi-draft.xlsx');
    const matrix = await create({ kind: 'trace_matrix', format: 'html', language: 'vi' });
    expect(matrix.docId).toBeUndefined();
    expect(matrix.fileName).toBe(`SDLC-STUDIO-TRACE-${matrix.commit.slice(0, 12)}.vi.tables.html`);

    const list = await server.call({ method: 'GET', url: BASE });
    expect(list.statusCode).toBe(200);
    expect(matchesContract('listExports', 200, list.json()).errors).toBe('');
    expect((list.json() as ExportFile[]).map((e) => e.id)).toEqual(
      [matrix, table, docx, html].map((e) => e.id),
    );

    const page = await download(html.id);
    expect(page.statusCode).toBe(200);
    expect(page.headers['content-type']).toBe('text/html; charset=utf-8');
    expect(page.headers['content-disposition']).toBe(
      'attachment; filename="SRS-01-0.1.vi-draft.html"; filename*=UTF-8\'\'SRS-01-0.1.vi-draft.html',
    );
    expect(page.body).toContain('<!doctype html>');
    expect(page.body).toContain('Bản nháp');

    const word = await download(docx.id);
    expect(word.headers['content-type']).toBe(
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    );
    expect(Object.keys(unzipSync(word.rawPayload))).toContain('word/document.xml');

    const book = await download(table.id);
    expect(book.headers['content-type']).toBe(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    const z = unzipSync(book.rawPayload);
    expect(strFromU8(z['xl/workbook.xml'] ?? new Uint8Array())).toContain('<sheet name="FR"');
    const fr = strFromU8(z['xl/worksheets/sheet2.xml'] ?? new Uint8Array());
    // Dòng nhãn Bản nháp, dòng tiêu đề, ba dòng FR.
    expect(fr.match(/<row /g)).toHaveLength(5);

    const grid = await download(matrix.id);
    expect(grid.body).toContain('BRQ-COR-01');
  });

  it('định dạng sai loại, thiếu docId là SYS-02; tài liệu, ngôn ngữ, bản xuất không có là SYS-03', async () => {
    server = await createTestServer();
    repos.push(await setupProject(server, fixtureFiles('clean')));
    const bad = [
      { kind: 'document', docId: 'SRS-01', format: 'xlsx', language: 'vi' },
      { kind: 'spec_table', format: 'xlsx', language: 'vi' },
      { kind: 'trace_matrix', format: 'docx', language: 'vi' },
      { kind: 'document', docId: 'SRS-01', format: 'pdf', language: 'vi' },
    ];
    for (const payload of bad) expect((await create(payload, 400)).code).toBe('SYS-02');
    expect(
      (await create({ kind: 'document', docId: 'SRS-09', format: 'html', language: 'vi' }, 404))
        .code,
    ).toBe('SYS-03');
    expect(
      (await create({ kind: 'document', docId: 'SRS-01', format: 'html', language: 'en' }, 404))
        .code,
    ).toBe('SYS-03');
    const noTable = await create(
      { kind: 'spec_table', docId: 'SRS-01', table: 'NFR', format: 'xlsx', language: 'vi' },
      422,
    );
    expect(noTable.code).toBe('ERR-PUB-02');
    expect(matchesContract('createExport', 422, noTable).errors).toBe('');
    for (const id of ['20261129T120000Z-abcdef', '..%2F..%2Fconfig.yaml', 'x']) {
      expect((await download(id)).statusCode).toBe(404);
    }
    const list = await server.call({ method: 'GET', url: BASE });
    expect(list.json()).toEqual([]);
  });

  it('tên tệp ngoài ASCII trong Content-Disposition theo RFC 5987', () => {
    expect(attachmentHeader('Bản "x".html')).toBe(
      'attachment; filename="B_n _x_.html"; filename*=UTF-8\'\'B%E1%BA%A3n%20%22x%22.html',
    );
  });
});
