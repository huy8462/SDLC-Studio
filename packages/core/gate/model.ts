/**
 * Hồ sơ cổng (CMP-04; thực thể `Submission`, `SubmittedDoc`, `CheckResult`, `Review`, `Flag`,
 * `Signoff`, `ReturnRecord`, `GateState`, `StageWorkspace` ở mục 3.2 của DDD-00; TSK-041).
 *
 * Hồ sơ nằm trong `.sdlc/gates/G<n>/` và `.sdlc/signoffs/G<n>/` (mục 2.2 của DDD tổng quan). Lần
 * nộp, review, bản ghi trả lại, hồ sơ ký không sửa sau khi ghi; cách xử lý điểm gắn cờ ở tệp riêng
 * `<seq>.resolutions.yaml` và chỉ được ghi thêm dòng.
 */
import type { Document } from '../docstore/index.js';
import { slugify } from '../docstore/index.js';
import type { Violation } from '../trace/index.js';

export const CHECK_KINDS = ['block', 'flag', 'stat'] as const;
export type CheckKind = (typeof CHECK_KINDS)[number];
export const CHECK_OUTCOMES = ['pass', 'fail', 'stat'] as const;
export type CheckOutcome = (typeof CHECK_OUTCOMES)[number];
export const FLAG_RESOLUTIONS = ['fixed', 'accepted', 'not_applicable'] as const;
export type FlagResolution = (typeof FLAG_RESOLUTIONS)[number];
export const GATE_STATUSES = [
  'not_open',
  'drafting',
  'check_failed',
  'awaiting_sign',
  'signed',
  'reopened',
] as const;
export type GateStatus = (typeof GATE_STATUSES)[number];
export const GATE_PARTS = ['whole', 'design', 'execution'] as const;
export type GatePart = (typeof GATE_PARTS)[number];

/** Tài liệu trong lần nộp (`SubmittedDoc`). */
export interface SubmittedDoc {
  readonly docId: string;
  readonly version: string;
  readonly previousVersion?: string;
}

/** Kết quả CHK (`CheckResult`). */
export interface CheckResult {
  readonly check: string;
  readonly kind: CheckKind;
  readonly outcome: CheckOutcome;
  readonly value?: string;
  readonly violations: readonly Violation[];
}

/** Lần nộp (`Submission`). */
export interface Submission {
  readonly gate: number;
  readonly seq: number;
  readonly commit: string;
  readonly submittedBy: string;
  readonly submittedAt: string;
  readonly documents: readonly SubmittedDoc[];
  readonly result: 'pass' | 'fail';
  readonly checks: readonly CheckResult[];
  readonly crCodes?: readonly string[];
  /** Bản ghi trả lại của lần nộp (giá trị tính khi đọc qua API, không ghi vào tệp lần nộp). */
  readonly returned?: ReturnRecord;
}

/** Điểm gắn cờ (`Flag`). `resolution`, `resolvedBy` lấy từ tệp cách xử lý khi đọc. */
export interface Flag {
  readonly id: number;
  readonly check: string;
  readonly docId: string;
  readonly sectionId?: string;
  readonly line?: number;
  readonly content: string;
  readonly resolution?: FlagResolution;
  readonly resolvedBy?: string;
}

/** Kết quả review của lần nộp (`Review`). */
export interface Review {
  readonly runId: string;
  readonly flags: readonly Flag[];
}

/** Một dòng của `<seq>.resolutions.yaml`; dòng sau cùng của một điểm gắn cờ là cách xử lý hiện tại. */
export interface ResolutionEntry {
  readonly flagId: number;
  readonly resolution: FlagResolution;
  readonly resolvedBy: string;
  readonly at: string;
}

export interface ResolutionsFile {
  readonly resolutions: readonly ResolutionEntry[];
}

/** Hồ sơ ký (`Signoff`). */
export interface Signoff {
  readonly gate: number;
  readonly submissionSeq: number;
  readonly signer: string;
  readonly signRole: string;
  readonly signedAt: string;
  readonly commit: string;
  readonly documents: readonly SubmittedDoc[];
  readonly checks: readonly CheckResult[];
  readonly flags: readonly Flag[];
  readonly authorIsSigner: boolean;
  readonly note?: string;
}

