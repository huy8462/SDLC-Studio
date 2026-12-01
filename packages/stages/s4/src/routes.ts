/**
 * Thao tác của các điểm cuối giai đoạn 4 (mục 6 của DDD-04; TSK-102). Mỗi hàm kiểm quyền ở dòng đầu
 * (CMP-05, mục 5.9 của DDD-04), đọc dữ liệu tại đầu nhánh và ghi trong đúng một commit. Máy chủ ánh xạ
 * `operationId` tới các hàm này (`packages/server/src/routes/stages.ts`).
 *
 * Quyền: đọc cần `project.read`; ghi nhận xét: mọi quyền (`project.read`); chụp ảnh, xử lý nhận xét,
 * nhập thiết kế: người soạn (`document.edit`); duyệt bộ quy chuẩn: người ký giữ vai trò ký Trưởng
 * thiết kế của cổng 4 (`gate.approve` với vai trò ký của cổng 4 có chữ "Trưởng thiết kế"/"Design
 * lead"; cổng 4 không có vai trò nào như vậy thì mọi vai trò ký của cổng 4).
 *
 * Ảnh chụp: ảnh trạng thái `default` đọc từ repo tại đầu nhánh; ảnh của trạng thái khác đọc từ thư mục
 * đệm ngoài repo tại commit nội dung của cổng 4 và được chụp lại khi còn thiếu (mục 5.3, BR-S4-22).
 * Tệp ảnh được phục vụ ở `/api/v1/projects/{projectId}/s4/screenshot-files/repo/<tệp>` và
 * `.../cache/<commit>/<tệp>` (`readScreenshotAsset`).
 */
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';

import { readCrs } from '@sdlc-studio/core/change';
import { loadDocumentFiles } from '@sdlc-studio/core/docstore';
import { commit, gitText, headCommit, readBlobs, type Repo } from '@sdlc-studio/core/git';
import { err, ok, timestamp, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  projectCache,
  type Actor,
  type OpenedProject,
  type Project,
  type ProjectContext,
} from '@sdlc-studio/core/project';

import {
  captureScreens,
  ensureScreenshotCache,
  readScreenshotCache,
  REPO_STATE,
  s4ContentCommit,
  sameCommit,
  screenCommits,
  type CaptureFailure,
} from './capture.js';
import { fieldDiffs } from './checks.js';
import { readS4GateInput, type S4GateInput } from './gate-input.js';
import {
  COMMENT_CONTENT_MAX,
  COMMENT_CONTENT_MIN,
  COMMENT_STATUSES,
  designFile,
  designTokensView,
  IMAGE_FILE_PATTERN,
  nextCommentId,
  WONT_FIX_REASON_MAX,
  WONT_FIX_REASON_MIN,
  type A11yViolation,
  type CommentStatus,
  type DesignComment,
  type DesignTokens,
  type ScreenDesign,
  type ScreenFlow,
  type Screenshot,
  type TokensApproval,
} from './model.js';
import { isNoDataLoad, requiredStates, type SrsText } from './rules.js';
import {
  formatApproval,
  formatComments,
  readS4Data,
  readScreenshotImage,
  s4File,
  screenshotCachePath,
  type S4CommitFile,
  type S4Read,
} from './store.js';

type Ctx = Pick<ProjectContext, 'paths' | 'clock' | 'commitOptions'>;

const author = (actor: Actor) => ({ name: actor.displayName, email: actor.email });

/** Cổng của giai đoạn 4. */
const GATE = 4;

const DESIGN_LEAD = /trưởng thiết kế|design lead/i;

/**
 * Vai trò ký được duyệt bộ quy chuẩn: vai trò ký Trưởng thiết kế của cổng 4; cổng 4 không có vai trò
 * nào mang tên đó thì mọi vai trò ký của cổng 4. Hàm thuần.
 */
export function designLeadSignRoles(project: Pick<Project, 'gates'>): string[] {
  const roles = project.gates.find((g) => g.gate === GATE)?.signRoles ?? [];
  const leads = roles.filter((r) => DESIGN_LEAD.test(r));
  return leads.length > 0 ? leads : [...roles];
}

async function dataAtHead(
  opened: Pick<OpenedProject, 'repo'>,
): Promise<Result<S4Read & { head: string }>> {
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS4Data(opened.repo, head.value);
  return read.ok ? ok({ head: head.value, ...read.value }) : read;
}

