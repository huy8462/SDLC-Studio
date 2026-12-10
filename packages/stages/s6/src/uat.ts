/**
 * Kịch bản UAT và kết quả UAT (mục 2.1, 5.6 của DDD-06; FR-S6-13, FR-S6-14, FR-S6-20, FR-S6-21;
 * BR-S6-03; TSK-137).
 *
 * Kịch bản UAT là tài liệu `docs/TEST/kich-ban-uat.<ngôn ngữ>.md` (template `uat@1`) do tác tử
 * `test-design` soạn: mỗi UC một mục có tiêu đề ghi mã UC, bảng bước gồm số thứ tự, mô tả, kết quả mong
 * đợi, FR. `readUatScripts` đọc bảng đó (hàm thuần).
 *
 * - `startUat(uc, build)`: còn DEF mức Nghiêm trọng hoặc Cao chưa Đã đóng hay Không phải lỗi thì
 *   ERR-S6-02 kèm danh sách mã (BR-S6-03). Trả kết quả đã ghi của UC trên bản build, hoặc một kết quả
 *   rỗng (chưa ghi gì vào repo).
 * - `saveUatResult(uc, build, steps)`: cùng điều kiện; bước Không đạt cần nhận xét (ERR-S6-06); số bước
 *   phải có trong kịch bản (SYS-02). Ghép với kết quả đã ghi theo số bước, một commit `s6.uat.save`.
 *
 * Quyền (mục 5.7): ghi kết quả UAT cần người ký giữ vai trò ký Người dùng nghiệp vụ của cổng 6 (vai trò
 * ký của cổng 6 có chữ "nghiệp vụ"/"business"; không có thì mọi vai trò ký của cổng 6).
 */
import { evidenceListOf } from './evidence.js';
import { Buffer } from 'node:buffer';

import { loadDocumentFiles } from '@sdlc-studio/core/docstore';
import { commit, headCommit, readBlobs } from '@sdlc-studio/core/git';
import { err, ok, timestamp, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  projectCache,
  type Actor,
  type OpenedProject,
  type Project,
  type ProjectContext,
} from '@sdlc-studio/core/project';

import { isBlocking } from './defects.js';
import { BUILD_PATTERN, UC_CODE, type StepResult, type UatResult } from './exec-model.js';
import { formatUatResult, readS6Exec, uatPath } from './exec-store.js';
import { manualSteps } from './outcome.js';
import { executionOpen } from './sit.js';

type Ctx = Pick<ProjectContext, 'paths' | 'clock' | 'commitOptions'>;

const author = (actor: Actor) => ({ name: actor.displayName, email: actor.email });
const BUILD = new RegExp(BUILD_PATTERN);
const UC_IN = new RegExp(UC_CODE.slice(1, -1));
const UC_EXACT = new RegExp(UC_CODE);

/** Tệp kịch bản UAT trong `docs/TEST/`. */
export const UAT_DOC = /^docs\/TEST\/kich-ban-uat\.(vi|en)\.md$/;

export interface UatStepSpec {
  readonly step: number;
  readonly description: string;
  readonly expected: string;
  readonly frs: readonly string[];
}

export interface UatScript {
  readonly uc: string;
  readonly title: string;
  readonly steps: readonly UatStepSpec[];
}

const cells = (line: string): string[] =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());

/**
 * Kịch bản UAT của một tài liệu: mỗi tiêu đề mục có mã UC mở một kịch bản; dòng bảng có ô đầu là số
 * nguyên dương là một bước (mô tả, kết quả mong đợi, FR ở ba ô kế tiếp). UC lặp lại lấy lần đầu.
 */
