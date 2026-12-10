/**
 * Ký duyệt, trả lại, xử lý điểm gắn cờ (`approveSubmission`, `returnSubmission`, `resolveFlag` ở
 * mục 5.4 của DDD-00; FR-GAT-08 đến 13; TSK-046). Hồ sơ ký và bản ghi trả lại chỉ được thêm, không
 * có hàm sửa hay xóa (FR-GAT-11). Ký và trả lại ghi kèm một dòng lưu vết (NFR-15).
 */
import { audit, type AuditBuffer, type AuditEntry } from '../audit/index.js';
import { gitText, type Repo } from '../git/index.js';
import { err, ok, timestamp, type Result } from '../kernel/index.js';
import type { Actor, Project } from '../project/model.js';
import {
  FLAG_RESOLUTIONS,
  gatePaths,
  type Flag,
  type FlagResolution,
  type ResolutionEntry,
  type ReturnRecord,
  type Signoff,
  type Submission,
} from './model.js';
import { stageDirs } from './snapshot.js';
import { readGateInputs } from './stage-open.js';
import { fullySigned, type GateInputs } from './state.js';
import { flagsOf, writeGateRecords } from './store.js';
import type { GateCallOptions } from './submit.js';

export interface SignOptions extends GateCallOptions {
  /** Hàng chờ dòng lưu vết của thao tác bị từ chối; được ghi cùng commit. */
  readonly buffer?: AuditBuffer;
  /**
   * Điểm gắn cờ có thuộc phần việc của vai trò ký `signRole` không (cổng có nhóm ký, ví dụ cổng 8:
   * Vận hành ký tài liệu vận hành, nhóm nghiệp vụ ký hướng dẫn sử dụng). Không có thì mọi cờ đều thuộc.
   * Cờ chưa xử lý ngoài phần việc của vai trò không chặn vai trò đó ký (CR-016); hồ sơ ký vẫn ghi đủ cờ.
   */
  readonly flagApplies?: (flag: Flag, signRole: string) => boolean;
}

const author = (a: Actor) => ({ name: a.displayName, email: a.email });

/**
 * Bước 1: người làm có quyền `signer` và giữ `signRole`; `signRole` thuộc vai trò ký của cổng.
 * Thiếu quyền `signer` là ERR-PRJ-05; thiếu vai trò ký là ERR-GAT-05.
 */
function checkSigner(actor: Actor, project: Project, gate: number, signRole: string): Result<void> {
  if (!actor.roles.includes('signer')) return err('ERR-PRJ-05', { action: 'gate.approve' });
  const roles = project.gates.find((g) => g.gate === gate)?.signRoles ?? [];
  if (!roles.includes(signRole) || !actor.signRoles.includes(signRole)) {
    return err('ERR-GAT-05', { gate, signRole });
  }
  return ok();
}

/** Hồ sơ của cổng tại đầu nhánh và lần nộp `seq`; bước 2: `seq = sub(g)` và cùng commit nội dung. */
async function currentSubmission(
  repo: Repo,
  project: Project,
  gate: number,
  seq: number,
): Promise<Result<{ inputs: GateInputs; sub: Submission }>> {
  if (!Number.isInteger(gate) || gate < 1 || gate > 8) return err('SYS-02', { gate });
  const all = await readGateInputs(repo, 'HEAD', project);
  if (!all.ok) return all;
  const inputs = all.value.find((i) => i.gate === gate);
  const sub = inputs?.records.submissions.find((s) => s.seq === seq);
  if (inputs === undefined || sub === undefined) return err('SYS-03', { gate, seq });
  const last = inputs.records.submissions.at(-1);
  if (last?.seq !== seq || sub.commit !== inputs.contentCommit) {
    return err('ERR-GAT-07', { gate, seq });
  }
  return ok({ inputs, sub });
}

function appendsOf(repo: Repo, entry: AuditEntry, buffer?: AuditBuffer) {
  const pending = buffer?.take(repo) ?? [];
  const byPath = new Map<string, string>();
  for (const e of [...pending, entry]) byPath.set(e.path, (byPath.get(e.path) ?? '') + e.line);
  return { pending, appends: [...byPath].map(([path, text]) => ({ path, text })) };
}

/**
 * Cờ "người soạn và người ký là một" (FR-GAT-12): email của người ký trùng email tác giả của
 * commit lần nộp hoặc của commit chạm `docs(g)` kể từ lần ký đủ gần nhất.
 */
