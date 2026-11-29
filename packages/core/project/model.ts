/**
 * Mô hình dữ liệu của dự án và phân quyền (CMP-05; mục 3.2 và 5.5 của DDD-00).
 *
 * Thực thể lưu trong repo: `Project` (kèm `GateConfig`, `AgentModelConfig`, `ProjectParams`,
 * `Viewport`) ở `.sdlc/project/project.yaml`; `User` và `RoleAssignment` ở
 * `.sdlc/project/users.yaml`. `ProjectSummary` là giá trị tính. Thứ tự thuộc tính của các kiểu là
 * thứ tự khóa khi ghi tệp.
 */

/** Phiên bản lược đồ của `.sdlc` ở bản cài đặt này (mục 4.8 của DDD tổng quan). */
export const PROJECT_SCHEMA_VERSION = 1;

export const PROJECT_DIR = '.sdlc/project';
export const PROJECT_FILE = `${PROJECT_DIR}/project.yaml`;
export const USERS_FILE = `${PROJECT_DIR}/users.yaml`;

/** Số cổng của quy trình: 8 giai đoạn, mỗi giai đoạn một cổng. */
export const GATE_COUNT = 8;

export const RISK_LEVELS = ['low', 'medium', 'high'] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const LANGUAGES = ['vi', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

/** Quyền hệ thống (bảng quyền ở mục 5.5 của DDD-00). */
export const PERMISSIONS = ['admin', 'author', 'signer', 'viewer'] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** Mẫu mã dự án (`Project.code`). */
export const PROJECT_CODE_PATTERN = /^[A-Z0-9-]{3,20}$/;
/** Mẫu định danh người dùng (`User.id`). */
export const USER_ID_PATTERN = /^[a-z0-9-]{3,40}$/;

/** Cấu hình cổng (`GateConfig`). */
export interface GateConfig {
  readonly gate: number;
  /** Trước Pha 4 luôn là `true` (FR-PRJ-10). */
  readonly required: boolean;
  readonly signRoles: readonly string[];
}

/** Mô hình của tác tử (`AgentModelConfig`); Pha 0 lưu danh sách rỗng (mục 7 của PLAN-P0). */
export interface AgentModelConfig {
  readonly stage: number;
  readonly agentType: string;
  readonly model: string;
}

/** Kích thước màn hình (`Viewport`). */
export interface Viewport {
  readonly name: string;
  readonly width: number;
  readonly height: number;
}

/** Tham số dự án (`ProjectParams`), mục 11.2 của SRS tổng quan. */
export interface ProjectParams {
  readonly maxDataAgeDays: number;
  readonly viewports: readonly Viewport[];
}

/** Dự án (`Project`). Đường dẫn repo không nằm trong tệp này. */
export interface Project {
  readonly schemaVersion: number;
  readonly code: string;
  readonly name: string;
  readonly description?: string;
  readonly riskLevel: RiskLevel;
  readonly domainPack: string;
  readonly domainPackVersion: string;
  readonly sourceLanguage: Language;
  readonly mainBranch: string;
  readonly currentPhase: number;
  readonly createdAt: string;
  readonly gates: readonly GateConfig[];
  readonly agentModels?: readonly AgentModelConfig[];
  readonly params: ProjectParams;
  readonly retiredDocs?: readonly string[];
}

/**
 * Người dùng (`User`). `email` là đề xuất của yêu cầu thay đổi số 10 (chưa có ở DDD-00 bản 0.5):
 * dùng làm địa chỉ tác giả của commit; thiếu thì dùng `<id>@localhost`.
 */
export interface User {
  readonly id: string;
  readonly displayName: string;
  readonly email?: string;
  readonly uiLanguage: Language;
}

/** Phân vai (`RoleAssignment`). */
export interface RoleAssignment {
  readonly userId: string;
  readonly permissions: readonly Permission[];
  readonly signRoles?: readonly string[];
}

/** Nội dung của `users.yaml`: danh sách người dùng và phân vai. */
export interface UsersFile {
  readonly users: readonly User[];
  readonly roles: readonly RoleAssignment[];
}

/** Dòng danh sách dự án (`ProjectSummary`), giá trị tính. */
export interface ProjectSummary {
  readonly code: string;
  readonly name: string;
  readonly activeStage: number;
  readonly gateStatus: string;
}

/**
 * Người thực hiện của một lời gọi (mục 4.3 của DDD tổng quan): người dùng cùng quyền hệ thống
 * (`roles`) và vai trò ký của họ trong dự án đang thao tác.
 */
export interface Actor {
  readonly userId: string;
  readonly displayName: string;
  readonly email: string;
  readonly roles: readonly Permission[];
  readonly signRoles: readonly string[];
}

/**
 * Vai trò ký mặc định của 8 cổng: cột "Mặc định" của bảng trường SCR-05 ở mục 7.2 của SRS-00
 * (theo mục 10 của SRS chi tiết từng giai đoạn).
 */
export const DEFAULT_SIGN_ROLES: readonly (readonly string[])[] = [
  ['Chủ sản phẩm'],
  ['Đơn vị nghiệp vụ', 'Trưởng nhóm BA'],
  ['Kiến trúc sư trưởng'],
  ['Đơn vị nghiệp vụ', 'Trưởng thiết kế'],
  ['Trưởng nhóm kỹ thuật'],
  ['Trưởng nhóm kiểm thử', 'Đơn vị nghiệp vụ'],
  ['Vận hành', 'An toàn thông tin'],
  ['Vận hành', 'Đơn vị nghiệp vụ'],
];

/** Cấu hình cổng mặc định: đủ 8 cổng, cổng nào cũng bắt buộc (trước Pha 4, FR-PRJ-10). */
export function defaultGates(): GateConfig[] {
  return DEFAULT_SIGN_ROLES.map((roles, i) => ({
    gate: i + 1,
    required: true,
    signRoles: [...roles],
  }));
}

/** Tham số mặc định ở mục 11.2 của SRS tổng quan. */
export function defaultParams(): ProjectParams {
  return {
    maxDataAgeDays: 90,
    viewports: [
      { name: 'may-tinh', width: 1440, height: 900 },
      { name: 'dien-thoai', width: 390, height: 844 },
    ],
  };
}

/** Mọi vai trò ký của dự án: hợp các vai trò ký của 8 cổng, theo thứ tự xuất hiện. */
export function projectSignRoles(project: Pick<Project, 'gates'>): string[] {
  const seen = new Set<string>();
  for (const g of project.gates) for (const r of g.signRoles) seen.add(r);
  return [...seen];
}

/** Địa chỉ thư của người dùng dùng làm tác giả commit. */
export function userEmail(user: Pick<User, 'id' | 'email'>): string {
  return user.email ?? `${user.id}@localhost`;
}

/** Dựng `Actor` của một người dùng từ `users.yaml`. Người dùng không có phân vai thì không có quyền. */
export function actorOf(user: User, roles: readonly RoleAssignment[]): Actor {
  const assignment = roles.find((r) => r.userId === user.id);
  return {
    userId: user.id,
    displayName: user.displayName,
    email: userEmail(user),
    roles: [...(assignment?.permissions ?? [])],
    signRoles: [...(assignment?.signRoles ?? [])],
  };
}
