/**
 * Sửa một màn hình bằng lời (mục 5.7 của DDD-04; FR-S4-10; UC-14.5; TSK-101).
 *
 * `reviseScreen(scr, instruction)` chạy tác tử `revise` với đối tượng là mã SCR. Phạm vi ghi của một
 * đơn vị: thư mục `docs/UIUX/prototype/<SCR>/` và các dòng có `scr` bằng SCR đó trong `screens.yaml`.
 * Trước khi lõi kiểm và commit đơn vị (`beforeUnit`), `checkReviseUnit` loại phần sửa ngoài phạm vi
 * (`tokens.json`, `tokens.css`, màn hình khác, dòng của SCR khác trong `screens.yaml`, tệp khác) và
 * giữ phần của SCR được chọn, trả cảnh báo ERR-S4-05 (DEF-P4-008); tệp màn hình sai quy ước của mục
 * 2.2 làm cả đơn vị bị loại với SYS-02.
 *
 * Các hàm đọc ghi trong cây phụ ở đây dùng chung cho `agents.ts`.
 */
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import {
  OUT_OF_SCOPE,
  revertPaths,
  startRun,
  type AgentDeps,
  type DefinitionContext,
  type RunProject,
  type StartedRun,
  type UnitWarning,
} from '@sdlc-studio/core/agent';
import { git, listFiles, worktreeChanges, type WorktreeChange } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import type { Actor } from '@sdlc-studio/core/project';

import { describeProblem, screenFileProblems, SCR_DIR } from './import.js';
import { validateTokensFile, type DesignTokensFile, type ScreenDesign } from './model.js';
import {
  formatScreens,
  PROTOTYPE_DIR,
  readS4Data,
  s4DataFrom,
  S4_FILES,
  UIUX_DIR,
} from './store.js';

/** Loại tác tử sửa một màn hình. */
export const REVISE_AGENT = 'revise';
/** Độ dài yêu cầu sửa màn hình (trường 4 của SCR-50 ở mục 7.2 của SRS-04). */
export const REVISE_INSTRUCTION = { min: 5, max: 2000 } as const;
/** Mã lỗi khi tác tử sửa ngoài phạm vi một màn hình. */
export const REVISE_OUT_OF_SCOPE = 'ERR-S4-05';

// ---------------------------------------------------------------- tệp trong cây phụ

/**
 * Phần đầu (tương đối với `dir`) của `path` là liên kết tượng trưng; không có thì `undefined`. Tệp do
 * tác tử ghi không được là liên kết (ERR-PRJ-05, mục 5.6 của DDD-00).
 */
export function symlinkOn(dir: string, path: string): string | undefined {
  const parts = path.split('/').filter((p) => p !== '' && p !== '.');
  for (let i = 1; i <= parts.length; i++) {
    const sub = parts.slice(0, i).join('/');
    let link: boolean;
    try {
      link = lstatSync(join(dir, sub)).isSymbolicLink();
    } catch {
      return undefined;
    }
    if (link) return sub;
  }
  return undefined;
}

/** Văn bản tệp trên đĩa của cây phụ; không có, hoặc đi qua liên kết tượng trưng, thì `undefined`. */
export function diskText(dir: string, path: string): string | undefined {
  if (symlinkOn(dir, path) !== undefined) return undefined;
  const abs = join(dir, path);
  return existsSync(abs) ? readFileSync(abs, 'utf8') : undefined;
}

/** Văn bản của tệp ở commit đầu của cây phụ `dir` (trước đơn vị đang kiểm); không có thì `undefined`. */
export async function headText(dir: string, path: string): Promise<string | undefined> {
  const out = await git(dir, ['show', `HEAD:${path}`]);
  return out.ok ? out.value.toString('utf8') : undefined;
}

/** Ghi tệp trong cây phụ; đường dẫn đi qua liên kết tượng trưng thì ERR-PRJ-05, không ghi. */
export function writeInside(dir: string, path: string, text: string): Result<void> {
  const linked = symlinkOn(dir, path);
  if (linked !== undefined)
    return err(OUT_OF_SCOPE, { files: linked, reason: `${linked} là liên kết tượng trưng` });
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), text);
  return ok(undefined);
}

/** Dòng của `screens.yaml` từ văn bản; không có tệp thì rỗng; sai lược đồ là ERR-TRC-01. */
export function screensOf(text: string | undefined): Result<readonly ScreenDesign[]> {
  if (text === undefined) return ok([]);
  const data = s4DataFrom(new Map([[S4_FILES.screens, text]]));
  return data.ok ? ok(data.value.screens) : data;
}

