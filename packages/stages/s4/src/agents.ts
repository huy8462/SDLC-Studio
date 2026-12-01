/**
 * Tác tử của giai đoạn 4 (mục 2.3 của DDD-04; TSK-101; FR-S4-01 đến 03, FR-S4-10): soạn bộ quy chuẩn
 * giao diện (`tokens`), thiết kế màn hình và prototype (`compose`), sửa một màn hình bằng lời
 * (`revise`) và phần skill riêng của tác tử review cổng 4. Nội dung skill đọc từ
 * `skills/<thư mục>/SKILL.md` của gói.
 *
 * Phạm vi ghi do bộ điều phối của lõi kiểm (`writeDirs`, `writeFiles`); phần riêng của giai đoạn 4
 * chạy trong `beforeUnit`, trước khi lõi kiểm và commit đơn vị:
 * - `tokens`: chỉ `tokens.json` và `tokens.css`; `tokens.json` đúng lược đồ (ERR-TRC-01), rồi sinh
 *   `tokens.css` từ `tokens.json` để đi cùng commit. Điều kiện "Cổng 2 Đã ký" là điều kiện mở giai đoạn
 *   4 (mục 4.7 của DDD-00), bộ điều phối kiểm cho mọi tác tử soạn (ERR-GAT-01). Sửa `tokens.json` sau
 *   khi duyệt làm bộ quy chuẩn về Chưa duyệt (mã băm lệch).
 * - `compose`: bộ quy chuẩn Đã duyệt (ERR-S4-01); không sửa `tokens.json`, `tokens.css` và tệp ngoài
 *   `flows.yaml`, `screens.yaml`, `prototype/`, `uiux.<ngôn ngữ>.md` (ERR-PRJ-05); `flows.yaml`,
 *   `screens.yaml` đúng lược đồ (ERR-TRC-01); tệp màn hình đúng quy ước, giá trị trong bộ quy chuẩn,
 *   một đơn vị một SCR (SYS-02).
 * - `revise`: như `compose` về điều kiện trước; phạm vi một SCR (ERR-S4-05), xem `revise.ts`.
 */
import { readFileSync } from 'node:fs';

import {
  OUT_OF_SCOPE,
  REVIEW_DEFINITION,
  REVIEW_SKILL,
  type AgentDefinition,
  type DefinitionContext,
} from '@sdlc-studio/core/agent';
import { listFiles, worktreeChanges } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';

import { cachePath, ensureScreenshotCache, s4ContentCommit, type CaptureDeps } from './capture.js';
import { TOKENS_CSS } from './checks.js';
import { generateTokensCss } from './css.js';
import {
  assetFileProblems,
  describeProblem,
  screenFileProblems,
  type ConventionProblem,
} from './import.js';
import { validateTokensFile } from './model.js';
import {
  checkReviseUnit,
  diskText,
  headText,
  REVISE_AGENT,
  revisePrecondition,
  scrDir,
  symlinkOn,
  tokensApproved,
  tokensOf,
  writeInside,
} from './revise.js';
import { SCREEN_FILE } from './rules.js';
import { PROTOTYPE_DIR, S4_FILES, s4DataFrom, SCREENSHOTS_DIR, UIUX_DIR } from './store.js';

export const S4_SKILLS = ['design-tokens', 'screen-design', 'screen-revise', 'review-s4'] as const;
export type S4Skill = (typeof S4_SKILLS)[number];

/** Nội dung `skills/<tên>/SKILL.md` của gói giai đoạn 4. */
export function readSkill(name: S4Skill): string {
  return readFileSync(new URL(`../skills/${name}/SKILL.md`, import.meta.url), 'utf8');
}

const SRS_DIR = 'docs/SRS';
const READ = ['Read', 'Glob', 'Grep'] as const;
/** `tokens.css` trong repo: sinh từ `tokens.json`, không sửa tay. */
export const TOKENS_CSS_PATH = `${UIUX_DIR}/${TOKENS_CSS}`;

/** Đường dẫn tính từ `docs/UIUX` của một tệp trong repo. */
const rel = (path: string) => path.slice(UIUX_DIR.length + 1);
/** Tệp màn hình (tính từ gốc repo); trả mã SCR, không phải thì `undefined`. */
function screenScr(path: string): string | undefined {
  if (!path.startsWith(`${PROTOTYPE_DIR}/`)) return undefined;
  const m = SCREEN_FILE.exec(rel(path));
  return m && m[1] !== 'assets' ? m[1] : undefined;
}

