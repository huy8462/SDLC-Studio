/**
 * Chụp ảnh từng màn hình, trạng thái, kích thước và kiểm tra khả năng truy cập của giai đoạn 4 (mục
 * 5.3, 5.4 của DDD-04; FR-S4-07, FR-S4-08, BR-S4-22, BR-S4-24; TSK-100).
 *
 * - Prototype được phục vụ tại commit nội dung của cổng 4 (`contentCommit(4)`) bằng máy chủ tạm trên
 *   `127.0.0.1`; mọi lời gọi `browser.run` (API-07) chỉ được phép tới đúng nguồn gốc đó.
 * - Mỗi cặp (SCR, trạng thái) và mỗi `Viewport`: một việc `screenshot`; mỗi cặp: một việc `a11y` ở
 *   kích thước đầu tiên; mỗi `ScreenFlow`: một việc `script` bấm theo luồng (mục 5.4).
 * - Trang không mở được (ERR-S4-04) chỉ làm hỏng cặp đó: ghi vào `failed`, các cặp khác vẫn chạy.
 *   Máy thiếu Chromium (SYS-07) làm cả lần chụp lỗi và không ghi gì.
 * - Ảnh trạng thái `default` ở mọi kích thước, `screenshots/index.yaml`, kết quả khả năng truy cập
 *   `a11y/<commit>.yaml` và kết quả bấm thử luồng `flows/<commit>.yaml` ghi vào repo trong một commit.
 *   `Screenshot.commit` là commit gần nhất chạm thư mục `prototype/<SCR>/` hoặc `tokens.json`.
 * - Ảnh của các trạng thái khác là bằng chứng sinh lại được (BR-S4-22): ghi vào thư mục đệm ngoài repo
 *   `<thư mục dữ liệu>/cache/<projectId>/s4/screenshots/<commit nội dung>/`, kèm `index.yaml` của thư
 *   mục đệm; `ensureScreenshotCache` chụp lại phần còn thiếu khi cần xem.
 *
 * Phần lập kế hoạch và gộp chỉ mục là hàm thuần; phần chạy trình duyệt, ghi đệm và commit ở cuối tệp.
 */
import { readFile } from 'node:fs/promises';

import { runBrowserJob, type BrowserRunOutput } from '@sdlc-studio/core/browser';
import { collectedPath, contentCommitOf } from '@sdlc-studio/core/gate';
import {
  commit,
  gitText,
  type CommitAuthor,
  type CommitFile,
  type CommitOptions,
  type Repo,
} from '@sdlc-studio/core/git';
import {
  err,
  ok,
  parseYamlValue,
  stringifyYaml,
  systemClock,
  writeFileAtomic,
  type Clock,
  type Result,
} from '@sdlc-studio/core/kernel';
import { defaultParams, readProject, type Viewport } from '@sdlc-studio/core/project';

import {
  A11Y_KIND,
  FLOWS_KIND,
  type A11yCollected,
  type FlowRun,
  type FlowsCollected,
  type PageFailure,
} from './checks.js';
import { LAST_TOUCH_PATHS, lastTouchFrom, parseNameLog } from './gate-input.js';
import {
  screenshotFile,
  validateScreenshotIndex,
  type A11yReport,
  type A11yViolation,
  type FlowCheckReport,
  type ScreenDesign,
  type ScreenFlow,
  type Screenshot,
  type ScreenshotIndex,
  type ScreenshotViewport,
} from './model.js';
import { BROWSER_CONCURRENCY, flowRunFrom, flowSteps, mapLimit, type S4PackDeps } from './pack.js';
import { LOCAL_PROJECT_ID, servePrototype, type ServedPrototype } from './serve.js';
import {
  a11yReport,
  a11yReportFile,
  flowCheckFile,
  formatScreenshotIndex,
  quoteCommits,
  readS4Data,
  s4File,
  screenshotCachePath,
  screenshotImageFile,
  screenshotPath,
  type S4Data,
} from './store.js';

/** Cổng của giai đoạn 4: commit nội dung tính trên `docs/UIUX`. */
export const S4_GATE = 4;
/** Trạng thái có ảnh lưu trong repo (BR-S4-22). */
export const REPO_STATE = 'default';
/** Tên tệp chỉ mục của thư mục đệm ảnh, cùng định dạng với `screenshots/index.yaml`. */
export const CACHE_INDEX = 'index.yaml';
/** Dòng cuối thông điệp của commit chụp ảnh. */
export const CAPTURE_ACTION = 's4.capture';

/** Trạng thái được chụp: mọi trạng thái, chỉ `default` (ảnh của repo), hay chỉ các trạng thái khác. */
export type CaptureStates = 'all' | 'default' | 'others';
export const CAPTURE_STATES: readonly CaptureStates[] = ['all', 'default', 'others'];

/** Đầu vào của `captureScreens` (`{screens}` của openapi, kèm tùy chọn của gói). */
export interface CaptureRequest {
  /** Mã SCR cần chụp; bỏ trống hoặc rỗng là mọi SCR của `screens.yaml`. */
  readonly screens?: readonly string[];
  /** Mặc định `all`. */
  readonly states?: CaptureStates;
  /** Kiểm tra khả năng truy cập; mặc định có. */
  readonly a11y?: boolean;
  /** Bấm thử luồng (mục 5.4); mặc định có khi không lọc SCR. */
  readonly flows?: boolean;
}

