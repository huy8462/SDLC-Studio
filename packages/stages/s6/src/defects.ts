/**
 * Sổ lỗi của giai đoạn 6 (mục 4, 5.5 của DDD-06; FR-S6-10, FR-S6-11, FR-S6-12, FR-S6-16; BR-S6-02,
 * BR-S6-06, BR-S6-07, BR-S6-22, BR-S6-25; TSK-137).
 *
 * - `createDefect`: phải có `requirement` là mã đang có trong chỉ mục truy vết, hoặc `outOfScope` kèm
 *   `crCode` là CR đang có (ERR-S6-05). `severity` vắng thì lấy mức gợi ý theo BR-S6-25 từ ưu tiên
 *   của TC phát hiện (hoặc ưu tiên cao nhất của các TC có cùng mã yêu cầu): Bắt buộc là `high`, còn
 *   lại `medium`; người kiểm thử chọn lại được. Mã DEF cấp qua `.sdlc/counters.yaml` trong cùng commit.
 * - `changeDefectStatus`: chỉ nhận chuyển có trong sơ đồ DEF (ERR-DOC-01). Hoãn: người gọi giữ vai trò
 *   ký Trưởng nhóm kiểm thử của cổng 6 (mục 5.7), có lý do (ERR-S6-03). Không phải lỗi: có lý do, `decidedBy` là người gọi.
 *   Chờ kiểm thử lại: có `fixBuild`; hệ thống chạy một đợt SIT trên `fixBuild` gồm TC phát hiện lỗi và
 *   mọi TC có cùng mã yêu cầu (FR-S6-12), rồi TC phát hiện lỗi Đạt thì DEF sang Đã đóng, Không đạt thì
 *   về Đang sửa. Đã đóng bằng tay: TC phát hiện lỗi phải Đạt trên `fixBuild`; DEF từ UAT cần bước UAT
 *   đó Đạt trên `fixBuild` (ERR-S6-04).
 * - Lỗi lọt (BR-S6-22): DEF nguồn `uat` mà mã yêu cầu có ít nhất một TC Đạt trong SIT trên cùng bản
 *   build.
 *
 * Bước UAT được ghi `<mã UC>#<số bước>`, ví dụ `UC-16.1#3`.
 */
import { evidenceListOf } from './evidence.js';
import { formatCounters, readCounters } from '@sdlc-studio/core/docstore';
import { readCrs } from '@sdlc-studio/core/change';
import { commit, headCommit, readFileAt, type CommitFile, type Repo } from '@sdlc-studio/core/git';
import { err, ok, parseYamlValue, timestamp, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  projectCache,
  readEnvironments,
  type Actor,
  type OpenedProject,
  type ProjectContext,
  type TraceOptions,
} from '@sdlc-studio/core/project';
import { traceIndexAt } from '@sdlc-studio/core/trace';

import {
  BUILD_PATTERN,
  DECISION_REASON,
  DEF_CODE,
  DEFECT_REPRO,
  DEFECT_SOURCES,
  DEFECT_STATUSES,
  DEFECT_TITLE,
  SEVERITIES,
  type Defect,
  type DefectSource,
  type DefectStatus,
  type Severity,
  type TestRun,
  type UatResult,
} from './exec-model.js';
import { defectPath, formatDefect, nextDefectCode, readS6Exec } from './exec-store.js';
import { tcOutcome } from './outcome.js';
import type { TcPriority, TestCase } from './rules.js';
import { testCasesAt, testLeadSignRoles } from './routes.js';
import { executionOpen, startTestRun, type SitDeps } from './sit.js';
import { businessSignRoles } from './uat.js';

type Ctx = Pick<ProjectContext, 'paths' | 'clock' | 'commitOptions'>;

const author = (actor: Actor) => ({ name: actor.displayName, email: actor.email });
const BUILD = new RegExp(BUILD_PATTERN);
const LINE_BREAK = /\r\n|[\r\n]/g;

/** Chuyển trạng thái DEF hợp lệ (sơ đồ DEF ở mục 4 của DDD-06). */
export const DEFECT_TRANSITIONS: Readonly<Record<DefectStatus, readonly DefectStatus[]>> = {
  new: ['fixing', 'not_a_defect', 'deferred'],
  fixing: ['awaiting_retest', 'deferred'],
  awaiting_retest: ['closed', 'fixing'],
  deferred: ['fixing'],
  closed: [],
  not_a_defect: [],
};