async function write(
  ctx: Ctx,
  opened: Pick<OpenedProject, 'repo'>,
  actor: Actor,
  files: readonly S4CommitFile[],
  message: string,
  action: string,
): Promise<Result<string>> {
  const done = await commit(
    opened.repo,
    { files, message, trailers: { 'Sdlc-Action': action }, author: author(actor) },
    ctx.commitOptions,
  );
  return done.ok ? ok(done.value.commit) : done;
}

const SCR_CODE = /^[A-Z]{2,4}(-[A-Z0-9]+)?-[0-9]+(\.[0-9]+)?$/;
const FULL_COMMIT = /^[0-9a-f]{40}$/;

/** Số thứ tự của mã SCR để xếp (`SCR-07` là 7). */
const scrNo = (code: string) => Number(/(\d+)(?:\.\d+)?$/.exec(code)?.[1] ?? 0);
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const byScr = (a: string, b: string) => scrNo(a) - scrNo(b) || cmp(a, b);

/**
 * Mã commit đầy đủ của các mã ngắn (bản ghi của `tools/uiux` ghi 7 ký tự; hợp đồng của API cần 40).
 * Mã không giải được giữ nguyên.
 */
export async function fullCommits(
  repo: Pick<Repo, 'root'>,
  ids: Iterable<string | undefined>,
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (const id of new Set(ids)) {
    if (id === undefined || out.has(id)) continue;
    if (FULL_COMMIT.test(id)) {
      out.set(id, id);
      continue;
    }
    const r = /^[0-9a-f]{7,39}$/.test(id)
      ? await gitText(repo.root, ['rev-parse', '--verify', '--quiet', `${id}^{commit}`])
      : undefined;
    const full = r?.ok ? r.value.trim() : '';
    out.set(id, FULL_COMMIT.test(full) ? full : id);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Bộ quy chuẩn giao diện (FR-S4-01, FR-S4-12)

/** Khung nhìn rỗng khi chưa có `tokens.json`. */
export const EMPTY_DESIGN_TOKENS: DesignTokens = {
  colors: {},
  typography: {},
  spacing: {},
  components: [],
};

/**
 * `getDesignTokens`: khung nhìn `DesignTokens` của `tokens.json` (chưa có tệp thì bốn nhóm rỗng) và
 * bản ghi duyệt khi bộ quy chuẩn đang Đã duyệt. Bản ghi duyệt có `tokensHash` khác mã băm hiện tại
 * không được trả: bộ quy chuẩn về chờ duyệt (FR-S4-12, mục 4 của DDD-04). Cần quyền đọc.
 */
export async function getTokens(
  opened: Pick<OpenedProject, 'repo'>,
  actor: Actor,
): Promise<Result<{ tokens: DesignTokens; approval?: TokensApproval }>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  const { tokens, approval, tokensApproved } = d.value.data;
  return ok({
    tokens: tokens ? designTokensView(tokens) : EMPTY_DESIGN_TOKENS,
    ...(approval && tokensApproved ? { approval } : {}),
  });
}

/**
 * `approveDesignTokens` (FR-S4-12): người giữ vai trò ký Trưởng thiết kế của cổng 4 duyệt
 * `tokens.json` hiện tại; bản ghi mang SHA-256 của tệp, ghi trong một commit. Chưa có `tokens.json`:
 * SYS-03. Đã duyệt đúng nội dung này thì trả bản ghi cũ, không tạo commit.
 */
export async function approveTokens(
  ctx: Ctx,
  opened: Pick<OpenedProject, 'repo' | 'project'>,
  actor: Actor,
): Promise<Result<TokensApproval>> {
  const allowed = authorize(actor, 'gate.approve', {
    signRoles: designLeadSignRoles(opened.project.value),
  });
  if (!allowed.ok) return allowed;
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  const { data, blobs } = d.value;
  if (data.tokens === undefined || data.tokensHash === undefined)
    return err('SYS-03', { file: 'docs/UIUX/tokens.json' });
  if (data.approval && data.tokensApproved) return ok(data.approval);
  const approval: TokensApproval = {
    approvedBy: actor.userId,
    approvedAt: timestamp(ctx.clock),
    tokensHash: data.tokensHash,
  };
  const done = await write(
    ctx,
    opened,
    actor,
    [s4File('approval', formatApproval(approval), blobs.approval)],
    'Duyệt bộ quy chuẩn giao diện',
    's4.tokens.approve',
  );
  return done.ok ? ok(approval) : done;
}

// ---------------------------------------------------------------------------------------------
// Luồng màn hình, thiết kế màn hình (FR-S4-02, FR-S4-03, FR-S4-04, FR-S4-06)

/** `listScreenFlows`: luồng màn hình của `flows.yaml` theo thứ tự trong tệp. Cần quyền đọc. */
export async function getFlows(
  opened: Pick<OpenedProject, 'repo'>,
  actor: Actor,
): Promise<Result<readonly ScreenFlow[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const d = await dataAtHead(opened);
  return d.ok ? ok(d.value.data.flows) : d;
}

/** Trạng thái thiết kế của một SCR (sơ đồ "Thiết kế màn hình" ở mục 4 của DDD-04). */
export type DesignStatus = 'not_designed' | 'missing_states' | 'complete' | 'field_mismatch';

/**
 * Một dòng của `listScreenDesigns`: `ScreenDesign` kèm phần tính được ở mức SCR (giống nhau trên mọi
 * dòng của cùng SCR). SCR có trong SRS ở pha hiện tại mà chưa có dòng nào trong `screens.yaml` được
 * trả một dòng `default` với `designed = false`.
 */
export interface ScreenDesignView extends ScreenDesign {
  /** Dòng có trong `screens.yaml`. */
  readonly designed: boolean;
  /** Tệp thiết kế có trong prototype. */
  readonly fileExists: boolean;
  /** Tên, FR và tài liệu của SCR theo SRS (để liên kết tới đặc tả, FR-S4-06); SCR ngoài SRS thì vắng. */
  readonly name?: string;
  readonly frCodes?: readonly string[];
  readonly srsDocId?: string;
  readonly phase?: number;
  readonly designStatus: DesignStatus;
  /** Tập trạng thái bắt buộc (BR-S4-21); SCR ngoài SRS thì rỗng. */
  readonly requiredStates: readonly string[];
  readonly missingStates: readonly string[];
  /** Khác biệt trường của trạng thái `default` (BR-S4-03). */
  readonly missingFields: readonly string[];
  readonly extraFields: readonly string[];
}

/**
 * Dòng của `listScreenDesigns` từ dữ liệu của cổng 4: mọi dòng `screens.yaml`, cộng một dòng cho mỗi
 * SCR của SRS ở pha `currentPhase` chưa có dòng nào; xếp theo số SCR rồi thứ tự trong tệp. Hàm thuần.
 */
export function screenDesignViews(input: S4GateInput, currentPhase: number): ScreenDesignView[] {
  const files = new Set(input.data.prototypeFiles);
  const diffs = new Map(fieldDiffs(input).map((d) => [d.scr, d]));
  const rows = input.data.screens.map((s, i) => ({ s, i, designed: true }));
  const known = new Set(rows.map((r) => r.s.scr));
  for (const scr of input.srs.screens.values()) {
    if (known.has(scr.code) || (scr.phase !== undefined && scr.phase > currentPhase)) continue;
    rows.push({
      s: {
        scr: scr.code,
        state: REPO_STATE,
        file: designFile(scr.code, REPO_STATE),
        fields: [],
        noDataLoad: false,
      },
      i: rows.length,
      designed: false,
    });
  }
  const scrInfo = new Map<
    string,
    Omit<ScreenDesignView, keyof ScreenDesign | 'designed' | 'fileExists'>
  >();
  for (const scr of new Set(rows.map((r) => r.s.scr))) {
    const srs = input.srs.screens.get(scr);
    const designs = input.data.screens.filter((d) => d.scr === scr);
    const required = srs ? requiredStates(srs.levels, isNoDataLoad(designs)) : [];
    const has = (state: string) =>
      designs.some((d) => d.state === state && files.has(d.file)) ||
      files.has(designFile(scr, state));
    const missing = required.filter((st) => !has(st));
    const diff = diffs.get(scr);
    const anyFile =
      designs.some((d) => files.has(d.file)) ||
      input.data.prototypeFiles.some((f) => f.startsWith(`prototype/${scr}/`));
    const status: DesignStatus = !anyFile
      ? 'not_designed'
      : missing.length > 0
        ? 'missing_states'
        : diff
          ? 'field_mismatch'
          : 'complete';
    scrInfo.set(scr, {
      ...(srs
        ? {
            name: srs.name,
            frCodes: srs.frCodes,
            ...(srs.docId === undefined ? {} : { srsDocId: srs.docId }),
            ...(srs.phase === undefined ? {} : { phase: srs.phase }),
          }
        : {}),
      designStatus: status,
      requiredStates: required,
      missingStates: missing,
      missingFields: diff?.missing ?? [],
      extraFields: diff?.extra ?? [],
    });
  }
  return rows
    .sort((a, b) => byScr(a.s.scr, b.s.scr) || a.i - b.i)
    .map(({ s, designed }) => ({
      ...s,
      designed,
      fileExists: files.has(s.file),
      ...(scrInfo.get(s.scr) as Omit<
        ScreenDesignView,
        keyof ScreenDesign | 'designed' | 'fileExists'
      >),
    }));
}

/** SRS bản gốc tại `at` (đường dẫn, văn bản, mã tài liệu), cho bảng SCR và bảng trường. */
async function srsTextsAt(
  ctx: Pick<Ctx, 'paths'>,
  opened: Pick<OpenedProject, 'repo' | 'ref'>,
  at: string,
): Promise<Result<SrsText[]>> {
  const files = await loadDocumentFiles(
    { repo: opened.repo, commit: at },
    projectCache(ctx, opened),
  );
  if (!files.ok) return files;
  const srs = files.value
    .filter((f) => f.meta.type === 'SRS' && !f.meta.translationOf)
    .sort((a, b) => cmp(a.path, b.path));
  const blobs = await readBlobs(
    opened.repo,
    srs.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  return ok(
    srs.map((f, i) => ({
      path: f.path,
      text: Buffer.from(blobs.value[i] ?? []).toString('utf8'),
      docId: f.meta.id,
    })),
  );
}

/**
 * `listScreenDesigns` (FR-S4-03, FR-S4-04): dòng `ScreenDesignView` tại đầu nhánh, với trạng thái
 * bắt buộc tính theo SRS và pha hiện tại của dự án. Cần quyền đọc.
 */
export async function getScreenDesigns(
  ctx: Pick<Ctx, 'paths'>,
  opened: Pick<OpenedProject, 'repo' | 'ref' | 'project'>,
  actor: Actor,
): Promise<Result<ScreenDesignView[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const srs = await srsTextsAt(ctx, opened, head.value);
  if (!srs.ok) return srs;
  const input = await readS4GateInput(opened.repo, head.value, srs.value);
  if (!input.ok) return input;
  return ok(screenDesignViews(input.value, opened.project.value.currentPhase));
}

// ---------------------------------------------------------------------------------------------
// Ảnh chụp, khả năng truy cập (FR-S4-07, FR-S4-08)

/** Đường của tệp ảnh trên máy chủ (không thuộc openapi.yaml; cùng kiểm phiên như `/api`). */
export const SCREENSHOT_FILES_ROUTE = '/api/v1/projects/:projectId/s4/screenshot-files';

/** Nơi lưu một ảnh: trong repo (trạng thái `default`) hay thư mục đệm (trạng thái khác). */
export type ScreenshotSource = 'repo' | 'cache';

/** Địa chỉ tương đối của một tệp ảnh. `commit` là commit nội dung của thư mục đệm. Hàm thuần. */
export function screenshotUrl(
  projectId: string,
  source: ScreenshotSource,
  file: string,
  commitId?: string,
): string {
  const base = SCREENSHOT_FILES_ROUTE.replace(':projectId', encodeURIComponent(projectId));
  const rel = file.split('/').map(encodeURIComponent).join('/');
  return source === 'repo' ? `${base}/repo/${rel}` : `${base}/cache/${commitId ?? ''}/${rel}`;
}

/** Một dòng của `listScreenshots`: `Screenshot` kèm nơi lưu, tính hiện tại và địa chỉ tệp ảnh. */
export interface ScreenshotView extends Screenshot {
  readonly source: ScreenshotSource;
  /**
   * Ảnh còn hiện tại: ảnh của repo có `commit` bằng commit gần nhất chạm tệp của màn hình (BR-S4-22);
   * ảnh của thư mục đệm luôn được chụp tại commit nội dung hiện tại.
   */
  readonly current: boolean;
  /** Địa chỉ tệp ảnh; vắng khi dòng của chỉ mục không có tệp. */
  readonly url?: string;
}

const viewportRank = (viewports: readonly { name: string }[], name: string) => {
  const i = viewports.findIndex((v) => v.name === name);
  return i < 0 ? viewports.length : i;
};

/** Xếp ảnh theo SCR, `default` trước, trạng thái, kích thước theo thứ tự cấu hình. Hàm thuần. */
export function sortScreenshotViews<T extends Screenshot>(
  rows: readonly T[],
  viewports: readonly { name: string }[],
): T[] {
  const st = (s: string | undefined) => (s === REPO_STATE ? 0 : 1);
  return [...rows].sort(
    (a, b) =>
      byScr(a.scr, b.scr) ||
      st(a.state) - st(b.state) ||
      cmp(a.state ?? '', b.state ?? '') ||
      viewportRank(viewports, a.viewport) - viewportRank(viewports, b.viewport) ||
      cmp(a.file, b.file),
  );
}

/** Phụ thuộc của thao tác ảnh chụp (thay `browser.run`, máy chủ tạm, kích thước trong kiểm thử). */
export interface S4RouteDeps {
  readonly capture?: Pick<
    Parameters<typeof ensureScreenshotCache>[2],
    | 'runBrowser'
    | 'serve'
    | 'viewports'
    | 'concurrency'
    | 'openTimeoutMs'
    | 'stepTimeoutMs'
    | 'onProgress'
  >;
}

const withCommit = <T extends { commit?: string }>(row: T, full: ReadonlyMap<string, string>): T =>
  row.commit === undefined ? row : { ...row, commit: full.get(row.commit) ?? row.commit };

/**
 * `listScreenshots` (FR-S4-07, mục 5.3): dòng của `screenshots/index.yaml` tại đầu nhánh và dòng của
 * thư mục đệm tại commit nội dung hiện tại; ảnh của trạng thái khác `default` còn thiếu được chụp lại
 * trước khi trả (`ensureScreenshotCache`). Máy thiếu Chromium (SYS-07) thì trả phần đã có trong thư
 * mục đệm. `scr` lọc theo mã SCR (sai dạng: SYS-02). Cần quyền đọc.
 *
 * `capture: false` (truy vấn `capture=false`, dùng cho cột số ảnh của SCR-49) không chụp lại: chỉ trả
 * ảnh trong repo và ảnh đã có trong thư mục đệm. BR-S4-22 chỉ chụp lại ảnh trạng thái khác khi tác tử
 * review cần và khi người dùng mở SCR-51.
 */
export async function getScreenshots(
  ctx: Ctx,
  opened: Pick<OpenedProject, 'repo' | 'project'>,
  actor: Actor,
  scr?: string,
  deps: S4RouteDeps = {},
  options: { readonly capture?: boolean } = {},
): Promise<Result<ScreenshotView[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  if (scr !== undefined && !SCR_CODE.test(scr)) return err('SYS-02', { field: 'scr' });
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  const { data } = d.value;
  const projectId = opened.project.value.code;
  const touched = await screenCommits(opened.repo, d.value.head);
  if (!touched.ok) return touched;
  const images = new Set(data.screenshotImages);
  const wanted = (s: Screenshot) => scr === undefined || s.scr === scr;
  const repoRows = data.screenshots.filter(wanted);

  const content = await s4ContentCommit(opened.repo, d.value.head);
  if (!content.ok) return content;
  const cacheDeps = { ...deps.capture, clock: ctx.clock, projectId, dataDir: ctx.paths.root };
  let cacheRows: readonly Screenshot[] = [];
  const cached = async () =>
    (await readScreenshotCache(ctx.paths.root, content.value, cacheDeps)).screenshots.filter(
      (s) => wanted(s) && s.state !== REPO_STATE,
    );
  if (options.capture === false) cacheRows = await cached();
  else if (scr === undefined || data.screens.some((s) => s.scr === scr)) {
    const ensured = await ensureScreenshotCache(
      opened.repo,
      { ...(scr === undefined ? {} : { screens: [scr] }), commit: content.value },
      cacheDeps,
    );
    if (ensured.ok) cacheRows = ensured.value.screenshots;
    else if (ensured.error.code === 'SYS-07') cacheRows = await cached();
    else return ensured;
  }

  const full = await fullCommits(opened.repo, [
    ...repoRows.map((s) => s.commit),
    ...cacheRows.map((s) => s.commit),
  ]);
  const views: ScreenshotView[] = [
    ...repoRows.map((s) => ({
      ...withCommit(s, full),
      source: 'repo' as const,
      current: sameCommit(s.commit, touched.value.get(s.scr)),
      ...(images.has(s.file) ? { url: screenshotUrl(projectId, 'repo', s.file) } : {}),
    })),
    ...cacheRows.map((s) => ({
      ...withCommit(s, full),
      source: 'cache' as const,
      current: true,
      url: screenshotUrl(projectId, 'cache', s.file, content.value),
    })),
  ];
  return ok(sortScreenshotViews(views, data.viewports));
}

/** Kết quả trả qua API của `captureScreens`. */
export interface CaptureResult {
  readonly screenshots: readonly Screenshot[];
  readonly violations: readonly A11yViolation[];
}

/** SCR của các cặp không chụp, không kiểm được, theo số SCR. Hàm thuần. */
export function failedScrs(failed: readonly CaptureFailure[]): string[] {
  return [...new Set(failed.map((f) => f.scr))].sort(byScr);
}

/**
 * `captureScreens` (FR-S4-07, FR-S4-08; mục 5.3): người soạn chụp ảnh, kiểm tra khả năng truy cập và
 * bấm thử luồng tại commit nội dung hiện tại; một commit cho ảnh `default`, chỉ mục, kết quả. `screens`
 * rỗng hoặc vắng là mọi SCR; mã không có trong `screens.yaml` là SYS-02. Cặp không mở được không làm
 * dừng lần chụp; khi có cặp như vậy, phần chụp được vẫn được ghi rồi thao tác trả ERR-S4-04 kèm mã SCR.
 */
export async function capture(
  ctx: Ctx,
  opened: Pick<OpenedProject, 'repo' | 'project'>,
  actor: Actor,
  screens: unknown,
  deps: S4RouteDeps = {},
): Promise<Result<CaptureResult>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  if (
    screens !== undefined &&
    !(Array.isArray(screens) && screens.every((s) => typeof s === 'string' && SCR_CODE.test(s)))
  )
    return err('SYS-02', { field: 'screens' });
  const list = (screens as string[] | undefined) ?? [];
  const done = await captureScreens(opened.repo, list.length > 0 ? { screens: list } : {}, {
    ...deps.capture,
    clock: ctx.clock,
    author: author(actor),
    ...(ctx.commitOptions ? { commitOptions: ctx.commitOptions } : {}),
    dataDir: ctx.paths.root,
    projectId: opened.project.value.code,
  });
  if (!done.ok) return done;
  if (done.value.failed.length > 0) {
    const scrs = failedScrs(done.value.failed);
    return err('ERR-S4-04', {
      scr: scrs.join(', '),
      count: done.value.failed.length,
      commit: done.value.commit,
    });
  }
  return ok({ screenshots: done.value.screenshots, violations: done.value.violations });
}

/**
 * `listA11yViolations` (FR-S4-08): vi phạm của lần kiểm tra khả năng truy cập gần nhất (theo
 * `checkedAt`); chưa kiểm lần nào thì rỗng. Mã commit ngắn được đổi thành mã đầy đủ. Cần quyền đọc.
 */
export async function getA11yViolations(
  opened: Pick<OpenedProject, 'repo'>,
  actor: Actor,
): Promise<Result<A11yViolation[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  const latest = d.value.data.a11yReports[0];
  if (latest === undefined) return ok([]);
  const full = await fullCommits(opened.repo, [
    latest.commit,
    ...latest.violations.map((v) => v.commit),
  ]);
  return ok(latest.violations.map((v) => withCommit(v, full)));
}

const PNG = 'image/png';

/** Tệp ảnh đọc được để trả cho trình duyệt. */
export interface ScreenshotAsset {
  readonly data: Uint8Array;
  readonly contentType: string;
}

/**
 * Phân tích phần đường dẫn sau `screenshot-files/`: `repo/<tệp>` hoặc `cache/<commit 40 ký tự>/<tệp>`,
 * với `<tệp>` là `Screenshot.file` (`<SCR>/<trạng thái>@<kích thước>.png`, đã giải mã URL). Sai dạng
 * hoặc có đoạn `..`: `undefined`. Hàm thuần.
 */
export function parseScreenshotAsset(
  rest: string,
): { source: ScreenshotSource; file: string; commit?: string } | undefined {
  let parts: string[];
  try {
    parts = rest.split('/').map(decodeURIComponent);
  } catch {
    return undefined;
  }
  const [source, ...tail] = parts;
  let commitId: string | undefined;
  if (source === 'cache') {
    commitId = tail.shift();
    if (commitId === undefined || !FULL_COMMIT.test(commitId)) return undefined;
  } else if (source !== 'repo') return undefined;
  if (tail.length !== 2) return undefined;
  const [scr = '', name = ''] = tail;
  const file = `${scr}/${name}`;
  if (!SCR_CODE.test(scr) || !new RegExp(IMAGE_FILE_PATTERN).test(file) || !name.includes('@'))
    return undefined;
  if (/[\0/\\]/.test(name)) return undefined;
  return { source, file, ...(commitId === undefined ? {} : { commit: commitId }) };
}

/**
 * Tệp ảnh chụp: `repo/<tệp>` đọc tại đầu nhánh, `cache/<commit>/<tệp>` đọc từ thư mục đệm của bản cài
 * đặt. Không có hoặc đường dẫn sai: SYS-03. Cần quyền đọc.
 */
export async function readScreenshotAsset(
  ctx: Pick<Ctx, 'paths'>,
  opened: Pick<OpenedProject, 'repo' | 'project'>,
  actor: Actor,
  rest: string,
): Promise<Result<ScreenshotAsset>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const parsed = parseScreenshotAsset(rest);
  if (parsed === undefined) return err('SYS-03', {});
  if (parsed.source === 'repo') {
    const head = await headCommit(opened.repo);
    if (!head.ok) return head;
    const data = await readScreenshotImage(opened.repo, head.value, parsed.file);
    return data.ok
      ? ok({ data: data.value, contentType: PNG })
      : err('SYS-03', { file: parsed.file });
  }
  const path = screenshotCachePath(
    ctx.paths.root,
    opened.project.value.code,
    parsed.commit ?? '',
    parsed.file,
  );
  try {
    return ok({ data: new Uint8Array(await readFile(path)), contentType: PNG });
  } catch {
    return err('SYS-03', { file: parsed.file });
  }
}