export interface CaptureDeps extends S4PackDeps {
  /** Thư mục dữ liệu của bản cài đặt (`InstallPaths.root`); bỏ trống thì không ghi thư mục đệm. */
  readonly dataDir?: string;
  /** Mã dự án trong đường dẫn của thư mục đệm và của máy chủ tạm. */
  readonly projectId?: string;
  /** Sau mỗi việc (ảnh, kiểm tra, luồng): số việc đã xong và tổng số việc (TSK-114). */
  readonly onProgress?: (done: number, total: number) => void;
}

/** Một việc chụp: một cặp (SCR, trạng thái) ở một kích thước. */
export interface ShotJob {
  readonly design: ScreenDesign;
  readonly viewport: Viewport;
  /** `Screenshot.file`: `<SCR>/<trạng thái>@<tên kích thước>.png`. */
  readonly file: string;
  /** Ảnh lưu trong repo (trạng thái `default`) hay trong thư mục đệm. */
  readonly inRepo: boolean;
}

/** Một cặp hoặc một ảnh không chụp, không kiểm được (ERR-S4-04 hoặc lỗi khác của `browser.run`). */
export interface CaptureFailure extends PageFailure {
  readonly job: 'screenshot' | 'a11y';
  /** Kích thước của ảnh không chụp được (`screenshot`). */
  readonly viewport?: string;
}

/** Một ảnh đã chụp. */
export interface CapturedShot {
  readonly screenshot: Screenshot;
  readonly data: Uint8Array;
  /** SHA-256 dạng hex của nội dung PNG. */
  readonly hash: string;
  readonly inRepo: boolean;
}

/** Kết quả chạy trình duyệt của một lần chụp, chưa ghi đi đâu. */
export interface CaptureRun {
  readonly contentCommit: string;
  readonly takenAt: string;
  /** Kích thước đã dùng, theo thứ tự cấu hình. */
  readonly viewports: readonly ScreenshotViewport[];
  /** SCR thuộc phạm vi lần chụp, theo thứ tự số. */
  readonly scrs: readonly string[];
  /** Lần chụp gồm mọi SCR và mọi trạng thái. */
  readonly full: boolean;
  readonly shots: readonly CapturedShot[];
  /** Kết quả khả năng truy cập; không kiểm thì `undefined`. */
  readonly a11y?: {
    /** Cặp (SCR, trạng thái) đã kiểm. */
    readonly pairs: readonly Pick<ScreenDesign, 'scr' | 'state'>[];
    readonly checked: number;
    readonly violations: readonly A11yViolation[];
  };
  readonly flows?: FlowsCollected;
  readonly failed: readonly CaptureFailure[];
}

// ---------------------------------------------------------------- hàm thuần

const scrNo = (code: string) => Number(code.replace(/^\D+/, ''));
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const byScr = (a: string, b: string) => scrNo(a) - scrNo(b) || cmp(a, b);

/** Tên kích thước dùng trong tên tệp ảnh: bỏ ký tự không đặt được trong tên tệp. */
export function viewportFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|\0]/g, '-').trim() || 'viewport';
}

/** Hai mã commit trùng nhau khi mã ngắn (ít nhất 7 ký tự) là tiền tố của mã kia. */
export function sameCommit(a: string | undefined, b: string | undefined): boolean {
  if (a === undefined || b === undefined || a.length < 7 || b.length < 7) return false;
  return a.length <= b.length ? b.startsWith(a) : a.startsWith(b);
}

const stateWanted = (state: string, states: CaptureStates) =>
  states === 'all' || (states === 'default') === (state === REPO_STATE);

/**
 * Các cặp (SCR, trạng thái) của lần chụp theo thứ tự `screens.yaml`. Mã SCR không có trong
 * `screens.yaml` là SYS-02 (`field: screens`). Hàm thuần.
 */
export function selectDesigns(
  designs: readonly ScreenDesign[],
  request: Pick<CaptureRequest, 'screens' | 'states'> = {},
): Result<ScreenDesign[]> {
  const states = request.states ?? 'all';
  if (!CAPTURE_STATES.includes(states))
    return err('SYS-02', { field: 'states', reason: 'invalid', value: String(states) });
  const filter = request.screens?.length ? new Set(request.screens) : undefined;
  if (filter) {
    const known = new Set(designs.map((d) => d.scr));
    const unknown = [...filter].filter((s) => !known.has(s));
    if (unknown.length > 0)
      return err('SYS-02', { field: 'screens', reason: 'unknown', value: unknown.join(', ') });
  }
  return ok(designs.filter((d) => (!filter || filter.has(d.scr)) && stateWanted(d.state, states)));
}

/** Việc chụp của mỗi cặp ở mỗi kích thước (cặp trước, kích thước sau). Hàm thuần. */
export function shotJobs(
  designs: readonly ScreenDesign[],
  viewports: readonly Viewport[],
): ShotJob[] {
  return designs.flatMap((design) =>
    viewports.map((viewport) => ({
      design,
      viewport,
      file: screenshotFile(design.scr, design.state, viewportFileName(viewport.name)),
      inRepo: design.state === REPO_STATE,
    })),
  );
}

