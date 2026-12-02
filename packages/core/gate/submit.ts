/**
 * Nộp vào cổng (`submitToGate` bước 1 đến 5 và `recordReview` ở mục 5.4 của DDD-00; FR-DOC-07,
 * FR-GAT-04, FR-GAT-05; TSK-045). Bước 6 (chạy tác tử review) thuộc bộ điều phối (TSK-057), gọi
 * lại `recordReview` khi lần chạy kết thúc.
 */
import { bumpVersion, loadDocumentFiles, type DocumentFile } from '../docstore/index.js';
import type { CommitOptions, Repo } from '../git/index.js';
import { err, ok, timestamp, type Clock, type Result } from '../kernel/index.js';
import { authorize } from '../project/authorize.js';
import type { Actor, Project } from '../project/model.js';
import type { CheckOptions, Violation } from '../trace/index.js';
import { collectForGate, type Collector } from './collect.js';
import type { CheckContext, CheckRegistry, DomainData } from './checks/registry.js';
import {
  gatePaths,
  type CheckResult,
  type Flag,
  type GatePart,
  type Review,
  type Submission,
  type SubmittedDoc,
} from './model.js';
import { gateResult, runGate } from './run.js';
import { buildGateSnapshot, stageDirs } from './snapshot.js';
import { missingPrerequisites, readGateInputs, stageOpen, upstreamGates } from './stage-open.js';
import {
  documentStatus,
  fullySigned,
  gateStatus,
  openCrs,
  signedOrOptional,
  type ActiveCr,
  type GateInputs,
} from './state.js';
import { writeGateRecords } from './store.js';

/** Phần cấu hình của bộ máy cổng do nơi gọi (máy chủ, dòng lệnh) truyền vào. */
export interface GateEngine {
  readonly registry: CheckRegistry;
  readonly collectors?: Readonly<Record<string, Collector>>;
  readonly domain: DomainData;
  /** Bộ nạp mã của gói giai đoạn và bộ đệm, như của `sdlc check`. */
  readonly trace?: CheckOptions;
  /** CR Đã duyệt hoặc Đang thực hiện (CMP-10). */
  readonly activeCrs?: readonly ActiveCr[];
  /** Phần bối cảnh CHK riêng của từng cổng (ngôn ngữ bắt buộc, tầng của giai đoạn). */
  readonly context?: (gate: number) => Partial<Omit<CheckContext, 'gate' | 'domain'>>;
}

export interface GateCallOptions extends CommitOptions {
  readonly clock: Clock;
}

const author = (a: Actor) => ({ name: a.displayName, email: a.email });

/** Trạng thái các cổng tính trên đầu nhánh, để kiểm điều kiện trước. */
export interface GateView {
  readonly inputs: readonly GateInputs[];
  readonly statusOf: (gate: number) => ReturnType<typeof gateStatus>;
  readonly okOf: (gate: number) => boolean;
  readonly input: (gate: number) => GateInputs;
}

export async function gateView(
  repo: Repo,
  project: Project,
  activeCrs?: readonly ActiveCr[],
  commit = 'HEAD',
): Promise<Result<GateView>> {
  const inputs = await readGateInputs(repo, commit, project, activeCrs);
  if (!inputs.ok) return inputs;
  const byGate = new Map(inputs.value.map((i) => [i.gate, i]));
  const statuses = new Map<number, ReturnType<typeof gateStatus>>();
  const input = (g: number) => {
    const i = byGate.get(g);
    if (i === undefined) throw new RangeError(`Không có cổng ${g}`);
    return i;
  };
  const okOf = (g: number): boolean => signedOrOptional(input(g), statusOf(g));
  const statusOf = (g: number): ReturnType<typeof gateStatus> => {
    let st = statuses.get(g);
    if (st === undefined) {
      st = gateStatus(input(g), stageOpen(g, g === 6 ? 'design' : 'whole', okOf));
      statuses.set(g, st);
    }
    return st;
  };
  return ok({ inputs: inputs.value, statusOf, okOf, input });
}

export interface SubmitInput {
  readonly gate: number;
  readonly docIds: readonly string[];
  /** Phần của giai đoạn 6; giai đoạn khác là `whole`. */
  readonly part?: GatePart;
  /** "Bản chính": tăng phần `M` (chủ sản phẩm chọn khi nộp; mục 3.7 của DDD tổng quan). */
  readonly major?: boolean;
  /** CR mà lần nộp thực hiện (FR-CHG-08). */
  readonly crCodes?: readonly string[];
}

export interface SubmitOutput {
  readonly submission: Submission;
  /** Commit `gate.submit`. */
  readonly commit: string;
  /** Phiên bản đã tăng theo mã tài liệu. */
  readonly bumped: Readonly<Record<string, { readonly from: string; readonly to: string }>>;
}