// ---------------------------------------------------------------------------------------------
// Nhận xét (FR-S4-09)

/** Số ký tự (điểm mã) sau khi bỏ khoảng trắng đầu cuối. */
const length = (s: string) => [...s.trim()].length;

/**
 * `listDesignComments`: nhận xét theo thứ tự số, lọc theo `scr` và `status` (giá trị sai: SYS-02).
 * Cần quyền đọc.
 */
export async function getComments(
  opened: Pick<OpenedProject, 'repo'>,
  actor: Actor,
  filter: { readonly scr?: string; readonly status?: string } = {},
): Promise<Result<DesignComment[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  if (filter.scr !== undefined && !SCR_CODE.test(filter.scr))
    return err('SYS-02', { field: 'scr' });
  if (
    filter.status !== undefined &&
    !(COMMENT_STATUSES as readonly string[]).includes(filter.status)
  )
    return err('SYS-02', { field: 'status' });
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  return ok(
    [...d.value.data.comments]
      .filter(
        (c) =>
          (filter.scr === undefined || c.scr === filter.scr) &&
          (filter.status === undefined || c.status === filter.status),
      )
      .sort((a, b) => a.id - b.id),
  );
}

/** SCR có thiết kế: dòng trong `screens.yaml` hoặc tệp trong `prototype/<SCR>/`. */
function hasScreen(read: S4Read, scr: string): boolean {
  return (
    read.data.screens.some((s) => s.scr === scr) ||
    read.data.prototypeFiles.some((f) => f.startsWith(`prototype/${scr}/`))
  );
}

