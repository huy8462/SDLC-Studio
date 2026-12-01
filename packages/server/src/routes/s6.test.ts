/** Điểm cuối giai đoạn 6, phần thiết kế test (TSK-108): 4 điểm cuối theo hợp đồng openapi.yaml. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { gitText } from '@sdlc-studio/core/git';
import { parseYamlValue, stringifyYaml } from '@sdlc-studio/core/kernel';
import type { TempRepo } from '@sdlc-studio/core/testing';
import { readTestCases, S6_FILES } from '@sdlc-studio/stage-s6';
import { afterEach, describe, expect, it } from 'vitest';

import {
  createTestServer,
  matchesContract,
  setupProject,
  type TestServer,
} from '../__fixtures__/server.js';
import { ROUTES } from './index.js';

let server: TestServer;
const repos: TempRepo[] = [];
afterEach(async () => {
  await server.dispose();
  for (const r of repos.splice(0)) r.dispose();
});

const head = (id: string, type: string, stage: number, title: string) => `---
sdlc: 1
id: ${id}
type: ${type}
stage: ${stage}
title: ${title}
language: vi
version: "0.1"
---
# ${title}

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 01/12/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |
`;

const SRS = `${head('SRS-MAU', 'SRS', 2, 'SRS mẫu')}
## 1. Chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | Ưu tiên | Pha |
|---|---|---|---|
| FR-AB-01 | Hệ thống chặn giao dịch theo BR-AB-21 | Bắt buộc | 1 |
| FR-AB-02 | Hệ thống xuất báo cáo theo BR-AB-22 | Nên có | 3 |

## 2. Quy tắc nghiệp vụ

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-AB-21 | Chặn giao dịch lớn | KHI số tiền lớn hơn 100 THÌ giao dịch bị chặn | Ví dụ: 100 không chặn, 101 chặn |
| BR-AB-22 | Báo cáo | KHI người dùng bấm xuất THÌ tạo tệp | |
`;

const TEST_PATH = 'docs/TEST/test-case-mau.vi.md';

const TEST = `${head('TEST-MAU', 'TEST', 6, 'Test case mẫu')}
## 1. Test case

<!-- sdlc:table declares=TC -->
| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |
|---|---|---|---|---|---|---|---|---|
| TC-AB-001 | FR-AB-01, BR-AB-21 | Đã đăng nhập | Số tiền 50 | Gửi giao dịch | Lưu được | Thuận | Tự động | Bắt buộc |
| TC-AB-002 | BR-AB-21 | Đã đăng nhập | Số tiền 100 | Gửi giao dịch | Không chặn | Biên | Tự động | Bắt buộc |
| TC-AB-003 | BR-AB-21 | Đã đăng nhập | Số tiền 101 | Gửi giao dịch | Bị chặn | Biên | Thủ công | Bắt buộc |
`;

const FILES = { 'docs/SRS/srs-mau.vi.md': SRS, [TEST_PATH]: TEST };

const P = '/api/v1/projects/SDLC-STUDIO/s6';
const EXPECTED = (tc: string) => `${P}/test-cases/${tc}/expected`;
const REASON = 'BR-AB-21 đã sửa ngưỡng theo CR-001';

type Method = 'GET' | 'POST';

async function call(op: string, method: Method, url: string, payload?: object, status = 200) {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  const body: unknown = r.body === '' ? undefined : r.json();
  expect(r.statusCode, `${op}: ${r.body}`).toBe(status);
  expect(matchesContract(op, r.statusCode, body).errors, `${op}: ${r.body}`).toBe('');
  return body as Record<string, unknown>;
}

async function fails(method: Method, url: string, payload?: object) {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  const body = r.json() as { code: string; details?: Record<string, unknown> };
  return { status: r.statusCode, code: body.code, details: body.details };
}

async function start(files: Record<string, string> = FILES): Promise<TempRepo> {
  server = await createTestServer({}, ROUTES);
  const t = await setupProject(server, files);
  repos.push(t);
  return t;
}

const headOf = async (t: TempRepo) => {
  const h = await gitText(t.repo.root, ['rev-parse', 'HEAD']);
  if (!h.ok) throw new Error(h.error.code);
  return h.value.trim();
};

/** Sửa phân vai của mọi người dùng trong `users.yaml` của dự án. */
async function editRoles(
  t: TempRepo,
  change: (r: { permissions: string[]; signRoles?: string[] }) => void,
) {
  const path = '.sdlc/project/users.yaml';
  const users = parseYamlValue(readFileSync(join(t.repo.root, path), 'utf8'), path);
  if (!users.ok) throw new Error(users.error.code);
  const u = users.value as { roles: { permissions: string[]; signRoles?: string[] }[] };
  for (const r of u.roles) change(r);
  await t.write({ [path]: stringifyYaml(u) });
}