/** Bộ quy chuẩn từ văn bản `tokens.json`; không có hoặc không đọc được thì `undefined`. */
export function tokensOf(text: string | undefined): DesignTokensFile | undefined {
  if (text === undefined) return undefined;
  try {
    const v = validateTokensFile(JSON.parse(text) as unknown, { file: S4_FILES.tokens });
    return v.ok ? v.value : undefined;
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------- phạm vi một SCR

/** Thư mục của SCR trong repo: `docs/UIUX/prototype/<SCR>/`. */
export const scrDir = (scr: string): string => `${PROTOTYPE_DIR}/${scr}/`;

const rowKey = (s: ScreenDesign) => JSON.stringify(s);

/**
 * Thay đổi ngoài phạm vi của một đơn vị `revise` trên SCR `scr` (mục 5.7): tệp đổi phải nằm trong
 * `docs/UIUX/prototype/<scr>/` hoặc là `screens.yaml`; trong `screens.yaml` chỉ dòng có `scr` bằng SCR
 * được chọn khác trước (dòng của SCR khác giữ nguyên nội dung và thứ tự), và dòng của SCR đó trỏ tới
 * tệp trong thư mục của nó. Trả danh sách mô tả (rỗng là đạt). Hàm thuần.
 */
export function reviseScopeProblems(
  scr: string,
  changes: readonly Pick<WorktreeChange, 'path'>[],
  before: readonly ScreenDesign[],
  after: readonly ScreenDesign[],
): string[] {
  const out: string[] = [];
  const dir = scrDir(scr);
  for (const c of changes) {
    if (c.path.startsWith(dir) || c.path === S4_FILES.screens) continue;
    out.push(c.path);
  }
  if (changes.some((c) => c.path === S4_FILES.screens)) {
    const others = (rows: readonly ScreenDesign[]) => rows.filter((s) => s.scr !== scr).map(rowKey);
    const was = others(before);
    const now = others(after);
    if (was.length !== now.length || was.some((k, i) => now[i] !== k))
      out.push(`${S4_FILES.screens} (dòng của SCR khác)`);
    const outside = after.filter((s) => s.scr === scr && !s.file.startsWith(`prototype/${scr}/`));
    if (outside.length > 0)
      out.push(
        `${S4_FILES.screens} (dòng của ${scr} trỏ ra ngoài thư mục: ${outside.map((s) => s.file).join(', ')})`,
      );
  }
  return out;
}

/**
 * Kiểm một đơn vị của `revise` trong cây phụ `dir` (`beforeUnit`): phạm vi (`reviseScopeProblems`,
 * ERR-S4-05 kèm `files`); `screens.yaml` đúng lược đồ (ERR-TRC-01); tệp mới hoặc sửa trong thư mục
 * của SCR đúng quy ước tệp màn hình, kể cả giá trị CSS trong bộ quy chuẩn (SYS-02 kèm `reason`).
 */
export async function checkReviseUnit(
  dir: string,
  scr: string,
  // eslint-disable-next-line @typescript-eslint/no-invalid-void-type -- Result<void> của hàm cũ vẫn hợp lệ
): Promise<Result<void | UnitWarning>> {
  const changes = await worktreeChanges(dir);
  if (!changes.ok) return changes;
  const touchesScreens = changes.value.some((c) => c.path === S4_FILES.screens);
  let before: readonly ScreenDesign[] = [];
  let after: readonly ScreenDesign[] = [];
  if (touchesScreens) {
    const b = screensOf(await headText(dir, S4_FILES.screens));
    if (!b.ok) return b;
    const a = screensOf(diskText(dir, S4_FILES.screens));
    if (!a.ok) return a;
    before = b.value;
    after = a.value;
  }
  const offending = reviseScopeProblems(scr, changes.value, before, after);
  // DEF-P4-008 (ERR-S4-05 "Loại phần sửa ngoài phạm vi"): hoàn nguyên phần ngoài phạm vi, giữ phần
  // của SCR được chọn; lõi commit phần còn lại kèm cảnh báo, hoặc loại đơn vị khi không còn gì.
  if (offending.length > 0) {
    const dir0 = scrDir(scr);
    const revert = changes.value
      .filter((c) => !c.path.startsWith(dir0) && c.path !== S4_FILES.screens)
      .map((c) => c.path);
    if (touchesScreens && offending.some((o) => o.startsWith(`${S4_FILES.screens} (`))) {
      const own = after.filter((s) => s.scr === scr && s.file.startsWith(`prototype/${scr}/`));
      const at = before.findIndex((s) => s.scr === scr);
      const others = before.filter((s) => s.scr !== scr);
      const pos = at < 0 ? others.length : before.slice(0, at).filter((s) => s.scr !== scr).length;
      const merged = [...others.slice(0, pos), ...own, ...others.slice(pos)];
      const unchanged =
        merged.length === before.length &&
        merged.every((s, i) => rowKey(s) === rowKey(before[i] as ScreenDesign));
      if (unchanged) revert.push(S4_FILES.screens);
      else {
        const w = writeInside(dir, S4_FILES.screens, formatScreens(merged));
        if (!w.ok) return w;
      }
    }
    const reverted = await revertPaths(dir, revert);
    if (!reverted.ok) return reverted;
    const left = await worktreeChanges(dir);
    if (!left.ok) return left;
    const kept = await checkConventions(dir, scr, left.value);
    if (!kept.ok) return kept;
    return ok({ code: REVISE_OUT_OF_SCOPE, detail: `scr: ${scr}; files: ${offending.join(', ')}` });
  }
  return checkConventions(dir, scr, changes.value);
}

/** Tệp mới hoặc sửa trong thư mục của SCR đúng quy ước tệp màn hình (SYS-02 kèm `reason`). */
async function checkConventions(
  dir: string,
  scr: string,
  changes: readonly WorktreeChange[],
): Promise<Result<void>> {
  const tokens = tokensOf(await headText(dir, S4_FILES.tokens));
  const problems = changes
    .filter((c) => c.kind !== 'deleted' && c.path.startsWith(scrDir(scr)))
    .flatMap((c) =>
      screenFileProblems(c.path.slice(UIUX_DIR.length + 1), diskText(dir, c.path) ?? '', tokens),
    );
  if (problems.length > 0)
    return err('SYS-02', {
      file: problems[0]?.file ?? '',
      reason: problems.slice(0, 20).map(describeProblem).join('; '),
    });
  return ok(undefined);
}

// ---------------------------------------------------------------- điều kiện trước, khởi chạy

/** Bộ quy chuẩn ở trạng thái Đã duyệt tại commit của lần chạy; chưa thì ERR-S4-01. */
export async function tokensApproved(
  ctx: Pick<DefinitionContext, 'repo' | 'commit'>,
): Promise<Result<void>> {
  const read = await readS4Data(ctx.repo, ctx.commit);
  if (!read.ok) return read;
  return read.value.data.tokensApproved ? ok(undefined) : err('ERR-S4-01', {});
}

/**
 * SCR là đối tượng của lần chạy `revise`: mã dạng `SCR-nn` (SYS-02) và đã có thiết kế, tức có dòng
 * trong `screens.yaml` hoặc có tệp trong thư mục của nó (SYS-03).
 */
export async function reviseTarget(
  ctx: Pick<DefinitionContext, 'repo' | 'commit' | 'target'>,
): Promise<Result<string>> {
  const scr = ctx.target ?? '';
  if (!SCR_DIR.test(scr)) return err('SYS-02', { field: 'scr', value: scr });
  const read = await readS4Data(ctx.repo, ctx.commit);
  if (!read.ok) return read;
  if (read.value.data.screens.some((s) => s.scr === scr)) return ok(scr);
  const listed = await listFiles(ctx.repo, ctx.commit, [scrDir(scr).slice(0, -1)]);
  if (!listed.ok) return listed;
  return listed.value.length > 0 ? ok(scr) : err('SYS-03', { scr });
}

/** Điều kiện trước của `revise`: như `compose` (ERR-S4-01), cộng SCR hợp lệ và có chỉ dẫn. */
export async function revisePrecondition(ctx: DefinitionContext): Promise<Result<void>> {
  const approved = await tokensApproved(ctx);
  if (!approved.ok) return approved;
  const n = [...(ctx.instruction ?? '').trim()].length;
  if (n < REVISE_INSTRUCTION.min || n > REVISE_INSTRUCTION.max)
    return err('SYS-02', { field: 'instruction' });
  const target = await reviseTarget(ctx);
  return target.ok ? ok(undefined) : target;
}

/**
 * `reviseScreen` (FR-S4-10): kiểm SCR và độ dài chỉ dẫn (SYS-02), rồi `startRun` của tác tử `revise`
 * ở giai đoạn 4 với đối tượng là SCR. Quyền, kết nối, khóa soạn, ERR-S4-01 do `startRun` và điều kiện
 * trước của định nghĩa kiểm.
 */
export async function reviseScreen(
  deps: AgentDeps,
  p: RunProject,
  actor: Actor,
  input: { readonly scr: string; readonly instruction: string },
): Promise<Result<StartedRun>> {
  const scr = input.scr.trim();
  if (!SCR_DIR.test(scr)) return err('SYS-02', { field: 'scr' });
  const instruction = input.instruction.trim();
  const n = [...instruction].length;
  if (n < REVISE_INSTRUCTION.min || n > REVISE_INSTRUCTION.max)
    return err('SYS-02', { field: 'instruction' });
  return startRun(deps, p, actor, {
    stage: 4,
    agentType: REVISE_AGENT,
    target: scr,
    instruction,
  });
}