/** DEF chặn UAT và cổng 6 (BR-S6-03, CHK-S6-05): mức Nghiêm trọng hoặc Cao, chưa Đã đóng hay Không phải lỗi. */
export const isBlocking = (d: Pick<Defect, 'severity' | 'status'>): boolean =>
  (d.severity === 'critical' || d.severity === 'high') &&
  d.status !== 'closed' &&
  d.status !== 'not_a_defect';

/** Bước UAT của DEF: `<mã UC>#<số bước>`. */
export const uatStepRef = (uc: string, step: number): string => `${uc}#${step}`;

export function parseUatStep(ref: string): { uc: string; step: number } | undefined {
  const m = /^(UC(?:-[A-Z0-9]+)?-[0-9]+(?:\.[0-9]+)?)#([1-9][0-9]*)$/.exec(ref);
  return m?.[1] && m[2] ? { uc: m[1], step: Number(m[2]) } : undefined;
}

/** Mức gợi ý theo BR-S6-25 từ ưu tiên của yêu cầu: Bắt buộc là Cao, còn lại Trung bình. */
export function suggestSeverity(priority: TcPriority | undefined): Severity {
  return priority === 'must' ? 'high' : 'medium';
}

const RANK: Readonly<Record<TcPriority, number>> = { must: 3, should: 2, could: 1 };

/** Ưu tiên dùng để gợi ý mức: của TC phát hiện, hoặc cao nhất trong các TC có cùng mã yêu cầu. */
export function priorityFor(
  tcs: readonly Pick<TestCase, 'code' | 'sources' | 'priority'>[],
  tc: string | undefined,
  requirement: string | undefined,
): TcPriority | undefined {
  const own = tcs.find((t) => t.code === tc)?.priority;
  if (own) return own;
  let best: TcPriority | undefined;
  for (const t of tcs) {
    if (requirement === undefined || !t.sources.includes(requirement) || !t.priority) continue;
    if (best === undefined || RANK[t.priority] > RANK[best]) best = t.priority;
  }
  return best;
}

/**
 * TC chạy lại khi DEF sang Chờ kiểm thử lại (FR-S6-12, BR-S6-07): TC phát hiện lỗi và mọi TC có cùng
 * mã yêu cầu, theo thứ tự tài liệu. Hàm thuần.
 */
export function retestScope(
  def: Pick<Defect, 'tc' | 'requirement'>,
  tcs: readonly Pick<TestCase, 'code' | 'sources'>[],
): string[] {
  return tcs
    .filter(
      (t) =>
        t.code === def.tc || (def.requirement !== undefined && t.sources.includes(def.requirement)),
    )
    .map((t) => t.code);
}

/**
 * Lỗi lọt từ SIT sang UAT (BR-S6-22): DEF nguồn `uat` mà mã yêu cầu có ít nhất một TC với kết quả
 * Đạt trên cùng bản build. Hàm thuần.
 */
export function isLeak(
  def: Pick<Defect, 'source' | 'requirement' | 'build'>,
  runs: readonly TestRun[],
  tcs: readonly Pick<TestCase, 'code' | 'sources'>[],
): boolean {
  const req = def.requirement;
  if (def.source !== 'uat' || req === undefined) return false;
  return tcs.some((t) => t.sources.includes(req) && tcOutcome(runs, t.code, def.build) === 'pass');
}

export function leakedDefects(
  defects: readonly Defect[],
  runs: readonly TestRun[],
  tcs: readonly Pick<TestCase, 'code' | 'sources'>[],
): string[] {
  return defects.filter((d) => isLeak(d, runs, tcs)).map((d) => d.code);
}

/**
 * Điều kiện đóng DEF (BR-S6-07, ERR-S6-04): TC phát hiện lỗi Đạt trên `fixBuild`; DEF không có TC
 * (từ UAT) cần bước UAT đó Đạt trên `fixBuild`; DEF từ NFR hiệu năng không đạt (`source =
 * performance`, không có TC, TSK-161) cần kết quả đo gần nhất của NFR trên `fixBuild` đạt
 * (`perfPassed`). Hàm thuần.
 */
