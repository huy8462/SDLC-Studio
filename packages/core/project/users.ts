/**
 * Người dùng và phân vai của dự án (UC-1.3; FR-PRJ-06, FR-PRJ-07; điểm cuối `listUsers`, `addUser`,
 * `assignRoles`). Mỗi thay đổi tạo một commit trên `users.yaml` kèm một dòng lưu vết `roles`.
 */
import { audit } from '../audit/index.js';
import { headCommit } from '../git/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import { authorizeAndLog } from './authorize.js';
import type { OpenedProject, ProjectContext } from './context.js';
import {
  PERMISSIONS,
  projectSignRoles,
  type Actor,
  type Permission,
  type RoleAssignment,
  type User,
  type UsersFile,
} from './model.js';
import { checkUserInput, userIdFrom } from './setup.js';
import { saveProjectFiles } from './store.js';

/** Người dùng và phân vai (điểm cuối `listUsers`). Cần quyền đọc. */
export function listUsers(opened: OpenedProject, actor: Actor): Result<UsersFile> {
  const allowed = authorizeAndLog({ repo: opened.repo }, actor, 'project.read', 'users');
  return allowed.ok ? ok(opened.users.value) : allowed;
}

function logOf(ctx: ProjectContext, opened: OpenedProject) {
  return { repo: opened.repo, clock: ctx.clock, ...(ctx.buffer ? { buffer: ctx.buffer } : {}) };
}

async function saveUsers(
  ctx: ProjectContext,
  opened: OpenedProject,
  actor: Actor,
  next: UsersFile,
  target: string,
  oldValue: string | undefined,
  newValue: string,
  message: string,
): Promise<Result<void>> {
  const head = await headCommit(opened.repo);
  const entry = audit(actor, 'roles', target, 'ok', {
    clock: ctx.clock,
    ...(head.ok ? { baseCommit: head.value } : {}),
    ...(oldValue === undefined ? {} : { oldValue }),
    newValue,
  });
  const saved = await saveProjectFiles(
    opened.repo,
    {
      users: { value: next, baseBlobHash: opened.users.blobHash },
      actor,
      message,
      action: 'project.users',
      audit: entry,
      ...(ctx.buffer ? { buffer: ctx.buffer } : {}),
    },
    ctx.commitOptions,
  );
  return saved.ok ? ok() : saved;
}

/** Thêm người dùng vào dự án (chưa có quyền nào cho tới khi được gán vai trò). */
export async function addUser(
  ctx: ProjectContext,
  opened: OpenedProject,
  actor: Actor,
  input: { readonly displayName: string; readonly email?: string },
): Promise<Result<User>> {
  const allowed = authorizeAndLog(logOf(ctx, opened), actor, 'project.users', 'users');
  if (!allowed.ok) return allowed;
  const checked = checkUserInput(input);
  if (!checked.ok) return checked;
  const current = opened.users.value;
  const user: User = {
    id: userIdFrom(
      input.displayName,
      current.users.map((u) => u.id),
    ),
    displayName: input.displayName.trim(),
    ...(input.email ? { email: input.email } : {}),
    uiLanguage: 'vi',
  };
  const saved = await saveUsers(
    ctx,
    opened,
    actor,
    { users: [...current.users, user], roles: current.roles },
    user.id,
    undefined,
    JSON.stringify({ id: user.id, displayName: user.displayName }),
    `Thêm người dùng ${user.id} vào dự án ${opened.project.value.code}`,
  );
  return saved.ok ? ok(user) : saved;
}

/** Dữ liệu vào của `assignRoles`: quyền hệ thống và vai trò ký. */
export interface AssignRolesInput {
  readonly roles: readonly string[];
  readonly signRoles: readonly string[];
}

/**
 * Gán quyền hệ thống và vai trò ký cho một người dùng (thay toàn bộ phân vai cũ). Quyền ngoài bốn
 * quyền hệ thống, danh sách quyền rỗng, vai trò ký không có trong cấu hình cổng: SYS-02. Người dùng
 * không có trong dự án: SYS-03.
 */
export async function assignRoles(
  ctx: ProjectContext,
  opened: OpenedProject,
  actor: Actor,
  userId: string,
  input: AssignRolesInput,
): Promise<Result<RoleAssignment>> {
  const allowed = authorizeAndLog(logOf(ctx, opened), actor, 'project.users', userId);
  if (!allowed.ok) return allowed;
  const current = opened.users.value;
  if (!current.users.some((u) => u.id === userId)) return err('SYS-03', { user: userId });
  const roles = [...new Set(input.roles)];
  if (roles.length === 0 || roles.some((r) => !(PERMISSIONS as readonly string[]).includes(r))) {
    return err('SYS-02', { field: 'roles' });
  }
  const known = projectSignRoles(opened.project.value);
  const signRoles = [...new Set(input.signRoles.map((r) => r.trim()))];
  if (signRoles.some((r) => !known.includes(r))) return err('SYS-02', { field: 'signRoles' });
  // Giữ thứ tự cố định của quyền để tệp không đổi khi chỉ đổi thứ tự chọn.
  const permissions = PERMISSIONS.filter((p) => roles.includes(p)) as Permission[];
  const assignment: RoleAssignment = { userId, permissions, signRoles };
  const old = current.roles.find((r) => r.userId === userId);
  const same =
    old !== undefined &&
    JSON.stringify([old.permissions, old.signRoles ?? []]) ===
      JSON.stringify([permissions, signRoles]);
  if (same) return ok(old);
  const rest = current.roles.filter((r) => r.userId !== userId);
  const order = current.users.map((u) => u.id);
  const nextRoles = [...rest, assignment].sort(
    (a, b) => order.indexOf(a.userId) - order.indexOf(b.userId),
  );
  const fmt = (r: RoleAssignment | undefined): string | undefined =>
    r === undefined
      ? undefined
      : JSON.stringify({ permissions: r.permissions, signRoles: r.signRoles ?? [] });
  const saved = await saveUsers(
    ctx,
    opened,
    actor,
    { users: current.users, roles: nextRoles },
    userId,
    fmt(old),
    fmt(assignment) ?? '',
    `Gán vai trò cho ${userId} trong dự án ${opened.project.value.code}`,
  );
  return saved.ok ? ok(assignment) : saved;
}
