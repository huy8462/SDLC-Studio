/**
 * CMP-19, kịch bản giao diện của TC (API-07; mục 5.3, 9 của DDD-06; TSK-135): chạy một tệp
 * `docs/TEST/scripts/ui/<TC>.spec.ts` bằng Playwright Test của chính dự án, với `BASE_URL` (và
 * `use.baseURL`) là địa chỉ môi trường.
 *
 * - Lệnh chạy là `node <dự án>/node_modules/@playwright/test/cli.js test --config <tệp tạm>`, không
 *   qua shell; dự án chưa cài `@playwright/test` thì TC Chưa chạy kèm lý do.
 * - Cấu hình tạm: chỉ tệp của TC, 1 tiến trình, không chạy lại, chụp ảnh ở cuối TC (cũng là bước không
 *   đạt khi TC dừng giữa chừng), báo cáo JSON. Thư mục kết quả là thư mục tạm của bên gọi.
 * - Biến môi trường theo danh sách cho phép của bộ chạy công cụ (CMP-18), thêm `BASE_URL`; khóa API
 *   và bí mật của bản cài đặt không đi vào tiến trình con.
 * - Tệp chỉ được nhập `@playwright/test` (kiểm khi commit, TSK-136); trình duyệt của tệp không bị
 *   chặn theo nguồn gốc như việc `browser.run`.
 * - Quá thời gian chờ hoặc nút Dừng: dừng cả cây tiến trình, TC Không đạt.
 */
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

import { execa } from 'execa';

import { toolEnv } from '../tools/run.js';

export const UI_SCRIPT_TIMEOUT_MS = 10 * 60_000;
/** Thời gian chờ của một TC giao diện trong Playwright Test. */
export const UI_TEST_TIMEOUT_MS = 120_000;

export interface UiScriptOptions {
  /** Gốc repo của dự án (nơi có `node_modules/@playwright/test`). */
  readonly root: string;
  /** Đường dẫn tệp kịch bản, tương đối theo `root`. */
  readonly spec: string;
  readonly baseUrl: string;
  /** Thư mục tạm cho cấu hình, báo cáo và ảnh. */
  readonly workDir: string;
  readonly timeoutMs?: number;
  readonly signal?: AbortSignal;
  readonly env?: NodeJS.ProcessEnv;
  /**
   * Tiêu đề gửi kèm mọi yêu cầu của trình duyệt (`extraHTTPHeaders`), ví dụ cookie phiên của hệ thống
   * được kiểm thử. Truyền qua biến môi trường `SDLC_SUT_HEADERS`, không ghi vào tệp cấu hình.
   */
  readonly headers?: Readonly<Record<string, string>>;
}

/** Biến môi trường mang tiêu đề xác thực cho kịch bản giao diện. */
export const SUT_HEADERS_ENV = 'SDLC_SUT_HEADERS';

export interface UiScriptRun {
  readonly outcome: 'pass' | 'fail' | 'not_run';
  /** Lỗi của bước không đạt, hoặc lý do Chưa chạy. */
  readonly message?: string;
  /** Ảnh chụp (đường dẫn tuyệt đối trong `workDir`). */
  readonly screenshots: readonly string[];
  readonly durationMs: number;
}

interface PwResult {
  readonly status?: string;
  readonly error?: { readonly message?: string };
  readonly errors?: readonly { readonly message?: string }[];
  readonly attachments?: readonly { readonly name?: string; readonly path?: string }[];
}
interface PwSuite {
  readonly specs?: readonly {
    readonly tests?: readonly { readonly results?: readonly PwResult[] }[];
  }[];
  readonly suites?: readonly PwSuite[];
}
interface PwReport {
  readonly suites?: readonly PwSuite[];
  readonly errors?: readonly { readonly message?: string }[];
}