export function closeProblem(
  def: Pick<Defect, 'code' | 'tc' | 'uatStep'> & Partial<Pick<Defect, 'source'>>,
  fixBuild: string | undefined,
  runs: readonly TestRun[],
  uat: readonly UatResult[],
  perfPassed = false,
): Result<void> {
  const fail = err('ERR-S6-04', { def: def.code, build: fixBuild ?? '' });
  if (fixBuild === undefined) return fail;
  if (def.tc !== undefined)
    return tcOutcome(runs, def.tc, fixBuild) === 'pass' ? ok(undefined) : fail;
  if (def.source === 'performance' && def.uatStep === undefined)
    return perfPassed ? ok(undefined) : fail;
  const at = def.uatStep === undefined ? undefined : parseUatStep(def.uatStep);
  if (at === undefined) return fail;
  const result = uat.find((u) => u.uc === at.uc && u.build === fixBuild);
  const step = result?.steps.find((s) => s.step === at.step);
  return step?.outcome === 'pass' ? ok(undefined) : fail;
}

function oneLine(raw: unknown): string {
  return typeof raw === 'string' ? raw.normalize('NFC').replace(LINE_BREAK, ' ').trim() : '';
}

/** Lý do quyết định 10 đến 2.000 ký tự (ERR-S6-03). */
export function decisionReasonOf(raw: unknown): Result<string> {
  const text = oneLine(raw);
  const n = [...text].length;
  return n >= DECISION_REASON.min && n <= DECISION_REASON.max
    ? ok(text)
    : err('ERR-S6-03', { min: DECISION_REASON.min, max: DECISION_REASON.max });
}

export interface CreateDefectInput {
  readonly title?: unknown;
  readonly tc?: unknown;
  readonly uatStep?: unknown;
  readonly requirement?: unknown;
  readonly outOfScope?: unknown;
  readonly crCode?: unknown;
  readonly build?: unknown;
  readonly severity?: unknown;
  readonly reproSteps?: unknown;
  readonly source?: unknown;
  readonly evidence?: unknown;
}

const optionalText = (raw: unknown): string | undefined => {
  const t = typeof raw === 'string' ? raw.trim() : '';
  return t === '' ? undefined : t;
};

async function existingCodes(
  ctx: Ctx,
  opened: OpenedProject,
  head: string,
  trace: TraceOptions,
): Promise<Result<Set<string>>> {
  const index = await traceIndexAt(
    { repo: opened.repo, commit: head },
    { ...trace, ...projectCache(ctx, opened) },
  );
  return index.ok ? ok(new Set(index.value.codes.map((c) => c.code))) : index;
}

