/**
 * CMP-19 Tự động hóa trình duyệt, thao tác `browser.run` của API-07 (integrations.yaml; mục 5.18 của
 * DDD-00; mục 9 của DDD-04; TSK-097).
 *
 * - Trước khi mở trình duyệt, địa chỉ của việc và địa chỉ của mọi bước `open` phải thuộc danh sách
 *   nguồn gốc cho phép do bên gọi truyền vào (`127.0.0.1` của bản cài đặt, `Environment.baseUrl`);
 *   địa chỉ khác bị từ chối và trình duyệt không được mở.
 * - Mỗi việc một tiến trình Chromium và một ngữ cảnh mới, đóng khi xong; không dùng lại hồ sơ.
 * - Mọi yêu cầu của trang (kể cả điều hướng, ảnh, fetch, WebSocket) ra ngoài danh sách cho phép bị
 *   chặn ngay trong trình duyệt (chặn theo route) và được ghi vào `blocked`. Yêu cầu được phép do
 *   lõi gửi thay trình duyệt, không theo chuyển hướng: chuỗi chuyển hướng được kiểm từng đích.
 * - 30 giây cho mỗi lần mở trang, 10 giây cho mỗi bước; không gọi lại khi một bước không đạt: bước
 *   đó ghi là không đạt, các bước sau không chạy.
 * - Lỗi mở trang (quá thời gian, mã HTTP lỗi, bị chặn) gắn với đúng địa chỉ của trang đó: mở trang
 *   của việc không được trả ERR-S4-04 kèm địa chỉ và `ref`; bước `open` không được ghi trong kết
 *   quả bước kèm địa chỉ.
 * - axe-core nạp từ tệp `axe.min.js` của gói cài kèm, không tải từ mạng; bộ tiêu chí WCAG 2.2 mức AA.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';

import { errors, type Browser, type BrowserContext, type Page } from 'playwright-core';

import { err, ok, type Result } from '../kernel/index.js';
import {
  isMissingBrowser,
  closeBrowser,
  launchChromium,
  OPEN_TIMEOUT_MS,
  SETUP_HINT,
  STEP_TIMEOUT_MS,
  type LaunchBrowser,
} from './render.js';

/** Loại việc của API-07. */
export const BROWSER_JOB_KINDS = ['screenshot', 'a11y', 'script'] as const;
export type BrowserJobKind = (typeof BROWSER_JOB_KINDS)[number];

/** Thao tác của một bước. */
export const BROWSER_STEP_ACTIONS = ['open', 'click', 'fill', 'wait'] as const;
export type BrowserStepAction = (typeof BROWSER_STEP_ACTIONS)[number];

export interface BrowserStep {
  readonly action: BrowserStepAction;
  /** Bộ chọn CSS của phần tử (`click`, `fill`, `wait`). */
  readonly selector?: string;
  /**
   * `open`: địa chỉ trang, tương đối theo `url` của việc (bỏ trống là chính `url`). `fill`: giá trị
   * nhập. `wait` không có bộ chọn: số mili giây chờ (tối đa bằng thời gian chờ của bước).
   */
  readonly value?: string;
  /** Chụp một ảnh ở bước này, kèm tọa độ hộp của phần tử được thao tác. */
  readonly capture?: boolean;
}

export interface Viewport {
  readonly width: number;
  readonly height: number;
}

/** Đầu vào của `browser.run` (API-07). */
export interface BrowserJob {
  readonly url: string;
  readonly viewport: Viewport;
  readonly steps?: readonly BrowserStep[];
  readonly job: BrowserJobKind;
  readonly uiLanguage?: 'vi' | 'en';
  /**
   * Tài khoản mẫu theo vai trò (giai đoạn 8; mục 9 của DDD-08): tên mục trong kho bí mật. Bên gọi đọc
   * kho và truyền `RunBrowserOptions.account`; bước `fill` có giá trị `{{account.username}}` hoặc
   * `{{account.password}}` được thay ngay trước khi gõ, không ghi vào kịch bản, nhật ký hay kết quả.
   */
  readonly accountRef?: string;
  /** Mã của trang để gắn lỗi (mã SCR, mã UG); chỉ dùng trong lỗi và kết quả. */
  readonly ref?: string;
}

