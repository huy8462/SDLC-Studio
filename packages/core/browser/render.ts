/**
 * CMP-19 Tự động hóa trình duyệt, phần vẽ sơ đồ (mục 5.8 và 5.18 của DDD-00; FR-S2-11; TSK-058).
 *
 * Mở một tiến trình Chromium của Playwright cho mỗi việc và đóng khi xong; không dùng lại hồ sơ
 * trình duyệt. Trang là trang trống cục bộ nạp `mermaid` từ gói cài sẵn; mọi yêu cầu mạng của trang
 * bị chặn. Sơ đồ được vẽ thành SVG, và thành PNG khi cần (bản xuất DOCX). Lỗi cú pháp trả ERR-PUB-02
 * kèm mã sơ đồ và dòng lỗi; máy chưa có Chromium trả ERR-PUB-02 với `reason = no_browser` và gợi ý
 * chạy `sdlc setup browsers`.
 */
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

import { execa } from 'execa';

import { chromium, type Browser } from 'playwright-core';

import { err, ok, type Result } from '../kernel/index.js';

export interface Diagram {
  /** Tên sơ đồ trong thông báo lỗi, ví dụ `DDD-00#3`. */
  readonly id: string;
  readonly source: string;
}

export interface RenderedDiagram {
  readonly id: string;
  readonly svg: string;
  readonly png?: Uint8Array;
}

export type LaunchBrowser = () => Promise<Browser>;

export interface RenderOptions {
  /** Vẽ thêm PNG (bản xuất DOCX nhúng ảnh PNG). */
  readonly png?: boolean;
  /** Tỷ lệ điểm ảnh của PNG; mặc định 2 cho ảnh nét khi in. */
  readonly scale?: number;
  /** Mở trình duyệt; kiểm thử thay bằng bản giả. */
  readonly launch?: LaunchBrowser;
}

/** Thời gian chờ mở trang và mỗi bước (`timeoutSeconds` của API-07). */
export const OPEN_TIMEOUT_MS = 30_000;
export const STEP_TIMEOUT_MS = 10_000;

/** Lệnh cài Chromium hiện trong thông báo khi máy chưa có trình duyệt. */
export const SETUP_HINT = 'sdlc setup browsers';

const require = createRequire(import.meta.url);

/** Đường dẫn tệp `mermaid.min.js` của gói cài kèm. */
export function mermaidScriptPath(): string {
  return require.resolve('mermaid/dist/mermaid.min.js');
}

export const launchChromium: LaunchBrowser = () =>
  chromium.launch({ headless: true, timeout: OPEN_TIMEOUT_MS });

/** Thời gian tối đa chờ đóng trình duyệt; quá thì bỏ chờ để việc nền kết thúc (TSK-149). */
export const CLOSE_TIMEOUT_MS = 10_000;

/**
 * Đóng trình duyệt, không bao giờ treo người gọi: lỗi khi đóng bị bỏ qua, quá `ms` thì thôi chờ (tiến
 * trình trình duyệt còn sót do Playwright tự dọn khi tiến trình Node thoát).
 */
export async function closeBrowser(
  browser: Pick<Browser, 'close'>,
  ms = CLOSE_TIMEOUT_MS,
): Promise<'closed' | 'timeout'> {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<'timeout'>((r) => {
    timer = setTimeout(() => r('timeout'), ms);
  });
  const closed = browser.close().then(
    () => 'closed' as const,
    () => 'closed' as const,
  );
  try {
    return await Promise.race([closed, late]);
  } finally {
    clearTimeout(timer);
  }
}

/** Lỗi do thiếu tệp chạy của trình duyệt (chưa chạy `playwright install chromium`). */
export function isMissingBrowser(e: unknown): boolean {
  const m = e instanceof Error ? e.message : String(e);
  return /Executable doesn't exist|browserType\.launch: .*not found|ENOENT|playwright install/i.test(
    m,
  );
}

interface PageOutcome {
  readonly svg?: string;
  readonly error?: string;
  readonly line?: number;
}

/** Vẽ một sơ đồ trong trang (chạy trong trình duyệt). */
const RENDER_IN_PAGE = async ({ id, source }: { id: string; source: string }) => {
  const m = (globalThis as unknown as { mermaid: MermaidApi }).mermaid;
  try {
    await m.parse(source);
    const out = await m.render(id, source);
    return { svg: out.svg };
  } catch (e) {
    const x = e as { message?: string; hash?: { line?: number; loc?: { first_line?: number } } };
    const fromHash =
      x.hash?.loc?.first_line ?? (x.hash?.line === undefined ? undefined : x.hash.line + 1);
    const fromText = /line (\d+)/i.exec(x.message ?? '')?.[1];
    const line = fromHash ?? (fromText === undefined ? undefined : Number(fromText));
    return { error: String(x.message ?? e), ...(line === undefined ? {} : { line }) };
  }
};

