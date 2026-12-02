/**
 * Chụp ảnh hướng dẫn từ bản build qua API-07 (mục 5.4, 9 của DDD-08; FR-S8-08, 09, 13; BR-S8-23,
 * BR-S8-26; TSK-172). `captureGuideScreens(rel, environment, ugCodes?)` kiểm theo thứ tự:
 *
 * 1. Môi trường production hoặc không dùng dữ liệu mẫu: ERR-S8-03, trước khi mở trình duyệt. Không
 *    có tham số bỏ qua.
 * 2. Bản build đang chạy (`GET <address>/api/v1/session`, trường `version`) khác `Release.build`: ERR-S8-04.
 * 3. Mỗi mục UG có kịch bản `docs/UG/_data/capture/<UG>.yaml`, mỗi ngôn ngữ giao diện: `browser.run`
 *    cửa sổ 1440 x 900, `uiLanguage`, tài khoản mẫu của vai trò áp dụng. Mỗi bước `capture: true` cho
 *    một ảnh và hộp của phần tử.
 * 4. Bước không thực hiện được trong 30 giây: gọi lại 1 lần (chạy lại kịch bản của mục); vẫn lỗi thì
 *    ghi `CaptureStepFailure` (ERR-S8-05) và bỏ các bước còn lại của mục đó.
 * 5. Đánh dấu vùng lên bản sao (`highlight.ts`), ghi `docs/UG/images/<REL>/<ngôn ngữ>/`; ảnh gốc và
 *    hộp ở `.sdlc/stages/S8/screenshots/`.
 * 6. Một commit cho ảnh, chỉ mục và danh sách bước lỗi.
 */
import { Buffer } from 'node:buffer';

import {
  runBrowserJob,
  type BrowserJob,
  type BrowserRunOutput,
  type BrowserStep,
  type RunBrowserOptions,
} from '@sdlc-studio/core/browser';
import { commit, headCommit, listFiles, readBlobs, type Repo } from '@sdlc-studio/core/git';
import { sutUrl } from '@sdlc-studio/core/http';
import { secretKey, type SecretStore } from '@sdlc-studio/core/install';
import {
  compileSchema,
  err,
  ok,
  parseYamlValue,
  toTimestamp,
  type Result,
} from '@sdlc-studio/core/kernel';
import {
  authorize,
  readEnvironments,
  type Actor,
  type OpenedProject,
  type ProjectContext,
} from '@sdlc-studio/core/project';
import { readReleases } from './s7-data.js';

import { drawHighlight } from './highlight.js';
import { LANGUAGES, type CaptureStepFailure, type GuideShot, type Language } from './model.js';
import { CAPTURE_DIR, FAILURES_FILE, formatS8, readS8Data, s8Path, SHOTS_INDEX } from './store.js';
import { readUgSources, type UgItem } from './ug.js';

type Ctx = Pick<ProjectContext, 'clock' | 'commitOptions'>;

export const CAPTURE_VIEWPORT = { width: 1440, height: 900 } as const;
export const CAPTURE_STEP_TIMEOUT_MS = 30_000;

/** Một bước của kịch bản chụp; `step` là số bước của mục UG mà ảnh thuộc về. */
export interface CaptureScriptStep extends BrowserStep {
  readonly step?: number;
}

const validateScript = compileSchema<{ steps: CaptureScriptStep[] }>({
  type: 'object',
  additionalProperties: false,
  required: ['steps'],
  properties: {
    steps: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['action'],
        properties: {
          action: { enum: ['open', 'click', 'fill', 'wait'] },
          selector: { type: 'string', minLength: 1 },
          value: { type: 'string' },
          capture: { type: 'boolean' },
          step: { type: 'integer', minimum: 1 },
        },
      },
    },
  },
});

