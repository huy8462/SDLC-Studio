/**
 * Bối cảnh của các hàm nghiệp vụ CMP-05: thư mục dữ liệu, đồng hồ, hàng chờ lưu vết; và cách mở
 * một dự án đã đăng ký (sổ đăng ký ở `config.yaml`, cấu hình ở `.sdlc/project` của repo).
 */
import type { AuditBuffer } from '../audit/index.js';
import type { CrEvents } from '../change/events.js';
import { openRepoCached, type CommitOptions, type Repo } from '../git/index.js';
import {
  readInstallConfig,
  type InstallPaths,
  type ProjectRef,
  type UpdateConfigOptions,
} from '../install/index.js';
import { err, ok, type Clock, type Result } from '../kernel/index.js';
import {
  actorOf,
  PERMISSIONS,
  userEmail,
  type Actor,
  type Permission,
  type Project,
  type UsersFile,
} from './model.js';
import { readProject, readUsers, type Stored } from './store.js';

/** Gói miền mặc định của bản cài đặt và phiên bản của nó (gói miền đầy đủ thêm ở TSK-030). */
export const DEFAULT_DOMAIN_PACK = 'default';
export const DEFAULT_DOMAIN_PACK_VERSION = '0.1';

export interface ProjectContext {
  readonly paths: InstallPaths;
  readonly clock: Clock;
  /** Hàng chờ dòng lưu vết của thao tác bị từ chối (mục 5.14 của DDD-00). */
  readonly buffer?: AuditBuffer;
  /** Hệ điều hành dùng để so sánh đường dẫn repo; kiểm thử đặt `win32`. */
  readonly platform?: NodeJS.Platform;
  readonly commitOptions?: CommitOptions;
  readonly configOptions?: UpdateConfigOptions;
  /** Phiên bản của gói miền theo tên; `undefined` khi bản cài đặt không có gói đó. */
  readonly domainPackVersion?: (name: string) => string | undefined;
  /** Bộ phát sự kiện của CMP-10 (`cr.approved`); không có thì không phát. */
  readonly events?: CrEvents;
}

export function domainPackVersionOf(ctx: ProjectContext, name: string): string | undefined {
  if (ctx.domainPackVersion) return ctx.domainPackVersion(name);
  return name === DEFAULT_DOMAIN_PACK ? DEFAULT_DOMAIN_PACK_VERSION : undefined;
}

/** Một dự án đã mở: đăng ký, repo, cấu hình và người dùng tại đầu nhánh. */
export interface OpenedProject {
  readonly ref: ProjectRef;
  readonly repo: Repo;
  readonly project: Stored<Project>;
  readonly users: Stored<UsersFile>;
}

/**
 * Mở dự án theo mã. Mã không có trong sổ đăng ký: SYS-03. Repo không mở được: ERR-PRJ-02. Tệp
 * `.sdlc/project` hỏng: SYS-01; lược đồ mới hơn bản cài đặt: SYS-08.
 */
export async function openProject(
  ctx: Pick<ProjectContext, 'paths'>,
  code: string,
): Promise<Result<OpenedProject>> {
  const config = await readInstallConfig(ctx.paths);
  if (!config.ok) return config;
  const ref = config.value.projects.find((p) => p.code === code);
  if (ref === undefined) return err('SYS-03', { project: code });
  const repo = await openRepoCached(ref.repoPath);
  if (!repo.ok) return repo;
  const project = await readProject(repo.value);
  if (!project.ok) return project;
  const users = await readUsers(repo.value);
  if (!users.ok) return users;
  return ok({ ref, repo: repo.value, project: project.value, users: users.value });
}

/** `Actor` của người dùng trong dự án. Người dùng không có trong `users.yaml` thì không có quyền. */
export function loadActor(
  opened: Pick<OpenedProject, 'users'>,
  user: { readonly id: string; readonly displayName: string; readonly email?: string },
): Actor {
  const known = opened.users.value.users.find((u) => u.id === user.id);
  return actorOf(known ?? { ...user, uiLanguage: 'vi' }, opened.users.value.roles);
}

/**
 * `Actor` cho thao tác cấp bản cài đặt: tạo dự án, cấu hình kết nối Claude (SRS-00 mục 4.9;
 * DEF-P4-011). Quyền là hợp các quyền người dùng giữ ở các dự án đã đăng ký đọc được; bản cài đặt
 * chưa có dự án nào (thiết lập lần đầu) thì người dùng cục bộ giữ cả bốn quyền.
 */
export async function installActorOf(
  ctx: Pick<ProjectContext, 'paths'>,
  user: { readonly id: string; readonly displayName: string; readonly email?: string },
): Promise<Result<Actor>> {
  const config = await readInstallConfig(ctx.paths);
  if (!config.ok) return config;
  const held = new Set<Permission>();
  let readable = 0;
  for (const ref of config.value.projects) {
    const repo = await openRepoCached(ref.repoPath);
    if (!repo.ok) continue;
    const users = await readUsers(repo.value);
    if (!users.ok) continue;
    readable += 1;
    for (const r of users.value.value.roles) {
      if (r.userId === user.id) for (const p of r.permissions) held.add(p);
    }
  }
  return ok({
    userId: user.id,
    displayName: user.displayName,
    email: userEmail(user),
    roles: readable === 0 ? [...PERMISSIONS] : PERMISSIONS.filter((p) => held.has(p)),
    signRoles: [],
  });
}