/**
 * Kích thước ghi vào chỉ mục: kích thước đang cấu hình (giữ nhãn đã có theo tên), rồi kích thước cũ
 * còn được dòng nào của chỉ mục dùng. Hàm thuần.
 */
export function indexViewports(
  configured: readonly Viewport[],
  existing: readonly ScreenshotViewport[],
  rows: readonly Pick<Screenshot, 'viewport'>[] = [],
): ScreenshotViewport[] {
  const label = new Map(existing.map((v) => [v.name, v.label]));
  const out: ScreenshotViewport[] = configured.map((v) => {
    const l = label.get(v.name);
    return {
      name: v.name,
      ...(l === undefined ? {} : { label: l }),
      width: v.width,
      height: v.height,
    };
  });
  const used = new Set(rows.map((r) => r.viewport));
  for (const v of existing)
    if (used.has(v.name) && !out.some((o) => o.name === v.name)) out.push(v);
  return out;
}

/** Thứ tự dòng của chỉ mục ảnh: theo SCR, `default` trước, theo thứ tự kích thước, theo tên tệp. */
export function sortScreenshots(
  rows: readonly Screenshot[],
  viewports: readonly Pick<ScreenshotViewport, 'name'>[],
): Screenshot[] {
  const vp = (name: string) => {
    const i = viewports.findIndex((v) => v.name === name);
    return i < 0 ? viewports.length : i;
  };
  const st = (s: string | undefined) => (s === REPO_STATE ? 0 : 1);
  return [...rows].sort(
    (a, b) =>
      byScr(a.scr, b.scr) ||
      st(a.state) - st(b.state) ||
      cmp(a.state ?? '', b.state ?? '') ||
      vp(a.viewport) - vp(b.viewport) ||
      cmp(a.file, b.file),
  );
}

/**
 * Chỉ mục ảnh của repo sau lần chụp (BR-S4-22): dòng của ảnh mới thay dòng cùng tệp; dòng của trạng
 * thái khác `default` thuộc các SCR vừa chụp bị bỏ (repo chỉ lưu ảnh `default`), tệp của chúng nằm
 * trong `removed`. Dòng của SCR khác giữ nguyên. Hàm thuần.
 */
export function mergeScreenshotIndex(
  existing: ScreenshotIndex,
  shots: readonly Screenshot[],
  scrs: readonly string[],
  configured: readonly Viewport[],
): { index: ScreenshotIndex; removed: string[] } {
  const fresh = new Set(shots.map((s) => s.file));
  const touched = new Set(scrs);
  const removed: string[] = [];
  const kept = existing.screenshots.filter((s) => {
    if (fresh.has(s.file)) return false;
    if (touched.has(s.scr) && s.state !== REPO_STATE) {
      removed.push(s.file);
      return false;
    }
    return true;
  });
  const rows = [...kept, ...shots];
  const viewports = indexViewports(configured, existing.viewports, rows);
  return { index: { viewports, screenshots: sortScreenshots(rows, viewports) }, removed };
}

const byViolation = (a: A11yViolation, b: A11yViolation) =>
  byScr(a.scr, b.scr) || cmp(a.state, b.state) || cmp(a.rule, b.rule) || cmp(a.element, b.element);

/**
 * Kết quả khả năng truy cập của commit nội dung sau lần kiểm. Lần kiểm đủ mọi cặp thay cả tệp. Lần kiểm
 * một phần gộp với `existing`: tệp của cùng commit, không có thì tệp mới nhất của commit trước (sửa một
 * SCR tạo commit nội dung mới, nhưng kết quả của các SCR khác vẫn đúng). Vi phạm của cặp không kiểm lại
 * giữ nguyên; khi có `current` (các cặp của thiết kế hiện tại), vi phạm của cặp không còn trong thiết kế
 * bị bỏ. Hàm thuần.
 */
export function mergeA11yReport(
  existing: A11yReport | undefined,
  run: {
    readonly contentCommit: string;
    readonly takenAt: string;
    readonly pairs: readonly Pick<ScreenDesign, 'scr' | 'state'>[];
    readonly full: boolean;
    readonly checked: number;
    readonly violations: readonly A11yViolation[];
    readonly current?: readonly Pick<ScreenDesign, 'scr' | 'state'>[];
  },
): A11yReport {
  if (run.full || existing === undefined)
    return a11yReport(
      run.contentCommit,
      run.takenAt,
      [...run.violations].sort(byViolation),
      run.full ? run.checked : undefined,
    );
  const key = (p: Pick<ScreenDesign, 'scr' | 'state'>) => `${p.scr}\n${p.state}`;
  const touched = new Set(run.pairs.map(key));
  const known = run.current === undefined ? undefined : new Set(run.current.map(key));
  const violations = [
    ...existing.violations.filter(
      (v) => !touched.has(key(v)) && (known === undefined || known.has(key(v))),
    ),
    ...run.violations,
  ].sort(byViolation);
  const same = sameCommit(existing.commit, run.contentCommit);
  return a11yReport(
    run.contentCommit,
    run.takenAt,
    violations,
    same ? existing.checked : undefined,
  );
}

