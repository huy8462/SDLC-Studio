/**
 * Kiểm quyền (CMP-05; bảng quyền ở mục 5.5 của DDD-00; mục 4.3 của DDD tổng quan; FR-PRJ-07).
 *
 * Mọi hàm nghiệp vụ có tác dụng ghi gọi `authorize(actor, action, resource)` ở dòng đầu; lớp vỏ
 * (máy chủ web, dòng lệnh) không tự kiểm quyền, để web và dòng lệnh cho cùng kết quả. Từ chối trả
 * ERR-PRJ-05. Ở Pha 0 đến Pha 2 chỉ có một người dùng cục bộ giữ cả bốn quyền, nhưng bảng quyền vẫn
 * được kiểm ở mọi lời gọi.
 *
 * Lưu vết của lần bị từ chối (mục 5.14 của DDD-00): chỉ thao tác thuộc danh sách của NFR-15 mới
 * có dòng lưu vết (yêu cầu thay đổi số 9); dòng được gom vào `AuditBuffer` và ghi cùng commit kế
 * tiếp của dự án hoặc bằng commit `audit.flush` sau 60 giây.
 */
import { audit, type AuditAction, type AuditBuffer } from '../audit/index.js';
import type { Repo } from '../git/index.js';
import { err, ok, type Clock, type Result } from '../kernel/index.js';
import type { Actor, Permission } from './model.js';

/** Cách cấp quyền của một thao tác. */
interface Rule {
  /** Người có ít nhất một quyền trong danh sách được làm. */
  readonly any: readonly Permission[];
  /** Ngoài quyền `signer`, người làm phải giữ một vai trò ký trong `resource.signRoles`. */
  readonly signRole?: boolean;
}

const ALL: readonly Permission[] = ['admin', 'author', 'signer', 'viewer'];

/** Bảng quyền ở mục 5.5 của DDD-00. Thao tác riêng của giai đoạn thêm vào khi làm gói giai đoạn. */
export const PERMISSION_TABLE = {
  // Mọi thao tác đọc, xuất bản.
  'project.read': { any: ALL },
  'export.create': { any: ALL },
  // Chạy kiểm tra truy vết: Quản trị dự án, Người soạn (SRS-00 mục 4.9; DEF-P4-012). Xem kết quả
  // kiểm tra để hiện số vi phạm là thao tác đọc (`project.read`).
  'trace.check': { any: ['admin', 'author'] },
  // Quản trị dự án.
  // Tạo dự án (FR-PRJ-01, SRS-00 mục 4.9; DEF-P4-011): xét trên quyền cấp bản cài đặt.
  'project.create': { any: ['admin'] },
  'project.update': { any: ['admin'] },
  'project.users': { any: ['admin'] },
  'project.gateConfig': { any: ['admin'] },
  'connection.update': { any: ['admin'] },
  // Người soạn.
  'document.edit': { any: ['author'] },
  'code.allocate': { any: ['author'] },
  'item.retire': { any: ['author'] },
  'agent.start': { any: ['author'] },
  'agent.stop': { any: ['author'] },
  'translate.start': { any: ['author'] },
  'gate.submit': { any: ['author'] },
  'review.rerun': { any: ['author'] },
  // Người ký, và giữ vai trò ký của cổng.
  'gate.resolveFlag': { any: ['signer'], signRole: true },
  'gate.approve': { any: ['signer'], signRole: true },
  'gate.return': { any: ['signer'], signRole: true },
  // Người soạn hoặc người ký.
  'cr.create': { any: ['author', 'signer'] },
  'cr.editImpact': { any: ['author', 'signer'] },
  // Người ký, và giữ một vai trò ký của cổng chứa tài liệu của mã bị thay đổi.
  'cr.approve': { any: ['signer'], signRole: true },
  'cr.reject': { any: ['signer'], signRole: true },
  // Quản trị dự án hoặc người soạn.
  'eval.run': { any: ['admin', 'author'] },
  // Gói giai đoạn 1: chọn phương án cho điểm mở (mục 5.5 của DDD-01).
} as const satisfies Record<string, Rule>;

export type Action = keyof typeof PERMISSION_TABLE;
export const ACTIONS = Object.keys(PERMISSION_TABLE) as Action[];

/** Đối tượng của thao tác cần vai trò ký: các vai trò ký được chấp nhận. */
export interface AuthorizeResource {
  readonly signRoles?: readonly string[];
}

/** Thao tác thuộc danh sách lưu vết của NFR-15 (thuộc tính `action` của `AuditRecord`). */
export const AUDITED_ACTIONS: Partial<Record<Action, AuditAction>> = {
  'project.update': 'project_config',
  'project.gateConfig': 'project_config',
  'project.users': 'roles',
  'connection.update': 'connection',
  'gate.approve': 'sign',
  'gate.return': 'return',
  'cr.approve': 'cr_approve',
  'cr.reject': 'cr_reject',
};

/** Người thực hiện có được làm thao tác không (không có tác dụng phụ). */
export function isAllowed(actor: Actor, action: Action, resource: AuthorizeResource = {}): boolean {
  const rule: Rule | undefined = (PERMISSION_TABLE as Record<string, Rule>)[action];
  if (rule === undefined) throw new TypeError(`Thao tác không có trong bảng quyền: ${action}`);
  if (!rule.any.some((p) => actor.roles.includes(p))) return false;
  if (rule.signRole) {
    const accepted = resource.signRoles ?? [];
    return actor.signRoles.some((r) => accepted.includes(r));
  }
  return true;
}

/** Kiểm quyền. Không đạt: ERR-PRJ-05 kèm tên thao tác. */
export function authorize(
  actor: Actor,
  action: Action,
  resource: AuthorizeResource = {},
): Result<void> {
  return isAllowed(actor, action, resource) ? ok() : err('ERR-PRJ-05', { action });
}

/** Nơi ghi dòng lưu vết của lần bị từ chối. */
export interface DenialLog {
  readonly repo: Repo;
  readonly buffer?: AuditBuffer;
  readonly clock?: Clock;
}

/**
 * Kiểm quyền rồi, khi bị từ chối một thao tác thuộc danh sách của NFR-15, thêm dòng lưu vết
 * `denied` vào hàng chờ của repo. `target` là đối tượng của thao tác (trường cấu hình, người dùng).
 */
export function authorizeAndLog(
  log: DenialLog,
  actor: Actor,
  action: Action,
  target: string,
  resource: AuthorizeResource = {},
): Result<void> {
  const checked = authorize(actor, action, resource);
  const audited = AUDITED_ACTIONS[action];
  if (!checked.ok && audited !== undefined && log.buffer !== undefined) {
    log.buffer.add(
      log.repo,
      audit(actor, audited, target, 'denied', log.clock ? { clock: log.clock } : {}),
    );
  }
  return checked;
}
