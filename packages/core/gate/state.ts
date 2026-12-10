/**
 * Hàm tính trạng thái tài liệu, trạng thái cổng và hiệu lực hồ sơ ký (mục 4.1 đến 4.4 của DDD-00;
 * TSK-043). Mọi hàm ở đây là hàm thuần trên hồ sơ cổng đã đọc và `contentCommit(g)`; không đọc git.
 */
import type { DocumentStatus } from '../docstore/index.js';
import type { GateConfig } from '../project/model.js';
import type { GateStatus, Signoff, Submission } from './model.js';
import type { GateRecords } from './store.js';

/** CR đang Đã duyệt hoặc Đang thực hiện (CMP-10 tính trạng thái; ở đây chỉ cần phần dùng tới). */
export interface ActiveCr {
  readonly code: string;
  /** Thời điểm duyệt (`decision.at`, RFC 3339). */
  readonly approvedAt: string;
  readonly reopenedGates: readonly number[];
  /** Mã tài liệu trong danh sách tác động. */
  readonly impactDocs: readonly string[];
}

/** Dữ liệu vào của các hàm tính cho một cổng `g` (mục 4.1 của DDD-00). */
export interface GateInputs {
  readonly gate: number;
  readonly records: GateRecords;
  /** `contentCommit(g)`: commit gần nhất chạm tệp của `docs(g)`, bỏ qua commit chỉ chạm `.sdlc`. */
  readonly contentCommit: string;
  /** `GateConfig` của cổng; thiếu thì coi là bắt buộc và không có vai trò ký. */
  readonly config?: GateConfig;
  /** CR Đã duyệt hoặc Đang thực hiện của dự án; `openCrs` lọc theo cổng. */
  readonly activeCrs?: readonly ActiveCr[];
}

const required = (i: GateInputs) => i.config?.required ?? true;

/** `sub(g)`: lần nộp có `seq` lớn nhất. */
export const sub = (i: GateInputs): Submission | undefined => i.records.submissions.at(-1);

/** `returned(g, s)`. */
export const returned = (i: GateInputs, seq: number): boolean => i.records.returns.has(seq);

const hasReview = (i: GateInputs, seq: number) => i.records.reviews.has(seq);

/** Vai trò ký còn thiếu trên lần nộp `seq` (hồ sơ ký phải cùng commit với lần nộp). */
export function missingSignRoles(i: GateInputs, seq: number): string[] {
  const s = i.records.submissions.find((x) => x.seq === seq);
  const roles = i.config?.signRoles ?? [];
  if (s === undefined) return [...roles];
  const signed = new Set(
    i.records.signoffs
      .filter((x) => x.submissionSeq === seq && x.commit === s.commit)
      .map((x) => x.signRole),
  );
  return roles.filter((r) => !signed.has(r));
}

/**
 * `fullySigned(g, s)` (BR-COR-26): mỗi vai trò ký của cổng có một hồ sơ trên lần nộp `s` với
 * `commit = s.commit`. Cổng không có vai trò ký nào thì không bao giờ đủ chữ ký.
 */
export function fullySigned(i: GateInputs, seq: number): boolean {
  if ((i.config?.signRoles ?? []).length === 0) return false;
  return i.records.submissions.some((s) => s.seq === seq) && missingSignRoles(i, seq).length === 0;
}

/** `openCrs(g)`: CR đang hiệu lực mở lại cổng `g` mà cổng chưa được ký lại sau lúc duyệt CR. */
export function openCrs(i: GateInputs): ActiveCr[] {
  return (i.activeCrs ?? []).filter(
    (cr) =>
      cr.reopenedGates.includes(i.gate) &&
      !i.records.submissions.some((s) => s.submittedAt > cr.approvedAt && fullySigned(i, s.seq)),
  );
}

export type SignoffValidity = 'valid' | 'invalid' | 'superseded';

/** `signoffValidity(x)` (mục 4.4 của DDD-00; BR-COR-04, FR-GAT-16). */
export function signoffValidity(i: GateInputs, x: Signoff): SignoffValidity {
  if (i.records.submissions.some((s) => s.seq > x.submissionSeq && fullySigned(i, s.seq))) {
    return 'superseded';
  }
  if (x.commit === i.contentCommit) return 'valid';
  // Thay đổi theo CR Đã duyệt không làm hồ sơ ký hết hiệu lực (FR-GAT-16, câu cuối): cổng đang mở lại
  // bởi CR thì hồ sơ giữ hiệu lực tới khi lần ký lại thay thế nó (ghi chú CR-016 trên mục 4.4 DDD-00).
  return openCrs(i).length > 0 ? 'valid' : 'invalid';
}

