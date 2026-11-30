/**
 * Chạy CHK của một cổng (`runGate` ở mục 6.3 của DDD tổng quan; TSK-042).
 *
 * Lấy mọi CHK của cổng từ sổ đăng ký, chạy theo thứ tự mã. CHK ném ngoại lệ thành một vi phạm "CHK
 * không chạy được" loại Chặn, để một CHK lỗi không che các CHK khác. CHK có `needs` mà thiếu kết
 * quả thu thập cho commit nội dung hiện tại thì không đạt với vi phạm "chưa có kết quả đo cho
 * commit này". Vi phạm sắp theo check, docId, line, code để hai lần chạy giống từng byte (NFR-11).
 */
import type { Violation } from '../trace/index.js';
import { checksFor, type CheckContext, type CheckRegistry } from './checks/registry.js';
import type { CheckResult } from './model.js';
import type { GateSnapshot } from './snapshot.js';

const cmp = (a: string | number, b: string | number): number => (a < b ? -1 : a > b ? 1 : 0);

export function sortViolations(vs: readonly Violation[]): Violation[] {
  return [...vs].sort(
    (a, b) =>
      cmp(a.check ?? '', b.check ?? '') ||
      cmp(a.docId ?? '', b.docId ?? '') ||
      (a.line ?? 0) - (b.line ?? 0) ||
      cmp(a.code ?? '', b.code ?? '') ||
      cmp(a.message, b.message),
  );
}

/** Thông điệp khi thiếu kết quả thu thập. */
export const NOT_COLLECTED = 'Chưa có kết quả đo cho commit này';

export function runGate(
  snap: GateSnapshot,
  ctx: CheckContext,
  registry: CheckRegistry,
): CheckResult[] {
  const out: CheckResult[] = [];
  for (const def of checksFor(registry, ctx.gate)) {
    const kind = def.kind(ctx.gate);
    const missing = (def.needs ?? []).filter(
      (k) => snap.collected.get(k)?.commit !== snap.contentCommit,
    );
    let violations: Violation[];
    let value: string | undefined;
    let failedToRun = false;
    if (missing.length > 0) {
      violations = missing.map((k) => ({
        kind: 'rule',
        check: def.code,
        message: `${NOT_COLLECTED} (${k})`,
      }));
    } else {
      try {
        const r = def.run(snap, ctx);
        violations = r.violations.map((v) => ({ ...v, check: v.check ?? def.code }));
        value = r.value;
      } catch (e) {
        failedToRun = true;
        violations = [
          {
            kind: 'rule',
            check: def.code,
            message: `CHK không chạy được: ${e instanceof Error ? e.message : String(e)}`,
          },
        ];
      }
    }
    const effective = failedToRun ? 'block' : kind;
    const outcome =
      effective === 'stat' && !failedToRun && missing.length === 0
        ? 'stat'
        : violations.length === 0
          ? 'pass'
          : 'fail';
    out.push({
      check: def.code,
      kind: effective,
      outcome,
      ...(value === undefined ? {} : { value }),
      violations: sortViolations(violations),
    });
  }
  return out;
}

/** Lần nộp không đạt khi có CHK loại Chặn không đạt. */
export function gateResult(results: readonly CheckResult[]): 'pass' | 'fail' {
  return results.some((r) => r.kind === 'block' && r.outcome === 'fail') ? 'fail' : 'pass';
}