async function authorIsSigner(
  repo: Repo,
  inputs: GateInputs,
  sub: Submission,
  email: string,
): Promise<Result<boolean>> {
  const previous = [...inputs.records.submissions]
    .reverse()
    .find((s) => s.seq < sub.seq && fullySigned(inputs, s.seq));
  const range = previous ? `${previous.commit}..${sub.commit}` : sub.commit;
  const dirs = stageDirs(inputs.gate);
  // Commit `gate.bump` (hệ thống tăng phiên bản khi nộp, DEF-P4-027) không phải soạn nội dung nên
  // không tính tác giả của nó.
  const fmt = '--format=%ae%x09%(trailers:key=Sdlc-Action,valueonly,separator=%x2C)';
  const out = await gitText(repo.root, [
    'log',
    fmt,
    range,
    ...(dirs.length > 0 ? ['--', ...dirs] : ['-1']),
  ]);
  if (!out.ok) return out;
  const head = await gitText(repo.root, ['show', '-s', fmt, sub.commit]);
  if (!head.ok) return head;
  const emails = new Set(
    [...out.value.split('\n'), head.value]
      .map((line) => line.split('\t'))
      .filter(([, action]) => (action ?? '').trim() !== 'gate.bump')
      .map(([e]) => (e ?? '').trim().toLowerCase())
      .filter((e) => e !== ''),
  );
  return ok(emails.has(email.trim().toLowerCase()));
}

export interface ApproveInput {
  readonly gate: number;
  readonly seq: number;
  readonly signRole: string;
  readonly note?: string;
}

/** `approveSubmission` theo 7 bước. Đã có hồ sơ của vai trò này thì trả hồ sơ cũ (`created: false`). */
export async function approveSubmission(
  repo: Repo,
  project: Project,
  actor: Actor,
  input: ApproveInput,
  options: SignOptions,
): Promise<Result<{ signoff: Signoff; created: boolean; commit?: string }>> {
  const { gate, seq, signRole } = input;
  const allowed = checkSigner(actor, project, gate, signRole);
  if (!allowed.ok) return allowed;
  if (input.note !== undefined && input.note.length > 2000) return err('SYS-02', { note: 2000 });
  const cur = await currentSubmission(repo, project, gate, seq);
  if (!cur.ok) return cur;
  const { inputs, sub } = cur.value;
  if (sub.result !== 'pass' || !inputs.records.reviews.has(seq)) {
    return err('ERR-GAT-02', { gate, seq });
  }
  if (inputs.records.returns.has(seq)) return err('ERR-DOC-01', { gate, seq, status: 'draft' });
  const flags = flagsOf(inputs.records, seq);
  const applies = options.flagApplies ?? (() => true);
  const open = flags.filter((f) => f.resolution === undefined && applies(f, signRole));
  if (open.length > 0) return err('ERR-GAT-04', { gate, seq, count: open.length });
  const existing = inputs.records.signoffs.find(
    (x) => x.submissionSeq === seq && x.signRole === signRole && x.commit === sub.commit,
  );
  if (existing) return ok({ signoff: existing, created: false });
  const same = await authorIsSigner(repo, inputs, sub, actor.email);
  if (!same.ok) return same;
  const signoff: Signoff = {
    gate,
    submissionSeq: seq,
    signer: actor.userId,
    signRole,
    signedAt: timestamp(options.clock),
    commit: sub.commit,
    documents: sub.documents,
    checks: sub.checks,
    flags,
    authorIsSigner: same.value,
    ...(input.note && input.note.trim() !== '' ? { note: input.note } : {}),
  };
  const entry = audit(actor, 'sign', `G${gate}/${seq}/${signRole}`, 'ok', {
    clock: options.clock,
    baseCommit: sub.commit,
  });
  const { pending, appends } = appendsOf(repo, entry, options.buffer);
  const done = await writeGateRecords(
    repo,
    {
      records: [{ path: gatePaths.signoff(gate, seq, signRole), value: signoff }],
      appends,
      message: `Ký cổng ${gate}, lần ${seq}, vai trò ${signRole}`,
      action: 'gate.sign',
      author: author(actor),
      trailers: { 'Sdlc-Gate': String(gate) },
    },
    options,
  );
  if (!done.ok) {
    options.buffer?.restore(repo, pending);
    return done;
  }
  return ok({ signoff, created: true, commit: done.value.commit });
}