/** `createDefect` (FR-S6-10, BR-S6-02, BR-S6-25). */
export async function createDefect(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  input: CreateDefectInput,
  trace: TraceOptions = {},
): Promise<Result<Defect>> {
  // DEF-P4-014 (FR-S6-14): DEF nguồn UAT ghi được bởi người giữ vai trò ký Người dùng nghiệp vụ của
  // cổng 6 (người ghi kết quả UAT ở SCR-63), ngoài người soạn.
  const editor = authorize(actor, 'document.edit');
  const allowed =
    editor.ok || input.source !== 'uat'
      ? editor
      : authorize(actor, 'gate.approve', { signRoles: businessSignRoles(opened.project.value) });
  if (!allowed.ok) return allowed;
  const build = optionalText(input.build);
  if (build === undefined || !BUILD.test(build)) return err('SYS-02', { field: 'build' });
  // DEF-P4-016: tiêu đề 5 đến 150 ký tự, bước tái hiện 10 đến 5.000 ký tự (SRS-06 mục 7.2).
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  if (title.length < DEFECT_TITLE.min || title.length > DEFECT_TITLE.max)
    return err('SYS-02', { field: 'title' });
  const reproSteps = typeof input.reproSteps === 'string' ? input.reproSteps.trim() : '';
  if (reproSteps.length < DEFECT_REPRO.min || reproSteps.length > DEFECT_REPRO.max)
    return err('SYS-02', { field: 'reproSteps' });
  const source = input.source;
  if (!DEFECT_SOURCES.includes(source as DefectSource)) return err('SYS-02', { field: 'source' });
  if (input.severity !== undefined && !SEVERITIES.includes(input.severity as Severity))
    return err('SYS-02', { field: 'severity' });
  if (input.outOfScope !== undefined && typeof input.outOfScope !== 'boolean')
    return err('SYS-02', { field: 'outOfScope' });
  const outOfScope = input.outOfScope === true;
  const tc = optionalText(input.tc);
  const uatStep = optionalText(input.uatStep);
  if (uatStep !== undefined && parseUatStep(uatStep) === undefined)
    return err('SYS-02', { field: 'uatStep' });
  const requirement = optionalText(input.requirement);
  const crCode = optionalText(input.crCode);
  if (
    input.evidence !== undefined &&
    (!Array.isArray(input.evidence) || input.evidence.some((e) => typeof e !== 'string'))
  )
    return err('SYS-02', { field: 'evidence' });

  for (let attempt = 1; ; attempt += 1) {
    const head = await headCommit(opened.repo);
    if (!head.ok) return head;
    const open = await executionOpen(opened, head.value);
    if (!open.ok) return open;
    const tcs = await testCasesAt(ctx, opened, head.value);
    if (!tcs.ok) return tcs;
    if (tc !== undefined && !tcs.value.some((t) => t.code === tc))
      return err('SYS-02', { field: 'tc', value: tc });
    // Bằng chứng là tệp đã có dưới thư mục bằng chứng (TSK-146).
    const ev = await evidenceListOf(opened.repo, head.value, input.evidence);
    if (!ev.ok) return ev;
    const evidence = ev.value;
    // BR-S6-02, ERR-S6-05: mã yêu cầu đang có, hoặc "ngoài yêu cầu" kèm CR đang có.
    if (outOfScope) {
      const crs = await readCrs(opened.repo, head.value);
      if (!crs.ok) return crs;
      if (crCode === undefined || !crs.value.some((c) => c.record.code === crCode))
        return err('ERR-S6-05', { crCode: crCode ?? '' });
    } else {
      const codes = await existingCodes(ctx, opened, head.value, trace);
      if (!codes.ok) return codes;
      if (requirement === undefined || !codes.value.has(requirement))
        return err('ERR-S6-05', { requirement: requirement ?? '' });
    }
    const [exec, counters] = await Promise.all([
      readS6Exec(opened.repo, head.value),
      readCounters(opened.repo, head.value),
    ]);
    if (!exec.ok) return exec;
    if (!counters.ok) return counters;
    const code = nextDefectCode(exec.value.data.defects, counters.value.counters['DEF'] ?? 0);
    const severity =
      (input.severity as Severity | undefined) ??
      suggestSeverity(priorityFor(tcs.value, tc, requirement));
    const at = timestamp(ctx.clock);
    const defect: Defect = {
      code,
      title,
      ...(tc === undefined ? {} : { tc }),
      ...(uatStep === undefined ? {} : { uatStep }),
      ...(!outOfScope && requirement !== undefined ? { requirement } : {}),
      outOfScope,
      ...(outOfScope && crCode !== undefined ? { crCode } : {}),
      build,
      severity,
      reproSteps,
      ...(evidence === undefined || evidence.length === 0 ? {} : { evidence }),
      status: 'new',
      source: source as DefectSource,
      history: [{ at, by: actor.userId, from: '', to: 'new' }],
    };
    const done = await commit(
      opened.repo,
      {
        files: [
          {
            path: '.sdlc/counters.yaml',
            content: formatCounters({ ...counters.value.counters, DEF: Number(code.slice(4)) }),
            baseBlobHash: counters.value.blobHash,
          },
          { path: defectPath(code), content: formatDefect(defect), baseBlobHash: '' },
        ],
        message: `Tạo ${code}`,
        trailers: { 'Sdlc-Action': 's6.defect.create' },
        author: author(actor),
      },
      ctx.commitOptions,
    );
    if (done.ok) return ok(defect);
    if (done.error.code !== 'ERR-DOC-02' || attempt >= 5) return done;
  }
}

export interface DefectFilter {
  readonly status?: unknown;
  readonly severity?: unknown;
}

/** `listDefects` (FR-S6-10): sổ lỗi tại đầu nhánh theo mã, lọc theo trạng thái và mức. */
export async function listDefects(
  opened: OpenedProject,
  actor: Actor,
  filter: DefectFilter = {},
): Promise<Result<Defect[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const status = optionalText(filter.status);
  const severity = optionalText(filter.severity);
  if (status !== undefined && !DEFECT_STATUSES.includes(status as DefectStatus))
    return err('SYS-02', { field: 'status' });
  if (severity !== undefined && !SEVERITIES.includes(severity as Severity))
    return err('SYS-02', { field: 'severity' });
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const exec = await readS6Exec(opened.repo, head.value);
  if (!exec.ok) return exec;
  return ok(
    exec.value.data.defects.filter(
      (d) =>
        (status === undefined || d.status === status) &&
        (severity === undefined || d.severity === severity),
    ),
  );
}

export interface ChangeStatusInput {
  readonly to?: unknown;
  readonly decisionReason?: unknown;
  readonly fixBuild?: unknown;
}

