/**
 * Quyền và hàm thuần của thao tác giai đoạn 6, phần thiết kế test (TSK-108; mục 5.2, 5.7 của DDD-06).
 * Luồng đầy đủ qua HTTP ở packages/server/src/routes/s6.test.ts.
 */
import type { Actor, OpenedProject } from '@sdlc-studio/core/project';
import { describe, expect, it } from 'vitest';

import { readTestCases } from './rules.js';
import {
  approveTcSet,
  cellText,
  editExpectedValue,
  editReasonOf,
  getCoverageMatrix,
  getTcApproval,
  setExpectedCell,
  testLeadSignRoles,
} from './routes.js';

const gates = (roles6: string[]) => [
  { gate: 2, required: true, signRoles: ['Đơn vị nghiệp vụ'] },
  { gate: 6, required: true, signRoles: roles6 },
];

/** Dự án giả: thao tác bị từ chối trả lỗi trước khi đọc repo. */
const opened = {
  project: { value: { gates: gates(['Trưởng nhóm kiểm thử', 'Đơn vị nghiệp vụ']) } },
} as unknown as OpenedProject;

const actor = (roles: Actor['roles'], signRoles: string[] = []): Actor => ({
  userId: 'u',
  displayName: 'U',
  email: 'u@example.invalid',
  roles,
  signRoles,
});

const ctx = { paths: {} } as never;
const REASON = 'BR nguồn đã sửa theo CR-001';

const code = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? 'ok' : r.error?.code);

const TABLE = `# Test case

<!-- sdlc:table declares=TC -->
| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |
|---|---|---|---|---|---|---|---|---|
| TC-AB-001 | BR-AB-21 | Đã đăng nhập | Số tiền 100 | Gửi | Không chặn | Biên | Tự động | Bắt buộc |
| **TC-AB-002** | BR-AB-21 | Đã đăng nhập | Số tiền a\\|b | Gửi | **Bị chặn** | Biên | Tự động | Bắt buộc |
`;

describe('quyền của thao tác giai đoạn 6 (TSK-108)', () => {
  it('vai trò ký Trưởng nhóm kiểm thử của cổng 6; không có thì mọi vai trò ký của cổng 6', () => {
    expect(
      testLeadSignRoles({ gates: gates(['Trưởng nhóm kiểm thử', 'Đơn vị nghiệp vụ']) }),
    ).toEqual(['Trưởng nhóm kiểm thử']);
    expect(testLeadSignRoles({ gates: gates(['Test Lead', 'Business']) })).toEqual(['Test Lead']);
    expect(testLeadSignRoles({ gates: gates(['Đơn vị nghiệp vụ']) })).toEqual(['Đơn vị nghiệp vụ']);
    expect(testLeadSignRoles({ gates: [] })).toEqual([]);
  });

  it('đọc cần quyền đọc; sửa kết quả mong đợi cần người soạn; duyệt cần vai trò Trưởng nhóm kiểm thử', async () => {
    const none = actor([]);
    expect(code(await getTcApproval(opened, none))).toBe('ERR-PRJ-05');
    expect(code(await getCoverageMatrix(ctx, opened, none))).toBe('ERR-PRJ-05');
    const viewer = actor(['viewer']);
    expect(code(await editExpectedValue(ctx, opened, viewer, 'TC-AB-001', 'x', REASON))).toBe(
      'ERR-PRJ-05',
    );
    for (const who of [
      actor(['author'], ['Trưởng nhóm kiểm thử']),
      actor(['signer'], ['Đơn vị nghiệp vụ']),
    ])
      expect(code(await approveTcSet(ctx, opened, who))).toBe('ERR-PRJ-05');
    // Người soạn đủ quyền: kiểm mã TC và lý do trước khi đọc repo.
    const writer = actor(['author']);
    expect(code(await editExpectedValue(ctx, opened, writer, 'tc-1', 'x', REASON))).toBe('SYS-02');
    expect(code(await editExpectedValue(ctx, opened, writer, 'TC-AB-001', 'x', 'ngắn'))).toBe(
      'SYS-02',
    );
    expect(code(await editExpectedValue(ctx, opened, writer, 'TC-AB-001', '  ', REASON))).toBe(
      'SYS-02',
    );
  });
});

describe('lý do và ô kết quả mong đợi (BR-S6-05)', () => {
  it('lý do 10 đến 2.000 ký tự sau khi chuẩn hóa', () => {
    expect(code(editReasonOf('x'.repeat(9)))).toBe('SYS-02');
    expect(editReasonOf(`  ${'x'.repeat(10)}\n`)).toEqual({ ok: true, value: 'x'.repeat(10) });
    expect(code(editReasonOf('x'.repeat(2000)))).toBe('ok');
    expect(code(editReasonOf('x'.repeat(2001)))).toBe('SYS-02');
    // Đếm theo ký tự, không theo đơn vị UTF-16.
    expect(code(editReasonOf('😀'.repeat(10)))).toBe('ok');
    expect(editReasonOf('Dòng một\r\ndòng hai')).toEqual({ ok: true, value: 'Dòng một dòng hai' });
  });

  it('giá trị ô: ngắt dòng thành <br>, thoát |', () => {
    expect(cellText(' a | b\nc ')).toBe('a \\| b<br>c');
    expect(cellText('a \\| b')).toBe('a \\| b');
  });

  it('sửa đúng ô của TC, giữ các ô và dòng khác; trả giá trị cũ và mới như bộ đọc bảng', () => {
    const r = setExpectedCell(TABLE, 'TC-AB-002', 'Bị chặn | báo ERR-AB-01');
    if (!r.ok) throw new Error(r.error.code);
    expect(r.value.oldValue).toBe('Bị chặn');
    expect(r.value.newValue).toBe('Bị chặn | báo ERR-AB-01');
    const before = TABLE.split('\n');
    const after = r.value.text.split('\n');
    expect(after).toHaveLength(before.length);
    expect(after.filter((l, i) => l !== before[i])).toEqual([
      '| **TC-AB-002** | BR-AB-21 | Đã đăng nhập | Số tiền a\\|b | Gửi | Bị chặn \\| báo ERR-AB-01 | Biên | Tự động | Bắt buộc |',
    ]);
    const tcs = readTestCases(r.value.text);
    expect(tcs.map((t) => [t.code, t.data, t.expected, t.kind])).toEqual([
      ['TC-AB-001', 'Số tiền 100', 'Không chặn', 'boundary'],
      ['TC-AB-002', 'Số tiền a|b', 'Bị chặn | báo ERR-AB-01', 'boundary'],
    ]);
  });

  it('TC không có: SYS-03; bảng không có cột Kết quả mong đợi: SYS-02', () => {
    expect(code(setExpectedCell(TABLE, 'TC-AB-009', 'x'))).toBe('SYS-03');
    const noExpected = TABLE.replace('Kết quả mong đợi', 'Ghi chú');
    expect(code(setExpectedCell(noExpected, 'TC-AB-001', 'x'))).toBe('SYS-02');
  });
});
