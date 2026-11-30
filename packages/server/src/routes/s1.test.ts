/** Điểm cuối giai đoạn 1 (TSK-079): 11 điểm cuối theo hợp đồng openapi.yaml. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { gitText } from '@sdlc-studio/core/git';
import type { TempRepo } from '@sdlc-studio/core/testing';
import { formatS1File, S1_FILES } from '@sdlc-studio/stage-s1';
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

const brd = (language: 'vi' | 'en') => `---
sdlc: 1
id: BRD-01
type: BRD
stage: 1
title: Dự án mẫu
language: ${language}
version: "0.1"
---
# BRD-01. Dự án mẫu

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |

## 1. Mục tiêu kinh doanh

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

const P = '/api/v1/projects/SDLC-STUDIO/s1';

async function call(op: string, method: 'GET' | 'POST' | 'PUT', url: string, payload?: object) {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  const body: unknown = r.body === '' ? undefined : r.json();
  expect(matchesContract(op, r.statusCode, body).errors, `${op}: ${r.body}`).toBe('');
  return { status: r.statusCode, body: body as Record<string, unknown> & unknown[] };
}

async function fails(method: 'GET' | 'POST' | 'PUT', url: string, payload?: object) {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  const body = r.json() as { code: string };
  return { status: r.statusCode, code: body.code };
}

function multipart(fileName: string, data: Buffer) {
  const boundary = '----sdlc-test-boundary';
  const payload = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${fileName}"\r\n` +
        'Content-Type: application/octet-stream\r\n\r\n',
    ),
    data,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);
  return { payload, headers: { 'content-type': `multipart/form-data; boundary=${boundary}` } };
}

const IDEA = {
  problem: 'Quy trình SDLC rời rạc giữa nhiều công cụ',
  users: 'Một người làm sản phẩm phần mềm',
  outcome: 'Tài liệu ký theo cổng, truy vết đầy đủ',
  constraints: 'Chạy trên máy cá nhân',
};

describe('điểm cuối giai đoạn 1 (TSK-079)', () => {
  it('phiếu ý tưởng, tệp đính kèm, hỏi đáp, nguồn, kiểm tra đường dẫn, rà soát, điểm mở, tách BRD', async () => {
    server = await createTestServer();
    const t = await setupProject(server, {
      'docs/BRD/brd-01.vi.md': brd('vi'),
      'docs/BRD/brd-01.en.md': brd('en'),
    });
    repos.push(t);

    // Phiếu ý tưởng (FR-S1-01).
    const empty = await call('getIdeaBrief', 'GET', `${P}/idea`);
    expect(empty.body).toEqual({ problem: '', users: '', outcome: '', constraints: '' });
    expect(await fails('PUT', `${P}/idea`, { ...IDEA, users: 'ngắn' })).toEqual({
      status: 422,
      code: 'ERR-S1-01',
    });
    expect((await call('saveIdeaBrief', 'PUT', `${P}/idea`, IDEA)).body).toEqual(IDEA);

    // Tệp đính kèm (ERR-S1-04 khi sai định dạng hoặc chữ ký đầu tệp).
    const up = await server.call({
      method: 'POST',
      url: `${P}/idea/attachments`,
      ...multipart('khảo sát.pdf', Buffer.from('%PDF-1.7\n')),
    });
    expect([up.statusCode, up.json()]).toEqual([
      201,
      { path: 'docs/BRD/_data/attachments/khảo sát.pdf' },
    ]);
    expect(matchesContract('uploadIdeaAttachment', 201, up.json()).errors).toBe('');
    const bad = await server.call({
      method: 'POST',
      url: `${P}/idea/attachments`,
      ...multipart('gia.pdf', Buffer.from('MZ')),
    });
    expect([bad.statusCode, (bad.json() as { code: string }).code]).toEqual([422, 'ERR-S1-04']);
    const idea = await call('getIdeaBrief', 'GET', `${P}/idea`);
    expect(idea.body['attachments']).toEqual(['docs/BRD/_data/attachments/khảo sát.pdf']);
    expect(readFileSync(join(t.repo.root, 'docs/BRD/_data/attachments/khảo sát.pdf'), 'utf8')).toBe(
      '%PDF-1.7\n',
    );

    // Dữ liệu do tác tử ghi.
    await t.write({
      [S1_FILES.questions]: formatS1File('questions', [
        { id: 1, content: 'Ai dùng?', status: 'unanswered' },
        { id: 2, content: 'Có cần tiếng Anh?', status: 'unanswered' },
      ]),
      [S1_FILES.sources]: formatS1File('sources', [
        { no: 1, kind: 'url', ref: 'http://127.0.0.1:1/bao-cao', status: 'used' },
        { no: 2, kind: 'url', ref: 'https://example.com/khong-dung', status: 'unused' },
      ]),
      [S1_FILES.dataPoints]: formatS1File('dataPoints', [
        {
          id: 1,
          value: '42',
          sourceNo: 1,
          retrievedOn: '2026-11-28',
          excerpt: 'a',
          needsFix: false,
        },
        {
          id: 2,
          value: '7',
          sourceNo: 1,
          retrievedOn: '2026-11-28',
          excerpt: 'b',
          needsFix: false,
        },
      ]),
      [S1_FILES.claims]: formatS1File('claims', [
        { id: 1, content: 'Tăng', kind: 'derived', sourceNos: [1], needsFix: false },
      ]),
    });

    // Hỏi đáp (FR-S1-02): "chưa quyết định" tạo điểm mở.
    const qs = await call('listClarifyQuestions', 'GET', `${P}/questions`);
    expect((qs.body as unknown[]).length).toBe(2);
    expect(await fails('PUT', `${P}/questions/1`, { status: 'answered', answer: ' ' })).toEqual({
      status: 422,
      code: 'ERR-S1-01',
    });
    const a1 = await call('answerClarifyQuestion', 'PUT', `${P}/questions/1`, {
      status: 'answered',
      answer: 'Huy',
    });
    expect(a1.body).toMatchObject({ status: 'answered', answer: 'Huy' });
    const a2 = await call('answerClarifyQuestion', 'PUT', `${P}/questions/2`, {
      status: 'undecided',
    });
    expect(a2.body).toMatchObject({ status: 'undecided', openItem: 1 });

    // Nguồn (FR-S1-07): nguồn có 2 số liệu và 1 nhận định dựa vào làm 3 mục cần sửa.
    const src = await call('markSource', 'PUT', `${P}/sources/1`, { status: 'unused' });
    expect(src.body).toMatchObject({ no: 1, status: 'unused' });
    const list = await call('listSources', 'GET', `${P}/sources`);
    const flagged = [
      ...(list.body['dataPoints'] as { needsFix: boolean }[]),
      ...(list.body['claims'] as { needsFix: boolean }[]),
    ].filter((x) => x.needsFix);
    expect(flagged).toHaveLength(3);
    await call('markSource', 'PUT', `${P}/sources/1`, { status: 'used' });
    expect((await fails('PUT', `${P}/sources/9`, { status: 'used' })).code).toBe('SYS-03');

    // Kiểm tra đường dẫn (FR-S1-06): địa chỉ nội bộ bị chặn nên không đạt; nguồn không dùng không kiểm.
    const links = await call('checkSourceLinks', 'POST', `${P}/sources/check-links`);
    expect(links.body).toEqual([{ sourceNo: 1, checkedAt: '2026-11-29T12:00:00Z', passed: false }]);
    const lastMsg = await gitText(t.repo.root, ['log', '-1', '--format=%B']);
    expect(lastMsg.ok && lastMsg.value).toContain('Sdlc-Action: gate.collect');

    // Rà soát báo cáo thị trường: chưa có báo cáo thì SYS-03.
    expect((await fails('POST', `${P}/review-done`)).code).toBe('SYS-03');
    await t.write({
      'docs/BRD/bao-cao-thi-truong.vi.md':
        '---\nsdlc: 1\nid: BRD-90\ntype: BRD\nstage: 1\ntitle: Báo cáo thị trường\n' +
        'language: vi\nversion: "0.1"\n---\n# BRD-90. Báo cáo thị trường\n',
    });
    const done = await server.call({ method: 'POST', url: `${P}/review-done` });
    expect(done.statusCode).toBe(204);
    const review = readFileSync(join(t.repo.root, '.sdlc/stages/S1/market-review.yaml'), 'utf8');
    expect(review).toContain('contentCommit:');
    const reviewed = await call('listSources', 'GET', `${P}/sources`);
    expect(reviewed.body['report']).toEqual({
      docId: 'BRD-90',
      language: 'vi',
      review: { reviewer: 'huy', at: '2026-11-29T12:00:00Z', current: true },
    });
    expect(reviewed.body['linkChecks']).toHaveLength(1);

    // Điểm mở (FR-S1-12): BRD tăng số thứ hai của phiên bản, đúng 1 dòng mới trong bảng thay đổi.
    const decided = await call('decideOpenItem', 'PUT', `${P}/open-items/1`, { decision: 'Có' });
    expect(decided.body).toMatchObject({ no: 1, decision: 'Có', decidedOn: '2026-11-29' });
    const vi = readFileSync(join(t.repo.root, 'docs/BRD/brd-01.vi.md'), 'utf8');
    expect(vi).toContain('version: "0.2"');
    expect(vi).toContain(
      '| 0.1 | 29/11/2026 | Open item 1 | Chọn phương án: Có | Quyết định của chủ sản phẩm | 0.2 |',
    );
    expect(vi.match(/^\| 0\.1 \|/gm)).toHaveLength(1);
    const q2 = await call('listClarifyQuestions', 'GET', `${P}/questions`);
    expect((q2.body as { status: string }[])[1]).toMatchObject({
      status: 'answered',
      answer: 'Có',
    });
    expect((await fails('PUT', `${P}/open-items/9`, { decision: 'x' })).code).toBe('SYS-03');

    // Tách BRD (FR-S1-14).
    const parts = [
      { id: 'BRD-02', fileName: 'brd-02-yeu-cau', title: 'Yêu cầu', sectionIds: ['3'] },
    ];
    const splitted = await call('splitBrd', 'POST', `${P}/brd/split`, { parts });
    expect(splitted.status).toBe(201);
    expect(
      (splitted.body as { docId: string; language: string }[]).map((d) => [d.docId, d.language]),
    ).toEqual([
      ['BRD-02', 'en'],
      ['BRD-02', 'vi'],
    ]);
    const after = readFileSync(join(t.repo.root, 'docs/BRD/brd-01.vi.md'), 'utf8');
    expect(after).toContain('Nội dung chuyển sang [BRD-02](brd-02-yeu-cau.vi.md).');
    expect(readFileSync(join(t.repo.root, 'docs/BRD/brd-02-yeu-cau.vi.md'), 'utf8')).toContain(
      'parent: BRD-01',
    );
    expect((await fails('POST', `${P}/brd/split`, { parts })).code).toBe('SYS-02');
  });
});
