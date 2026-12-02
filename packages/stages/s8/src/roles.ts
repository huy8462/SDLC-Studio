/**
 * Hai nhóm ký của cổng 8 (mục 2.2, 5.8 của DDD-08; FR-S8-17; TSK-169):
 *
 * - Vận hành: ký tài liệu vận hành và release notes (`docs/OPS`); khai báo cảnh báo, ghi kết quả chạy thử.
 * - Nhóm nghiệp vụ (Chủ sản phẩm, hoặc vai trò ký còn lại của cổng 8): ký hướng dẫn sử dụng (`docs/UG`).
 *
 * Vai trò ký mặc định của cổng 8 là "Vận hành", "Đơn vị nghiệp vụ" (cột Mặc định của SCR-05); vai
 * trò không tên "Vận hành" là nhóm nghiệp vụ. Cổng 8 chỉ có một vai trò thì vai trò đó ký cả hai nhóm.
 * Lõi yêu cầu đủ mọi vai trò ký trên cùng lần nộp (BR-COR-26). Hàm thuần.
 */
import { authorize, type Actor, type Project } from '@sdlc-studio/core/project';
import type { Result } from '@sdlc-studio/core/kernel';

const OPERATIONS = /vận hành|operation/i;

export type S8SignGroup = 'ops' | 'business';

/** Loại tài liệu của giai đoạn 8 và nhóm ký của nó (`documentTypes[].signRole`). */
export const S8_DOCUMENT_TYPES: readonly {
  readonly type: string;
  readonly dir: string;
  readonly signRole: S8SignGroup;
}[] = [
  { type: 'OPS', dir: 'docs/OPS', signRole: 'ops' },
  { type: 'UG', dir: 'docs/UG', signRole: 'business' },
];

const gate8 = (project: Pick<Project, 'gates'>): string[] => [
  ...(project.gates.find((g) => g.gate === 8)?.signRoles ?? []),
];

/** Vai trò ký Vận hành của cổng 8 (hoặc mọi vai trò ký của cổng 8 khi không có). */
export function opsSignRoles8(project: Pick<Project, 'gates'>): string[] {
  const roles = gate8(project);
  const named = roles.filter((r) => OPERATIONS.test(r));
  return named.length > 0 ? named : roles;
}

/** Vai trò ký nhóm nghiệp vụ của cổng 8 (hoặc mọi vai trò ký của cổng 8 khi chỉ có Vận hành). */
export function businessSignRoles8(project: Pick<Project, 'gates'>): string[] {
  const roles = gate8(project);
  const rest = roles.filter((r) => !OPERATIONS.test(r));
  return rest.length > 0 ? rest : roles;
}

/** Nhóm ký mà vai trò `signRole` thuộc ở cổng 8; vai trò ký cả hai nhóm thì cả hai. */
export function signGroupsOf(project: Pick<Project, 'gates'>, signRole: string): S8SignGroup[] {
  const out: S8SignGroup[] = [];
  if (opsSignRoles8(project).includes(signRole)) out.push('ops');
  if (businessSignRoles8(project).includes(signRole)) out.push('business');
  return out;
}

/** Tài liệu (theo đường dẫn tệp hoặc mã tài liệu) thuộc nhóm ký nào; ngoài giai đoạn 8 thì `undefined`. */
export function signGroupOfDoc(pathOrId: string): S8SignGroup | undefined {
  const p = pathOrId.replace(/\\/g, '/');
  for (const t of S8_DOCUMENT_TYPES)
    if (p.startsWith(`${t.dir}/`) || p.startsWith(`${t.type}-`)) return t.signRole;
  return undefined;
}

/** Người gọi là người ký giữ vai trò Vận hành của cổng 8. Không: ERR-PRJ-05. */
export const authorizeOps8 = (actor: Actor, project: Pick<Project, 'gates'>): Result<void> =>
  authorize(actor, 'gate.approve', { signRoles: opsSignRoles8(project) });

/**
 * Điểm gắn cờ của tài liệu `docId` có chặn vai trò `signRole` ký cổng 8 không: chỉ cờ của tài liệu
 * thuộc nhóm ký của vai trò (hoặc tài liệu ngoài hai nhóm) chặn (ERR-GAT-04); cờ của nhóm kia do vai
 * trò của nhóm đó xử lý. Vai trò không thuộc nhóm nào thì mọi cờ chặn. Cùng quy tắc lọc của SCR-11
 * (CR-016). Hàm thuần.
 */
export function flagBlocks8(
  project: Pick<Project, 'gates'>,
): (flag: { readonly docId: string }, signRole: string) => boolean {
  return (flag, signRole) => {
    const groups = signGroupsOf(project, signRole);
    const group = signGroupOfDoc(flag.docId);
    return groups.length === 0 || group === undefined || groups.includes(group);
  };
}