/** Lần nộp còn giá trị: cùng commit nội dung, đạt, chưa bị trả lại. */
function current(i: GateInputs): Submission | undefined {
  const s = sub(i);
  return s !== undefined &&
    s.commit === i.contentCommit &&
    s.result === 'pass' &&
    !returned(i, s.seq)
    ? s
    : undefined;
}

const contains = (s: Submission, docId: string) => s.documents.some((d) => d.docId === docId);

/**
 * `documentStatus(doc)` (mục 4.2 của DDD-00), xét theo thứ tự và lấy kết quả đầu tiên đúng.
 * `retired`: tài liệu thuộc `Project.retiredDocs`.
 */
export function documentStatus(i: GateInputs, docId: string, retired = false): DocumentStatus {
  if (retired) return 'retired';
  const s = sub(i);
  const affecting = openCrs(i).filter(
    (cr) =>
      cr.impactDocs.includes(docId) &&
      !i.records.submissions.some(
        (x) => x.submittedAt > cr.approvedAt && contains(x, docId) && fullySigned(i, x.seq),
      ),
  );
  if (affecting.length > 0) {
    const c = current(i);
    // Lần nộp đã đủ chữ ký từ trước khi duyệt CR không làm tài liệu về Chờ ký (ghi chú CR-013).
    return c !== undefined && contains(c, docId) && hasReview(i, c.seq) && !fullySigned(i, c.seq)
      ? 'awaiting_sign'
      : 'needs_update';
  }
  if (s === undefined || !contains(s, docId)) return 'draft';
  if (s.commit !== i.contentCommit) return 'draft';
  if (s.result === 'fail' || returned(i, s.seq)) return 'draft';
  if (fullySigned(i, s.seq)) return 'signed';
  if (hasReview(i, s.seq)) return 'awaiting_sign';
  return 'draft';
}

/**
 * `gateStatus(g)` (mục 4.3 của DDD-00). `open` là `stageOpen(g)` (mục 4.7). Cổng không bắt buộc
 * không bao giờ ở Chưa mở vì không chặn ai; nó vẫn đi qua các bước còn lại như cổng thường.
 */
export function gateStatus(i: GateInputs, open: boolean): GateStatus {
  if (!open) return 'not_open';
  const c = current(i);
  const reopening = openCrs(i);
  if (c !== undefined) {
    if (fullySigned(i, c.seq) && reopening.length === 0) return 'signed';
    // Lần nộp đã đủ chữ ký mà cổng bị mở lại thì cổng ở Mở lại, không về Chờ ký (sơ đồ ở mục 4.3;
    // bước 2 viết theo câu chữ sẽ cho Chờ ký, ghi chú CR-013).
    if (hasReview(i, c.seq) && !fullySigned(i, c.seq)) return 'awaiting_sign';
  }
  if (reopening.length > 0) return 'reopened';
  const s = sub(i);
  if (s !== undefined && s.commit === i.contentCommit && s.result === 'fail') return 'check_failed';
  return 'drafting';
}

/**
 * `signedOrOptional(x)` của mục 4.7 (BR-COR-25). Cổng Mở lại vẫn tính là đã ký cho việc mở giai
 * đoạn sau: cổng sau giữ trạng thái và chỉ bị chặn nộp bằng ERR-GAT-06 (ghi chú cuối mục 4.7).
 */
export function signedOrOptional(i: GateInputs, status: GateStatus): boolean {
  return status === 'signed' || status === 'reopened' || !required(i);
}

/**
 * Hàm trạng thái tài liệu cho kho tài liệu (`LoadOptions.statusOf`): cổng của tài liệu là giai
 * đoạn của nó; tài liệu trong `retiredDocs` là Hết hiệu lực.
 */
export function documentStatusResolver(
  inputs: readonly GateInputs[],
  retiredDocs: readonly string[] = [],
): (meta: { readonly id: string; readonly stage: number }) => DocumentStatus {
  const byGate = new Map(inputs.map((i) => [i.gate, i]));
  return (meta) => {
    if (retiredDocs.includes(meta.id)) return 'retired';
    const i = byGate.get(meta.stage);
    return i === undefined ? 'draft' : documentStatus(i, meta.id);
  };
}