// eslint-disable-next-line no-control-regex
const ANSI = /\u001b\[[0-9;]*m/g;
const clean = (s: string | undefined): string =>
  (s ?? '').replace(ANSI, '').trim().split('\n').slice(0, 20).join('\n').slice(0, 2000);

function resultsOf(suites: readonly PwSuite[] | undefined): PwResult[] {
  return (suites ?? []).flatMap((s) => [
    ...(s.specs ?? []).flatMap((sp) => (sp.tests ?? []).flatMap((t) => t.results ?? [])),
    ...resultsOf(s.suites),
  ]);
}

/** Kết quả TC từ báo cáo JSON của Playwright Test. Hàm thuần. */
export function readPlaywrightReport(report: PwReport): Omit<UiScriptRun, 'durationMs'> {
  const results = resultsOf(report.suites);
  const screenshots = results.flatMap((r) =>
    (r.attachments ?? []).flatMap((a) =>
      a.name === 'screenshot' && a.path !== undefined ? [a.path] : [],
    ),
  );
  if (results.length === 0) {
    const message = clean(report.errors?.[0]?.message) || 'Tệp kịch bản không có test nào';
    return { outcome: 'fail', message, screenshots };
  }
  const bad = results.find((r) => r.status !== 'passed');
  if (bad === undefined) return { outcome: 'pass', screenshots };
  const message =
    clean(bad.error?.message ?? bad.errors?.[0]?.message) || `Trạng thái ${bad.status ?? ''}`;
  return { outcome: 'fail', message, screenshots };
}

/** Đường dẫn `cli.js` của `@playwright/test` trong dự án; không có thì `undefined`. */
export function playwrightCli(root: string): string | undefined {
  try {
    const req = createRequire(path.join(root, 'package.json'));
    const pkg = req.resolve('@playwright/test/package.json');
    const cli = path.join(path.dirname(pkg), 'cli.js');
    return existsSync(cli) ? cli : undefined;
  } catch {
    return undefined;
  }
}

/** Chạy một kịch bản giao diện. Không ném lỗi. */
export async function runUiScript(options: UiScriptOptions): Promise<UiScriptRun> {
  const started = Date.now();
  const done = (r: Omit<UiScriptRun, 'durationMs'>): UiScriptRun => ({
    ...r,
    durationMs: Date.now() - started,
  });
  const spec = path.resolve(options.root, options.spec);
  if (!existsSync(spec))
    return done({ outcome: 'not_run', message: 'Chưa có kịch bản', screenshots: [] });
  const cli = playwrightCli(options.root);
  if (cli === undefined)
    return done({
      outcome: 'not_run',
      message: 'Dự án chưa cài @playwright/test',
      screenshots: [],
    });
  await mkdir(options.workDir, { recursive: true });
  const reportFile = path.join(options.workDir, 'report.json');
  const config = path.join(options.workDir, 'playwright.config.mjs');
  const settings = {
    testDir: path.dirname(spec),
    testMatch: [path.basename(spec)],
    outputDir: path.join(options.workDir, 'results'),
    timeout: UI_TEST_TIMEOUT_MS,
    retries: 0,
    workers: 1,
    forbidOnly: false,
    reporter: [['json', { outputFile: reportFile }]],
    use: { baseURL: options.baseUrl, screenshot: 'on', trace: 'off', video: 'off' },
  };
  await writeFile(
    config,
    [
      `const settings = ${JSON.stringify(settings, null, 2)};`,
      `const headers = process.env.${SUT_HEADERS_ENV};`,
      'if (headers) settings.use.extraHTTPHeaders = JSON.parse(headers);',
      'export default settings;',
      '',
    ].join('\n'),
    'utf8',
  );
  const headers = Object.keys(options.headers ?? {}).length > 0 ? options.headers : undefined;
  const env = {
    ...toolEnv(options.env ?? process.env, [path.join(options.root, 'node_modules', '.bin')]),
    BASE_URL: options.baseUrl,
    ...(headers ? { [SUT_HEADERS_ENV]: JSON.stringify(headers) } : {}),
  };
  const sub = execa(process.execPath, [cli, 'test', '--config', config], {
    cwd: options.root,
    env,
    extendEnv: false,
    reject: false,
    stdin: 'ignore',
    windowsHide: true,
    timeout: options.timeoutMs ?? UI_SCRIPT_TIMEOUT_MS,
    killSignal: 'SIGKILL',
    forceKillAfterDelay: 1000,
    ...(options.signal ? { cancelSignal: options.signal } : {}),
  });
  const r = await sub;
  if (r.timedOut) return done({ outcome: 'fail', message: 'Quá thời gian chờ', screenshots: [] });
  if (r.isCanceled) return done({ outcome: 'fail', message: 'Đợt chạy bị dừng', screenshots: [] });
  let report: PwReport;
  try {
    report = JSON.parse(await readFile(reportFile, 'utf8')) as PwReport;
  } catch {
    const message =
      clean(String(r.stderr || r.stdout)) || `Playwright thoát với mã ${r.exitCode ?? ''}`;
    return done({ outcome: 'fail', message, screenshots: [] });
  }
  return done(readPlaywrightReport(report));
}