/** Tệp `flows/<commit>.yaml` từ kết quả bấm thử luồng (chỉ các thuộc tính của tệp). Hàm thuần. */
export function flowCheckReport(flows: FlowsCollected): FlowCheckReport {
  return {
    checkedAt: flows.checkedAt,
    commit: flows.commit,
    flows: flows.flows.map((f) => ({ uc: f.uc, steps: f.steps, pass: f.pass })),
  };
}

/** Kết quả thu thập `a11y` của cổng 4 từ một lần chụp đủ. Hàm thuần. */
export function a11yCollectedFrom(run: CaptureRun): A11yCollected | undefined {
  if (!run.full || run.a11y === undefined) return undefined;
  return {
    checkedAt: run.takenAt,
    commit: run.contentCommit,
    checked: run.a11y.checked,
    violations: [...run.a11y.violations].sort(byViolation),
    failed: run.failed
      .filter((f) => f.job === 'a11y')
      .map(({ scr, state, code, message }) => ({
        scr,
        state,
        code,
        ...(message === undefined ? {} : { message }),
      })),
  };
}

/** Nội dung tệp kết quả thu thập (`.sdlc/stages/S4/collected/<loại>.yaml`), như bước thu thập của lõi. */
function collectedFile(kind: string, commitId: string, at: string, result: unknown): CommitFile {
  return {
    path: collectedPath(S4_GATE, kind),
    content: stringifyYaml({ kind, commit: commitId, at, result }),
  };
}

/** Tệp và tệp cần xóa của commit chụp ảnh. Hàm thuần. */
export function captureCommitFiles(
  data: Pick<S4Data, 'viewports' | 'screenshots' | 'screenshotImages' | 'a11yReports'> &
    Partial<Pick<S4Data, 'screens'>>,
  run: CaptureRun,
  configured: readonly Viewport[],
  blobs: { readonly screenshots?: string } = {},
): { files: CommitFile[]; deletes: string[] } {
  const files: CommitFile[] = [];
  const deletes: string[] = [];
  const repoShots = run.shots.filter((s) => s.inRepo);
  const touchesIndex =
    repoShots.length > 0 ||
    data.screenshots.some((s) => run.scrs.includes(s.scr) && s.state !== REPO_STATE);
  if (touchesIndex) {
    const merged = mergeScreenshotIndex(
      { viewports: data.viewports, screenshots: data.screenshots },
      repoShots.map((s) => s.screenshot),
      run.scrs,
      configured,
    );
    files.push(s4File('screenshots', formatScreenshotIndex(merged.index), blobs.screenshots));
    for (const s of repoShots) files.push(screenshotImageFile(s.screenshot.file, s.data));
    const images = new Set(data.screenshotImages);
    for (const f of merged.removed) if (images.has(f)) deletes.push(screenshotPath(f));
  }
  if (run.a11y !== undefined) {
    // `a11yReports` xếp mới nhất trước: tệp của cùng commit, không có thì tệp mới nhất.
    const existing =
      data.a11yReports.find((r) => sameCommit(r.commit, run.contentCommit)) ?? data.a11yReports[0];
    files.push(
      a11yReportFile(
        mergeA11yReport(existing, {
          contentCommit: run.contentCommit,
          takenAt: run.takenAt,
          pairs: run.a11y.pairs,
          full: run.full,
          checked: run.a11y.checked,
          violations: run.a11y.violations,
          ...(data.screens === undefined
            ? {}
            : { current: data.screens.map(({ scr, state }) => ({ scr, state })) }),
        }),
      ),
    );
    const collected = a11yCollectedFrom(run);
    if (collected) files.push(collectedFile(A11Y_KIND, run.contentCommit, run.takenAt, collected));
  }
  if (run.flows !== undefined) {
    files.push(flowCheckFile(flowCheckReport(run.flows)));
    if (run.full) files.push(collectedFile(FLOWS_KIND, run.contentCommit, run.takenAt, run.flows));
  }
  return { files, deletes };
}

/** Dòng chỉ mục của các ảnh trong thư mục đệm sau khi ghi thêm `shots`. Hàm thuần. */
export function mergeCacheIndex(
  existing: ScreenshotIndex,
  shots: readonly Screenshot[],
  configured: readonly Viewport[],
): ScreenshotIndex {
  const fresh = new Set(shots.map((s) => s.file));
  const rows = [...existing.screenshots.filter((s) => !fresh.has(s.file)), ...shots];
  const viewports = indexViewports(configured, existing.viewports, rows);
  return { viewports, screenshots: sortScreenshots(rows, viewports) };
}

// ---------------------------------------------------------------- đọc git, thư mục đệm

const isoNow = (clock: Clock) =>
  clock
    .now()
    .toISOString()
    .replace(/\.\d{3}Z$/, 'Z');

/** Commit nội dung của cổng 4 tại `ref` (commit gần nhất chạm `docs/UIUX`, bỏ qua `.sdlc`). */
export function s4ContentCommit(repo: Repo, ref = 'HEAD'): Promise<Result<string>> {
  return contentCommitOf(repo, ref, S4_GATE);
}

