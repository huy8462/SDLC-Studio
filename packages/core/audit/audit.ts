/**
 * Lưu vết thao tác (CMP-14; mục 5.14 của DDD-00; mục 9 của DDD tổng quan; NFR-15).
 *
 * `audit(actor, action, target, result, extra)` được gọi ở cuối mỗi hàm nghiệp vụ có tác dụng ghi,
 * kể cả khi bị từ chối quyền, và trả dòng JSONL để hàm `commit` của CMP-02 ghi thêm vào
 * `.sdlc/audit/<năm>-<tháng>.jsonl` trong chính commit của thao tác (`withAudit`). Dòng của thao
 * tác bị từ chối được gom (`AuditBuffer`) và ghi cùng commit kế tiếp của dự án, hoặc sau 60 giây
 * bằng một commit `audit.flush`. Thao tác không thuộc dự án nào (đổi kết nối Claude) ghi vào
 * `<thư mục dữ liệu>/logs/audit.jsonl` (`appendInstallAudit`). Bản ghi không sửa, không xóa.
 */
import { appendFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

import {
  commit,
  type CommitAppend,
  type CommitAuthor,
  type CommitInput,
  type CommitOptions,
  type CommitOutput,
  type Repo,
} from '../git/index.js';
import { err, ok, systemClock, toTimestamp, type Clock, type Result } from '../kernel/index.js';
import { redact } from './redact.js';

/** Thao tác phải lưu vết: danh sách của NFR-15. */
export const AUDIT_ACTIONS = [
  'sign',
  'return',
  'cr_approve',
  'cr_reject',
  'project_config',
  'roles',
  'connection',
  'task_review',
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

/** Kết quả của thao tác: thực hiện xong, hoặc bị từ chối quyền (ERR-PRJ-05). */
export const AUDIT_RESULTS = ['ok', 'denied'] as const;
export type AuditResult = (typeof AUDIT_RESULTS)[number];

export const AUDIT_DIR = '.sdlc/audit';
export const AUDIT_FLUSH_MS = 60_000;
export const AUDIT_FLUSH_ACTION = 'audit.flush';

/** Bản ghi lưu vết (`AuditRecord`). Thứ tự thuộc tính là thứ tự khóa trong dòng JSONL. */
export interface AuditRecord {
  readonly at: string;
  readonly userId: string;
  readonly action: AuditAction;
  readonly target: string;
  readonly result: AuditResult;
  /** Commit đầu nhánh trước thao tác. */
  readonly baseCommit?: string;
  /** Giá trị cũ; bí mật thay bằng 4 ký tự cuối (`secretTail`). */
  readonly oldValue?: string;
  readonly newValue?: string;
}

/** Phần của `Actor` (mục 4.3 của DDD tổng quan) mà lưu vết cần. */
export interface AuditActor {
  readonly userId: string;
}

export interface AuditExtra {
  readonly baseCommit?: string;
  readonly oldValue?: string;
  readonly newValue?: string;
  readonly clock?: Clock;
}

/** Một dòng lưu vết sẵn sàng ghi: bản ghi, tệp tháng trong repo, dòng JSONL đã che bí mật. */
export interface AuditEntry {
  readonly record: AuditRecord;
  /** `.sdlc/audit/<năm>-<tháng>.jsonl` theo giờ UTC của `record.at`. */
  readonly path: string;
  readonly line: string;
}

/** Tệp lưu vết của tháng chứa thời điểm `at` (giờ UTC). */
export function auditFilePath(at: string): string {
  const m = /^(\d{4})-(\d{2})-/.exec(at);
  if (!m) throw new RangeError(`Thời điểm không hợp lệ: ${at}`);
  return `${AUDIT_DIR}/${m[1]}-${m[2]}.jsonl`;
}

/** Dòng JSONL của một bản ghi: khóa theo thứ tự cố định, đã che bí mật, kết thúc bằng `\n`. */
export function auditLine(record: AuditRecord): string {
  const ordered: Record<string, string> = {
    at: record.at,
    userId: record.userId,
    action: record.action,
    target: record.target,
    result: record.result,
  };
  if (record.baseCommit !== undefined) ordered['baseCommit'] = record.baseCommit;
  if (record.oldValue !== undefined) ordered['oldValue'] = record.oldValue;
  if (record.newValue !== undefined) ordered['newValue'] = record.newValue;
  return JSON.stringify(redact(ordered)) + '\n';
}

/** Tạo một dòng lưu vết. Thao tác ngoài danh sách của NFR-15 là lỗi lập trình nên ném lỗi. */
export function audit(
  actor: AuditActor,
  action: AuditAction,
  target: string,
  result: AuditResult,
  extra: AuditExtra = {},
): AuditEntry {
  if (!(AUDIT_ACTIONS as readonly string[]).includes(action)) {
    throw new TypeError(`Thao tác lưu vết không hợp lệ: ${action}`);
  }
  if (!(AUDIT_RESULTS as readonly string[]).includes(result)) {
    throw new TypeError(`Kết quả lưu vết không hợp lệ: ${result}`);
  }
  const at = toTimestamp((extra.clock ?? systemClock).now());
  const record: AuditRecord = {
    at,
    userId: actor.userId,
    action,
    target,
    result,
    ...(extra.baseCommit !== undefined ? { baseCommit: extra.baseCommit } : {}),
    ...(extra.oldValue !== undefined ? { oldValue: extra.oldValue } : {}),
    ...(extra.newValue !== undefined ? { newValue: extra.newValue } : {}),
  };
  return { record, path: auditFilePath(at), line: auditLine(record) };
}

/** Gộp các dòng lưu vết vào một lời gọi `commit`: mỗi tệp tháng là một phần ghi thêm. */
export function withAudit(input: CommitInput, entries: readonly AuditEntry[]): CommitInput {
  if (entries.length === 0) return input;
  const byPath = new Map<string, string>();
  for (const a of input.appends ?? []) byPath.set(a.path, a.text);
  for (const e of entries) byPath.set(e.path, (byPath.get(e.path) ?? '') + e.line);
  const appends: CommitAppend[] = [...byPath].map(([path, text]) => ({ path, text }));
  return { ...input, appends };
}

/**
 * Hàng chờ dòng lưu vết của thao tác bị từ chối (không có commit riêng), theo từng repo. Dòng chờ
 * được ghi cùng commit kế tiếp của dự án (`commitWithAudit`) hoặc bằng `flush` sau `AUDIT_FLUSH_MS`.
 */
export class AuditBuffer {
  readonly #pending = new Map<string, { since: number; entries: AuditEntry[] }>();
  readonly #clock: Clock;

  constructor(clock: Clock = systemClock) {
    this.#clock = clock;
  }

  add(repo: Repo, entry: AuditEntry): void {
    const slot = this.#pending.get(repo.root);
    if (slot) slot.entries.push(entry);
    else this.#pending.set(repo.root, { since: this.#clock.now().getTime(), entries: [entry] });
  }

  /** Lấy ra mọi dòng đang chờ của repo (hàng chờ của repo trở về rỗng). */
  take(repo: Repo): AuditEntry[] {
    const slot = this.#pending.get(repo.root);
    this.#pending.delete(repo.root);
    return slot?.entries ?? [];
  }

  /** Trả lại các dòng đã lấy khi commit thất bại; giữ thứ tự cũ, trước các dòng mới hơn. */
  restore(repo: Repo, entries: readonly AuditEntry[]): void {
    if (entries.length === 0) return;
    const slot = this.#pending.get(repo.root);
    const since = this.#clock.now().getTime();
    this.#pending.set(repo.root, {
      since: Math.min(slot?.since ?? since, since),
      entries: [...entries, ...(slot?.entries ?? [])],
    });
  }

  pendingCount(repo: Repo): number {
    return this.#pending.get(repo.root)?.entries.length ?? 0;
  }

  /** Repo có dòng chờ lâu hơn `AUDIT_FLUSH_MS`. */
  due(): string[] {
    const now = this.#clock.now().getTime();
    return [...this.#pending]
      .filter(([, slot]) => now - slot.since >= AUDIT_FLUSH_MS)
      .map(([root]) => root);
  }

  /** Ghi mọi dòng chờ của repo bằng một commit `audit.flush`. Không có dòng chờ thì không làm gì. */
  async flush(
    repo: Repo,
    author: CommitAuthor,
    options: CommitOptions = {},
  ): Promise<Result<CommitOutput | undefined>> {
    const entries = this.take(repo);
    if (entries.length === 0) return ok(undefined);
    const done = await commit(
      repo,
      withAudit(
        {
          files: [],
          message: `Ghi ${entries.length} dòng lưu vết của thao tác bị từ chối`,
          trailers: { 'Sdlc-Action': AUDIT_FLUSH_ACTION },
          author,
        },
        entries,
      ),
      options,
    );
    if (!done.ok) this.restore(repo, entries);
    return done;
  }
}

/**
 * Tạo commit của một thao tác kèm dòng lưu vết của nó và mọi dòng đang chờ trong `buffer`. Commit
 * thất bại thì các dòng chờ được trả lại hàng chờ.
 */
export async function commitWithAudit(
  repo: Repo,
  input: CommitInput,
  entry: AuditEntry,
  buffer?: AuditBuffer,
  options: CommitOptions = {},
): Promise<Result<CommitOutput>> {
  const pending = buffer?.take(repo) ?? [];
  const done = await commit(repo, withAudit(input, [...pending, entry]), options);
  if (!done.ok) buffer?.restore(repo, pending);
  return done;
}

/** Ghi lưu vết của thao tác không thuộc dự án nào vào `<thư mục dữ liệu>/logs/audit.jsonl`. */
export async function appendInstallAudit(
  auditLog: string,
  entry: AuditEntry,
): Promise<Result<void>> {
  try {
    await mkdir(dirname(auditLog), { recursive: true });
    await appendFile(auditLog, entry.line, 'utf8');
    return ok();
  } catch (e) {
    return err('SYS-01', { file: auditLog, reason: 'append' }, e);
  }
}