/** Tệp dưới các thư mục `dirs` tại commit của lần chạy. */
async function filesUnder(ctx: DefinitionContext, dirs: string[]): Promise<Result<string[]>> {
  const listed = await listFiles(ctx.repo, ctx.commit, dirs);
  return listed.ok ? ok(listed.value.map((f) => f.path)) : listed;
}

const problemsError = (problems: readonly ConventionProblem[]) =>
  err('SYS-02', {
    file: problems[0]?.file ?? '',
    reason: problems.slice(0, 20).map(describeProblem).join('; '),
  });

// ---------------------------------------------------------------- tokens

/**
 * Đơn vị của `tokens` trong cây phụ `dir`: `tokens.json` còn và đúng lược đồ (SYS-02 khi bị xóa,
 * ERR-TRC-01 khi sai), rồi ghi `tokens.css` sinh từ `tokens.json` (`generateTokensCss`) khi khác.
 * Tệp ngoài hai tệp này để bộ kiểm phạm vi của lõi loại (ERR-PRJ-05).
 */
export async function prepareTokensUnit(dir: string): Promise<Result<void>> {
  const changes = await worktreeChanges(dir);
  if (!changes.ok) return changes;
  if (changes.value.some((c) => c.path === S4_FILES.tokens && c.kind === 'deleted'))
    return err('SYS-02', { file: S4_FILES.tokens, reason: 'không được xóa bộ quy chuẩn' });
  const linked = symlinkOn(dir, S4_FILES.tokens);
  if (linked !== undefined)
    return err(OUT_OF_SCOPE, { files: linked, reason: `${linked} là liên kết tượng trưng` });
  const text = diskText(dir, S4_FILES.tokens);
  if (text === undefined)
    return err('SYS-02', { file: S4_FILES.tokens, reason: 'chưa có tokens.json' });
  let raw: unknown;
  try {
    raw = JSON.parse(text) as unknown;
  } catch (e) {
    return err('ERR-TRC-01', {
      file: S4_FILES.tokens,
      reason: e instanceof Error ? e.message : String(e),
    });
  }
  const file = validateTokensFile(raw, { file: S4_FILES.tokens });
  if (!file.ok) return file;
  const css = generateTokensCss(file.value);
  return diskText(dir, TOKENS_CSS_PATH) === css
    ? ok(undefined)
    : writeInside(dir, TOKENS_CSS_PATH, css);
}

// ---------------------------------------------------------------- compose

const UIUX_DOC = /^uiux\.[a-z]{2}(-[A-Za-z]{2})?\.md$/;

/** Tệp mà `compose` được ghi (tính từ gốc repo): mục 2.3 của DDD-04. Hàm thuần. */
export function composeWritable(path: string): boolean {
  if (path === S4_FILES.flows || path === S4_FILES.screens) return true;
  if (path === TOKENS_CSS_PATH) return false;
  if (path.startsWith(`${PROTOTYPE_DIR}/`)) return true;
  return path.startsWith(`${UIUX_DIR}/`) && UIUX_DOC.test(rel(path));
}

/** Mã SCR trong tên đơn vị (`SCR-05`, `SCR-05. Danh sách`); không có thì `undefined`. */
export function unitScr(name: string): string | undefined {
  return /\bSCR-\d+\b/.exec(name)?.[0];
}

/**
 * Lý do loại theo SCR của một đơn vị `compose` (đơn vị là một SCR, mọi trạng thái của nó): tệp màn
 * hình đổi thuộc nhiều nhất một SCR, và đúng SCR ghi trong tên đơn vị nếu có. Đạt thì `undefined`.
 * Hàm thuần.
 */
export function composeUnitScrProblem(unit: string, scrs: readonly string[]): string | undefined {
  const set = [...new Set(scrs)].sort();
  if (set.length > 1) return `một đơn vị chỉ thiết kế một SCR, đơn vị này ghi ${set.join(', ')}`;
  const named = unitScr(unit);
  const only = set[0];
  if (named !== undefined && only !== undefined && only !== named)
    return `đơn vị ${named} ghi tệp màn hình của ${only}`;
  return undefined;
}

/**
 * Đơn vị `unit` của `compose` trong cây phụ `dir`: phạm vi ghi (`composeWritable`, ERR-PRJ-05);
 * `flows.yaml`, `screens.yaml` đúng lược đồ (ERR-TRC-01); một SCR mỗi đơn vị, tệp màn hình và tệp dùng
 * chung đúng quy ước, giá trị trong bộ quy chuẩn (SYS-02).
 */
