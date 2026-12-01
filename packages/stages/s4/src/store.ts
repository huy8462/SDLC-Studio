/**
 * Đọc và ghi tệp dữ liệu của giai đoạn 4 (mục 2.1, mục 3 của DDD-04; TSK-098).
 *
 * Đọc: tại một commit (`readS4Data`), từ ảnh chụp của bộ máy cổng (`s4DataFromSnapshot`) hoặc từ văn
 * bản đã có theo đường dẫn (`s4DataFrom`, hàm thuần). Sai cú pháp hoặc sai lược đồ là ERR-TRC-01 kèm
 * tên tệp; tệp chưa có thì danh sách rỗng (bộ quy chuẩn và bản ghi duyệt chưa có là `undefined`).
 * Bộ quy chuẩn Đã duyệt khi `TokensApproval.tokensHash` bằng SHA-256 của `tokens.json` hiện tại.
 * Ghi: nội dung với thứ tự khóa cố định, để hai lần lưu cùng dữ liệu cho cùng tệp.
 */
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

import type { GateSnapshot } from '@sdlc-studio/core/gate';
import { listFiles, readBlobs, readFileAt, type Repo } from '@sdlc-studio/core/git';
import { err, ok, parseYamlValue, stringifyYaml, type Result } from '@sdlc-studio/core/kernel';

import {
  a11ySummary,
  FIELDS,
  FILE_FIELDS,
  SHORT_COMMIT_LENGTH,
  validateA11yReport,
  validateApproval,
  validateComments,
  validateFlowCheckReport,
  validateFlows,
  validateScreens,
  validateScreenshotIndex,
  validateTokensFile,
  type A11yReport,
  type A11yViolation,
  type DesignComment,
  type DesignTokensFile,
  type FlowCheckReport,
  type ScreenDesign,
  type ScreenFlow,
  type Screenshot,
  type ScreenshotIndex,
  type ScreenshotViewport,
  type TokensApproval,
} from './model.js';

export const UIUX_DIR = 'docs/UIUX';
export const PROTOTYPE_DIR = `${UIUX_DIR}/prototype`;
export const S4_STATE_DIR = '.sdlc/stages/S4';
export const SCREENSHOTS_DIR = `${S4_STATE_DIR}/screenshots`;
export const A11Y_DIR = `${S4_STATE_DIR}/a11y`;
export const FLOW_CHECKS_DIR = `${S4_STATE_DIR}/flows`;

export const S4_FILES = {
  tokens: `${UIUX_DIR}/tokens.json`,
  flows: `${UIUX_DIR}/flows.yaml`,
  screens: `${UIUX_DIR}/screens.yaml`,
  approval: `${S4_STATE_DIR}/tokens-approval.yaml`,
  comments: `${S4_STATE_DIR}/comments.yaml`,
  screenshots: `${SCREENSHOTS_DIR}/index.yaml`,
} as const;

export type S4FileKind = keyof typeof S4_FILES;
export type S4BlobHashes = Partial<Record<S4FileKind, string>>;

/** Dòng đầu của các tệp YAML do gói ghi. */
export const FILE_HEADERS: Readonly<Partial<Record<S4FileKind | 'a11y' | 'flowChecks', string>>> = {
  flows: '# Một luồng màn hình cho mỗi UC: thực thể ScreenFlow của DDD-04.\n',
  screens: '# Danh sách thiết kế theo cặp (SCR, trạng thái): thực thể ScreenDesign của DDD-04.\n',
  screenshots: '# Thực thể Screenshot của DDD-04.\n',
  a11y: '# Thực thể A11yViolation của DDD-04: một lần kiểm tra khả năng truy cập.\n',
  flowChecks: '# Kết quả bấm thử luồng màn hình (CHK-S4-04).\n',
};

