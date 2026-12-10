/**
 * Vai trò ký của cổng 7 dùng cho quyền riêng của giai đoạn 7 (mục 5.8 của DDD-07; TSK-163):
 *
 * - An toàn thông tin: ghi văn bản cho phép, yêu cầu quét, nhập báo cáo pentest, chấp nhận rủi ro.
 * - Vận hành: ghi biên bản diễn tập, đánh dấu checklist, ghi kết quả triển khai.
 *
 * Cổng 7 không có vai trò mang tên tương ứng thì mọi vai trò ký của cổng 7 được nhận (dự án mức rủi ro
 * Trung bình chỉ có một vai trò "Vận hành", gộp cả An toàn thông tin; CR-016 mục 24). Hàm thuần.
 */
import { authorize, type Actor, type Project } from '@sdlc-studio/core/project';
import type { Result } from '@sdlc-studio/core/kernel';

const SECURITY = /an toàn thông tin|bảo mật|security/i;
const OPERATIONS = /vận hành|operation/i;

function gate7Roles(project: Pick<Project, 'gates'>, pattern: RegExp): string[] {
  const roles = project.gates.find((g) => g.gate === 7)?.signRoles ?? [];
  const named = roles.filter((r) => pattern.test(r));
  return named.length > 0 ? named : [...roles];
}

/** Vai trò ký An toàn thông tin của cổng 7 (hoặc mọi vai trò ký của cổng 7 khi không có). */
export const securitySignRoles = (project: Pick<Project, 'gates'>): string[] =>
  gate7Roles(project, SECURITY);

/** Vai trò ký Vận hành của cổng 7 (hoặc mọi vai trò ký của cổng 7 khi không có). */
export const opsSignRoles = (project: Pick<Project, 'gates'>): string[] =>
  gate7Roles(project, OPERATIONS);

/** Người gọi là người ký giữ vai trò An toàn thông tin của cổng 7. Không: ERR-PRJ-05. */
export const authorizeSecurity = (actor: Actor, project: Pick<Project, 'gates'>): Result<void> =>
  authorize(actor, 'gate.approve', { signRoles: securitySignRoles(project) });

/** Người gọi là người ký giữ vai trò Vận hành của cổng 7. Không: ERR-PRJ-05. */
export const authorizeOps = (actor: Actor, project: Pick<Project, 'gates'>): Result<void> =>
  authorize(actor, 'gate.approve', { signRoles: opsSignRoles(project) });