/**
 * `addDesignComment` (FR-S4-09, mục 5.6): nội dung 5 đến 2.000 ký tự sau khi bỏ khoảng trắng đầu cuối
 * (ERR-S4-02); SCR phải có trong prototype (không có: SYS-03). Nhận xét mới ở trạng thái `new`, số thứ
 * tự lớn nhất cộng một, ghi trong một commit. Mọi quyền được ghi (mục 5.9 của DDD-04).
 */
export async function addComment(
  ctx: Ctx,
  opened: Pick<OpenedProject, 'repo'>,
  actor: Actor,
  input: { readonly scr: string; readonly content: string },
): Promise<Result<DesignComment>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  if (!SCR_CODE.test(input.scr)) return err('SYS-02', { field: 'scr' });
  const content = input.content.trim();
  const n = length(content);
  if (n < COMMENT_CONTENT_MIN || n > COMMENT_CONTENT_MAX)
    return err('ERR-S4-02', { scr: input.scr });
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  if (!hasScreen(d.value, input.scr)) return err('SYS-03', { scr: input.scr });
  const items = d.value.data.comments;
  const comment: DesignComment = {
    id: nextCommentId(items),
    scr: input.scr,
    content,
    author: actor.userId,
    at: timestamp(ctx.clock),
    status: 'new',
  };
  const done = await write(
    ctx,
    opened,
    actor,
    [s4File('comments', formatComments([...items, comment]), d.value.blobs.comments)],
    `Nhận xét ${comment.id} trên ${input.scr}`,
    's4.comment.add',
  );
  return done.ok ? ok(comment) : done;
}

