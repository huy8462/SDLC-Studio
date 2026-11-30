/** Hồ sơ cổng mẫu cho kiểm thử của hàm tính trạng thái. Chỉ dùng trong kiểm thử. */
import type { Signoff, Submission } from './model.js';
import type { GateInputs } from './state.js';
import { EMPTY_RECORDS, type GateRecords } from './store.js';

/** Phần tử thứ `i`; thiếu thì ném lỗi, để kiểm thử khỏi dùng dấu `!`. */
export function nth<T>(xs: readonly T[], i: number): T {
  const x = xs[i];
  if (x === undefined) throw new RangeError(`Không có phần tử ${i}`);
  return x;
}

export const C1 = 'a'.repeat(40);
export const C2 = 'b'.repeat(40);
export const ROLES = ['Chủ sản phẩm', 'Kiến trúc sư'];

export function submission(seq: number, commit: string, extra: Partial<Submission> = {}) {
  return {
    gate: 2,
    seq,
    commit,
    submittedBy: 'huy',
    submittedAt: `2026-11-30T0${seq}:00:00Z`,
    documents: [{ docId: 'SRS-01', version: '0.2' }],
    result: 'pass',
    checks: [],
    ...extra,
  } satisfies Submission;
}

export function signoff(seq: number, commit: string, signRole: string): Signoff {
  return {
    gate: 2,
    submissionSeq: seq,
    signer: 'huy',
    signRole,
    signedAt: `2026-11-30T0${seq}:30:00Z`,
    commit,
    documents: [],
    checks: [],
    flags: [],
    authorIsSigner: true,
  };
}

export function inputs(
  records: Partial<GateRecords>,
  contentCommit: string,
  extra: Partial<GateInputs> = {},
): GateInputs {
  return {
    gate: 2,
    records: { ...EMPTY_RECORDS(2), ...records },
    contentCommit,
    config: { gate: 2, required: true, signRoles: ROLES },
    ...extra,
  };
}
