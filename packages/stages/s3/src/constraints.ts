/**
 * Ràng buộc kỹ thuật (mục 5.1 của DDD-03, FR-S3-01, BR-S3-06; TSK-091): chuẩn hóa và kiểm mâu thuẫn
 * trước khi lưu. Hàm thuần.
 */
import { err, ok, type Result } from '@sdlc-studio/core/kernel';

import { validateConstraints, type TechConstraint } from './model.js';
import { normName, S3_FILES } from './store.js';

/**
 * Chuẩn hóa danh sách ràng buộc (bỏ khoảng trắng thừa ở tên, phiên bản, ghi chú; bỏ trường rỗng) rồi
 * kiểm: sai lược đồ là SYS-02; một tên vừa có dòng `must_use` vừa có dòng `must_not_use` là ERR-S3-02
 * kèm tên. Phiên bản không tham gia so sánh.
 */
export function checkConstraints(input: unknown): Result<TechConstraint[]> {
  const raw = Array.isArray(input)
    ? input.map((c: unknown) => {
        if (typeof c !== 'object' || c === null) return c;
        const o: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(c)) {
          const t = typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : v;
          if (t !== '' && t !== undefined && t !== null) o[k] = t;
        }
        return o;
      })
    : input;
  const checked = validateConstraints({ items: raw }, { file: S3_FILES.constraints });
  if (!checked.ok)
    return err('SYS-02', {
      field: 'constraints',
      reason: String(checked.error.params['reason'] ?? ''),
    });
  const items = checked.value.items;
  const must = new Set(items.filter((c) => c.kind === 'must_use').map((c) => normName(c.name)));
  const conflict = items.find((c) => c.kind === 'must_not_use' && must.has(normName(c.name)));
  if (conflict) return err('ERR-S3-02', { name: conflict.name });
  return ok(items);
}

/** Tên công nghệ trùng (sau chuẩn hóa) với một dòng `must_not_use` (CHK-S3-07, cảnh báo của SCR-40). */
export function forbiddenNames(
  constraints: readonly TechConstraint[],
  names: readonly string[],
): string[] {
  const banned = new Set(
    constraints.filter((c) => c.kind === 'must_not_use').map((c) => normName(c.name)),
  );
  return names.filter((n) => banned.has(normName(n)));
}
