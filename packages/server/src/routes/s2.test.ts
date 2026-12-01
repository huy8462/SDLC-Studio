/** Điểm cuối giai đoạn 2 (TSK-085): 10 điểm cuối theo hợp đồng openapi.yaml. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { TempRepo } from '@sdlc-studio/core/testing';
import { err, ok } from '@sdlc-studio/core/kernel';
import { formatS2File, listHash, S2_FILES } from '@sdlc-studio/stage-s2';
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

const SRS = `---
sdlc: 1
id: SRS-01
type: SRS
stage: 2
title: SRS mẫu
language: vi
version: "0.1"
---
# SRS-01. SRS mẫu

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |

## 1. Phạm vi

| Pha | Trong phạm vi | Ngoài phạm vi |
|---|---|---|
| 0. Nền móng | Dự án, tệp nguồn | Mọi giai đoạn |
| 1. Đặt hàng | Đặt đơn, duyệt đơn | Thanh toán |

## 2. Chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-ORD-01 | Hệ thống tính tỷ lệ nhanh | BRQ-ORD-01 | Bắt buộc | 1 |

## 3. Quy tắc

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-ORD-01 | Tỷ lệ | Phạm vi: FR-ORD-01. KHI tính THÌ R = A ÷ B × 100 | |

\`\`\`sdlc-example
expression: A ÷ B × 100
variables: {A: 39, B: 41}
rounding: truncate
decimals: 1
result: "95,2"
\`\`\`

\`\`\`sdlc-example
expression: A + 1
\`\`\`
`;

const P = '/api/v1/projects/SDLC-STUDIO/s2';

async function call(op: string, method: 'GET' | 'POST' | 'PUT', url: string, payload?: object) {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  const body: unknown = r.body === '' ? undefined : r.json();
  expect(matchesContract(op, r.statusCode, body).errors, `${op}: ${r.body}`).toBe('');
  return { status: r.statusCode, body: body as Record<string, unknown> & unknown[] };
}

async function fails(method: 'GET' | 'POST' | 'PUT', url: string, payload?: object) {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  const body = r.json() as { code: string; params?: Record<string, unknown> };
  return { status: r.statusCode, code: body.code };
}

const LINES = [
  {
    id: 1,
    kind: 'missing_info' as const,
    brqCodes: ['BRQ-ORD-01'],
    content: 'BRQ-ORD-01 không nêu ngưỡng giá trị đơn lớn và vai trò duyệt.',
    status: 'new' as const,
  },
  {
    id: 2,
    kind: 'question' as const,
    brqCodes: ['BRQ-ORD-02'],
    content: 'Đơn giao một phần thì hủy phần còn lại hay cả đơn?',
    status: 'new' as const,
  },
  {
    id: 3,
    kind: 'conflict' as const,
    brqCodes: ['BRQ-ORD-02', 'BRQ-PAY-05'],
    content: 'BRQ-ORD-02 cho hủy trong 24 giờ, BRQ-PAY-05 hoàn tiền ngay khi đặt.',
    status: 'new' as const,
  },
];

describe('điểm cuối giai đoạn 2 (TSK-085)', () => {
  it('đánh giá BRD, danh sách chức năng, duyệt, từ mơ hồ, ví dụ số, sơ đồ, viết lại một mục', async () => {
    server = await createTestServer({
      renderDiagrams: async (d) =>
        d[0]?.source.includes('-->>>')
          ? err('ERR-PUB-02', { diagram: 'diagram', line: 2, reason: 'Parse error on line 2' })
          : ok(d.map((x) => ({ id: x.id, svg: '<svg></svg>' }))),
    });
    const t = await setupProject(server, {
      'docs/SRS/srs-01.vi.md': SRS,
      [S2_FILES.brdReview]: formatS2File('brdReview', LINES),
    });
    repos.push(t);

    // Đánh giá BRD (FR-S2-01).
    expect((await call('getBrdReview', 'GET', `${P}/brd-review`)).body).toEqual(LINES);
    const answered = await call('answerBrdReviewLine', 'PUT', `${P}/brd-review/1`, {
      answer: 'Đơn trên 50 triệu đồng, trưởng phòng duyệt',
    });
    expect(answered.body).toMatchObject({ id: 1, status: 'answered' });
    expect(await fails('PUT', `${P}/brd-review/1`, { answer: '  ' })).toEqual({
      status: 400,
      code: 'SYS-02',
    });
    expect(await fails('PUT', `${P}/brd-review/9`, { answer: 'x' })).toEqual({
      status: 404,
      code: 'SYS-03',
    });
    const asItem = await call('answerBrdReviewLine', 'PUT', `${P}/brd-review/2`, {
      status: 'open_item',
      recommendation: 'Hủy phần còn lại',
    });
    expect(asItem.body).toMatchObject({ id: 2, status: 'open_item' });
    const items = readFileSync(join(t.repo.root, S2_FILES.openItems), 'utf8');
    expect(items).toContain('content: "BRQ-ORD-02: Đơn giao một phần');
    expect(items).toContain('recommendation: Hủy phần còn lại');

    // Tạo CR trên BRD từ một dòng (FR-S2-02): dữ liệu điền sẵn rồi ghi mã CR.
    const prefill = await call('createCrFromReviewLine', 'POST', `${P}/brd-review/3/cr`);
    expect(prefill).toEqual({
      status: 201,
      body: {
        title: LINES[2]?.content,
        description: LINES[2]?.content,
        changedCodes: ['BRQ-ORD-02', 'BRQ-PAY-05'],
      },
    });
    const cr = await call('answerBrdReviewLine', 'PUT', `${P}/brd-review/3`, {
      status: 'cr',
      crCode: 'CR-001',
    });
    expect(cr.body).toMatchObject({ status: 'cr', crCode: 'CR-001' });

    // Danh sách chức năng (FR-S2-03) và duyệt (FR-S2-16).
    const scope = {
      header: ['Pha', 'Trong phạm vi', 'Ngoài phạm vi'],
      rows: [
        ['0. Nền móng', 'Dự án, tệp nguồn', 'Mọi giai đoạn'],
        ['1. Đặt hàng', 'Đặt đơn, duyệt đơn', 'Thanh toán'],
      ],
      phases: [
        { no: 0, label: '0. Nền móng' },
        { no: 1, label: '1. Đặt hàng' },
      ],
    };
    expect((await call('listFunctions', 'GET', `${P}/functions`)).body).toEqual({
      functions: [],
      scope,
    });
    expect(await fails('POST', `${P}/functions/approve`)).toEqual({ status: 400, code: 'SYS-02' });
    const functions = [
      { no: 1, name: 'Đặt đơn', phase: 1 },
      { no: 2, name: 'Duyệt đơn lớn', phase: 1, note: 'BRQ-ORD-01' },
    ];
    expect((await call('saveFunctions', 'PUT', `${P}/functions`, { functions })).body).toEqual({
      functions,
    });
    expect(
      await fails('PUT', `${P}/functions`, {
        functions: [...functions, { no: 2, name: 'Trùng', phase: 1 }],
      }),
    ).toEqual({ status: 400, code: 'SYS-02' });
    const approved = await call('approveFunctions', 'POST', `${P}/functions/approve`);
    expect(approved.body).toMatchObject({
      approvedBy: expect.any(String),
      listHash: listHash(readFileSync(join(t.repo.root, S2_FILES.functions), 'utf8')),
    });
    expect((await call('listFunctions', 'GET', `${P}/functions`)).body).toMatchObject({
      functions,
      approval: approved.body,
    });
    // Sửa sau khi duyệt: bản duyệt mất hiệu lực.
    await call('saveFunctions', 'PUT', `${P}/functions`, { functions: functions.slice(0, 1) });
    expect((await call('listFunctions', 'GET', `${P}/functions`)).body).toEqual({
      functions: functions.slice(0, 1),
      scope,
    });

    // Từ mơ hồ (FR-S2-13): "nhanh" trong phát biểu FR-ORD-01.
    const vague = await call('scanVagueWords', 'GET', `${P}/vague-words`);
    expect(vague.body).toEqual([
      expect.objectContaining({ word: 'nhanh', docId: 'SRS-01', code: 'FR-ORD-01' }),
    ]);

    // Ví dụ số (FR-S2-06): 95,2 lệch; khối thiếu phần là ERR-S2-02.
    const examples = await call('recomputeExamples', 'POST', `${P}/examples/recompute`);
    expect(examples.body).toEqual([
      expect.objectContaining({
        br: 'BR-ORD-01',
        docId: 'SRS-01',
        computed: '95.1',
        matches: false,
      }),
      expect.objectContaining({
        br: 'BR-ORD-01',
        problem: 'ERR-S2-02',
        missing: ['variables', 'rounding', 'result'],
      }),
    ]);

    // Sơ đồ (FR-S2-11): lỗi cú pháp là ERR-S2-04 kèm dòng.
    const svg = await call('renderDiagram', 'POST', `${P}/diagrams/render`, {
      source: 'sequenceDiagram\n  A->>B: chào',
      type: 'sequence',
    });
    expect(svg.body).toEqual({ svg: '<svg></svg>' });
    expect(
      await fails('POST', `${P}/diagrams/render`, {
        source: 'sequenceDiagram\n  A-->>>B: x',
        type: 'sequence',
      }),
    ).toEqual({ status: 422, code: 'ERR-S2-04' });
    expect(
      await fails('POST', `${P}/diagrams/render`, { source: 'graph TD\n A-->B', type: 'state' }),
    ).toEqual({ status: 422, code: 'ERR-S2-04' });

    // Viết lại một mục (FR-S2-12): chỉ dẫn quá ngắn; chưa có kết nối Claude.
    const url = `${P}/sections/${encodeURIComponent('1')}/rewrite`;
    expect(await fails('POST', url, { docId: 'SRS-01', instruction: 'ngắn' })).toEqual({
      status: 400,
      code: 'SYS-02',
    });
    expect(
      await fails('POST', url, { docId: 'SRS-01', instruction: 'Tách FR-ORD-01 thành hai ý' }),
    ).toEqual({ status: 422, code: 'ERR-AIC-01' });
  });
});
