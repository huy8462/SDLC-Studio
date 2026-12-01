/** Nhóm điểm cuối "Thay đổi" (TSK-071): 7 điểm cuối theo hợp đồng openapi.yaml. */
import { gitText } from '@sdlc-studio/core/git';
import { recordReview } from '@sdlc-studio/core/gate';
import type { TempRepo } from '@sdlc-studio/core/testing';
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

const P = '/api/v1/projects/SDLC-STUDIO';
const ROLE = 'Chủ sản phẩm';

async function call(op: string, method: 'GET' | 'POST' | 'PUT', url: string, payload?: object) {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  const body: unknown = r.json();
  expect(matchesContract(op, r.statusCode, body).errors, `${op}: ${r.body}`).toBe('');
  return { status: r.statusCode, body: body as Record<string, unknown> & unknown[] };
}

async function fails(method: 'GET' | 'POST' | 'PUT', url: string, payload?: object) {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  const body = r.json() as { code: string; details?: Record<string, unknown> };
  return { status: r.statusCode, code: body.code, details: body.details };
}

/** Mục 1 của BRD-01 bản vi: nội dung và mã băm để lưu. */
async function section(): Promise<{ text: string; hash: string }> {
  const r = await server.call({ method: 'GET', url: `${P}/documents/BRD-01?language=vi` });
  const v = r.json() as {
    sections: { id: string; hash: string; lineStart: number; lineEnd: number }[];
    source: string;
  };
  const s = v.sections.find((x) => x.id === '1');
  if (!s) throw new Error('không có mục 1');
  return {
    text: v.source
      .split('\n')
      .slice(s.lineStart - 1, s.lineEnd)
      .join('\n'),
    hash: s.hash,
  };
}

describe('điểm cuối nhóm thay đổi (TSK-071)', () => {
  it('xem trước, tạo, sửa, từ chối, duyệt CR; cổng Mở lại; lưu mục có Sdlc-Cr', async () => {
    server = await createTestServer();
    const t = await setupProject(server, {
      'docs/BRD/brd-01.vi.md': brd('vi'),
      'docs/BRD/brd-01.en.md': brd('en'),
    });
    repos.push(t);

    // Ký cổng 1.
    await call('submitToGate', 'POST', `${P}/gates/1/submissions`, { documents: ['BRD-01'] });
    await recordReview(t.repo, 1, 1, 'run-1', [], { name: 'Huy', email: 'huy@example.invalid' });
    await call('approveSubmission', 'POST', `${P}/gates/1/submissions/1/approve`, {
      signRole: ROLE,
    });

    // Tài liệu Đã ký, không có CR: ERR-DOC-03 kèm details.confirmable.
    const sec = await section();
    const edit = { content: `${sec.text}\n\nGhi chú thêm.`, baseHash: sec.hash, language: 'vi' };
    expect(await fails('PUT', `${P}/documents/BRD-01/sections/1`, edit)).toEqual({
      status: 422,
      code: 'ERR-DOC-03',
      details: { docId: 'BRD-01', confirmable: true },
    });

    const preview = await call('previewImpact', 'POST', `${P}/crs/impact-preview`, {
      changedCodes: ['BO-01'],
    });
    const impact = preview.body['impact'] as { docId: string; code: string; gate: number }[];
    expect(impact.map((l) => [l.docId, l.code, l.gate])).toEqual([
      ['BRD-01', 'BO-01', 1],
      ['BRD-01', 'BRQ-COR-01', 1],
    ]);
    expect(
      await fails('POST', `${P}/crs/impact-preview`, { changedCodes: ['BO-09'] }),
    ).toMatchObject({ status: 422, code: 'ERR-CHG-01' });

    const body = {
      title: 'Đổi mục tiêu kinh doanh',
      description: 'Mục tiêu BO-01 đổi số đo.',
      changedCodes: ['BO-01'],
      impact,
    };
    const manual = { stage: 2, docId: 'SRS-01', gate: 2, source: 'manual_add' };
    expect(await fails('POST', `${P}/crs`, { ...body, impact: [...impact, manual] })).toMatchObject(
      { status: 422, code: 'ERR-CHG-02' },
    );
    const created = await call('createCr', 'POST', `${P}/crs`, body);
    expect([created.status, created.body['code'], created.body['status']]).toEqual([
      201,
      'CR-01',
      'new',
    ]);
    const edited = await call('editImpact', 'PUT', `${P}/crs/CR-01/impact`, {
      impact: [...impact, { ...manual, reason: 'SRS nhắc mục tiêu này' }],
    });
    expect((edited.body['impact'] as unknown[]).length).toBe(3);
    expect((edited.body['systemImpact'] as unknown[]).length).toBe(2);

    const list = await call('listCrs', 'GET', `${P}/crs`);
    expect((list.body as { code: string }[]).map((c) => c.code)).toEqual(['CR-01']);
    const closed = await call('listCrs', 'GET', `${P}/crs?status=closed`);
    expect(closed.body).toEqual([]);
    expect((await fails('GET', `${P}/crs/CR-09`)).status).toBe(404);
    expect(await fails('POST', `${P}/crs/CR-01/reject`, { reason: 'ngắn' })).toMatchObject({
      status: 422,
      code: 'ERR-CHG-03',
    });

    const approved = await call('approveCr', 'POST', `${P}/crs/CR-01/approve`);
    expect(approved.status).toBe(201);
    expect(approved.body).toMatchObject({
      status: 'approved',
      decision: { by: 'huy', approved: true, reopenedGates: [1] },
    });
    const gates = await call('listGates', 'GET', `${P}/gates`);
    expect((gates.body as { status: string; reopenedBy?: string[] }[])[0]).toMatchObject({
      status: 'reopened',
      reopenedBy: ['CR-01'],
    });

    // Tài liệu Cần cập nhật: lưu được, commit mang Sdlc-Cr.
    const sec2 = await section();
    const saved = await server.call({
      method: 'PUT',
      url: `${P}/documents/BRD-01/sections/1`,
      payload: { content: `${sec2.text}\n\nGhi chú thêm.`, baseHash: sec2.hash, language: 'vi' },
    });
    expect(saved.statusCode, saved.body).toBe(200);
    const msg = await gitText(t.repo.root, ['log', '-1', '--format=%B']);
    expect(msg.ok && msg.value).toContain('Sdlc-Cr: CR-01');
    const got = await call('getCr', 'GET', `${P}/crs/CR-01`);
    expect(got.body['status']).toBe('in_progress');
    const overview = await call('getProjectOverview', 'GET', `${P}/overview`);
    expect(overview.body).toMatchObject({ crNew: 0, crApproved: 0, crInProgress: 1 });

    const second = await call('createCr', 'POST', `${P}/crs`, { ...body, impact });
    const rejected = await call(
      'rejectCr',
      'POST',
      `${P}/crs/${String(second.body['code'])}/reject`,
      {
        reason: 'Không cần đổi lúc này',
      },
    );
    expect(rejected.body).toMatchObject({ code: 'CR-02', status: 'rejected' });
    expect((await fails('GET', `${P}/crs?status=khac`)).status).toBe(400);
  }, 240_000);
});