/** Commit gần nhất chạm thư mục `prototype/<SCR>/` hoặc `tokens.json`, theo mã SCR (mục 5.3). */
export async function screenCommits(
  repo: Repo,
  commitRef: string,
): Promise<Result<Map<string, string>>> {
  const log = await gitText(repo.root, [
    'log',
    '--format=%x1e%H',
    '--name-only',
    '--no-renames',
    commitRef,
    '--',
    ...LAST_TOUCH_PATHS,
  ]);
  return log.ok ? ok(lastTouchFrom(parseNameLog(log.value))) : log;
}

/** Kích thước chụp ảnh: của bên gọi, không thì `ProjectParams.viewports` tại commit, không thì mặc định. */
export async function captureViewports(
  repo: Repo,
  commitRef: string,
  deps: Pick<CaptureDeps, 'viewports'> = {},
): Promise<readonly Viewport[]> {
  if (deps.viewports !== undefined && deps.viewports.length > 0) return deps.viewports;
  const p = await readProject(repo, commitRef);
  const vs = p.ok ? p.value.value.params.viewports : [];
  return vs.length > 0 ? vs : defaultParams().viewports;
}

/** Đường dẫn ảnh của thư mục đệm (theo `Screenshot.file`) cho commit nội dung. */
export function cachePath(
  deps: Pick<CaptureDeps, 'projectId'>,
  dataDir: string,
  commitId: string,
  file: string,
): string {
  return screenshotCachePath(dataDir, deps.projectId ?? LOCAL_PROJECT_ID, commitId, file);
}

const exists = async (path: string) =>
  readFile(path).then(
    () => true,
    () => false,
  );

/**
 * Chỉ mục ảnh của thư mục đệm tại commit nội dung, chỉ gồm dòng còn tệp ảnh. Chưa có thư mục đệm thì
 * chỉ mục rỗng; tệp chỉ mục hỏng cũng coi như chưa có (thư mục đệm sinh lại được).
 */
export async function readScreenshotCache(
  dataDir: string,
  commitId: string,
  deps: Pick<CaptureDeps, 'projectId'> = {},
): Promise<ScreenshotIndex> {
  const empty: ScreenshotIndex = { viewports: [], screenshots: [] };
  let text: string;
  try {
    text = await readFile(cachePath(deps, dataDir, commitId, CACHE_INDEX), 'utf8');
  } catch {
    return empty;
  }
  const parsed = parseYamlValue(quoteCommits(text), CACHE_INDEX);
  if (!parsed.ok) return empty;
  const index = validateScreenshotIndex(parsed.value, { file: CACHE_INDEX });
  if (!index.ok) return empty;
  const rows: Screenshot[] = [];
  for (const s of index.value.screenshots)
    if (await exists(cachePath(deps, dataDir, commitId, s.file))) rows.push(s);
  return { viewports: index.value.viewports ?? [], screenshots: rows };
}

/** Việc đang chạy theo khóa (trong tiến trình): việc cùng khóa chạy lần lượt. */
const queues = new Map<string, Promise<void>>();

/** Chạy `task` sau mọi việc cùng `key` đã xếp trước (khóa của thư mục đệm một commit). */
function serialized<T>(key: string, task: () => Promise<T>): Promise<T> {
  const prev = queues.get(key) ?? Promise.resolve();
  const next = prev.then(task, task);
  const tail = next.then(
    () => undefined,
    () => undefined,
  );
  queues.set(key, tail);
  void tail.then(() => {
    if (queues.get(key) === tail) queues.delete(key);
  });
  return next;
}

/** Ghi ảnh không thuộc repo của lần chụp vào thư mục đệm và cập nhật chỉ mục của thư mục đệm. */
export async function writeScreenshotCache(
  dataDir: string,
  run: CaptureRun,
  configured: readonly Viewport[],
  deps: Pick<CaptureDeps, 'projectId'> = {},
): Promise<Result<Screenshot[]>> {
  const shots = run.shots.filter((s) => !s.inRepo);
  if (shots.length === 0) return ok([]);
  try {
    for (const s of shots)
      await writeFileAtomic(cachePath(deps, dataDir, run.contentCommit, s.screenshot.file), s.data);
    // Đọc, gộp, ghi chỉ mục lần lượt: hai lần chụp cùng lúc không ghi đè dòng của nhau.
    const indexPath = cachePath(deps, dataDir, run.contentCommit, CACHE_INDEX);
    await serialized(`index\n${indexPath}`, async () => {
      const existing = await readScreenshotCache(dataDir, run.contentCommit, deps);
      const index = mergeCacheIndex(
        existing,
        shots.map((s) => s.screenshot),
        configured,
      );
      await writeFileAtomic(indexPath, formatScreenshotIndex(index));
    });
    return ok(shots.map((s) => s.screenshot));
  } catch (e) {
    return err(
      'SYS-01',
      { tool: 'screenshot-cache', reason: e instanceof Error ? e.message : String(e) },
      e,
    );
  }
}

// ---------------------------------------------------------------- chạy trình duyệt

/** Phạm vi của một lần chạy trình duyệt. */
export interface CapturePlan {
  readonly shots: readonly ShotJob[];
  /** Cặp cần kiểm tra khả năng truy cập (ở kích thước đầu tiên). */
  readonly a11y?: readonly ScreenDesign[];
  /** Luồng cần bấm thử (ở kích thước đầu tiên). */
  readonly flows?: readonly ScreenFlow[];
  readonly scrs: readonly string[];
  readonly full: boolean;
}