/** Bản gốc của mỗi tài liệu (bản không ghi `translationOf`). */
function sourceFiles(files: readonly DocumentFile[]): Map<string, DocumentFile> {
  const out = new Map<string, DocumentFile>();
  for (const f of files) {
    const prev = out.get(f.meta.id);
    if (prev === undefined || (prev.meta.translationOf && !f.meta.translationOf))
      out.set(f.meta.id, f);
  }
  return out;
}

/**
 * Tài liệu cần tăng phiên bản (bước 2, FR-DOC-07, DEF-P4-027): tăng khi nộp lần đầu sau lần ký
 * gần nhất (hoặc lần đầu tiên nộp); không tăng khi nộp lại sau trả lại hay sau CHK không đạt (lần
 * nộp trước chưa đủ chữ ký đã tăng rồi). Lần nộp đủ chữ ký gần nhất chứa tài liệu: tăng khi phiên
 * bản hiện tại còn bằng phiên bản đã ký.
 */
export function needsBump(i: GateInputs, docId: string, version: string): boolean {
  for (const s of [...i.records.submissions].reverse()) {
    const d = s.documents.find((x) => x.docId === docId);
    if (d === undefined) continue;
    return fullySigned(i, s.seq) && d.version === version;
  }
  return true;
}

/** `submitToGate` bước 1 đến 5. */
export async function submitToGate(
  repo: Repo,
  project: Project,
  actor: Actor,
  input: SubmitInput,
  engine: GateEngine,
  options: GateCallOptions,
): Promise<Result<SubmitOutput>> {
  const { gate } = input;
  const part = input.part ?? (gate === 6 ? 'design' : 'whole');
  // Bước 1: quyền, mở giai đoạn, chuỗi phía trước, cổng 8 trước cổng 7, trạng thái tài liệu.
  const allowed = authorize(actor, 'gate.submit');
  if (!allowed.ok) return allowed;
  if (!Number.isInteger(gate) || gate < 1 || gate > 8) return err('SYS-02', { gate });
  // Cổng của giai đoạn không có loại tài liệu nào (cổng 5: nội dung là mã nguồn) nộp không kèm tài
  // liệu (TSK-141); cổng khác phải có ít nhất một tài liệu.
  if (input.docIds.length === 0 && stageDirs(gate).length > 0) return err('SYS-02', { docIds: 0 });
  const view = await gateView(repo, project, engine.activeCrs);
  if (!view.ok) return view;
  const v = view.value;
  let open: boolean;
  try {
    open = stageOpen(gate, part, v.okOf);
  } catch {
    return err('SYS-02', { part });
  }
  if (!open) {
    // Kèm cổng còn thiếu (SRS-00 mục 9, ERR-GAT-01), dạng "3, 4".
    const missingGates = missingPrerequisites(gate, part, v.okOf).join(', ');
    return err('ERR-GAT-01', { gate, missingGates });
  }
  const reopened = upstreamGates(gate).find((x) => v.statusOf(x) === 'reopened');
  if (reopened !== undefined) {
    // Kèm cổng và mã CR đã mở lại cổng đó (SRS-00 mục 9, ERR-GAT-06; DEF-P4-002), dạng "CR-001, CR-002".
    const crs = openCrs(v.input(reopened))
      .map((c) => c.code)
      .join(', ');
    return err('ERR-GAT-06', { gate: reopened, ...(crs !== '' ? { crs } : {}) });
  }
  if (gate === 7 && !v.okOf(8)) return err('ERR-S7-10', { gate: 8 });

  const files = await loadDocumentFiles({ repo, commit: 'HEAD' }, engine.trace ?? {});
  if (!files.ok) return files;
  const sources = sourceFiles(files.value.filter((f) => f.meta.stage === gate));
  const gi = v.input(gate);
  const retired = project.retiredDocs ?? [];
  const docIds = [...new Set(input.docIds)].sort();
  for (const docId of docIds) {
    if (!sources.has(docId)) return err('SYS-03', { docId });
    const status = retired.includes(docId) ? 'retired' : documentStatus(gi, docId);
    if (status !== 'draft' && status !== 'needs_update') {
      return err('ERR-DOC-01', { docId, status });
    }
  }

  // CR mà lần nộp thực hiện (FR-CHG-07): mặc định là các CR đang mở lại cổng này.
  const crCodes = input.crCodes ?? openCrs(gi).map((c) => c.code);

  // Bước 2: tăng phiên bản trong một commit `gate.bump`.
  const toBump = docIds.filter((id) => needsBump(gi, id, sources.get(id)?.meta.version ?? ''));
  let bumped: Record<string, { from: string; to: string }> = {};
  if (toBump.length > 0) {
    const crs = crCodes;
    const firstSubmit = toBump.every(
      (id) => !gi.records.submissions.some((s) => s.documents.some((d) => d.docId === id)),
    );
    const b = await bumpVersion(
      repo,
      author(actor),
      {
        docIds: toBump,
        kind: input.major ? 'major' : 'minor',
        entry: {
          location: 'Toàn bộ tài liệu',
          description: `Nộp vào cổng ${gate}`,
          reason:
            crs.length > 0
              ? `Thực hiện ${crs.join(', ')}`
              : firstSubmit
                ? 'Nộp lần đầu'
                : 'Sửa nội dung sau lần ký trước',
        },
      },
      { ...options, trailers: { 'Sdlc-Gate': String(gate) } },
    );
    if (!b.ok) return b;
    bumped = { ...b.value.versions };
  }

  // Bước 3: thu thập dữ liệu ngoài cho CHK có `needs`.
  const collected = await collectForGate(
    repo,
    gate,
    engine.registry,
    engine.collectors ?? {},
    author(actor),
    options,
  );
  if (!collected.ok) return collected;

  // Bước 4: ảnh chụp tại đầu nhánh, chạy CHK.
  const snap = await buildGateSnapshot(repo, 'HEAD', gate, engine.trace ?? {});
  if (!snap.ok) return snap;
  const ctx: CheckContext = {
    gate,
    currentPhase: project.currentPhase,
    project,
    domain: engine.domain,
    ...engine.context?.(gate),
  };
  const checks = runGate(snap.value, ctx, engine.registry);

  // Bước 5: ghi lần nộp.
  const after = sourceFiles(snap.value.docs);
  const documents: SubmittedDoc[] = docIds.map((docId) => {
    const version = after.get(docId)?.meta.version ?? '';
    const from = bumped[docId]?.from;
    return { docId, version, ...(from ? { previousVersion: from } : {}) };
  });
  const seq = Math.max(0, ...gi.records.submissions.map((s) => s.seq)) + 1;
  const submission: Submission = {
    gate,
    seq,
    commit: snap.value.contentCommit,
    submittedBy: actor.userId,
    submittedAt: timestamp(options.clock),
    documents,
    result: gateResult(checks),
    checks,
    ...(crCodes.length > 0 ? { crCodes: [...crCodes] } : {}),
  };
  const written = await writeGateRecords(
    repo,
    {
      records: [{ path: gatePaths.submission(gate, seq), value: submission }],
      message: `Nộp vào cổng ${gate}, lần ${seq}: ${submission.result === 'pass' ? 'đạt' : 'không đạt'} CHK Chặn`,
      action: 'gate.submit',
      author: author(actor),
      trailers: { 'Sdlc-Gate': String(gate) },
    },
    options,
  );
  if (!written.ok) return written;
  return ok({ submission, commit: written.value.commit, bumped });
}