interface MermaidApi {
  initialize(config: object): void;
  parse(source: string): Promise<unknown>;
  render(id: string, source: string): Promise<{ svg: string }>;
}

/**
 * Vẽ các sơ đồ trong một lần mở trình duyệt. Sơ đồ đầu tiên lỗi làm cả việc dừng (bản xuất không
 * tạo tệp dở).
 */
export async function renderDiagrams(
  diagrams: readonly Diagram[],
  options: RenderOptions = {},
): Promise<Result<RenderedDiagram[]>> {
  if (diagrams.length === 0) return ok([]);
  let browser: Browser;
  try {
    browser = await (options.launch ?? launchChromium)();
  } catch (e) {
    return isMissingBrowser(e)
      ? err('ERR-PUB-02', { reason: 'no_browser', hint: SETUP_HINT })
      : err('ERR-PUB-02', { reason: e instanceof Error ? e.message : String(e) });
  }
  try {
    const context = await browser.newContext({ deviceScaleFactor: options.scale ?? 2 });
    const page = await context.newPage();
    page.setDefaultTimeout(STEP_TIMEOUT_MS);
    // Trang không được đi ra mạng: mọi yêu cầu bị chặn.
    await page.route('**/*', (route) => route.abort());
    await page.setContent(
      '<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>',
    );
    await page.addScriptTag({ path: mermaidScriptPath() });
    await page.evaluate(() => {
      (globalThis as unknown as { mermaid: MermaidApi }).mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'default',
        fontFamily: 'Arial, sans-serif',
      });
    });
    const svgs: RenderedDiagram[] = [];
    for (const [i, d] of diagrams.entries()) {
      const r: PageOutcome = await page.evaluate(RENDER_IN_PAGE, {
        id: `sdlc-diagram-${i + 1}`,
        source: d.source,
      });
      if (r.svg === undefined) {
        return err('ERR-PUB-02', {
          diagram: d.id,
          ...(r.line === undefined ? {} : { line: r.line }),
          reason: (r.error ?? '').split('\n')[0] ?? '',
        });
      }
      svgs.push({ id: d.id, svg: r.svg });
    }
    if (!options.png) return ok(svgs);
    // PNG: chụp từng SVG đã vẽ trên trang trắng (sau khi vẽ xong mọi SVG vì trang bị thay nội dung).
    const out: RenderedDiagram[] = [];
    for (const d of svgs) {
      await page.setContent(
        `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#fff}</style></head><body><div id="d">${d.svg}</div></body></html>`,
      );
      const png = await page.locator('#d > svg').screenshot({ type: 'png' });
      out.push({ ...d, png });
    }
    return ok(out);
  } catch (e) {
    return err('ERR-PUB-02', { reason: e instanceof Error ? e.message : String(e) });
  } finally {
    await closeBrowser(browser);
  }
}

/** Các khối ```mermaid của một tài liệu Markdown, theo thứ tự. */
export function mermaidBlocks(markdown: string, docId = 'doc'): Diagram[] {
  const out: Diagram[] = [];
  const re = /^```mermaid[^\n]*\n([\s\S]*?)^```/gm;
  for (const m of markdown.matchAll(re)) {
    out.push({ id: `${docId}#${out.length + 1}`, source: m[1] ?? '' });
  }
  return out;
}

/** Chạy một lệnh, in thẳng ra màn hình, trả mã thoát. */
export type RunInherit = (file: string, args: readonly string[]) => Promise<number>;

const runInherit: RunInherit = async (file, args) => {
  const r = await execa(file, [...args], { stdio: 'inherit', reject: false, windowsHide: true });
  return r.exitCode ?? 1;
};

/**
 * `sdlc setup browsers`: cài Chromium của Playwright bằng chính gói `playwright-core` đi kèm (cùng
 * phiên bản với bộ điều khiển). Lỗi thì ERR-PUB-02 kèm mã thoát của trình cài.
 */
export async function installChromium(run: RunInherit = runInherit): Promise<Result<void>> {
  // Gói không xuất `cli.js` qua `exports`: lấy theo thư mục của package.json.
  const cli = join(dirname(require.resolve('playwright-core/package.json')), 'cli.js');
  const code = await run(process.execPath, [cli, 'install', 'chromium']);
  return code === 0 ? ok(undefined) : err('ERR-PUB-02', { reason: `exit ${code}` });
}