const DEF_PATTERN = new RegExp(DEF_CODE);

/** Hồ sơ kết quả đo của một bản build ở giai đoạn 7 (`.sdlc/stages/S7/perf/<bản build>.yaml`). */
export const perfResultsPath = (build: string): string => `.sdlc/stages/S7/perf/${build}.yaml`;

/**
 * Kết quả đo gần nhất của `nfr` trên `build` có đạt không (đọc tệp hồ sơ của giai đoạn 7 tại `commit`,
 * không nhập gói giai đoạn 7). Tệp chưa có hoặc sai dạng: không đạt.
 */
export async function perfPassedAt(
  repo: Repo,
  commitRef: string,
  build: string,
  nfr: string | undefined,
): Promise<boolean> {
  if (nfr === undefined || !BUILD.test(build)) return false;
  const file = await readFileAt(repo, commitRef, perfResultsPath(build));
  if (!file.ok) return false;
  const parsed = parseYamlValue(file.value.content, perfResultsPath(build));
  const results = parsed.ok ? (parsed.value as { results?: unknown } | null)?.results : undefined;
  if (!Array.isArray(results)) return false;
  const mine = (results as { nfr?: unknown; at?: unknown; passed?: unknown }[])
    .filter((r) => r.nfr === nfr && typeof r.at === 'string')
    .sort((a, b) => String(a.at).localeCompare(String(b.at)));
  return mine.at(-1)?.passed === true;
}

/** Một lần chuyển, đã kiểm. Hàm thuần trên DEF và dữ liệu thực thi. */
export function nextDefect(
  def: Defect,
  input: ChangeStatusInput,
  actor: Pick<Actor, 'userId'>,
  at: string,
  exec: {
    readonly runs: readonly TestRun[];
    readonly uat: readonly UatResult[];
    /** Với DEF nguồn hiệu năng: kết quả đo của NFR trên bản build sửa đạt (TSK-161). */
    readonly perfPassed?: boolean;
  },
): Result<Defect> {
  const to = input.to as DefectStatus;
  if (!DEFECT_STATUSES.includes(to) || !DEFECT_TRANSITIONS[def.status].includes(to))
    return err('ERR-DOC-01', { def: def.code, from: def.status, to: String(input.to ?? '') });
  let next: Defect = {
    ...def,
    status: to,
    history: [...def.history, { at, by: actor.userId, from: def.status, to }],
  };
  if (to === 'deferred' || to === 'not_a_defect') {
    const reason = decisionReasonOf(input.decisionReason);
    if (!reason.ok) return reason;
    next = { ...next, decisionReason: reason.value, decidedBy: actor.userId };
  }
  if (to === 'awaiting_retest') {
    const fix = optionalText(input.fixBuild);
    if (fix === undefined || !BUILD.test(fix)) return err('SYS-02', { field: 'fixBuild' });
    next = { ...next, fixBuild: fix };
  }
  if (to === 'closed') {
    const fix = optionalText(input.fixBuild) ?? def.fixBuild;
    const closing = closeProblem(def, fix, exec.runs, exec.uat, exec.perfPassed);
    if (!closing.ok) return closing;
    next = { ...next, ...(fix === undefined ? {} : { fixBuild: fix }) };
  }
  if (to === 'fixing' && def.status === 'deferred') {
    // Mở lại: quyết định Hoãn không còn hiệu lực.
    next = Object.fromEntries(
      Object.entries(next).filter(([k]) => k !== 'decisionReason' && k !== 'decidedBy'),
    ) as unknown as Defect;
  }
  return ok(next);
}

export interface ChangeStatusOutput {
  readonly defect: Defect;
  /** Đợt SIT kiểm thử lại (FR-S6-12), khi có. */
  readonly retestRun?: number;
  /** Lý do không chạy được đợt kiểm thử lại; DEF giữ ở Chờ kiểm thử lại. */
  readonly retestProblem?: string;
}

async function writeDefect(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  defect: Defect,
  base: string | undefined,
  message: string,
): Promise<Result<void>> {
  const file: CommitFile = {
    path: defectPath(defect.code),
    content: formatDefect(defect),
    ...(base === undefined ? {} : { baseBlobHash: base }),
  };
  const done = await commit(
    opened.repo,
    {
      files: [file],
      message,
      trailers: { 'Sdlc-Action': 's6.defect.status' },
      author: author(actor),
    },
    ctx.commitOptions,
  );
  return done.ok ? ok(undefined) : done;
}