describe('điểm cuối giai đoạn 6, phần thiết kế test (TSK-108)', () => {
  it('duyệt bộ test case, sửa kết quả mong đợi sau khi duyệt kèm lý do (BR-S6-05)', async () => {
    // Bảng `ROUTES` mà máy chủ thật (lệnh `serve`) nạp phải có đủ 4 điểm cuối.
    expect(Object.keys(ROUTES)).toEqual(
      expect.arrayContaining([
        'getTestCaseApproval',
        'approveTestCases',
        'editExpectedResult',
        'getTestCoverage',
      ]),
    );
    const t = await start();

    // Chưa duyệt: chưa có bản ghi (SYS-03); sửa qua điểm cuối này bị từ chối (SYS-02).
    expect(await fails('GET', `${P}/test-cases/approval`)).toMatchObject({
      status: 404,
      code: 'SYS-03',
    });
    expect(
      await fails('POST', EXPECTED('TC-AB-002'), { expected: 'Bị chặn', reason: REASON }),
    ).toMatchObject({ status: 400, code: 'SYS-02', details: { field: 'tc' } });

    // Duyệt: commit của bộ test case là đầu nhánh lúc duyệt.
    const approvedAt = await headOf(t);
    const approval = await call(
      'approveTestCases',
      'POST',
      `${P}/test-cases/approval`,
      undefined,
      201,
    );
    expect(approval).toMatchObject({ approvedBy: expect.any(String), commit: approvedAt });
    expect(approval['expectedEdits']).toEqual([]);
    expect(await call('getTestCaseApproval', 'GET', `${P}/test-cases/approval`)).toEqual(approval);
    expect(readFileSync(join(t.repo.root, S6_FILES.approval), 'utf8')).toContain(approvedAt);

    // Lý do 10 đến 2.000 ký tự.
    for (const reason of ['x'.repeat(9), 'x'.repeat(2001)])
      expect(
        await fails('POST', EXPECTED('TC-AB-002'), { expected: 'Bị chặn', reason }),
      ).toMatchObject({ status: 400, code: 'SYS-02', details: { field: 'reason' } });
    // Thiếu lý do: lược đồ của yêu cầu.
    expect(await fails('POST', EXPECTED('TC-AB-002'), { expected: 'Bị chặn' })).toMatchObject({
      status: 400,
      code: 'SYS-02',
    });
    // TC không có, mã sai dạng, giá trị không đổi.
    expect(
      await fails('POST', EXPECTED('TC-AB-009'), { expected: 'x', reason: REASON }),
    ).toMatchObject({ status: 404, code: 'SYS-03' });
    expect(await fails('POST', EXPECTED('tc-1'), { expected: 'x', reason: REASON })).toMatchObject({
      status: 400,
      code: 'SYS-02',
      details: { field: 'tc' },
    });
    expect(
      await fails('POST', EXPECTED('TC-AB-002'), { expected: 'Không chặn', reason: REASON }),
    ).toMatchObject({ status: 400, code: 'SYS-02', details: { field: 'expected' } });

    // Sửa với lý do đúng 10 ký tự: ô được sửa (commit thứ nhất), lần sửa được ghi (commit thứ hai).
    const edit = await call(
      'editExpectedResult',
      'POST',
      EXPECTED('TC-AB-002'),
      { expected: 'Bị chặn | báo lỗi', reason: 'x'.repeat(10) },
      201,
    );
    const log = await gitText(t.repo.root, ['log', '-2', '--format=%H %s']);
    if (!log.ok) throw new Error(log.error.code);
    const [recorded, changed] = log.value.trim().split('\n');
    expect(recorded).toMatch(/^[0-9a-f]{40} Ghi lần sửa kết quả mong đợi của TC-AB-002$/);
    expect(changed).toMatch(/^[0-9a-f]{40} Sửa kết quả mong đợi của TC-AB-002$/);
    expect(edit).toMatchObject({
      tc: 'TC-AB-002',
      commit: changed?.slice(0, 40),
      oldValue: 'Không chặn',
      newValue: 'Bị chặn | báo lỗi',
    });
    // Lý do, người sửa, thời điểm được lưu trong tệp (phần thêm ngoài hợp đồng, SCR-58).
    const stored = parseYamlValue(
      readFileSync(join(t.repo.root, S6_FILES.approval), 'utf8'),
      S6_FILES.approval,
    );
    expect(stored.ok && stored.value).toMatchObject({
      expectedEdits: [{ ...edit, reason: 'x'.repeat(10), editedBy: expect.any(String) }],
    });
    const text = readFileSync(join(t.repo.root, TEST_PATH), 'utf8');
    expect(readTestCases(text).map((c) => [c.code, c.expected])).toEqual([
      ['TC-AB-001', 'Lưu được'],
      ['TC-AB-002', 'Bị chặn | báo lỗi'],
      ['TC-AB-003', 'Bị chặn'],
    ]);
    const after = await call('getTestCaseApproval', 'GET', `${P}/test-cases/approval`);
    expect(after).toMatchObject({ commit: approvedAt, expectedEdits: [edit] });

    // Lý do 2.000 ký tự; lịch sử thêm vào cuối.
    const second = await call(
      'editExpectedResult',
      'POST',
      EXPECTED('TC-AB-003'),
      { expected: 'Bị chặn, báo ERR-AB-01', reason: 'x'.repeat(2000) },
      201,
    );
    const history = await call('getTestCaseApproval', 'GET', `${P}/test-cases/approval`);
    expect(history['expectedEdits']).toEqual([edit, second]);

    // Duyệt lại: mốc mới, lịch sử sửa giữ nguyên (FR-S6-19, BR-S6-05: CHK-S6-08 và SCR-58 vẫn thấy).
    const reapprovedAt = await headOf(t);
    const again = await call(
      'approveTestCases',
      'POST',
      `${P}/test-cases/approval`,
      undefined,
      201,
    );
    expect(again).toMatchObject({ commit: reapprovedAt, expectedEdits: [edit, second] });
    expect(again['commit']).not.toBe(approvedAt);
    const kept = await call('getTestCaseApproval', 'GET', `${P}/test-cases/approval`);
    expect(kept['expectedEdits']).toEqual([edit, second]);
  });

  it('hai lần sửa đồng thời ở hai tài liệu TEST: cả hai được ghi vào lịch sử (thử lại khi xung đột)', async () => {
    const otherPath = 'docs/TEST/test-case-khac.vi.md';
    const other = TEST.replace('TEST-MAU', 'TEST-KHAC')
      .replace('Test case mẫu', 'Test case khác')
      .replace('Test case mẫu', 'Test case khác')
      .replace(/TC-AB-00(\d)/g, 'TC-AB-01$1');
    await start({ ...FILES, [otherPath]: other });
    await call('approveTestCases', 'POST', `${P}/test-cases/approval`, undefined, 201);
    const [a, b] = await Promise.all([
      call(
        'editExpectedResult',
        'POST',
        EXPECTED('TC-AB-002'),
        { expected: 'Mới A', reason: REASON },
        201,
      ),
      call(
        'editExpectedResult',
        'POST',
        EXPECTED('TC-AB-012'),
        { expected: 'Mới B', reason: REASON },
        201,
      ),
    ]);
    const history = await call('getTestCaseApproval', 'GET', `${P}/test-cases/approval`);
    const tcs = (history['expectedEdits'] as { tc: string }[]).map((e) => e.tc).sort();
    expect(tcs).toEqual(['TC-AB-002', 'TC-AB-012']);
    expect(history['expectedEdits']).toEqual(expect.arrayContaining([a, b]));
  });

  it('duyệt cần vai trò ký Trưởng nhóm kiểm thử của cổng 6; sửa cần người soạn (403 ERR-PRJ-05)', async () => {
    const t = await start();
    await editRoles(t, (r) => {
      r.signRoles = (r.signRoles ?? []).filter((x) => x !== 'Trưởng nhóm kiểm thử');
    });
    const denied = await call(
      'approveTestCases',
      'POST',
      `${P}/test-cases/approval`,
      undefined,
      403,
    );
    expect(denied['code']).toBe('ERR-PRJ-05');
    await editRoles(t, (r) => {
      r.signRoles = [...(r.signRoles ?? []), 'Trưởng nhóm kiểm thử'];
      r.permissions = r.permissions.filter((x) => x !== 'author');
    });
    await call('approveTestCases', 'POST', `${P}/test-cases/approval`, undefined, 201);
    const noAuthor = await call(
      'editExpectedResult',
      'POST',
      EXPECTED('TC-AB-002'),
      { expected: 'Bị chặn', reason: REASON },
      403,
    );
    expect(noAuthor['code']).toBe('ERR-PRJ-05');
    // Người chỉ có quyền ký vẫn đọc được bản ghi duyệt.
    await call('getTestCaseApproval', 'GET', `${P}/test-cases/approval`);
  });

  it('chưa có test case: duyệt bị từ chối (SYS-02)', async () => {
    await start({ 'docs/SRS/srs-mau.vi.md': SRS });
    expect(await fails('POST', `${P}/test-cases/approval`)).toMatchObject({
      status: 400,
      code: 'SYS-02',
      details: { field: 'testCases' },
    });
  });

  it('ma trận độ phủ FR, BR theo đợt (FR-S6-06)', async () => {
    await start();
    const m = await call('getTestCoverage', 'GET', `${P}/coverage`);
    const rows = m['rows'] as Record<string, unknown>[];
    // Không có `phase`: pha hiện tại của dự án (dự án mới ở pha 0, FR-AB-01 thuộc pha 1).
    const at = (phase: number) =>
      call('getTestCoverage', 'GET', `${P}/coverage?phase=${phase}`).then(
        (b) => b['rows'] as Record<string, unknown>[],
      );
    const pick = (rs: Record<string, unknown>[]) =>
      rs.map((r) => [r['code'], r['tcCount'], r['minimum'] ?? null, r['missing']]);
    expect(pick(await at(1))).toEqual([
      ['FR-AB-01', 1, null, false],
      ['BR-AB-21', 3, 3, false],
    ]);
    expect(pick(await at(3))).toEqual([
      ['FR-AB-01', 1, null, false],
      ['FR-AB-02', 0, null, true],
      ['BR-AB-21', 3, 3, false],
      ['BR-AB-22', 0, 1, true],
    ]);
    expect(rows).toEqual(await at(0));
    expect(rows).toEqual([]);
    expect(await fails('GET', `${P}/coverage?phase=x`)).toMatchObject({
      status: 400,
      code: 'SYS-02',
    });
  });
});