export interface ElementBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface BrowserImage {
  /** Đường dẫn tệp đã ghi khi có `outDir`; nếu không, tên tệp gợi ý. */
  readonly path: string;
  /** SHA-256 dạng hex của nội dung PNG. */
  readonly hash: string;
  /** Chỉ số bước (từ 0) khi ảnh được chụp ở một bước có `capture`. */
  readonly step?: number;
  readonly box?: ElementBox;
  readonly data: Uint8Array;
}

/** Mức của axe-core; `serious` và `critical` là "nghiêm trọng" (BR-S4-24). */
export type A11yImpact = 'minor' | 'moderate' | 'serious' | 'critical';

export interface A11yViolation {
  readonly rule: string;
  readonly impact: A11yImpact;
  /** Bộ chọn của phần tử vi phạm. */
  readonly target: string;
}

export interface StepResult {
  readonly index: number;
  readonly action: BrowserStepAction;
  readonly pass: boolean;
  /** Địa chỉ trang mà bước chạy trên đó; với `open` là trang được mở. */
  readonly url: string;
  readonly error?: string;
  /** Mã lỗi khi bước `open` không mở được trang. */
  readonly code?: 'ERR-S4-04';
  readonly timeout?: boolean;
}

/** Đầu ra của `browser.run`. */
export interface BrowserRunOutput {
  readonly images: BrowserImage[];
  readonly a11yViolations: A11yViolation[];
  readonly steps: StepResult[];
  /** Yêu cầu của trang ra ngoài danh sách cho phép đã bị chặn (không trùng, tối đa 100). */
  readonly blocked: string[];
}

export interface RunBrowserOptions {
  /** Nguồn gốc được phép, ví dụ `http://127.0.0.1:4310`. */
  readonly allowOrigins: readonly string[];
  /** Thư mục ghi ảnh; bỏ trống thì chỉ trả nội dung ảnh. */
  readonly outDir?: string;
  /** Chụp cả trang (mặc định) hay chỉ khung nhìn ở việc `screenshot`. */
  readonly fullPage?: boolean;
  readonly openTimeoutMs?: number;
  readonly stepTimeoutMs?: number;
  /** Thẻ quy tắc của axe-core; mặc định WCAG 2.2 mức AA. */
  readonly a11yTags?: readonly string[];
  /** Mở trình duyệt; kiểm thử thay bằng bản giả. */
  readonly launch?: LaunchBrowser;
  /** Tài khoản mẫu đã đọc từ kho bí mật cho `BrowserJob.accountRef`. */
  readonly account?: { readonly username: string; readonly password: string };
}

/** Thay chỗ giữ chỗ tài khoản mẫu trong giá trị bước `fill`. Hàm thuần. */
export function fillValue(
  value: string,
  account?: { readonly username: string; readonly password: string },
): string {
  if (account === undefined) return value;
  return value
    .replaceAll('{{account.username}}', account.username)
    .replaceAll('{{account.password}}', account.password);
}

/** WCAG 2.2 mức AA (FR-S4-08) theo thẻ của axe-core. */
export const WCAG22_AA_TAGS: readonly string[] = [
  'wcag2a',
  'wcag2aa',
  'wcag21a',
  'wcag21aa',
  'wcag22aa',
];

/** Giới hạn kích thước cửa sổ (mục 7 của SRS-04). */
export const VIEWPORT_LIMITS = {
  width: { min: 320, max: 3840 },
  height: { min: 320, max: 2160 },
} as const;

const MAX_BLOCKED = 100;
/** Số lần chuyển hướng tối đa được kiểm (như CMP-20). */
const MAX_REDIRECTS = 5;
const IMPACTS: readonly A11yImpact[] = ['minor', 'moderate', 'serious', 'critical'];