export async function checkComposeUnit(dir: string, unit: string): Promise<Result<void>> {
  const changes = await worktreeChanges(dir);
  if (!changes.ok) return changes;
  const outside = changes.value.filter(
    (c) => c.path.startsWith(`${UIUX_DIR}/`) && !composeWritable(c.path),
  );
  if (outside.length > 0)
    return err(OUT_OF_SCOPE, { files: outside.map((c) => c.path).join(', ') });
  const data = new Map<string, string>();
  for (const path of [S4_FILES.flows, S4_FILES.screens])
    if (changes.value.some((c) => c.path === path && c.kind !== 'deleted'))
      data.set(path, diskText(dir, path) ?? '');
  if (data.size > 0) {
    const parsed = s4DataFrom(data);
    if (!parsed.ok) return parsed;
  }
  const scrs = changes.value.flatMap((c) => screenScr(c.path) ?? []);
  const problem = composeUnitScrProblem(unit, scrs);
  if (problem !== undefined) return err('SYS-02', { unit, reason: problem });
  const tokens = tokensOf(await headText(dir, S4_FILES.tokens));
  const problems: ConventionProblem[] = [];
  for (const c of changes.value) {
    if (c.kind === 'deleted' || !c.path.startsWith(`${PROTOTYPE_DIR}/`)) continue;
    const text = diskText(dir, c.path) ?? '';
    problems.push(
      ...(screenScr(c.path) !== undefined
        ? screenFileProblems(rel(c.path), text, tokens)
        : assetFileProblems(rel(c.path), text, tokens)),
    );
  }
  return problems.length > 0 ? problemsError(problems) : ok(undefined);
}

/** Tệp của `docs/UIUX` trừ tệp màn hình (tác tử tự tìm tệp màn hình bằng Glob khi cần). */
async function uiuxInputs(ctx: DefinitionContext): Promise<Result<string[]>> {
  const files = await filesUnder(ctx, [SRS_DIR, UIUX_DIR]);
  return files.ok ? ok(files.value.filter((p) => screenScr(p) === undefined)) : files;
}

// ---------------------------------------------------------------- định nghĩa

export const TOKENS_DEFINITION: AgentDefinition = {
  agentType: 'tokens',
  stages: [4],
  compose: true,
  skill: readSkill('design-tokens'),
  writeDirs: [],
  writeFiles: [S4_FILES.tokens, TOKENS_CSS_PATH],
  allowedTools: [...READ, 'Write', 'Edit'],
  inputs: async (ctx) => {
    const files = await filesUnder(ctx, [SRS_DIR, UIUX_DIR]);
    if (!files.ok) return files;
    return ok(
      files.value.filter(
        (p) => p.startsWith(`${SRS_DIR}/`) || p === S4_FILES.tokens || p === TOKENS_CSS_PATH,
      ),
    );
  },
  beforeUnit: (dir) => prepareTokensUnit(dir),
};

export const S4_COMPOSE_DEFINITION: AgentDefinition = {
  agentType: 'compose',
  stages: [4],
  compose: true,
  skill: readSkill('screen-design'),
  writeDirs: [UIUX_DIR],
  allowedTools: [...READ, 'Write', 'Edit'],
  inputs: uiuxInputs,
  precondition: tokensApproved,
  beforeUnit: (dir, unit) => checkComposeUnit(dir, unit),
};

export const REVISE_DEFINITION: AgentDefinition = {
  agentType: REVISE_AGENT,
  stages: [4],
  compose: true,
  skill: readSkill('screen-revise'),
  // Thư mục của một SCR và `screens.yaml`; `checkReviseUnit` thu hẹp về đúng SCR của lần chạy.
  writeDirs: [PROTOTYPE_DIR],
  writeFiles: [S4_FILES.screens],
  allowedTools: [...READ, 'Write', 'Edit'],
  inputs: async (ctx) => {
    const files = await filesUnder(ctx, [SRS_DIR, UIUX_DIR, S4_FILES.comments]);
    if (!files.ok) return files;
    const dir = ctx.target === undefined ? undefined : scrDir(ctx.target);
    return ok(
      files.value.filter(
        (p) =>
          p.startsWith(`${SRS_DIR}/`) ||
          (dir !== undefined && p.startsWith(dir)) ||
          p.startsWith(`${PROTOTYPE_DIR}/assets/`) ||
          p === S4_FILES.screens ||
          p === S4_FILES.tokens ||
          p === S4_FILES.comments,
      ),
    );
  },
  precondition: revisePrecondition,
  beforeUnit: (dir, _unit, ctx) => checkReviseUnit(dir, ctx.target ?? ''),
};