export interface S4Data {
  /** Nội dung `tokens.json`; chưa có tệp thì `undefined`. */
  readonly tokens?: DesignTokensFile;
  /** SHA-256 của `tokens.json`. */
  readonly tokensHash?: string;
  readonly approval?: TokensApproval;
  /** Bộ quy chuẩn ở trạng thái Đã duyệt (mục 4 của DDD-04). */
  readonly tokensApproved: boolean;
  readonly flows: readonly ScreenFlow[];
  readonly screens: readonly ScreenDesign[];
  /** Kích thước ghi trong `screenshots/index.yaml`. */
  readonly viewports: readonly ScreenshotViewport[];
  readonly screenshots: readonly Screenshot[];
  /** Các lần kiểm tra khả năng truy cập, mới nhất trước. */
  readonly a11yReports: readonly A11yReport[];
  /** Các lần bấm thử luồng, mới nhất trước. */
  readonly flowChecks: readonly FlowCheckReport[];
  readonly comments: readonly DesignComment[];
  /** Tệp của prototype, tính từ `docs/UIUX` (cùng gốc với `ScreenDesign.file`), theo thứ tự tên. */
  readonly prototypeFiles: readonly string[];
  /** Tệp ảnh PNG có trong repo, tính từ `screenshots/` (cùng gốc với `Screenshot.file`). */
  readonly screenshotImages: readonly string[];
}

export const EMPTY_S4_DATA: S4Data = {
  tokensApproved: false,
  flows: [],
  screens: [],
  viewports: [],
  screenshots: [],
  a11yReports: [],
  flowChecks: [],
  comments: [],
  prototypeFiles: [],
  screenshotImages: [],
};

/** SHA-256 của nội dung `tokens.json` (dấu nội dung của lần duyệt). */
export function tokensHash(content: string | Uint8Array): string {
  return createHash('sha256').update(content).digest('hex');
}

/** Bộ quy chuẩn Đã duyệt khi có bản ghi duyệt và `tokensHash` khớp nội dung hiện tại. */
export function isTokensApproved(
  approval: TokensApproval | undefined,
  tokensContent: string | Uint8Array | undefined,
): boolean {
  return (
    approval !== undefined &&
    tokensContent !== undefined &&
    approval.tokensHash === tokensHash(tokensContent)
  );
}

/** Tệp kết quả kiểm tra khả năng truy cập của một commit: `a11y/<mã commit ngắn>.yaml`. */
export function a11yReportPath(commit: string): string {
  return `${A11Y_DIR}/${commit.slice(0, SHORT_COMMIT_LENGTH)}.yaml`;
}

/** Tệp kết quả bấm thử luồng của một commit: `flows/<mã commit ngắn>.yaml`. */
export function flowCheckPath(commit: string): string {
  return `${FLOW_CHECKS_DIR}/${commit.slice(0, SHORT_COMMIT_LENGTH)}.yaml`;
}

/** Đường dẫn trong repo của một ảnh (`Screenshot.file` tính từ `screenshots/`). */
export function screenshotPath(file: string): string {
  return `${SCREENSHOTS_DIR}/${file}`;
}

/** Đường dẫn trong repo của một tệp tính từ `docs/UIUX` (`ScreenDesign.file`). */
export function uiuxPath(file: string): string {
  return `${UIUX_DIR}/${file}`;
}

/**
 * Ảnh trong thư mục đệm ngoài repo (mục 5.3 của DDD-04):
 * `<thư mục dữ liệu>/cache/<projectId>/s4/screenshots/<commit>/<SCR>/<trạng thái>@<kích thước>.png`.
 */
export function screenshotCachePath(
  dataDir: string,
  projectId: string,
  commit: string,
  file: string,
): string {
  // `join` theo dấu gạch của hệ điều hành: chỉ dẫn gửi tác tử và `--add-dir` cùng một dạng (test Windows).
  return join(dataDir, 'cache', projectId, 's4', 'screenshots', commit, ...file.split('/'));
}

