/**
 * Trạng thái và quyết định của CR (mục 4.5 và 5.10 của DDD-00; FR-CHG-04 đến 09; TSK-070).
 *
 * - `crStatus`: hàm thuần theo 5 bước của mục 4.5 trên hồ sơ cổng và một hàm cho biết tài liệu của
 *   danh sách tác động có được sửa sau lúc duyệt hay không.
 * - `listCrViews`: mọi CR tại một commit kèm trạng thái tính.
 * - `approveCr`: người duyệt giữ vai trò ký của cổng chứa tài liệu khai báo ít nhất một mã bị thay
 *   đổi (ERR-GAT-05); `reopenedGates` là các cổng của dòng tác động còn hiệu lực đang ở Đã ký. Tài
 *   liệu sang Cần cập nhật và cổng sang Mở lại là hệ quả của mục 4, không có bước ghi riêng.
 * - `rejectCr`: lý do 10 đến 2.000 ký tự (ERR-CHG-03).
 *
 * Duyệt và từ chối ghi kèm một dòng lưu vết (NFR-15).
 */
import { audit, type AuditBuffer } from '../audit/index.js';
import { loadDocumentFiles } from '../docstore/index.js';
import { commit, gitText, headCommit, type CommitOptions, type Repo } from '../git/index.js';
import { gateView, readGateInputs, fullySigned, type GateInputs } from '../gate/index.js';
import { err, ok, timestamp, type Clock, type Result } from '../kernel/index.js';
import type { Actor, Project } from '../project/model.js';
import { effectiveImpact, type Cr, type CrRecord, type CrStatus } from './model.js';
import { formatCr, readCrs, type StoredCr } from './store.js';

/**
 * `crStatus(cr)` theo mục 4.5. `touchedAfter(cr)`: có commit chạm tệp của một tài liệu trong danh
 * sách tác động sau `cr.decision.at`.
 */
export function crStatus(
  cr: CrRecord,
  inputs: readonly GateInputs[],
  touchedAfter: (cr: CrRecord) => boolean,
): CrStatus {
  const d = cr.decision;
  if (d === undefined) return 'new';
  if (!d.approved) return 'rejected';
  const gates = d.reopenedGates ?? [];
  const resigned = (g: number): boolean => {
    const i = inputs.find((x) => x.gate === g);
    return (
      i !== undefined &&
      i.records.submissions.some(
        (s) => s.submittedAt > d.at && (s.crCodes ?? []).includes(cr.code) && fullySigned(i, s.seq),
      )
    );
  };
  if (gates.every(resigned)) return 'closed';
  return touchedAfter(cr) ? 'in_progress' : 'approved';
}

/** Đường dẫn tệp của các tài liệu trong danh sách tác động còn hiệu lực. */
function impactPaths(cr: CrRecord, paths: ReadonlyMap<string, readonly string[]>): string[] {
  const out = new Set<string>();
  for (const l of effectiveImpact(cr.impact)) {
    const files = paths.get(l.docId);
    if (files) for (const p of files) out.add(p);
    else out.add(`.sdlc/stages/S${l.stage}`);
  }
  return [...out].sort();
}

/** Mọi CR tại `commitRef` kèm trạng thái tính, sắp theo số của mã. */
export async function listCrViews(
  repo: Repo,
  commitRef: string,
  project: Pick<Project, 'gates'>,
): Promise<Result<(Cr & { readonly path: string; readonly blobHash: string })[]>> {
  const crs = await readCrs(repo, commitRef);
  if (!crs.ok) return crs;
  if (crs.value.length === 0) return ok([]);
  const inputs = await readGateInputs(repo, commitRef, project);
  if (!inputs.ok) return inputs;
  const files = await loadDocumentFiles({ repo, commit: commitRef });
  if (!files.ok) return files;
  const paths = new Map<string, string[]>();
  for (const f of files.value) paths.set(f.meta.id, [...(paths.get(f.meta.id) ?? []), f.path]);
  // Bước 4: có commit chạm tệp của tài liệu trong danh sách tác động sau commit duyệt CR. So theo
  // lịch sử git (commit duyệt mang `Sdlc-Cr` và `Sdlc-Action: cr.approve`), không theo đồng hồ.
  const touched = new Set<string>();
  for (const c of crs.value) {
    if (c.record.decision?.approved !== true) continue;
    const list = impactPaths(c.record, paths);
    if (list.length === 0) continue;
    const approval = await gitText(repo.root, [
      'log',
      '-1',
      '--format=%H',
      '--all-match',
      '--grep=^Sdlc-Action: cr.approve$',
      `--grep=^Sdlc-Cr: ${c.record.code}$`,
      commitRef,
    ]);
    if (!approval.ok) return approval;
    const since = approval.value.trim();
    const range = since === '' ? commitRef : `${since}..${commitRef}`;
    const out = await gitText(repo.root, ['log', '-1', '--format=%H', range, '--', ...list]);
    if (!out.ok) return out;
    if (out.value.trim() !== '') touched.add(c.record.code);
  }
  const touchedAfter = (cr: CrRecord) => touched.has(cr.code);
  return ok(
    crs.value.map((c) => ({
      ...c.record,
      status: crStatus(c.record, inputs.value, touchedAfter),
      path: c.path,
      blobHash: c.blobHash,
    })),
  );
}

export interface CrDecisionOptions extends CommitOptions {
  readonly clock: Clock;
  /** Hàng chờ dòng lưu vết của thao tác bị từ chối; được ghi cùng commit. */
  readonly buffer?: AuditBuffer;
}