export interface ReturnInput {
  readonly gate: number;
  readonly seq: number;
  readonly signRole: string;
  readonly reason: string;
}

/** `returnSubmission`: kiểm bước 1, 2; lý do 10 đến 2.000 ký tự (ERR-GAT-03). */
export async function returnSubmission(
  repo: Repo,
  project: Project,
  actor: Actor,
  input: ReturnInput,
  options: SignOptions,
): Promise<Result<{ record: ReturnRecord; commit: string }>> {
  const { gate, seq, signRole } = input;
  const allowed = checkSigner(actor, project, gate, signRole);
  if (!allowed.ok) return allowed;
  const reason = input.reason.trim();
  if (reason.length < 10 || reason.length > 2000) return err('ERR-GAT-03', { gate, seq });
  const cur = await currentSubmission(repo, project, gate, seq);
  if (!cur.ok) return cur;
  const { inputs, sub } = cur.value;
  if (inputs.records.returns.has(seq)) return err('ERR-DOC-01', { gate, seq, status: 'draft' });
  if (sub.result !== 'pass' || !inputs.records.reviews.has(seq)) {
    return err('ERR-GAT-02', { gate, seq });
  }
  if (fullySigned(inputs, seq)) return err('ERR-DOC-01', { gate, seq, status: 'signed' });
  const record: ReturnRecord = {
    gate,
    submissionSeq: seq,
    by: actor.userId,
    signRole,
    at: timestamp(options.clock),
    reason,
  };
  const entry = audit(actor, 'return', `G${gate}/${seq}/${signRole}`, 'ok', {
    clock: options.clock,
    baseCommit: sub.commit,
  });
  const { pending, appends } = appendsOf(repo, entry, options.buffer);
  const done = await writeGateRecords(
    repo,
    {
      records: [{ path: gatePaths.return(gate, seq), value: record }],
      appends,
      message: `Trả lại cổng ${gate}, lần ${seq}`,
      action: 'gate.return',
      author: author(actor),
      trailers: { 'Sdlc-Gate': String(gate) },
    },
    options,
  );
  if (!done.ok) {
    options.buffer?.restore(repo, pending);
    return done;
  }
  return ok({ record, commit: done.value.commit });
}

export interface ResolveInput {
  readonly gate: number;
  readonly seq: number;
  readonly flagId: number;
  readonly resolution: FlagResolution;
}

/**
 * `resolveFlag`: thêm một dòng vào `<seq>.resolutions.yaml`; chỉ người giữ một vai trò ký của cổng
 * (ERR-GAT-05). Dòng sau cùng của một điểm là cách xử lý hiện tại.
 */
export async function resolveFlag(
  repo: Repo,
  project: Project,
  actor: Actor,
  input: ResolveInput,
  options: GateCallOptions,
): Promise<Result<{ flag: Flag; commit: string }>> {
  const { gate, seq, flagId, resolution } = input;
  if (!actor.roles.includes('signer')) return err('ERR-PRJ-05', { action: 'gate.resolveFlag' });
  const roles = project.gates.find((g) => g.gate === gate)?.signRoles ?? [];
  if (!actor.signRoles.some((r) => roles.includes(r))) return err('ERR-GAT-05', { gate });
  if (!(FLAG_RESOLUTIONS as readonly string[]).includes(resolution)) {
    return err('SYS-02', { resolution });
  }
  const cur = await currentSubmission(repo, project, gate, seq);
  if (!cur.ok) return cur;
  const { inputs } = cur.value;
  const flag = inputs.records.reviews.get(seq)?.flags.find((f) => f.id === flagId);
  if (flag === undefined) return err('SYS-03', { gate, seq, flagId });
  const entry: ResolutionEntry = {
    flagId,
    resolution,
    resolvedBy: actor.userId,
    at: timestamp(options.clock),
  };
  const done = await writeGateRecords(
    repo,
    {
      records: [
        {
          path: gatePaths.resolutions(gate, seq),
          replace: true,
          value: { resolutions: [...(inputs.records.resolutions.get(seq) ?? []), entry] },
        },
      ],
      message: `Xử lý điểm gắn cờ ${flagId} của cổng ${gate}, lần ${seq}: ${resolution}`,
      action: 'gate.resolve',
      author: author(actor),
      trailers: { 'Sdlc-Gate': String(gate) },
    },
    options,
  );
  if (!done.ok) return done;
  return ok({ flag: { ...flag, resolution, resolvedBy: actor.userId }, commit: done.value.commit });
}
