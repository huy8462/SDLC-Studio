/** Nhóm điểm cuối "Cổng" (TSK-048): 11 điểm cuối theo hợp đồng openapi.yaml. */
import { gatePaths, recordReview, writeGateRecords } from '@sdlc-studio/core/gate';
import { RunManager } from '@sdlc-studio/core/agent';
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

describe('điểm cuối cổng (TSK-048)', () => {
  it('nộp cổng chạy nền với Prefer: respond-async: 202, tiến độ, lần nộp trong sự kiện ended (TSK-114)', async () => {
    const manager = new RunManager({ clock: { now: () => new Date('2026-11-29T12:00:00Z') } });
    server = await createTestServer({ agents: { manager } });
    repos.push(
      await setupProject(server, {
        'docs/BRD/brd-01.vi.md': brd('vi'),
        'docs/BRD/brd-01.en.md': brd('en'),
      }),
    );
    const r = await server.call({
      method: 'POST',
      url: `${P}/gates/1/submissions`,
      payload: { documents: ['BRD-01'] },
      headers: { prefer: 'respond-async' },
    });
    expect(r.statusCode, r.body).toBe(202);
    const { runId } = r.json() as { runId: string };
    expect(matchesContract('submitToGate', 202, { runId }).errors).toBe('');
    const ended = await new Promise<string>((resolve) => {
      const sub = manager.subscribe(runId, 0, (e) => {
        if (e.kind === 'ended') resolve(e.message ?? '');
      });
      const last = sub?.replay.find((e) => e.kind === 'ended');
      if (last) resolve(last.message ?? '');
    });
    const steps = (manager.subscribe(runId, 0, () => {})?.replay ?? [])
      .filter((e) => e.kind === 'step')
      .map((e) => e.message);
    expect(steps[0]).toBe('checks');
    const result = JSON.parse(ended) as { status: number; body: Record<string, unknown> };
    expect(result.status).toBe(201);
    expect(result.body).toMatchObject({ gate: 1, seq: 1, result: 'pass' });
    expect(matchesContract('submitToGate', 201, result.body).errors).toBe('');
    // Lần nộp đọc lại được sau khi xong.
    const subs = await call('listSubmissions', 'GET', `${P}/gates/1/submissions`);
    expect((subs.body as { seq: number }[]).map((x) => x.seq)).toEqual([1]);
  });

  it('nộp, review, xử lý điểm gắn cờ, ký, lịch sử, báo cáo theo hợp đồng', async () => {
    server = await createTestServer();
    const t = await setupProject(server, {
      'docs/BRD/brd-01.vi.md': brd('vi'),
      'docs/BRD/brd-01.en.md': brd('en'),
    });
    repos.push(t);

    const gates = await call('listGates', 'GET', `${P}/gates`);
    expect(gates.status).toBe(200);
    expect((gates.body as { status: string }[]).map((g) => g.status)).toEqual([
      'drafting',
      ...Array<string>(7).fill('not_open'),
    ]);
    const ws = await call('getStageWorkspace', 'GET', `${P}/stages/1`);
    expect(ws.body).toMatchObject({ stage: 1, gate: { gate: 1, status: 'drafting' }, inputs: [] });
    expect((ws.body['documents'] as { docId: string }[]).map((d) => d.docId)).toEqual([
      'BRD-01',
      'BRD-01',
    ]);

    const sub = await call('submitToGate', 'POST', `${P}/gates/1/submissions`, {
      documents: ['BRD-01'],
    });
    expect(sub.status).toBe(201);
    expect(sub.body).toMatchObject({ gate: 1, seq: 1, result: 'pass', submittedBy: 'huy' });
    // Giai đoạn 2 chưa mở.
    const closed = await server.call({
      method: 'POST',
      url: `${P}/gates/2/submissions`,
      payload: { documents: ['SRS-01'] },
    });
    expect([closed.statusCode, (closed.json() as { code: string }).code]).toEqual([
      422,
      'ERR-GAT-01',
    ]);

    const list = await call('listSubmissions', 'GET', `${P}/gates/1/submissions`);
    expect((list.body as unknown[]).length).toBe(1);
    const one = await call('getSubmission', 'GET', `${P}/gates/1/submissions/1`);
    // 11 CHK-COR và 10 CHK-S1.
    expect((one.body['checks'] as unknown[]).length).toBe(21);
    const none = await server.call({ method: 'GET', url: `${P}/gates/1/submissions/1/review` });
    expect(none.statusCode).toBe(404);

    // Kết quả review do bộ điều phối ghi (TSK-057); ở đây ghi thẳng một điểm gắn cờ.
    await recordReview(
      t.repo,
      1,
      1,
      'run-1',
      [{ check: 'review', docId: 'BRD-01', line: 5, content: 'Thiếu nguồn số liệu' }],
      { name: 'Huy', email: 'huy@example.invalid' },
    );
    const review = await call('getReview', 'GET', `${P}/gates/1/submissions/1/review`);
    expect(review.body['flags']).toEqual([
      expect.objectContaining({ id: 1, content: 'Thiếu nguồn số liệu' }),
    ]);
    const early = await server.call({
      method: 'POST',
      url: `${P}/gates/1/submissions/1/approve`,
      payload: { signRole: ROLE },
    });
    expect((early.json() as { code: string }).code).toBe('ERR-GAT-04');
    const flag = await call('resolveFlag', 'PUT', `${P}/gates/1/submissions/1/flags/1`, {
      resolution: 'fixed',
    });
    expect(flag.body).toMatchObject({ id: 1, resolution: 'fixed', resolvedBy: 'huy' });
    const shortReason = await server.call({
      method: 'POST',
      url: `${P}/gates/1/submissions/1/return`,
      payload: { signRole: ROLE, reason: 'ngắn' },
    });
    expect([shortReason.statusCode, (shortReason.json() as { code: string }).code]).toEqual([
      422,
      'ERR-GAT-03',
    ]);
    const wrongRole = await server.call({
      method: 'POST',
      url: `${P}/gates/1/submissions/1/approve`,
      payload: { signRole: 'Không có' },
    });
    expect((wrongRole.json() as { code: string }).code).toBe('ERR-GAT-05');

    const signed = await call('approveSubmission', 'POST', `${P}/gates/1/submissions/1/approve`, {
      signRole: ROLE,
      note: 'Đồng ý',
    });
    expect(signed.status).toBe(201);
    // Tài liệu do người khác soạn (tác giả commit của repo mẫu) nên cờ là false.
    expect(signed.body).toMatchObject({ signRole: ROLE, authorIsSigner: false, note: 'Đồng ý' });
    const again = await server.call({
      method: 'POST',
      url: `${P}/gates/1/submissions/1/approve`,
      payload: { signRole: ROLE },
    });
    expect(again.statusCode).toBe(200);

    const after = await call('listGates', 'GET', `${P}/gates`);
    expect((after.body as { status: string }[]).slice(0, 3).map((g) => g.status)).toEqual([
      'signed',
      'drafting',
      'not_open',
    ]);
    const ws2 = await call('getStageWorkspace', 'GET', `${P}/stages/2`);
    expect(
      (ws2.body['inputs'] as { docId: string; status: string }[]).map((d) => d.status),
    ).toEqual(['signed', 'signed']);
    const history = await call('listSignoffs', 'GET', `${P}/gates/1/signoffs`);
    expect((history.body as { validity: string }[]).map((x) => x.validity)).toEqual(['valid']);
    const report = await call('getGateReport', 'GET', `${P}/reports/gates`);
    expect((report.body['rows'] as { gate?: number; rate: string | null }[])[0]).toMatchObject({
      gate: 1,
      submissions: 1,
      signed: 1,
      rate: '100.0',
    });

    // Lần nộp không còn là lần mới nhất: ERR-GAT-07 (409).
    await writeGateRecords(t.repo, {
      records: [
        {
          path: gatePaths.submission(1, 2),
          value: { ...(one.body as object), seq: 2, result: 'fail' },
        },
      ],
      message: 'Lần nộp mẫu',
      action: 'gate.submit',
      author: { name: 'Huy', email: 'huy@example.invalid' },
    });
    const stale = await server.call({
      method: 'POST',
      url: `${P}/gates/1/submissions/1/return`,
      payload: { signRole: ROLE, reason: 'Thiếu nguồn số liệu ở mục 1' },
    });
    expect([stale.statusCode, (stale.json() as { code: string }).code]).toEqual([
      409,
      'ERR-GAT-07',
    ]);
    const bad = await server.call({ method: 'GET', url: `${P}/gates/9/submissions` });
    expect(bad.statusCode).toBe(400);
  });
});