/** Vi phạm của CHK loại Gắn cờ thành điểm gắn cờ (chưa đánh số). */
export function flagsFromChecks(checks: readonly CheckResult[]): Omit<Flag, 'id'>[] {
  return checks
    .filter((c) => c.kind === 'flag' && c.outcome === 'fail')
    .flatMap((c) =>
      c.violations.map((v: Violation) => ({
        check: c.check,
        docId: v.docId ?? '',
        ...(v.sectionId ? { sectionId: v.sectionId } : {}),
        ...(v.line !== undefined && v.line >= 1 ? { line: v.line } : {}),
        content: v.message.slice(0, 2000),
      })),
    )
    .filter((f) => f.docId !== '');
}

/**
 * `recordReview` (bước 7): gộp điểm gắn cờ của tác tử review với vi phạm của CHK loại Gắn cờ, đánh
 * số từ 1, ghi `<seq>.review.yaml`, commit `gate.review`. Lần nộp không đạt hoặc đã có review thì
 * ERR-GAT-02.
 */
export async function recordReview(
  repo: Repo,
  gate: number,
  seq: number,
  runId: string,
  agentFlags: readonly Omit<Flag, 'id' | 'resolution' | 'resolvedBy'>[],
  by: { readonly name: string; readonly email: string },
  options: CommitOptions = {},
): Promise<Result<{ review: Review; commit: string }>> {
  const inputs = await readGateInputs(repo, 'HEAD', { gates: [] });
  if (!inputs.ok) return inputs;
  const records = inputs.value.find((i) => i.gate === gate)?.records;
  const sub = records?.submissions.find((s) => s.seq === seq);
  if (records === undefined || sub === undefined) return err('SYS-03', { gate, seq });
  if (sub.result !== 'pass' || records.reviews.has(seq)) return err('ERR-GAT-02', { gate, seq });
  const flags: Flag[] = [...flagsFromChecks(sub.checks), ...agentFlags].map((f, k) => ({
    id: k + 1,
    check: f.check,
    docId: f.docId,
    ...(f.sectionId ? { sectionId: f.sectionId } : {}),
    ...(f.line !== undefined ? { line: f.line } : {}),
    content: f.content,
  }));
  const review: Review = { runId, flags };
  const written = await writeGateRecords(
    repo,
    {
      records: [{ path: gatePaths.review(gate, seq), value: review }],
      message: `Kết quả review của cổng ${gate}, lần ${seq}: ${flags.length} điểm gắn cờ`,
      action: 'gate.review',
      author: by,
      trailers: { 'Sdlc-Gate': String(gate) },
    },
    options,
  );
  return written.ok ? ok({ review, commit: written.value.commit }) : written;
}
