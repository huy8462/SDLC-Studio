/**
 * Kết nối Claude ở mức bản cài đặt (nhóm điểm cuối "Kết nối Claude" ở mục 6 của DDD-00; TSK-026):
 * ghép kiểm quyền của CMP-05 với bộ nối CMP-07. Máy chủ web gọi các hàm này, không tự kiểm quyền.
 *
 * Kết nối thuộc bản cài đặt, không thuộc dự án nào, nên người thực hiện là người dùng cục bộ với
 * quyền cấp bản cài đặt (`installActorOf` của context.ts; DEF-P4-011): hợp các quyền người đó giữ
 * ở các dự án; chỉ Quản trị dự án được đổi kết nối (SRS-00 mục 4.9).
 */
import {
  saveConnection,
  testConnection,
  type ClaudeConnection,
  type ConnectionDeps,
  type ConnectionTestResult,
  type SaveConnectionInput,
} from '../claude/index.js';
import type { LocalUser } from '../install/index.js';
import type { Result } from '../kernel/index.js';
import { authorize } from './authorize.js';
import { userEmail, type Actor } from './model.js';

/** Người dùng cục bộ với tư cách chủ bản cài đặt. */
export function installActor(user: LocalUser): Actor {
  return {
    userId: user.id,
    displayName: user.displayName,
    email: userEmail({ ...user }),
    roles: ['admin', 'author', 'signer', 'viewer'],
    signRoles: [],
  };
}

/** Lưu kết nối (UC-7.1). Cần quyền `connection.update`. */
export async function saveInstallConnection(
  deps: ConnectionDeps,
  actor: Actor,
  input: SaveConnectionInput,
): Promise<Result<ClaudeConnection>> {
  const allowed = authorize(actor, 'connection.update');
  if (!allowed.ok) return allowed;
  return saveConnection(deps, input, actor);
}

/** Kiểm tra kết nối đã lưu và ghi `lastTest`. Cần quyền `connection.update`. */
export async function testInstallConnection(
  deps: ConnectionDeps,
  actor: Actor,
): Promise<Result<ConnectionTestResult>> {
  const allowed = authorize(actor, 'connection.update');
  if (!allowed.ok) return allowed;
  return testConnection(deps);
}
