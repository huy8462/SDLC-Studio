import { describe, expect, it } from 'vitest';

import { AuditBuffer } from '../audit/index.js';
import type { Repo } from '../git/index.js';
import { FakeClock } from '../kernel/index.js';
import {
  ACTIONS,
  authorize,
  authorizeAndLog,
  isAllowed,
  PERMISSION_TABLE,
  type Action,
} from './authorize.js';
import { PERMISSIONS, type Actor, type Permission } from './model.js';

const actorWith = (roles: Permission[], signRoles: string[] = []): Actor => ({
  userId: 'lan',
  displayName: 'Lan',
  email: 'lan@localhost',
  roles,
  signRoles,
});

/** Ma trận mong đợi, chép lại từ bảng quyền ở mục 5.5 của DDD-00 (Có = true). */
const EXPECTED: Record<Action, Record<Permission, boolean>> = {
  'project.read': { admin: true, author: true, signer: true, viewer: true },
  'export.create': { admin: true, author: true, signer: true, viewer: true },
  // DEF-P4-012: SRS-00 mục 4.9, Người ký và Người xem không chạy kiểm tra truy vết.
  'trace.check': { admin: true, author: true, signer: false, viewer: false },
  // DEF-P4-011: tạo dự án chỉ Quản trị dự án.
  'project.create': { admin: true, author: false, signer: false, viewer: false },
  'project.update': { admin: true, author: false, signer: false, viewer: false },
  'project.users': { admin: true, author: false, signer: false, viewer: false },
  'project.gateConfig': { admin: true, author: false, signer: false, viewer: false },
  'connection.update': { admin: true, author: false, signer: false, viewer: false },
  'document.edit': { admin: false, author: true, signer: false, viewer: false },
  'code.allocate': { admin: false, author: true, signer: false, viewer: false },
  'item.retire': { admin: false, author: true, signer: false, viewer: false },
  'agent.start': { admin: false, author: true, signer: false, viewer: false },
  'agent.stop': { admin: false, author: true, signer: false, viewer: false },
  'translate.start': { admin: false, author: true, signer: false, viewer: false },
  'gate.submit': { admin: false, author: true, signer: false, viewer: false },
  'review.rerun': { admin: false, author: true, signer: false, viewer: false },
  'gate.resolveFlag': { admin: false, author: false, signer: true, viewer: false },
  'gate.approve': { admin: false, author: false, signer: true, viewer: false },
  'gate.return': { admin: false, author: false, signer: true, viewer: false },
  'cr.create': { admin: false, author: true, signer: true, viewer: false },
  'cr.editImpact': { admin: false, author: true, signer: true, viewer: false },
  'cr.approve': { admin: false, author: false, signer: true, viewer: false },
  'cr.reject': { admin: false, author: false, signer: true, viewer: false },
  'eval.run': { admin: true, author: true, signer: false, viewer: false },
};

describe('authorize: bảng quyền ở mục 5.5 của DDD-00 (FR-PRJ-07)', () => {
  it('bảng quyền có đúng các thao tác của ma trận', () => {
    expect([...ACTIONS].sort()).toEqual(Object.keys(EXPECTED).sort());
  });

  const cells = ACTIONS.flatMap((action) =>
    PERMISSIONS.map((permission) => [action, permission] as const),
  );
  it.each(cells)('%s với quyền %s', (action, permission) => {
    // Người ký giữ vai trò ký "Chủ sản phẩm", cổng yêu cầu đúng vai trò đó.
    const actor = actorWith([permission], ['Chủ sản phẩm']);
    const expected = EXPECTED[action][permission];
    const r = authorize(actor, action, { signRoles: ['Chủ sản phẩm'] });
    expect(r.ok).toBe(expected);
    if (!r.ok) expect(r.error).toEqual({ code: 'ERR-PRJ-05', params: { action } });
  });

  it('người chỉ xem gọi thao tác ghi nhận ERR-PRJ-05', () => {
    const viewer = actorWith(['viewer']);
    for (const action of ['project.update', 'document.edit', 'gate.submit'] as const) {
      const r = authorize(viewer, action);
      expect(!r.ok && r.error.code).toBe('ERR-PRJ-05');
    }
  });

  it('người ký không giữ vai trò ký của cổng bị từ chối', () => {
    const signer = actorWith(['signer'], ['Vận hành']);
    expect(isAllowed(signer, 'gate.approve', { signRoles: ['Chủ sản phẩm'] })).toBe(false);
    expect(isAllowed(signer, 'gate.approve', { signRoles: ['Vận hành'] })).toBe(true);
    expect(isAllowed(signer, 'cr.approve')).toBe(false);
  });

  it('một người giữ nhiều quyền được làm hợp các thao tác', () => {
    const local = actorWith([...PERMISSIONS], ['Chủ sản phẩm']);
    for (const action of ACTIONS) {
      expect(isAllowed(local, action, { signRoles: ['Chủ sản phẩm'] }), action).toBe(true);
    }
  });

  it('thao tác ngoài bảng là lỗi lập trình', () => {
    expect(() => authorize(actorWith(['admin']), 'khong.co' as Action)).toThrow(TypeError);
    expect(Object.keys(PERMISSION_TABLE)).toContain('eval.run');
  });
});

describe('authorizeAndLog: lưu vết lần bị từ chối (mục 5.14 của DDD-00)', () => {
  const repo: Repo = { root: '/tmp/repo', gitDir: '/tmp/repo/.git' };
  const clock = new FakeClock(new Date('2026-11-29T12:00:00Z'));

  it('thao tác thuộc NFR-15 bị từ chối: một dòng denied vào hàng chờ', () => {
    const buffer = new AuditBuffer(clock);
    const r = authorizeAndLog(
      { repo, buffer, clock },
      actorWith(['viewer']),
      'project.users',
      'huy',
    );
    expect(r.ok).toBe(false);
    const [entry] = buffer.take(repo);
    expect(entry?.record).toEqual({
      at: '2026-11-29T12:00:00Z',
      userId: 'lan',
      action: 'roles',
      target: 'huy',
      result: 'denied',
    });
  });

  it('thao tác ngoài NFR-15 bị từ chối, hoặc được phép: không có dòng lưu vết', () => {
    const buffer = new AuditBuffer(clock);
    authorizeAndLog({ repo, buffer, clock }, actorWith(['viewer']), 'document.edit', 'SRS-00');
    authorizeAndLog({ repo, buffer, clock }, actorWith(['admin']), 'project.update', 'name');
    expect(buffer.pendingCount(repo)).toBe(0);
  });
});