const require = createRequire(import.meta.url);

/** Đường dẫn tệp `axe.min.js` của gói `axe-core` cài kèm. */
export function axeScriptPath(): string {
  return require.resolve('axe-core/axe.min.js');
}

let axeSource: string | undefined;
function axeScript(): string {
  axeSource ??= readFileSync(axeScriptPath(), 'utf8');
  return axeSource;
}

/** Nguồn gốc chuẩn của một địa chỉ http hoặc https; địa chỉ khác trả `undefined`. */
export function originOf(url: string): string | undefined {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.origin : undefined;
  } catch {
    return undefined;
  }
}

/** Địa chỉ có thuộc danh sách nguồn gốc cho phép không (so đủ giao thức, tên máy, cổng). */
export function isAllowedUrl(url: string, allowOrigins: readonly string[]): boolean {
  const origin = originOf(url);
  if (origin === undefined) return false;
  return allowOrigins.some((o) => originOf(o) === origin);
}

/** Địa chỉ của bước `open`, tính theo địa chỉ của việc. */
export function resolveOpenUrl(jobUrl: string, value?: string): string {
  return value === undefined || value === '' ? jobUrl : new URL(value, jobUrl).href;
}

/**
 * Kiểm tra đầu vào trước khi mở trình duyệt (hàm thuần). Lỗi trả SYS-02 với `field` và `reason`;
 * địa chỉ ngoài danh sách cho phép có `reason = not_allowed`.
 */
export function validateBrowserJob(job: BrowserJob, allowOrigins: readonly string[]): Result<void> {
  if (!(BROWSER_JOB_KINDS as readonly string[]).includes(job.job)) {
    return err('SYS-02', { field: 'job', reason: 'invalid' });
  }
  for (const k of ['width', 'height'] as const) {
    const v = job.viewport[k];
    const lim = VIEWPORT_LIMITS[k];
    if (!Number.isInteger(v) || v < lim.min || v > lim.max) {
      return err('SYS-02', { field: `viewport.${k}`, reason: 'out_of_range' });
    }
  }
  // Tài khoản mẫu theo vai trò (chụp ảnh của giai đoạn 8, TSK-172): bên gọi đã đọc kho bí mật và truyền
  // `RunBrowserOptions.account`; ở đây chỉ kiểm tên mục. Trước TSK-176 mọi `accountRef` bị từ chối nên
  // mục UG có vai trò áp dụng không chụp được ảnh nào.
  if (
    job.accountRef !== undefined &&
    (typeof job.accountRef !== 'string' ||
      job.accountRef.trim() === '' ||
      job.accountRef.length > 100)
  ) {
    return err('SYS-02', { field: 'accountRef', reason: 'invalid' });
  }
  if (originOf(job.url) === undefined) {
    return err('SYS-02', { field: 'url', reason: 'invalid', url: job.url });
  }
  if (!isAllowedUrl(job.url, allowOrigins)) {
    return err('SYS-02', { field: 'url', reason: 'not_allowed', url: job.url });
  }
  for (const [i, s] of (job.steps ?? []).entries()) {
    if (!(BROWSER_STEP_ACTIONS as readonly string[]).includes(s.action)) {
      return err('SYS-02', { field: `steps.${i}.action`, reason: 'invalid' });
    }
    if ((s.action === 'click' || s.action === 'fill') && !s.selector) {
      return err('SYS-02', { field: `steps.${i}.selector`, reason: 'required' });
    }
    if (s.action === 'fill' && s.value === undefined) {
      return err('SYS-02', { field: `steps.${i}.value`, reason: 'required' });
    }
    if (s.action === 'wait' && !s.selector && !/^\d+$/.test(s.value ?? '')) {
      return err('SYS-02', { field: `steps.${i}.value`, reason: 'invalid' });
    }
    if (s.action === 'open') {
      let target: string;
      try {
        target = resolveOpenUrl(job.url, s.value);
      } catch {
        return err('SYS-02', { field: `steps.${i}.value`, reason: 'invalid' });
      }
      if (!isAllowedUrl(target, allowOrigins)) {
        return err('SYS-02', { field: `steps.${i}.value`, reason: 'not_allowed', url: target });
      }
    }
  }
  return ok();
}