/**
 * Tác tử review của cổng 4: định nghĩa dùng chung kèm skill riêng (CHK-S4-09, CHK-S4-10). Đầu vào: tệp
 * của `docs/UIUX` tại commit lần nộp, bảng ERR của SRS và ảnh chụp trong repo (chỉ mục và ảnh trạng
 * thái `default`). `extraShots` thêm ảnh chụp lại của các trạng thái khác (thư mục đệm, mục 5.3).
 */
export function s4ReviewDefinition(
  extraShots?: (ctx: DefinitionContext) => Promise<Result<string[]>>,
): AgentDefinition {
  return {
    ...REVIEW_DEFINITION,
    stages: [4],
    skill: `${REVIEW_SKILL}\n${readSkill('review-s4')}`,
    inputs: async (ctx) => {
      const base = await REVIEW_DEFINITION.inputs(ctx);
      if (!base.ok) return base;
      const more = await filesUnder(ctx, [SRS_DIR, SCREENSHOTS_DIR]);
      if (!more.ok) return more;
      const extra = extraShots ? await extraShots(ctx) : ok([]);
      if (!extra.ok) return extra;
      return ok([...new Set([...base.value, ...more.value, ...extra.value])]);
    },
  };
}

/** Phần phụ thuộc của tác tử review cổng 4 khi chạy trong bản cài đặt (thư mục đệm của ảnh chụp). */
export interface S4ReviewShotsDeps extends CaptureDeps {
  /** Thư mục dữ liệu của bản cài đặt (`InstallPaths.root`). */
  readonly dataDir: string;
}

/**
 * Ảnh của các trạng thái khác `default` cho CHK-S4-09 (mục 8 của DDD-04, BR-S4-22): trước khi tác tử
 * review chạy, chụp lại vào thư mục đệm mọi ảnh còn thiếu tại commit nội dung của commit lần nộp
 * (`ctx.commit`), rồi trả đường dẫn tuyệt đối của từng ảnh để tác tử đọc (bộ điều phối thêm thư mục của
 * chúng bằng `--add-dir`). Ảnh không chụp được (ERR-S4-04) không có trong danh sách; máy thiếu Chromium
 * (SYS-07) làm lần review không khởi chạy được.
 */
export function s4ReviewShots(
  deps: S4ReviewShotsDeps,
): (ctx: DefinitionContext) => Promise<Result<string[]>> {
  return async (ctx) => {
    const content = await s4ContentCommit(ctx.repo, ctx.commit);
    if (!content.ok) return content;
    const projectId = (ctx.project as { code?: string } | undefined)?.code ?? deps.projectId;
    const capture = { ...deps, ...(projectId === undefined ? {} : { projectId }) };
    const cache = await ensureScreenshotCache(ctx.repo, { commit: content.value }, capture);
    if (!cache.ok) return cache;
    return ok(
      cache.value.screenshots.map((s) => cachePath(capture, deps.dataDir, content.value, s.file)),
    );
  };
}

/** Tác tử review cổng 4 không có thư mục đệm (kiểm thử, công cụ không có bản cài đặt). */
export const S4_REVIEW_DEFINITION: AgentDefinition = s4ReviewDefinition();

/**
 * Tác tử của gói giai đoạn 4; đặt trước định nghĩa dùng chung trong sổ để được chọn trước. Có `review`
 * thì tác tử review cổng 4 nhận thêm ảnh các trạng thái khác từ thư mục đệm (`s4ReviewShots`).
 */
export function s4Agents(review?: S4ReviewShotsDeps): readonly AgentDefinition[] {
  return [
    TOKENS_DEFINITION,
    S4_COMPOSE_DEFINITION,
    REVISE_DEFINITION,
    review === undefined ? S4_REVIEW_DEFINITION : s4ReviewDefinition(s4ReviewShots(review)),
  ];
}

/** Tác tử của gói giai đoạn 4 không có thư mục đệm (xem `s4Agents`). */
export const S4_AGENTS: readonly AgentDefinition[] = s4Agents();