type Job =
  | { readonly kind: 'shot'; readonly shot: ShotJob }
  | { readonly kind: 'a11y'; readonly design: ScreenDesign }
  | { readonly kind: 'flow'; readonly flow: ScreenFlow };

type JobOut =
  | { readonly kind: 'shot'; readonly shot?: CapturedShot; readonly failed?: CaptureFailure }
  | {
      readonly kind: 'a11y';
      readonly violations: A11yViolation[];
      readonly failed?: CaptureFailure;
    }
  | { readonly kind: 'flow'; readonly run: FlowRun }
  | { readonly kind: 'skip' };

const reasonOf = (r: Result<unknown>) => {
  if (r.ok) return undefined;
  const p = r.error.params ?? {};
  const reason = p['reason'];
  return typeof reason === 'string' ? reason : undefined;
};

/** Trang của một thiết kế trên máy chủ tạm. */
const designUrl = (served: ServedPrototype, d: ScreenDesign) =>
  new URL(d.file.replace(/^prototype\//, ''), served.baseUrl).href;

/**
 * Chạy `browser.run` cho mọi việc của `plan` trên prototype phục vụ tại `contentCommit`. Mỗi trang
 * không mở được ghi vào `failed`; SYS-07 (thiếu Chromium) trả lỗi cho cả lần chạy.
 */
export async function runCapture(
  repo: Repo,
  contentCommit: string,
  plan: CapturePlan,
  viewports: readonly Viewport[],
  deps: CaptureDeps = {},
): Promise<Result<CaptureRun>> {
  const run = deps.runBrowser ?? runBrowserJob;
  const clock = deps.clock ?? systemClock;
  const first = viewports[0] ?? (defaultParams().viewports[0] as Viewport);
  const touched = await screenCommits(repo, contentCommit);
  if (!touched.ok) return touched;
  const served = await (deps.serve ?? ((r, c) => servePrototype(r, c, deps.projectId)))(
    repo,
    contentCommit,
  );
  if (!served.ok) return served;
  const takenAt = isoNow(clock);
  const options = {
    allowOrigins: [served.value.origin],
    ...(deps.openTimeoutMs === undefined ? {} : { openTimeoutMs: deps.openTimeoutMs }),
    ...(deps.stepTimeoutMs === undefined ? {} : { stepTimeoutMs: deps.stepTimeoutMs }),
  };
  const jobs: Job[] = [
    ...plan.shots.map((shot): Job => ({ kind: 'shot', shot })),
    ...(plan.a11y ?? []).map((design): Job => ({ kind: 'a11y', design })),
    ...(plan.flows ?? []).map((flow): Job => ({ kind: 'flow', flow })),
  ];
  let stop: Result<never> | undefined;
  const halt = (r: Result<BrowserRunOutput>) => {
    if (!r.ok && r.error.code === 'SYS-07') stop ??= r;
  };
  let finished = 0;
  // Đếm việc đã xong để báo tiến độ (TSK-114).
  const counted =
    (f: (job: Job) => Promise<JobOut>) =>
    async (job: Job): Promise<JobOut> => {
      const out = await f(job);
      finished += 1;
      deps.onProgress?.(finished, jobs.length);
      return out;
    };
  try {
    const outs = await mapLimit(
      jobs,
      deps.concurrency ?? BROWSER_CONCURRENCY,
      counted(async (job): Promise<JobOut> => {
        if (stop) return { kind: 'skip' };
        if (job.kind === 'shot') {
          const { design: d, viewport: vp } = job.shot;
          const r = await run(
            {
              url: designUrl(served.value, d),
              viewport: { width: vp.width, height: vp.height },
              job: 'screenshot',
              ref: d.scr,
            },
            options,
          );
          halt(r);
          const image = r.ok ? r.value.images[0] : undefined;
          if (!r.ok || image === undefined) {
            const message = r.ok ? 'no_image' : reasonOf(r);
            return {
              kind: 'shot',
              failed: {
                job: 'screenshot',
                scr: d.scr,
                state: d.state,
                viewport: vp.name,
                code: r.ok ? 'SYS-01' : r.error.code,
                ...(message === undefined ? {} : { message }),
              },
            };
          }
          const screenCommit = touched.value.get(d.scr) ?? contentCommit;
          return {
            kind: 'shot',
            shot: {
              screenshot: {
                scr: d.scr,
                state: d.state,
                viewport: vp.name,
                commit: screenCommit,
                file: job.shot.file,
                takenAt,
              },
              data: image.data,
              hash: image.hash,
              inRepo: job.shot.inRepo,
            },
          };
        }
        if (job.kind === 'a11y') {
          const d = job.design;
          const r = await run(
            {
              url: designUrl(served.value, d),
              viewport: { width: first.width, height: first.height },
              job: 'a11y',
              ref: d.scr,
            },
            options,
          );
          halt(r);
          if (!r.ok) {
            const message = reasonOf(r);
            return {
              kind: 'a11y',
              violations: [],
              failed: {
                job: 'a11y',
                scr: d.scr,
                state: d.state,
                code: r.error.code,
                ...(message === undefined ? {} : { message }),
              },
            };
          }
          return {
            kind: 'a11y',
            violations: r.value.a11yViolations.map((x) => ({
              scr: d.scr,
              state: d.state,
              rule: x.rule,
              impact: x.impact,
              element: x.target,
              commit: contentCommit,
            })),
          };
        }
        const r = await run(
          {
            url: served.value.baseUrl,
            viewport: { width: first.width, height: first.height },
            steps: flowSteps(job.flow),
            job: 'script',
            ref: job.flow.uc,
          },
          options,
        );
        halt(r);
        return { kind: 'flow', run: flowRunFrom(job.flow, r) };
      }),
    );
    if (stop) return stop;

    const shots: CapturedShot[] = [];
    const failed: CaptureFailure[] = [];
    const violations: A11yViolation[] = [];
    const flowRuns: FlowRun[] = [];
    for (const o of outs) {
      if (o.kind === 'shot') {
        if (o.shot) shots.push(o.shot);
        if (o.failed) failed.push(o.failed);
      } else if (o.kind === 'a11y') {
        violations.push(...o.violations);
        if (o.failed) failed.push(o.failed);
      } else if (o.kind === 'flow') flowRuns.push(o.run);
    }
    // Cặp có việc `a11y` lỗi không được tính là đã kiểm: vi phạm cũ của cặp đó được giữ khi gộp.
    const a11yFailed = new Set(
      failed.filter((f) => f.job === 'a11y').map((f) => `${f.scr}\n${f.state}`),
    );
    const a11yChecked = (plan.a11y ?? []).filter((d) => !a11yFailed.has(`${d.scr}\n${d.state}`));
    return ok({
      contentCommit,
      takenAt,
      viewports: indexViewports(viewports, []),
      scrs: [...plan.scrs].sort(byScr),
      full: plan.full,
      shots,
      ...(plan.a11y === undefined
        ? {}
        : {
            a11y: {
              pairs: a11yChecked.map((d) => ({ scr: d.scr, state: d.state })),
              checked: a11yChecked.length,
              violations: violations.sort(byViolation),
            },
          }),
      ...(plan.flows === undefined
        ? {}
        : { flows: { checkedAt: takenAt, commit: contentCommit, flows: flowRuns } }),
      failed,
    });
  } finally {
    await served.value.close();
  }
}

// ---------------------------------------------------------------- thao tác của gói

/** Kết quả của `captureScreens`. */
export interface CaptureScreensOutput {
  /** Đầu nhánh sau lần chụp (commit chụp ảnh, hoặc đầu nhánh cũ khi không có gì đổi). */
  readonly commit: string;
  readonly created: boolean;
  readonly contentCommit: string;
  /** Mọi ảnh vừa chụp: ảnh `default` trong repo, ảnh khác trong thư mục đệm. */
  readonly screenshots: readonly Screenshot[];
  readonly violations: readonly A11yViolation[];
  /** Cặp hoặc ảnh không chụp, không kiểm được (ERR-S4-04 cho từng cặp). */
  readonly failed: readonly CaptureFailure[];
  readonly flows?: FlowsCollected;
}

export interface CaptureScreensDeps extends CaptureDeps {
  readonly author: CommitAuthor;
  readonly commitOptions?: CommitOptions;
}

/** Kế hoạch chụp của một yêu cầu trên dữ liệu giai đoạn 4 tại commit nội dung. Hàm thuần. */
export function capturePlan(
  data: Pick<S4Data, 'screens' | 'flows'>,
  request: CaptureRequest,
  viewports: readonly Viewport[],
): Result<CapturePlan> {
  const designs = selectDesigns(data.screens, request);
  if (!designs.ok) return designs;
  const filtered = (request.screens?.length ?? 0) > 0;
  const states = request.states ?? 'all';
  const scrs = [...new Set(designs.value.map((d) => d.scr))];
  const flows = request.flows ?? !filtered;
  return ok({
    shots: shotJobs(designs.value, viewports),
    ...(request.a11y === false ? {} : { a11y: designs.value }),
    ...(flows ? { flows: data.flows } : {}),
    scrs: filtered ? [...new Set(request.screens)] : scrs,
    full: !filtered && states === 'all',
  });
}

/**
 * `captureScreens` (mục 5.3 của DDD-04): chụp, kiểm tra khả năng truy cập và bấm thử luồng trên commit
 * nội dung hiện tại; ghi ảnh của trạng thái khác vào thư mục đệm; ghi ảnh `default`, `index.yaml`,
 * kết quả khả năng truy cập và kết quả bấm thử luồng vào repo trong một commit (`Sdlc-Action:
 * s4.capture`). Lần chụp đủ còn ghi kết quả thu thập `a11y`, `flows` của cổng 4 cho commit nội dung đó.
 * Không kiểm quyền: nơi gọi (điểm cuối) kiểm.
 */
export async function captureScreens(
  repo: Repo,
  request: CaptureRequest,
  deps: CaptureScreensDeps,
): Promise<Result<CaptureScreensOutput>> {
  const content = await s4ContentCommit(repo);
  if (!content.ok) return content;
  const at = await readS4Data(repo, content.value);
  if (!at.ok) return at;
  const viewports = await captureViewports(repo, content.value, deps);
  const plan = capturePlan(at.value.data, request, viewports);
  if (!plan.ok) return plan;
  const run = await runCapture(repo, content.value, plan.value, viewports, deps);
  if (!run.ok) return run;

  if (deps.dataDir !== undefined) {
    const cached = await writeScreenshotCache(deps.dataDir, run.value, viewports, deps);
    if (!cached.ok) return cached;
  }

  const head = await readS4Data(repo, 'HEAD');
  if (!head.ok) return head;
  const { files, deletes } = captureCommitFiles(
    head.value.data,
    run.value,
    viewports,
    head.value.blobs,
  );
  let commitId = content.value;
  let created = false;
  if (files.length > 0 || deletes.length > 0) {
    const done = await commit(
      repo,
      {
        files,
        ...(deletes.length > 0 ? { deletes } : {}),
        message: `Chụp ảnh màn hình và kiểm tra khả năng truy cập: ${run.value.scrs.length} SCR`,
        trailers: { 'Sdlc-Action': CAPTURE_ACTION },
        author: deps.author,
      },
      deps.commitOptions,
    );
    if (!done.ok) return done;
    commitId = done.value.commit;
    created = done.value.created;
  }
  return ok({
    commit: commitId,
    created,
    contentCommit: content.value,
    screenshots: sortScreenshots(
      run.value.shots.map((s) => s.screenshot),
      run.value.viewports,
    ),
    violations: run.value.a11y?.violations ?? [],
    failed: run.value.failed,
    ...(run.value.flows === undefined ? {} : { flows: run.value.flows }),
  });
}

/** Kết quả của `ensureScreenshotCache`. */
export interface CacheOutput {
  readonly contentCommit: string;
  /** Dòng của thư mục đệm cho các cặp được hỏi (đã có và vừa chụp). */
  readonly screenshots: readonly Screenshot[];
  /** Số ảnh vừa chụp lại. */
  readonly captured: number;
  readonly failed: readonly CaptureFailure[];
}

/**
 * Bảo đảm thư mục đệm có ảnh của các trạng thái khác `default` tại commit nội dung (mục 5.3; dùng khi
 * mở SCR-51 và trước CHK-S4-09): ảnh còn thiếu được chụp lại, ảnh đã có không chụp lại. `commit` là
 * commit nội dung cần xem; bỏ trống thì commit nội dung hiện tại. Không ghi gì vào repo.
 */
export async function ensureScreenshotCache(
  repo: Repo,
  request: Pick<CaptureRequest, 'screens'> & { readonly commit?: string },
  deps: CaptureDeps & { readonly dataDir: string },
): Promise<Result<CacheOutput>> {
  let contentCommit = request.commit;
  if (contentCommit === undefined) {
    const c = await s4ContentCommit(repo);
    if (!c.ok) return c;
    contentCommit = c.value;
  }
  // Yêu cầu giống hệt đang chạy thì dùng chung kết quả; yêu cầu khác trên cùng thư mục đệm chạy lần
  // lượt, nên lần sau chỉ chụp phần lần trước chưa có.
  const dir = cachePath(deps, deps.dataDir, contentCommit, '');
  const key = `${dir}\n${request.screens === undefined ? '*' : [...request.screens].sort().join(',')}`;
  const running = inflight.get(key);
  if (running) return running;
  const commitId = contentCommit;
  const job = serialized(`ensure\n${dir}`, () => fillCache(repo, commitId, request, deps));
  inflight.set(key, job);
  try {
    return await job;
  } finally {
    inflight.delete(key);
  }
}

/** Yêu cầu `ensureScreenshotCache` đang chạy, theo thư mục đệm và SCR được hỏi. */
const inflight = new Map<string, Promise<Result<CacheOutput>>>();

async function fillCache(
  repo: Repo,
  contentCommit: string,
  request: Pick<CaptureRequest, 'screens'>,
  deps: CaptureDeps & { readonly dataDir: string },
): Promise<Result<CacheOutput>> {
  const at = await readS4Data(repo, contentCommit);
  if (!at.ok) return at;
  const viewports = await captureViewports(repo, contentCommit, deps);
  const designs = selectDesigns(at.value.data.screens, {
    ...(request.screens ? { screens: request.screens } : {}),
    states: 'others',
  });
  if (!designs.ok) return designs;
  const jobs = shotJobs(designs.value, viewports);
  const wanted = new Set(jobs.map((j) => j.file));
  const pick = (index: ScreenshotIndex) => index.screenshots.filter((s) => wanted.has(s.file));
  const before = await readScreenshotCache(deps.dataDir, contentCommit, deps);
  const have = new Set(before.screenshots.map((s) => s.file));
  const missing = jobs.filter((j) => !have.has(j.file));
  if (missing.length === 0)
    return ok({ contentCommit, screenshots: pick(before), captured: 0, failed: [] });
  const run = await runCapture(
    repo,
    contentCommit,
    {
      shots: missing,
      scrs: [...new Set(missing.map((j) => j.design.scr))],
      full: false,
    },
    viewports,
    deps,
  );
  if (!run.ok) return run;
  const written = await writeScreenshotCache(deps.dataDir, run.value, viewports, deps);
  if (!written.ok) return written;
  const after = await readScreenshotCache(deps.dataDir, contentCommit, deps);
  return ok({
    contentCommit,
    screenshots: pick(after),
    captured: written.value.length,
    failed: run.value.failed,
  });
}