export interface CaptureDeps {
  /** Đọc phiên bản đang chạy của môi trường; mặc định `GET <address>/api/v1/session`. */
  readonly fetchVersion?: (address: string) => Promise<Result<string>>;
  /** `browser.run` (CMP-19); test thay bằng bản giả. */
  readonly runBrowser?: (
    job: BrowserJob,
    options: RunBrowserOptions,
  ) => Promise<Result<BrowserRunOutput>>;
  /** Tài khoản mẫu của vai trò, đọc từ kho bí mật; không có thì chạy không đăng nhập. */
  readonly account?: (
    projectCode: string,
    role: string,
  ) => Promise<{ readonly username: string; readonly password: string } | undefined>;
  /** Ngôn ngữ giao diện của sản phẩm; mặc định vi, en. */
  readonly languages?: readonly Language[];
}

export interface CaptureInput {
  readonly rel?: unknown;
  readonly environment?: unknown;
  readonly ugCodes?: unknown;
}

export interface CaptureOutput {
  readonly screenshots: GuideShot[];
  readonly failures: CaptureStepFailure[];
}

/**
 * Khóa kho bí mật của tài khoản mẫu một vai trò: `sdlc-studio/sample-account/<dự án>.<vai trò>`
 * (vai trò bỏ dấu, chữ thường, ký tự khác thành `-`). Giá trị là JSON `{username, password}`.
 */
export function sampleAccountKey(projectCode: string, role: string): string {
  const slug = role
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return secretKey('sample-account', `${projectCode}.${slug || 'role'}`.slice(0, 100));
}

/** Bộ đọc tài khoản mẫu từ kho bí mật; giá trị sai dạng hoặc không có thì `undefined`. */
export function secretAccounts(
  secrets: Pick<SecretStore, 'get'>,
): NonNullable<CaptureDeps['account']> {
  return async (projectCode, role) => {
    const v = await secrets.get(sampleAccountKey(projectCode, role));
    if (!v.ok || v.value === undefined) return undefined;
    try {
      const a = JSON.parse(v.value) as { username?: unknown; password?: unknown };
      return typeof a.username === 'string' && typeof a.password === 'string'
        ? { username: a.username, password: a.password }
        : undefined;
    } catch {
      return undefined;
    }
  };
}

/** Đọc phiên bản đang chạy qua `GET <address>/api/v1/session`. */
export async function fetchRunningVersion(address: string): Promise<Result<string>> {
  const url = sutUrl(address, '/api/v1/session');
  if (!url.ok) return url;
  try {
    const res = await fetch(url.value, { signal: AbortSignal.timeout(10_000), redirect: 'error' });
    // Bản cài SDLC Studio trả phiên bản ở tiêu đề `X-Sdlc-Version` cả khi chưa có phiên (401, CR-016);
    // hệ thống khác trả trường `version` của thân JSON.
    const header = res.headers.get('x-sdlc-version');
    const body = (await res.json().catch(() => ({}))) as { version?: unknown };
    if (typeof body.version === 'string') return ok(body.version);
    return header !== null && header !== ''
      ? ok(header)
      : err('ERR-S8-04', { address, running: '(không đọc được)' });
  } catch (e) {
    return err('ERR-S8-04', { address, running: '(không kết nối được)', reason: String(e) }, e);
  }
}