/** Dòng đầu của thông báo lỗi (Playwright kèm nhật ký nhiều dòng). */
function firstLine(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  return m.split('\n')[0] ?? m;
}

const isTimeout = (e: unknown): boolean => e instanceof errors.TimeoutError;

/** Mở một trang; lỗi khi quá thời gian, bị chặn hoặc mã HTTP từ 400. */
async function openPage(page: Page, url: string, timeout: number): Promise<void> {
  const res = await page.goto(url, { timeout, waitUntil: 'load' });
  if (res !== null && res.status() >= 400) throw new Error(`HTTP ${res.status()}: ${url}`);
}

const sha256 = (data: Uint8Array): string => createHash('sha256').update(data).digest('hex');

interface AxeResult {
  readonly violations: readonly {
    readonly id: string;
    readonly impact?: string | null;
    readonly nodes: readonly { readonly target: readonly unknown[] }[];
  }[];
}

/** Chạy axe-core trên trang hiện tại (chèn mã từ gói cài kèm qua giao thức gỡ lỗi, bỏ qua CSP). */
async function runAxe(page: Page, tags: readonly string[]): Promise<A11yViolation[]> {
  await page.evaluate(axeScript());
  const res = await page.evaluate(
    (values) => {
      // Chạy trong trang: lõi không có kiểu DOM nên đọc `document` qua `globalThis`.
      const g = globalThis as unknown as {
        document: unknown;
        axe: { run(ctx: unknown, opts: unknown): Promise<AxeResult> };
      };
      return g.axe.run(g.document, {
        runOnly: { type: 'tag', values },
        resultTypes: ['violations'],
      });
    },
    [...tags],
  );
  const out: A11yViolation[] = [];
  for (const v of res.violations) {
    const impact = IMPACTS.includes(v.impact as A11yImpact) ? (v.impact as A11yImpact) : 'minor';
    for (const n of v.nodes) {
      out.push({ rule: v.id, impact, target: n.target.map((t) => String(t)).join(' ') });
    }
  }
  return out;
}

/** Hết thời gian thì từ chối với TimeoutError của Playwright để xử lý chung. */
function withTimeout<T>(p: Promise<T>, ms: number, what: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const t = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new errors.TimeoutError(`${what}: Timeout ${ms}ms exceeded.`));
    }, ms);
  });
  return Promise.race([p, t]).finally(() => {
    clearTimeout(timer);
  });
}

class Images {
  readonly list: BrowserImage[] = [];
  constructor(private readonly outDir: string | undefined) {}
  async add(
    name: string,
    data: Uint8Array,
    extra: { step?: number; box?: ElementBox },
  ): Promise<void> {
    let path = name;
    if (this.outDir !== undefined) {
      await mkdir(this.outDir, { recursive: true });
      path = join(this.outDir, name);
      await writeFile(path, data);
    }
    this.list.push({ path, hash: sha256(data), ...extra, data });
  }
}

/** Che trường mật khẩu trong ảnh (DDD-08 mục 9). */
const passwordMask = (page: Page) => [page.locator('input[type="password"]')];

/** Đích chuyển hướng của một phản hồi 3xx có `location`. */
function redirectTarget(status: number, headers: Record<string, string>): string | undefined {
  return status >= 300 && status < 400 ? headers['location'] : undefined;
}