export function readUatScripts(text: string): UatScript[] {
  const out: { uc: string; title: string; steps: UatStepSpec[] }[] = [];
  let current: (typeof out)[number] | undefined;
  let fence = false;
  for (const line of text.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (fence) continue;
    const heading = /^#{2,4}\s+(.*)$/.exec(line);
    if (heading) {
      const title = (heading[1] ?? '').trim();
      const uc = UC_IN.exec(title)?.[0];
      current = undefined;
      if (uc !== undefined && !out.some((s) => s.uc === uc)) {
        current = { uc, title, steps: [] };
        out.push(current);
      }
      continue;
    }
    if (current === undefined || !line.trim().startsWith('|')) continue;
    const [n, description = '', expected = '', fr = ''] = cells(line);
    if (!/^[1-9][0-9]*$/.test(n ?? '')) continue;
    const step = Number(n);
    if (current.steps.some((s) => s.step === step)) continue;
    current.steps.push({
      step,
      description,
      expected,
      frs: [...new Set(fr.match(/FR(?:-[A-Z0-9]+)?-[0-9]+(?:\.[0-9]+)?/g) ?? [])],
    });
  }
  return out.map((s) => ({ ...s, steps: [...s.steps].sort((a, b) => a.step - b.step) }));
}

/** Kịch bản UAT tại `at`: tài liệu kịch bản UAT ngôn ngữ gốc. */
export async function uatScriptsAt(
  ctx: Pick<ProjectContext, 'paths'>,
  opened: OpenedProject,
  at: string,
): Promise<Result<UatScript[]>> {
  const files = await loadDocumentFiles(
    { repo: opened.repo, commit: at },
    projectCache(ctx, opened),
  );
  if (!files.ok) return files;
  const docs = files.value
    .filter((f) => UAT_DOC.test(f.path) && !f.meta.translationOf)
    .sort((a, b) => a.path.localeCompare(b.path));
  const blobs = await readBlobs(
    opened.repo,
    docs.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  const out: UatScript[] = [];
  for (const b of blobs.value)
    for (const s of readUatScripts(Buffer.from(b).toString('utf8')))
      if (!out.some((x) => x.uc === s.uc)) out.push(s);
  return ok(out);
}

const BUSINESS = /nghiệp vụ|business/i;

/** Vai trò ký được ghi kết quả UAT: vai trò ký Người dùng nghiệp vụ của cổng 6. Hàm thuần. */
export function businessSignRoles(project: Pick<Project, 'gates'>): string[] {
  const roles = project.gates.find((g) => g.gate === 6)?.signRoles ?? [];
  const business = roles.filter((r) => BUSINESS.test(r));
  return business.length > 0 ? business : [...roles];
}

/** Ghép kết quả từng bước mới vào kết quả đã ghi theo số bước. Hàm thuần. */
export function mergeSteps(old: readonly StepResult[], fresh: readonly StepResult[]): StepResult[] {
  const byStep = new Map(old.map((s) => [s.step, s]));
  for (const s of fresh) byStep.set(s.step, s);
  return [...byStep.values()].sort((a, b) => a.step - b.step);
}

export interface UatOverview {
  readonly scripts: readonly UatScript[];
  readonly results: readonly UatResult[];
}

/** `listUatResults` (FR-S6-13): kịch bản UAT và kết quả đã ghi, lọc theo bản build. */
export async function listUatResults(
  ctx: Pick<ProjectContext, 'paths'>,
  opened: OpenedProject,
  actor: Actor,
  build?: unknown,
): Promise<Result<UatOverview>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const b = typeof build === 'string' && build.trim() !== '' ? build.trim() : undefined;
  if (b !== undefined && !BUILD.test(b)) return err('SYS-02', { field: 'build' });
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const [scripts, exec] = await Promise.all([
    uatScriptsAt(ctx, opened, head.value),
    readS6Exec(opened.repo, head.value),
  ]);
  if (!scripts.ok) return scripts;
  if (!exec.ok) return exec;
  return ok({
    scripts: scripts.value,
    results: exec.value.data.uat.filter((u) => b === undefined || u.build === b),
  });
}

interface UatContext {
  readonly head: string;
  readonly script: UatScript;
  readonly build: string;
  readonly existing?: UatResult;
  readonly base?: string;
}