/** Kịch bản chụp của các mục UG tại `commit`, theo mã UG. Sai lược đồ: ERR-TRC-01 kèm tên tệp. */
export async function readCaptureScripts(
  repo: Repo,
  commitRef: string,
): Promise<Result<Map<string, CaptureScriptStep[]>>> {
  const listed = await listFiles(repo, commitRef, [CAPTURE_DIR]);
  if (!listed.ok) return listed;
  const files = listed.value.filter((f) => /\/UG-\d+\.yaml$/.test(f.path));
  const blobs = await readBlobs(
    repo,
    files.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  const out = new Map<string, CaptureScriptStep[]>();
  for (const [i, f] of files.entries()) {
    const v = parseYamlValue(Buffer.from(blobs.value[i] ?? []).toString('utf8'), f.path);
    if (!v.ok) return v;
    const s = validateScript(v.value, { file: f.path });
    if (!s.ok) return s;
    out.set(/(UG-\d+)\.yaml$/.exec(f.path)?.[1] ?? '', s.value.steps);
  }
  return ok(out);
}

/** Số bước UG của bước kịch bản thứ `i` (từ 0). */
const ugStepOf = (script: readonly CaptureScriptStep[], i: number): number =>
  script[i]?.step ?? i + 1;

/** SCR của bước UG `no` (cột SCR của bước, nếu không thì SCR đầu tiên của mục). */
const scrOf = (item: UgItem, no: number): string =>
  item.steps.find((s) => s.no === no)?.scrs[0] ?? item.scrs[0] ?? 'SCR-00';

interface ItemShot {
  readonly shot: GuideShot;
  readonly highlighted: Uint8Array;
  readonly original: Uint8Array;
}

/** Chạy kịch bản của một mục ở một ngôn ngữ, gọi lại 1 lần khi có bước không đạt. */
async function captureItem(
  item: UgItem,
  script: readonly CaptureScriptStep[],
  language: Language,
  ctx: {
    readonly rel: string;
    readonly build: string;
    readonly environment: string;
    readonly address: string;
    readonly at: string;
    readonly account?: { readonly username: string; readonly password: string };
    readonly run: NonNullable<CaptureDeps['runBrowser']>;
  },
): Promise<{ shots: ItemShot[]; failure?: CaptureStepFailure }> {
  const job: BrowserJob = {
    url: ctx.address,
    viewport: CAPTURE_VIEWPORT,
    job: 'script',
    uiLanguage: language,
    steps: script.map(({ step, ...s }) => {
      void step;
      return s;
    }),
    ref: item.code,
    ...(item.roles[0] ? { accountRef: item.roles[0] } : {}),
  };
  const options: RunBrowserOptions = {
    allowOrigins: [new URL(ctx.address).origin],
    stepTimeoutMs: CAPTURE_STEP_TIMEOUT_MS,
    ...(ctx.account ? { account: ctx.account } : {}),
  };
  let out: Result<BrowserRunOutput> = await ctx.run(job, options);
  const failed = (r: Result<BrowserRunOutput>) => !r.ok || r.value.steps.some((s) => !s.pass);
  if (failed(out)) out = await ctx.run(job, options);
  const shots: ItemShot[] = [];
  const images = out.ok ? out.value.images : [];
  for (const img of images) {
    if (img.step === undefined) continue;
    const no = ugStepOf(script, img.step);
    const highlighted = img.box ? drawHighlight(img.data, img.box, no) : img.data;
    shots.push({
      shot: {
        scr: scrOf(item, no),
        viewport: `${CAPTURE_VIEWPORT.width}x${CAPTURE_VIEWPORT.height}`,
        file: s8Path.image(ctx.rel, language, item.code, no),
        takenAt: ctx.at,
        build: ctx.build,
        uiLanguage: language,
        ug: item.code,
        step: no,
        ...(img.box
          ? {
              highlight: {
                x: Math.round(img.box.x),
                y: Math.round(img.box.y),
                width: Math.round(img.box.width),
                height: Math.round(img.box.height),
              },
            }
          : {}),
        environment: ctx.environment,
        rel: ctx.rel,
        original: s8Path.original(ctx.rel, language, item.code, no),
      },
      highlighted,
      original: img.data,
    });
  }
  // Hai bước kịch bản cùng một bước của mục: ảnh sau thay ảnh trước (cùng tệp).
  const unique = [...new Map(shots.map((x) => [x.shot.step, x])).values()];
  if (!failed(out)) return { shots: unique };
  const bad = out.ok ? out.value.steps.find((s) => !s.pass) : undefined;
  const index = bad?.index ?? 0;
  const reason = out.ok ? (bad?.error ?? 'không thực hiện được') : out.error.code;
  return {
    shots: unique,
    failure: {
      ug: item.code,
      step: ugStepOf(script, index),
      build: ctx.build,
      uiLanguage: language,
      error: `ERR-S8-05: ${reason}`.slice(0, 500),
    },
  };
}

/** `captureGuideScreens` (FR-S8-08, FR-S8-09, FR-S8-13). */
export async function captureGuideScreens(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  input: CaptureInput,
  deps: CaptureDeps = {},
  progress: (message: string) => void = () => {},
  signal?: AbortSignal,
): Promise<Result<CaptureOutput>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const rel = typeof input.rel === 'string' ? input.rel.trim() : '';
  const envName = typeof input.environment === 'string' ? input.environment.trim() : '';
  const wanted = Array.isArray(input.ugCodes)
    ? input.ugCodes.filter((c): c is string => typeof c === 'string')
    : [];
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const envs = await readEnvironments(opened.repo, head.value);
  if (!envs.ok) return envs;
  const env = envs.value.find((e) => e.name === envName);
  if (env === undefined)
    return err('SYS-02', { field: 'environment', value: envName, reason: 'chưa khai báo' });
  // Bước 1 (BR-S8-23): không có ngoại lệ, không có tham số bỏ qua.
  if (env.isProduction || env.kind === 'production' || !env.usesSampleData)
    return err('ERR-S8-03', { environment: env.name });
  const s7 = await readReleases(opened.repo, head.value);
  if (!s7.ok) return s7;
  const release = s7.value.find((r) => r.code === rel);
  if (release === undefined)
    return err('SYS-02', { field: 'rel', value: rel, reason: 'không có REL' });
  if (env.address === undefined)
    return err('SYS-02', { field: 'environment', value: env.name, reason: 'chưa có địa chỉ' });
  // Bước 2: bản build đang chạy.
  const running = await (deps.fetchVersion ?? fetchRunningVersion)(env.address);
  if (!running.ok) return running;
  if (running.value !== release.build)
    return err('ERR-S8-04', { running: running.value, expected: release.build, rel });
  // Bước 3, 4, 5.
  const p = opened.project.value;
  const src = await readUgSources(opened.repo, head.value, p.sourceLanguage, p.currentPhase ?? 99);
  if (!src.ok) return src;
  const scripts = await readCaptureScripts(opened.repo, head.value);
  if (!scripts.ok) return scripts;
  const items = src.value.items.filter(
    (i) => scripts.value.has(i.code) && (wanted.length === 0 || wanted.includes(i.code)),
  );
  const languages = deps.languages ?? LANGUAGES;
  const at = toTimestamp(ctx.clock.now());
  const shots: ItemShot[] = [];
  const failures: CaptureStepFailure[] = [];
  const total = items.length * languages.length;
  let done = 0;
  for (const item of items) {
    const account = item.roles[0] ? await deps.account?.(p.code, item.roles[0]) : undefined;
    for (const language of languages) {
      if (signal?.aborted) return err('SYS-06', { reason: 'đã dừng' });
      const r = await captureItem(item, scripts.value.get(item.code) ?? [], language, {
        rel,
        build: release.build,
        environment: env.name,
        address: env.address,
        at,
        ...(account ? { account } : {}),
        run: deps.runBrowser ?? runBrowserJob,
      });
      shots.push(...r.shots);
      if (r.failure) failures.push(r.failure);
      done += 1;
      progress(`${item.code} ${language} (${done}/${total})`);
    }
  }
  // Bước 6: một commit cho ảnh, chỉ mục và bước lỗi.
  const read = await readS8Data(opened.repo, head.value);
  if (!read.ok) return read;
  const key = (s: { ug: string; step: number; uiLanguage: string }, r: string) =>
    `${r}|${s.ug}|${s.step}|${s.uiLanguage}`;
  const fresh = new Set(shots.map((s) => key(s.shot, rel)));
  const index = [
    ...read.value.data.screenshots.filter((s) => !fresh.has(key(s, s.rel))),
    ...shots.map((s) => s.shot),
  ];
  // Bước lỗi cũ của các mục, ngôn ngữ vừa chạy được thay bằng kết quả mới.
  const ran = new Set(items.flatMap((i) => languages.map((l) => `${i.code}|${l}`)));
  const failList = [
    ...read.value.data.failures.filter(
      (f) => !(f.build === release.build && ran.has(`${f.ug}|${f.uiLanguage}`)),
    ),
    ...failures,
  ];
  const files = [
    ...shots.flatMap((s) => [
      { path: s.shot.file, content: s.highlighted },
      { path: s.shot.original ?? '', content: s.original },
    ]),
    {
      path: SHOTS_INDEX,
      content: formatS8.shots(index),
      baseBlobHash: read.value.blobs.get(SHOTS_INDEX) ?? '',
    },
    {
      path: FAILURES_FILE,
      content: formatS8.failures(failList),
      baseBlobHash: read.value.blobs.get(FAILURES_FILE) ?? '',
    },
  ];
  const made = await commit(
    opened.repo,
    {
      files,
      message: `Chụp ảnh hướng dẫn ${rel} trên ${env.name}: ${shots.length} ảnh, ${failures.length} bước không chụp được`,
      trailers: { 'Sdlc-Action': 's8.capture' },
      author: { name: actor.displayName, email: actor.email },
    },
    ctx.commitOptions,
  );
  if (!made.ok) return made;
  return ok({ screenshots: shots.map((s) => s.shot), failures });
}

