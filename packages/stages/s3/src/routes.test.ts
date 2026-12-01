/** Kiểm quyền của thao tác giai đoạn 3 (TSK-094; mục 5.7 của DDD-03). Luồng đầy đủ ở routes/s3.test.ts. */
import type { Actor, OpenedProject } from '@sdlc-studio/core/project';
import { describe, expect, it } from 'vitest';

import {
  architectSignRoles,
  chooseOption,
  getConstraints,
  putConstraints,
  putOptionRatings,
  replaceAdr,
} from './routes.js';

const gates = (roles3: string[]) => [
  { gate: 2, required: true, signRoles: ['Đơn vị nghiệp vụ'] },
  { gate: 3, required: true, signRoles: roles3 },
];

/** Dự án giả: thao tác bị từ chối trả lỗi trước khi đọc repo. */
const opened = {
  project: { value: { gates: gates(['Kiến trúc sư trưởng', 'An toàn thông tin']) } },
} as unknown as OpenedProject;

const actor = (roles: Actor['roles'], signRoles: string[] = []): Actor => ({
  userId: 'u',
  displayName: 'U',
  email: 'u@example.invalid',
  roles,
  signRoles,
});

const ctx = { paths: {} } as never;
const REASON = 'Đáp ứng đủ NFR của pha 0';

const code = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? 'ok' : r.error?.code);

describe('quyền của thao tác giai đoạn 3 (TSK-094)', () => {
  it('vai trò ký Kiến trúc sư của cổng 3; không có thì mọi vai trò ký của cổng 3', () => {
    expect(
      architectSignRoles({ gates: gates(['Kiến trúc sư trưởng', 'An toàn thông tin']) }),
    ).toEqual(['Kiến trúc sư trưởng']);
    expect(architectSignRoles({ gates: gates(['Chief Architect']) })).toEqual(['Chief Architect']);
    expect(architectSignRoles({ gates: gates(['Trưởng nhóm kỹ thuật']) })).toEqual([
      'Trưởng nhóm kỹ thuật',
    ]);
    expect(architectSignRoles({ gates: [] })).toEqual([]);
  });

  it('lưu ràng buộc, sửa mức đáp ứng cần quyền người soạn', async () => {
    const viewer = actor(['viewer']);
    expect(code(await putConstraints(ctx, opened, viewer, []))).toBe('ERR-PRJ-05');
    expect(code(await putOptionRatings(ctx, opened, viewer, 'style.1', []))).toBe('ERR-PRJ-05');
    expect(code(await getConstraints(opened, actor([])))).toBe('ERR-PRJ-05');
  });

  it('chọn phương án, thay ADR cần người ký giữ vai trò ký Kiến trúc sư của cổng 3', async () => {
    // Người soạn (không phải người ký), người ký giữ vai trò khác của cổng 3: bị từ chối.
    for (const who of [
      actor(['author'], ['Kiến trúc sư trưởng']),
      actor(['signer'], ['An toàn thông tin']),
    ]) {
      expect(code(await chooseOption(ctx, opened, who, 'style.1', REASON))).toBe('ERR-PRJ-05');
      expect(code(await replaceAdr(ctx, opened, who, 'ADR-001', REASON))).toBe('ERR-PRJ-05');
    }
    // Đủ quyền: kiểm lý do trước khi đọc repo.
    const architect = actor(['signer'], ['Kiến trúc sư trưởng']);
    expect(code(await chooseOption(ctx, opened, architect, 'style.1', 'ngắn'))).toBe('SYS-02');
    expect(code(await replaceAdr(ctx, opened, architect, 'ADR-1', REASON))).toBe('SYS-02');
  });
});