async function setUpContext(
  browser: Browser,
  job: BrowserJob,
  allowOrigins: readonly string[],
  blocked: Set<string>,
  openTimeoutMs: number,
): Promise<BrowserContext> {
  const context = await browser.newContext({
    viewport: { width: job.viewport.width, height: job.viewport.height },
    ...(job.uiLanguage === undefined
      ? {}
      : { locale: job.uiLanguage === 'vi' ? 'vi-VN' : 'en-US' }),
    // Service worker có thể gửi yêu cầu không đi qua route: chặn hẳn.
    serviceWorkers: 'block',
    acceptDownloads: false,
  });
  const note = (url: string): void => {
    if (blocked.size < MAX_BLOCKED) blocked.add(url);
  };
  /**
   * Chromium theo chuyển hướng mà không gọi lại route: tự gửi yêu cầu không theo chuyển hướng, và
   * khi gặp chuyển hướng thì đi hết chuỗi để kiểm từng đích trước khi trả phản hồi cho trang.
   */
  const disallowedHop = async (from: string, location: string): Promise<string | undefined> => {
    let cur = new URL(location, from).href;
    for (let hop = 0; hop < MAX_REDIRECTS; hop += 1) {
      if (!isAllowedUrl(cur, allowOrigins)) return cur;
      const r = await context.request.get(cur, { maxRedirects: 0, timeout: openTimeoutMs });
      const next = redirectTarget(r.status(), r.headers());
      await r.dispose();
      if (next === undefined) return undefined;
      cur = new URL(next, cur).href;
    }
    return cur;
  };
  await context.route('**/*', async (route) => {
    const url = route.request().url();
    try {
      // data: và blob: không đi qua route; mọi địa chỉ khác ngoài danh sách bị chặn.
      if (!isAllowedUrl(url, allowOrigins)) {
        note(url);
        await route.abort('blockedbyclient');
        return;
      }
      const res = await route.fetch({ maxRedirects: 0, timeout: openTimeoutMs });
      const location = redirectTarget(res.status(), res.headers());
      const bad = location === undefined ? undefined : await disallowedHop(url, location);
      if (bad !== undefined) {
        note(bad);
        await route.abort('blockedbyclient');
        return;
      }
      await route.fulfill({ response: res });
    } catch {
      // Ngữ cảnh đã đóng hoặc yêu cầu quá thời gian: trang tự báo lỗi ở bước tương ứng.
      await route.abort('failed').catch(() => undefined);
    }
  });
  await context.routeWebSocket(
    (u) => !isAllowedUrl(u.href.replace(/^ws/, 'http'), allowOrigins),
    async (ws) => {
      note(ws.url());
      await ws.close({ code: 1008, reason: 'blocked' });
    },
  );
  return context;
}

/**
 * `browser.run` của API-07. Trả lỗi (không mở trình duyệt) khi đầu vào sai hoặc địa chỉ ngoài danh
 * sách cho phép (SYS-02); máy chưa có Chromium trả SYS-07 kèm gợi ý `sdlc setup browsers`; trang của
 * việc không mở được trong thời gian chờ trả ERR-S4-04 kèm `url` và `ref`. Bước không đạt nằm trong
 * `steps` của kết quả thành công.
 */