/** Đầu vào của `resolveDesignComment`. */
export interface CommentResolution {
  readonly status: unknown;
  readonly crCode?: unknown;
  readonly wontFixReason?: unknown;
}

const CR_CODE = /^CR-[0-9]{2,}$/;
const RESOLVED: readonly CommentStatus[] = ['fixed', 'to_cr', 'wont_fix'];

/**
 * Nhận xét sau khi xử lý (mục 5.6, BR-S4-23). Chỉ nhận xét `new` được xử lý (khác: SYS-02);
 * `wont_fix` đòi lý do 5 đến 1.000 ký tự (ERR-S4-03); `to_cr` đòi `crCode` dạng `CR-nn` (SYS-02).
 * Hàm thuần; việc CR có tồn tại do nơi gọi kiểm.
 */
export function resolvedComment(
  comment: DesignComment,
  input: CommentResolution,
): Result<DesignComment> {
  const status = input.status;
  if (typeof status !== 'string' || !(RESOLVED as readonly string[]).includes(status))
    return err('SYS-02', { field: 'status' });
  if (comment.status !== 'new')
    return err('SYS-02', { field: 'status', reason: `nhận xét ${comment.id} đã được xử lý` });
  const base: DesignComment = {
    id: comment.id,
    scr: comment.scr,
    content: comment.content,
    author: comment.author,
    at: comment.at,
    status: comment.status,
  };
  if (status === 'wont_fix') {
    const reason = typeof input.wontFixReason === 'string' ? input.wontFixReason.trim() : '';
    const n = length(reason);
    if (n < WONT_FIX_REASON_MIN || n > WONT_FIX_REASON_MAX)
      return err('ERR-S4-03', { id: comment.id });
    return ok({ ...base, status, wontFixReason: reason });
  }
  if (status === 'to_cr') {
    const cr = typeof input.crCode === 'string' ? input.crCode.trim() : '';
    if (!CR_CODE.test(cr)) return err('SYS-02', { field: 'crCode' });
    return ok({ ...base, status, crCode: cr });
  }
  return ok({ ...base, status: status as CommentStatus });
}