/** `listGuideScreenshots` (FR-S8-08): ảnh của hướng dẫn, lọc theo REL. */
export async function listGuideScreenshots(
  opened: OpenedProject,
  actor: Actor,
  rel?: string,
): Promise<Result<{ screenshots: GuideShot[]; failures: CaptureStepFailure[] }>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS8Data(opened.repo, head.value);
  if (!read.ok) return read;
  const s7 = await readReleases(opened.repo, head.value);
  if (!s7.ok) return s7;
  const build = s7.value.find((r) => r.code === rel)?.build;
  return ok({
    screenshots: read.value.data.screenshots.filter((s) => !rel || s.rel === rel),
    failures: read.value.data.failures.filter((f) => !rel || f.build === build),
  });
}

/** Thư mục được phép tải ảnh của hướng dẫn sử dụng (ảnh đã đánh dấu và ảnh gốc). */
const SHOT_DIRS = ['docs/UG/images/', '.sdlc/stages/S8/screenshots/'] as const;

/**
 * `downloadGuideScreenshot`: trả byte của một ảnh PNG trong thư viện ảnh ở commit đầu, để SCR-78 hiện
 * ảnh (CR-016). Chỉ nhận đường dẫn dưới `docs/UG/images/` hoặc `.sdlc/stages/S8/screenshots/`, đuôi
 * `.png`, không có `..`: sai thì SYS-02; không có tệp thì SYS-03. Quyền đọc dự án.
 */
export async function downloadGuideScreenshot(
  opened: OpenedProject,
  actor: Actor,
  path: string,
): Promise<Result<{ path: string; data: Buffer }>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const p = path.replace(/\\/g, '/');
  if (
    !SHOT_DIRS.some((d) => p.startsWith(d)) ||
    !p.toLowerCase().endsWith('.png') ||
    p.split('/').some((s) => s === '..' || s === '.' || s === '')
  )
    return err('SYS-02', { path });
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const files = await listFiles(opened.repo, head.value, [p]);
  if (!files.ok) return files;
  const entry = files.value.find((f) => f.path === p);
  if (entry === undefined) return err('SYS-03', { path });
  const blobs = await readBlobs(opened.repo, [entry.blobHash]);
  if (!blobs.ok) return blobs;
  return ok({ path: p, data: Buffer.from(blobs.value[0] ?? []) });
}