/** Bản ghi trả lại (`ReturnRecord`). */
export interface ReturnRecord {
  readonly gate: number;
  readonly submissionSeq: number;
  readonly by: string;
  readonly signRole: string;
  readonly at: string;
  readonly reason: string;
}

/** Trạng thái cổng (`GateState`), giá trị tính. */
export interface GateState {
  readonly gate: number;
  readonly status: GateStatus;
  readonly lastSubmission?: number;
  readonly missingSignRoles?: readonly string[];
  readonly reopenedBy?: readonly string[];
  readonly part: GatePart;
}

/** Không gian làm việc của giai đoạn (`StageWorkspace`), giá trị tính. */
export interface StageWorkspace {
  readonly stage: number;
  readonly gate: GateState;
  readonly inputs: readonly Document[];
  readonly documents: readonly Document[];
  readonly agentTypes: readonly string[];
  readonly activeRun?: unknown;
}

/**
 * Thuộc tính tính khi đọc qua API, không lưu trong tệp hồ sơ nên lược đồ lưu trữ không có (`returned` của
 * lần nộp lấy từ bản ghi trả lại).
 */
export const COMPUTED_FIELDS: Readonly<Record<string, readonly string[]>> = {
  Submission: ['returned'],
};

/** Tên thuộc tính của từng thực thể, để test so với lược đồ trong openapi.yaml. */
export const GATE_FIELDS = {
  Submission: [
    'gate',
    'seq',
    'commit',
    'submittedBy',
    'submittedAt',
    'documents',
    'result',
    'checks',
    'crCodes',
    'returned',
  ],
  SubmittedDoc: ['docId', 'version', 'previousVersion'],
  CheckResult: ['check', 'kind', 'outcome', 'value', 'violations'],
  Review: ['runId', 'flags'],
  Flag: ['id', 'check', 'docId', 'sectionId', 'line', 'content', 'resolution', 'resolvedBy'],
  Signoff: [
    'gate',
    'submissionSeq',
    'signer',
    'signRole',
    'signedAt',
    'commit',
    'documents',
    'checks',
    'flags',
    'authorIsSigner',
    'note',
  ],
  ReturnRecord: ['gate', 'submissionSeq', 'by', 'signRole', 'at', 'reason'],
  GateState: ['gate', 'status', 'lastSubmission', 'missingSignRoles', 'reopenedBy', 'part'],
  StageWorkspace: ['stage', 'gate', 'inputs', 'documents', 'agentTypes', 'activeRun'],
} as const satisfies {
  Submission: readonly (keyof Submission)[];
  SubmittedDoc: readonly (keyof SubmittedDoc)[];
  CheckResult: readonly (keyof CheckResult)[];
  Review: readonly (keyof Review)[];
  Flag: readonly (keyof Flag)[];
  Signoff: readonly (keyof Signoff)[];
  ReturnRecord: readonly (keyof ReturnRecord)[];
  GateState: readonly (keyof GateState)[];
  StageWorkspace: readonly (keyof StageWorkspace)[];
};

/** Đường dẫn hồ sơ của cổng `g` (mục 2.2 của DDD tổng quan). */
export const gatePaths = {
  submissions: (g: number) => `.sdlc/gates/G${g}/submissions`,
  submission: (g: number, seq: number) => `.sdlc/gates/G${g}/submissions/${seq}.yaml`,
  review: (g: number, seq: number) => `.sdlc/gates/G${g}/submissions/${seq}.review.yaml`,
  resolutions: (g: number, seq: number) => `.sdlc/gates/G${g}/submissions/${seq}.resolutions.yaml`,
  returns: (g: number) => `.sdlc/gates/G${g}/returns`,
  return: (g: number, seq: number) => `.sdlc/gates/G${g}/returns/${seq}.yaml`,
  signoffs: (g: number) => `.sdlc/signoffs/G${g}`,
  /** Tên tệp dùng dạng không dấu của vai trò ký, ví dụ `1-chu-san-pham.yaml`. */
  signoff: (g: number, seq: number, signRole: string) =>
    `.sdlc/signoffs/G${g}/${seq}-${slugify(signRole)}.yaml`,
};
