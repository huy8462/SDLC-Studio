/**
 * Bảng mức rủi ro sang cổng bắt buộc và vai trò ký khác mặc định (FR-PRJ-10, Open item 22; TSK-158),
 * dùng để xem trước trên SCR-03, SCR-05. Cùng nội dung với `RISK_LEVEL_GATES` của lõi và `riskLevels`
 * của gói miền mặc định (test của gói miền giữ ba nơi khớp nhau); máy chủ là nơi áp bảng khi lưu.
 */
export type RiskLevel = 'low' | 'medium' | 'high';

export const RISK_LEVEL_GATES: readonly {
  readonly id: RiskLevel;
  readonly gates: readonly number[];
  readonly signRoles?: readonly { readonly gate: number; readonly roles: readonly string[] }[];
}[] = [
  { id: 'low', gates: [2, 5, 6] },
  { id: 'medium', gates: [1, 2, 3, 4, 5, 6, 7, 8], signRoles: [{ gate: 7, roles: ['Vận hành'] }] },
  { id: 'high', gates: [1, 2, 3, 4, 5, 6, 7, 8] },
];

/** Vai trò ký mặc định của 8 cổng (cột "Mặc định" của SCR-05, như `DEFAULT_SIGN_ROLES` của lõi). */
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

/** Cổng bắt buộc của một mức. */
export function requiredGates(level: RiskLevel): readonly number[] {
  return RISK_LEVEL_GATES.find((r) => r.id === level)?.gates ?? [1, 2, 3, 4, 5, 6, 7, 8];
}

/** Vai trò ký mặc định của cổng `gate` ở mức `level`. */
export function riskSignRoles(level: RiskLevel, gate: number): readonly string[] {
  return (
    RISK_LEVEL_GATES.find((r) => r.id === level)?.signRoles?.find((x) => x.gate === gate)?.roles ??
    DEFAULT_SIGN_ROLES[gate - 1] ??
    []
  );
}