export async function runBrowserJob(
  job: BrowserJob,
  options: RunBrowserOptions,
): Promise<Result<BrowserRunOutput>> {
  const valid = validateBrowserJob(job, options.allowOrigins);
  if (!valid.ok) return valid;
  const openTimeout = options.openTimeoutMs ?? OPEN_TIMEOUT_MS;
  const stepTimeout = options.stepTimeoutMs ?? STEP_TIMEOUT_MS;
  const steps = job.steps ?? [];
  const ref = job.ref === undefined ? {} : { ref: job.ref };

  let browser: Browser;
  try {
    browser = await (options.launch ?? launchChromium)();
  } catch (e) {
    return isMissingBrowser(e)
      ? err('SYS-07', { tool: 'chromium', reason: 'no_browser', hint: SETUP_HINT })
      : err('SYS-07', { tool: 'chromium', reason: firstLine(e) }, e);
  }
  const blocked = new Set<string>();
  const images = new Images(options.outDir);
  const results: StepResult[] = [];
  try {
    const context = await setUpContext(browser, job, options.allowOrigins, blocked, openTimeout);
    const page = await context.newPage();
    page.setDefaultTimeout(stepTimeout);
    page.setDefaultNavigationTimeout(openTimeout);

    // Trang của việc: mở trước khi chạy bước, trừ khi bước đầu tiên tự mở trang.
    if (steps[0]?.action !== 'open') {
      try {
        await openPage(page, job.url, openTimeout);
      } catch (e) {
        return err(
          'ERR-S4-04',
          { url: job.url, ...ref, timeout: isTimeout(e), reason: firstLine(e) },
          e,
        );
      }
    }

    let allPass = true;
    for (const [index, step] of steps.entries()) {
      const target = step.action === 'open' ? resolveOpenUrl(job.url, step.value) : page.url();
      try {
        let box: ElementBox | undefined;
        if (step.selector !== undefined && step.action !== 'wait') {
          const loc = page.locator(step.selector).first();
          await loc.waitFor({ state: 'visible', timeout: stepTimeout });
          box = (await loc.boundingBox()) ?? undefined;
        }
        const shot = async (): Promise<void> => {
          if (step.capture !== true) return;
          const data = await page.screenshot({
            type: 'png',
            timeout: stepTimeout,
            mask: passwordMask(page),
          });
          await images.add(`step-${index + 1}.png`, data, {
            step: index,
            ...(box === undefined ? {} : { box }),
          });
        };
        switch (step.action) {
          case 'open':
            await openPage(page, target, openTimeout);
            await shot();
            break;
          case 'click':
            // Chụp trước khi bấm: sau khi bấm trang có thể đã chuyển đi.
            await shot();
            await page
              .locator(step.selector ?? '')
              .first()
              .click({ timeout: stepTimeout });
            break;
          case 'fill':
            await page
              .locator(step.selector ?? '')
              .first()
              .fill(fillValue(step.value ?? '', options.account), { timeout: stepTimeout });
            await shot();
            break;
          case 'wait':
            if (step.selector === undefined) {
              await page.waitForTimeout(Math.min(Number(step.value), stepTimeout));
            } else {
              const loc = page.locator(step.selector).first();
              await loc.waitFor({ state: 'visible', timeout: stepTimeout });
              box = (await loc.boundingBox()) ?? undefined;
            }
            await shot();
            break;
        }
        results.push({ index, action: step.action, pass: true, url: target });
      } catch (e) {
        results.push({
          index,
          action: step.action,
          pass: false,
          url: target,
          error: firstLine(e),
          ...(step.action === 'open' ? { code: 'ERR-S4-04' as const } : {}),
          ...(isTimeout(e) ? { timeout: true } : {}),
        });
        allPass = false;
        // Không gọi lại; các bước sau không chạy.
        break;
      }
    }

    let a11yViolations: A11yViolation[] = [];
    if (allPass && job.job === 'screenshot') {
      const data = await page.screenshot({
        type: 'png',
        fullPage: options.fullPage ?? true,
        timeout: stepTimeout,
        mask: passwordMask(page),
      });
      await images.add('screenshot.png', data, {});
    }
    if (allPass && job.job === 'a11y') {
      try {
        a11yViolations = await withTimeout(
          runAxe(page, options.a11yTags ?? WCAG22_AA_TAGS),
          openTimeout,
          'axe.run',
        );
      } catch (e) {
        return err(
          'ERR-S4-04',
          { url: page.url(), ...ref, timeout: isTimeout(e), reason: firstLine(e) },
          e,
        );
      }
    }
    await withTimeout(context.close(), openTimeout, 'context.close').catch(() => undefined);
    return ok({ images: images.list, a11yViolations, steps: results, blocked: [...blocked] });
  } catch (e) {
    return err('SYS-01', { url: job.url, ...ref, reason: firstLine(e) }, e);
  } finally {
    await closeBrowser(browser);
  }
}

/** Bộ nối CMP-19 theo tên thao tác của API-07. */
export const browser = { run: runBrowserJob } as const;