/**
 * `resolveDesignComment` (FR-S4-09): người soạn chọn cách xử lý; `to_cr` cần CR tồn tại tại đầu nhánh
 * (không có: SYS-03). `commentId` sai dạng: SYS-02; không có nhận xét: SYS-03. Ghi một commit.
 */
export async function resolveComment(
  ctx: Ctx,
  opened: Pick<OpenedProject, 'repo'>,
  actor: Actor,
  commentId: string,
  input: CommentResolution,
): Promise<Result<DesignComment>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  if (!/^[1-9][0-9]*$/.test(commentId)) return err('SYS-02', { field: 'commentId' });
  const id = Number(commentId);
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  const items = d.value.data.comments;
  const current = items.find((c) => c.id === id);
  if (current === undefined) return err('SYS-03', { commentId: id });
  const next = resolvedComment(current, input);
  if (!next.ok) return next;
  if (next.value.crCode !== undefined) {
    const crs = await readCrs(opened.repo, d.value.head);
    if (!crs.ok) return crs;
    if (!crs.value.some((c) => c.record.code === next.value.crCode))
      return err('SYS-03', { crCode: next.value.crCode });
  }
  const done = await write(
    ctx,
    opened,
    actor,
    [
      s4File(
        'comments',
        formatComments(items.map((c) => (c.id === id ? next.value : c))),
        d.value.blobs.comments,
      ),
    ],
    `Xử lý nhận xét ${id}: ${next.value.status}`,
    's4.comment.resolve',
  );
  return done.ok ? ok(next.value) : done;
}