/**
 * `changeDefectStatus` (FR-S6-11, FR-S6-12). Hoãn cần vai trò ký Trưởng nhóm kiểm thử (`gate.approve`),
 * chuyển khác cần quyền người soạn. Sang Chờ kiểm thử lại có TC phát hiện lỗi thì chạy đợt SIT kiểm thử
 * lại trên `fixBuild` ở môi trường SIT đầu tiên có địa chỉ, rồi chuyển tiếp theo kết quả.
 */
export async function changeDefectStatus(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  code: string,
  input: ChangeStatusInput,
  deps: SitDeps = {},
  progress: (message: string) => void = () => {},
  signal?: AbortSignal,
): Promise<Result<ChangeStatusOutput>> {
  const allowed =
    input.to === 'deferred'
      ? authorize(actor, 'gate.approve', { signRoles: testLeadSignRoles(opened.project.value) })
      : authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  if (!DEF_PATTERN.test(code)) return err('SYS-02', { field: 'def' });
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const open = await executionOpen(opened, head.value);
  if (!open.ok) return open;
  const exec = await readS6Exec(opened.repo, head.value);
  if (!exec.ok) return exec;
  const def = exec.value.data.defects.find((d) => d.code === code);
  if (def === undefined) return err('SYS-03', { def: code });
  const fix = optionalText(input.fixBuild) ?? def.fixBuild;
  const perfPassed =
    input.to === 'closed' && def.source === 'performance' && fix !== undefined
      ? await perfPassedAt(opened.repo, head.value, fix, def.requirement)
      : false;
  const next = nextDefect(def, input, actor, timestamp(ctx.clock), {
    ...exec.value.data,
    perfPassed,
  });
  if (!next.ok) return next;
  const written = await writeDefect(
    ctx,
    opened,
    actor,
    next.value,
    exec.value.blobs.get(defectPath(code)),
    `${code}: ${def.status} → ${next.value.status}`,
  );
  if (!written.ok) return written;
  const tc = next.value.tc;
  if (next.value.status !== 'awaiting_retest' || tc === undefined)
    return ok({ defect: next.value });
  return retest(ctx, opened, actor, { ...next.value, tc }, deps, progress, signal);
}

/** Đợt kiểm thử lại của DEF vừa sang Chờ kiểm thử lại, rồi Đã đóng hoặc Đang sửa theo TC phát hiện. */
async function retest(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  def: Defect & { readonly tc: string },
  deps: SitDeps,
  progress: (message: string) => void,
  signal?: AbortSignal,
): Promise<Result<ChangeStatusOutput>> {
  const fixBuild = def.fixBuild ?? '';
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const [envs, tcs] = await Promise.all([
    readEnvironments(opened.repo, head.value),
    testCasesAt(ctx, opened, head.value),
  ]);
  if (!envs.ok) return envs;
  if (!tcs.ok) return tcs;
  const env = envs.value.find((e) => e.kind === 'sit' && e.address !== undefined);
  const stay = (problem: string): Result<ChangeStatusOutput> => {
    progress(`${def.code}: chưa chạy được kiểm thử lại (${problem})`);
    return ok({ defect: def, retestProblem: problem });
  };
  if (env === undefined) return stay('ERR-S6-01');
  progress(`${def.code}: kiểm thử lại trên bản build ${fixBuild}`);
  const run = await startTestRun(
    ctx,
    opened,
    actor,
    { build: fixBuild, environment: env.name, testCases: retestScope(def, tcs.value) },
    deps,
    progress,
    signal,
  );
  if (!run.ok) return stay(run.error.code);
  const after = await readS6Exec(opened.repo, 'HEAD');
  if (!after.ok) return after;
  const outcome = tcOutcome(after.value.data.runs, def.tc, fixBuild);
  if (outcome !== 'pass' && outcome !== 'fail')
    return ok({ defect: def, retestRun: run.value.seq });
  const to: DefectStatus = outcome === 'pass' ? 'closed' : 'fixing';
  const next = nextDefect(def, { to, fixBuild }, actor, timestamp(ctx.clock), after.value.data);
  if (!next.ok) return next;
  const written = await writeDefect(
    ctx,
    opened,
    actor,
    next.value,
    after.value.blobs.get(defectPath(def.code)),
    `${def.code}: kiểm thử lại trong đợt ${run.value.seq} → ${to}`,
  );
  return written.ok ? ok({ defect: next.value, retestRun: run.value.seq }) : written;
}