const isA11yReport = (path: string) => /^\.sdlc\/stages\/S4\/a11y\/[^/]+\.yaml$/.test(path);
const isFlowCheck = (path: string) => /^\.sdlc\/stages\/S4\/flows\/[^/]+\.yaml$/.test(path);
const isStateYaml = (path: string) => path.startsWith(`${S4_STATE_DIR}/`) && path.endsWith('.yaml');

/**
 * Mã commit ngắn chỉ gồm chữ số (`commit: 9246230`, như tệp của `tools/uiux`) bị YAML đọc thành số
 * và có thể mất số 0 ở đầu: đặt vào ngoặc kép trước khi đọc.
 */
export function quoteCommits(text: string): string {
  return text.replace(
    /((?:^|[{,])[ \t]*commit:[ \t]*)([0-9a-f]{7,40})(?=[ \t]*(?:[,}#]|$))/gm,
    '$1"$2"',
  );
}

function fail(file: string, path: string, reason: string): Result<never> {
  return err('ERR-TRC-01', { file, path, reason });
}

function unique<T>(
  file: string,
  path: string,
  items: readonly T[],
  key: (x: T) => string,
): Result<void> {
  const seen = new Set<string>();
  for (const x of items) {
    const k = key(x);
    if (seen.has(k)) return fail(file, path, `${k} lặp lại`);
    seen.add(k);
  }
  return ok(undefined);
}

function parseJson(text: string, file: string): Result<unknown> {
  try {
    return ok(JSON.parse(text) as unknown);
  } catch (e) {
    return fail(file, '/', e instanceof Error ? e.message : String(e));
  }
}

function parseText(path: string, text: string): Result<unknown> {
  if (path.endsWith('.json')) return parseJson(text, path);
  return parseYamlValue(isStateYaml(path) ? quoteCommits(text) : text, path);
}

const newestFirst = <T extends { checkedAt: string; commit: string }>(a: T, b: T) =>
  b.checkedAt.localeCompare(a.checkedAt) || a.commit.localeCompare(b.commit);

function checkFlows(flows: readonly ScreenFlow[]): Result<void> {
  const file = S4_FILES.flows;
  const u = unique(file, '/flows', flows, (f) => f.uc);
  if (!u.ok) return u;
  for (const [i, f] of flows.entries()) {
    const nodes = new Set(f.nodes);
    for (const [j, e] of f.edges.entries()) {
      for (const end of [e.from, e.to])
        if (!nodes.has(end))
          return fail(file, `/flows/${i}/edges/${j}`, `${end} không thuộc nodes của ${f.uc}`);
    }
  }
  return ok(undefined);
}

/**
 * Dữ liệu giai đoạn 4 từ văn bản theo đường dẫn trong repo. `paths` là mọi tệp có trong commit dưới
 * `docs/UIUX` và `.sdlc/stages/S4` (để biết tệp prototype và tệp ảnh nào tồn tại); mặc định là các
 * khóa của `texts`. Hàm thuần.
 */
export function s4DataFrom(
  texts: ReadonlyMap<string, string>,
  paths: readonly string[] = [...texts.keys()],
): Result<S4Data> {
  const values = new Map<string, unknown>();
  for (const [path, text] of texts) {
    const isKnown =
      (Object.values(S4_FILES) as string[]).includes(path) ||
      isA11yReport(path) ||
      isFlowCheck(path);
    if (!isKnown) continue;
    const v = parseText(path, text);
    if (!v.ok) return v;
    values.set(path, v.value);
  }

  let tokens: DesignTokensFile | undefined;
  const rawTokens = values.get(S4_FILES.tokens);
  if (rawTokens !== undefined) {
    const t = validateTokensFile(rawTokens, { file: S4_FILES.tokens });
    if (!t.ok) return t;
    tokens = t.value;
  }
  const tokensText = texts.get(S4_FILES.tokens);
  const hash = tokensText === undefined ? undefined : tokensHash(tokensText);

  let approval: TokensApproval | undefined;
  const rawApproval = values.get(S4_FILES.approval);
  if (rawApproval !== undefined) {
    const a = validateApproval(rawApproval, { file: S4_FILES.approval });
    if (!a.ok) return a;
    approval = a.value;
  }

  const flows = validateFlows(values.get(S4_FILES.flows) ?? { flows: [] }, {
    file: S4_FILES.flows,
  });
  if (!flows.ok) return flows;
  const fc = checkFlows(flows.value.flows);
  if (!fc.ok) return fc;

  const screens = validateScreens(values.get(S4_FILES.screens) ?? { screens: [] }, {
    file: S4_FILES.screens,
  });
  if (!screens.ok) return screens;
  const su = unique(
    S4_FILES.screens,
    '/screens',
    screens.value.screens,
    (s) => `(${s.scr}, ${s.state})`,
  );
  if (!su.ok) return su;

  const index = validateScreenshotIndex(values.get(S4_FILES.screenshots) ?? { screenshots: [] }, {
    file: S4_FILES.screenshots,
  });
  if (!index.ok) return index;
  const iu = unique(S4_FILES.screenshots, '/screenshots', index.value.screenshots, (s) => s.file);
  if (!iu.ok) return iu;
  const vu = unique(S4_FILES.screenshots, '/viewports', index.value.viewports ?? [], (v) => v.name);
  if (!vu.ok) return vu;

  const comments = validateComments(values.get(S4_FILES.comments) ?? { items: [] }, {
    file: S4_FILES.comments,
  });
  if (!comments.ok) return comments;
  const cu = unique(S4_FILES.comments, '/items', comments.value.items, (c) => String(c.id));
  if (!cu.ok) return cu;

  const a11yReports: A11yReport[] = [];
  const flowChecks: FlowCheckReport[] = [];
  for (const [path, value] of [...values].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    if (isA11yReport(path)) {
      const r = validateA11yReport(value, { file: path });
      if (!r.ok) return r;
      a11yReports.push(r.value);
    } else if (isFlowCheck(path)) {
      const r = validateFlowCheckReport(value, { file: path });
      if (!r.ok) return r;
      flowChecks.push(r.value);
    }
  }

  const sorted = [...paths].sort();
  return ok({
    ...(tokens ? { tokens } : {}),
    ...(hash === undefined ? {} : { tokensHash: hash }),
    ...(approval ? { approval } : {}),
    tokensApproved: approval !== undefined && hash !== undefined && approval.tokensHash === hash,
    flows: flows.value.flows,
    screens: screens.value.screens,
    viewports: index.value.viewports ?? [],
    screenshots: index.value.screenshots,
    a11yReports: a11yReports.sort(newestFirst),
    flowChecks: flowChecks.sort(newestFirst),
    comments: comments.value.items,
    prototypeFiles: sorted
      .filter((p) => p.startsWith(`${PROTOTYPE_DIR}/`))
      .map((p) => p.slice(UIUX_DIR.length + 1)),
    screenshotImages: sorted
      .filter((p) => p.startsWith(`${SCREENSHOTS_DIR}/`) && p.endsWith('.png'))
      .map((p) => p.slice(SCREENSHOTS_DIR.length + 1)),
  });
}

/** Tệp cần đọc nội dung trong danh sách tệp của commit. */
function wanted(path: string): boolean {
  return (
    (Object.values(S4_FILES) as string[]).includes(path) || isA11yReport(path) || isFlowCheck(path)
  );
}

export interface S4Read {
  readonly data: S4Data;
  /** Mã băm blob của các tệp có trong commit, để ghi có kiểm tra xung đột. */
  readonly blobs: S4BlobHashes;
}

async function readAt(
  repo: Repo,
  commitRef: string,
  known: ReadonlyMap<string, string> = new Map(),
): Promise<Result<S4Read>> {
  const listed = await listFiles(repo, commitRef, [UIUX_DIR, S4_STATE_DIR]);
  if (!listed.ok) return listed;
  const needed = listed.value.filter((e) => wanted(e.path));
  const missing = needed.filter((e) => !known.has(e.path));
  const read = await readBlobs(
    repo,
    missing.map((e) => e.blobHash),
  );
  if (!read.ok) return read;
  const texts = new Map<string, string>();
  for (const e of needed) {
    const k = known.get(e.path);
    if (k !== undefined) texts.set(e.path, k);
  }
  for (const [i, e] of missing.entries())
    texts.set(e.path, Buffer.from(read.value[i] ?? []).toString('utf8'));
  const data = s4DataFrom(
    texts,
    listed.value.map((e) => e.path),
  );
  if (!data.ok) return data;
  const blobs: S4BlobHashes = {};
  for (const kind of Object.keys(S4_FILES) as S4FileKind[]) {
    const e = listed.value.find((f) => f.path === S4_FILES[kind]);
    if (e) blobs[kind] = e.blobHash;
  }
  return ok({ data: data.value, blobs });
}

/** Dữ liệu giai đoạn 4 tại `commitRef`. */
export function readS4Data(repo: Repo, commitRef: string): Promise<Result<S4Read>> {
  return readAt(repo, commitRef);
}

/**
 * Dữ liệu giai đoạn 4 từ ảnh chụp của bộ máy cổng: tệp của `docs/UIUX` lấy từ `snap.texts` khi có,
 * bản ghi trong `.sdlc/stages/S4` đọc tại `snap.commit`.
 */
export function s4DataFromSnapshot(
  snap: Pick<GateSnapshot, 'repo' | 'commit' | 'texts'>,
): Promise<Result<S4Read>> {
  return readAt(snap.repo, snap.commit, snap.texts);
}

/**
 * Văn bản của tệp prototype tại `commitRef`, theo đường dẫn tính từ `docs/UIUX`
 * (`prototype/SCR-01/default.html`). `files` rỗng hoặc bỏ trống thì đọc mọi tệp `.html` và `.css`.
 */
export async function readPrototypeTexts(
  repo: Repo,
  commitRef: string,
  files?: readonly string[],
): Promise<Result<Map<string, string>>> {
  const listed = await listFiles(repo, commitRef, [PROTOTYPE_DIR]);
  if (!listed.ok) return listed;
  const want = files && files.length > 0 ? new Set(files.map(uiuxPath)) : undefined;
  const picked = listed.value.filter((e) =>
    want ? want.has(e.path) : /\.(html|css)$/.test(e.path),
  );
  const read = await readBlobs(
    repo,
    picked.map((e) => e.blobHash),
  );
  if (!read.ok) return read;
  return ok(
    new Map(
      picked.map((e, i) => [
        e.path.slice(UIUX_DIR.length + 1),
        Buffer.from(read.value[i] ?? []).toString('utf8'),
      ]),
    ),
  );
}

/** Nội dung PNG của một ảnh (`Screenshot.file`) tại `commitRef`. */
export async function readScreenshotImage(
  repo: Repo,
  commitRef: string,
  file: string,
): Promise<Result<Uint8Array>> {
  const f = await readFileAt(repo, commitRef, screenshotPath(file));
  return f.ok ? ok(f.value.bytes) : f;
}

function ordered(value: object, fields: readonly string[]): Record<string, unknown> {
  const v = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const f of fields) if (v[f] !== undefined) out[f] = v[f];
  return out;
}

/** Nội dung `tokens.json`: JSON thụt 2 khoảng trắng, giữ thứ tự khóa của tệp. */
export function formatTokens(file: DesignTokensFile): string {
  return JSON.stringify(file, null, 2) + '\n';
}

/** Nội dung `flows.yaml`. */
export function formatFlows(flows: readonly ScreenFlow[]): string {
  return (
    (FILE_HEADERS.flows ?? '') +
    stringifyYaml({
      flows: flows.map((f) => ({
        ...ordered(f, FILE_FIELDS.ScreenFlow),
        edges: f.edges.map((e) => ordered(e, FIELDS.FlowEdge)),
      })),
    })
  );
}

/** Nội dung `screens.yaml`. */
export function formatScreens(screens: readonly ScreenDesign[]): string {
  return (
    (FILE_HEADERS.screens ?? '') +
    stringifyYaml({ screens: screens.map((s) => ordered(s, FIELDS.ScreenDesign)) })
  );
}

/** Nội dung `tokens-approval.yaml`. */
export function formatApproval(approval: TokensApproval): string {
  return stringifyYaml(ordered(approval, FIELDS.TokensApproval));
}

/** Nội dung `comments.yaml`. */
export function formatComments(items: readonly DesignComment[]): string {
  return stringifyYaml({ items: items.map((c) => ordered(c, FIELDS.DesignComment)) });
}

/** Nội dung `screenshots/index.yaml`. */
export function formatScreenshotIndex(index: ScreenshotIndex): string {
  return (
    (FILE_HEADERS.screenshots ?? '') +
    stringifyYaml({
      ...(index.viewports.length > 0
        ? { viewports: index.viewports.map((v) => ordered(v, FILE_FIELDS.ScreenshotViewport)) }
        : {}),
      screenshots: index.screenshots.map((s) => ({
        ...ordered(s, FIELDS.Screenshot),
        ...(s.highlight ? { highlight: ordered(s.highlight, FILE_FIELDS.Highlight) } : {}),
      })),
    })
  );
}

/** Một lần kiểm tra khả năng truy cập, kèm số vi phạm theo mức. Hàm thuần. */
export function a11yReport(
  commit: string,
  checkedAt: string,
  violations: readonly A11yViolation[],
  checked?: number,
): A11yReport {
  return {
    checkedAt,
    commit,
    ...(checked === undefined ? {} : { checked }),
    summary: a11ySummary(violations),
    violations,
  };
}

/** Nội dung `a11y/<mã commit ngắn>.yaml`. */
export function formatA11yReport(report: A11yReport): string {
  return (
    (FILE_HEADERS.a11y ?? '') +
    stringifyYaml({
      ...ordered(report, FILE_FIELDS.A11yReport),
      ...(report.summary ? { summary: ordered(report.summary, Object.keys(a11ySummary([]))) } : {}),
      violations: report.violations.map((v) => ordered(v, FIELDS.A11yViolation)),
    })
  );
}

/** Nội dung `flows/<mã commit ngắn>.yaml`. */
export function formatFlowCheckReport(report: FlowCheckReport): string {
  return (
    (FILE_HEADERS.flowChecks ?? '') +
    stringifyYaml({
      ...ordered(report, FILE_FIELDS.FlowCheckReport),
      flows: report.flows.map((f) => ordered(f, FILE_FIELDS.FlowCheck)),
    })
  );
}

export interface S4CommitFile {
  readonly path: string;
  readonly content: string | Uint8Array;
  readonly baseBlobHash?: string;
}

/** Tệp cho lời gọi `commit` của lõi. */
export function s4File(kind: S4FileKind, content: string, baseBlobHash?: string): S4CommitFile {
  return {
    path: S4_FILES[kind],
    content,
    ...(baseBlobHash === undefined ? {} : { baseBlobHash }),
  };
}

/** Tệp ảnh cho lời gọi `commit` của lõi (`Screenshot.file` tính từ `screenshots/`). */
export function screenshotImageFile(file: string, data: Uint8Array): S4CommitFile {
  return { path: screenshotPath(file), content: data };
}

/** Tệp kết quả kiểm tra khả năng truy cập cho lời gọi `commit` của lõi. */
export function a11yReportFile(report: A11yReport): S4CommitFile {
  return { path: a11yReportPath(report.commit), content: formatA11yReport(report) };
}

/** Tệp kết quả bấm thử luồng cho lời gọi `commit` của lõi. */
export function flowCheckFile(report: FlowCheckReport): S4CommitFile {
  return { path: flowCheckPath(report.commit), content: formatFlowCheckReport(report) };
}