/** Điều kiện chung của `startUat` và `saveUatResult`. */
async function uatContext(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  uc: string,
  rawBuild: unknown,
): Promise<Result<UatContext>> {
  const allowed = authorize(actor, 'gate.approve', {
    signRoles: businessSignRoles(opened.project.value),
  });
  if (!allowed.ok) return allowed;
  if (!UC_EXACT.test(uc)) return err('SYS-02', { field: 'uc' });
  const build = typeof rawBuild === 'string' ? rawBuild.trim() : '';
  if (!BUILD.test(build)) return err('SYS-02', { field: 'build' });
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const open = await executionOpen(opened, head.value);
  if (!open.ok) return open;
  const [scripts, exec] = await Promise.all([
    uatScriptsAt(ctx, opened, head.value),
    readS6Exec(opened.repo, head.value),
  ]);
  if (!scripts.ok) return scripts;
  if (!exec.ok) return exec;
  const script = scripts.value.find((s) => s.uc === uc);
  if (script === undefined) return err('SYS-03', { uc });
  // BR-S6-03, ERR-S6-02: tiêu chí ra SIT.
  const blocking = exec.value.data.defects.filter(isBlocking).map((d) => d.code);
  if (blocking.length > 0) return err('ERR-S6-02', { defects: blocking.join(', ') });
  const existing = exec.value.data.uat.find((u) => u.uc === uc && u.build === build);
  const base = exec.value.blobs.get(uatPath(uc, build));
  return ok({
    head: head.value,
    script,
    build,
    ...(existing === undefined ? {} : { existing }),
    ...(base === undefined ? {} : { base }),
  });
}

/** `startUat` (FR-S6-20, BR-S6-03). */
export async function startUat(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  uc: string,
  build: unknown,
): Promise<Result<UatResult>> {
  const c = await uatContext(ctx, opened, actor, uc, build);
  if (!c.ok) return c;
  return ok(
    c.value.existing ?? {
      uc,
      build: c.value.build,
      steps: [],
      recordedBy: actor.userId,
      recordedAt: timestamp(ctx.clock),
    },
  );
}

/** `saveUatResult` (FR-S6-14, FR-S6-21, ERR-S6-06). */
export async function saveUatResult(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  uc: string,
  build: unknown,
  stepsInput: unknown,
  evidenceInput?: unknown,
): Promise<Result<UatResult>> {
  const steps = manualSteps(stepsInput);
  if (!steps.ok) return steps;
  const c = await uatContext(ctx, opened, actor, uc, build);
  if (!c.ok) return c;
  const known = new Set(c.value.script.steps.map((s) => s.step));
  const stray = steps.value.find((s) => !known.has(s.step));
  if (stray !== undefined) return err('SYS-02', { field: 'steps.step', step: stray.step });
  const ev = await evidenceListOf(opened.repo, c.value.head, evidenceInput);
  if (!ev.ok) return ev;
  const evidence = ev.value ?? c.value.existing?.evidence ?? [];
  const result: UatResult = {
    uc,
    build: c.value.build,
    steps: mergeSteps(c.value.existing?.steps ?? [], steps.value),
    ...(evidence.length === 0 ? {} : { evidence: [...evidence] }),
    recordedBy: actor.userId,
    recordedAt: timestamp(ctx.clock),
  };
  const done = await commit(
    opened.repo,
    {
      files: [
        {
          path: uatPath(uc, c.value.build),
          content: formatUatResult(result),
          baseBlobHash: c.value.base ?? '',
        },
      ],
      message: `Kết quả UAT ${uc} trên bản build ${c.value.build}`,
      trailers: { 'Sdlc-Action': 's6.uat.save' },
      author: author(actor),
    },
    ctx.commitOptions,
  );
  return done.ok ? ok(result) : done;
}

/** UAT của UC trên bản build có kết quả cho mọi bước của kịch bản (CHK-S6-07). Hàm thuần. */
export function uatComplete(script: UatScript, result: UatResult | undefined): boolean {
  if (result === undefined) return false;
  const done = new Set(result.steps.map((s) => s.step));
  return script.steps.length > 0 && script.steps.every((s) => done.has(s.step));
}