const author = (a: Actor) => ({ name: a.displayName, email: a.email });

/** Cổng chứa tài liệu khai báo các mã bị thay đổi (dòng hệ thống có mã trong `changedCodes`). */
export function sourceGates(cr: CrRecord): number[] {
  const changed = new Set(cr.changedCodes);
  const gates = new Set<number>();
  for (const l of [...cr.systemImpact, ...cr.impact]) {
    if (l.code !== undefined && changed.has(l.code)) gates.add(l.gate);
  }
  return [...gates].sort((a, b) => a - b);
}

/** Bước kiểm quyền: quyền `signer` (ERR-PRJ-05) và vai trò ký của cổng gốc (ERR-GAT-05). */
function checkDecider(actor: Actor, project: Project, cr: CrRecord): Result<void> {
  if (!actor.roles.includes('signer')) return err('ERR-PRJ-05', { action: 'cr.approve' });
  const roles = new Set(
    sourceGates(cr).flatMap((g) => project.gates.find((x) => x.gate === g)?.signRoles ?? []),
  );
  if (!actor.signRoles.some((r) => roles.has(r))) {
    return err('ERR-GAT-05', { crCode: cr.code, gates: sourceGates(cr).join(', ') });
  }
  return ok();
}

/** CR còn Mới tại đầu nhánh. Không có: SYS-03; đã có quyết định: SYS-02 (`reason: decided`). */
async function newCr(repo: Repo, code: string): Promise<Result<{ head: string; cr: StoredCr }>> {
  const head = await headCommit(repo);
  if (!head.ok) return head;
  const crs = await readCrs(repo, head.value);
  if (!crs.ok) return crs;
  const cr = crs.value.find((c) => c.record.code === code);
  if (cr === undefined) return err('SYS-03', { crCode: code });
  if (cr.record.decision !== undefined) return err('SYS-02', { crCode: code, reason: 'decided' });
  return ok({ head: head.value, cr });
}

async function writeDecision(
  repo: Repo,
  actor: Actor,
  stored: StoredCr,
  record: CrRecord,
  head: string,
  action: 'cr_approve' | 'cr_reject',
  options: CrDecisionOptions,
): Promise<Result<{ cr: CrRecord; commit: string }>> {
  const entry = audit(actor, action, record.code, 'ok', { clock: options.clock, baseCommit: head });
  const pending = options.buffer?.take(repo) ?? [];
  const byPath = new Map<string, string>();
  for (const e of [...pending, entry]) byPath.set(e.path, (byPath.get(e.path) ?? '') + e.line);
  const done = await commit(
    repo,
    {
      files: [{ path: stored.path, content: formatCr(record), baseBlobHash: stored.blobHash }],
      appends: [...byPath].map(([path, text]) => ({ path, text })),
      message:
        action === 'cr_approve'
          ? `Duyệt ${record.code}: ${record.title}`
          : `Từ chối ${record.code}`,
      trailers: {
        'Sdlc-Action': action === 'cr_approve' ? 'cr.approve' : 'cr.reject',
        'Sdlc-Cr': record.code,
      },
      author: author(actor),
    },
    options,
  );
  if (!done.ok) {
    options.buffer?.restore(repo, pending);
    return done;
  }
  return ok({ cr: record, commit: done.value.commit });
}

/** `approveCr` (UC-6.2). */
export async function approveCr(
  repo: Repo,
  project: Project,
  actor: Actor,
  code: string,
  options: CrDecisionOptions,
): Promise<Result<{ cr: CrRecord; commit: string }>> {
  const found = await newCr(repo, code);
  if (!found.ok) return found;
  const { head, cr } = found.value;
  const allowed = checkDecider(actor, project, cr.record);
  if (!allowed.ok) return allowed;
  const view = await gateView(repo, project, undefined, head);
  if (!view.ok) return view;
  const reopenedGates = [...new Set(effectiveImpact(cr.record.impact).map((l) => l.gate))]
    .filter((g) => view.value.statusOf(g) === 'signed')
    .sort((a, b) => a - b);
  const record: CrRecord = {
    ...cr.record,
    decision: { by: actor.userId, at: timestamp(options.clock), approved: true, reopenedGates },
  };
  return writeDecision(repo, actor, cr, record, head, 'cr_approve', options);
}

/** `rejectCr` (UC-6.2): lý do 10 đến 2.000 ký tự, không tính khoảng trắng hai đầu (ERR-CHG-03). */
export async function rejectCr(
  repo: Repo,
  project: Project,
  actor: Actor,
  code: string,
  reason: string,
  options: CrDecisionOptions,
): Promise<Result<{ cr: CrRecord; commit: string }>> {
  const found = await newCr(repo, code);
  if (!found.ok) return found;
  const { head, cr } = found.value;
  const allowed = checkDecider(actor, project, cr.record);
  if (!allowed.ok) return allowed;
  const text = reason.trim();
  if (text.length < 10 || text.length > 2000) return err('ERR-CHG-03', { crCode: code });
  const record: CrRecord = {
    ...cr.record,
    decision: { by: actor.userId, at: timestamp(options.clock), approved: false, reason: text },
  };
  return writeDecision(repo, actor, cr, record, head, 'cr_reject', options);
}

/** CR đang mở (Đã duyệt hoặc Đang thực hiện) có tài liệu `docId` trong danh sách tác động. */
export function openCrsOfDoc(crs: readonly Cr[], docId: string): Cr[] {
  return crs.filter(
    (c) =>
      (c.status === 'approved' || c.status === 'in_progress') &&
      effectiveImpact(c.impact).some((l) => l.docId === docId),
  );
}
