/**
 * Gói giai đoạn 4 đăng ký với lõi (mục 2 của DDD-04, `StagePack` ở mục 5 của DDD tổng quan; TSK-099):
 * loại tài liệu UIUX, tầng SCR cho CHK-COR-04 (màn hình của prototype nối lên SCR của SRS), 11 CHK-S4
 * và hai hàm thu thập: `flows` (bấm thử luồng, mục 5.4; CHK-S4-04) và `a11y` (kiểm tra khả năng truy
 * cập, mục 5.3; CHK-S4-06). Lõi không nạp gói giai đoạn (ADR-011): máy chủ và dòng lệnh lấy gói này
 * rồi truyền vào bộ máy cổng.
 *
 * Hàm thu thập phục vụ `docs/UIUX/prototype` tại commit nội dung bằng máy chủ tạm trên 127.0.0.1 và
 * gọi `browser.run` (API-07) với đúng nguồn gốc đó trong danh sách cho phép; 30 giây mỗi lần mở trang,
 * 10 giây mỗi bước, không gọi lại. Một trang không mở được (ERR-S4-04) không làm bước thu thập lỗi;
 * máy thiếu Chromium (SYS-07) thì bước thu thập lỗi.
 */
import {
  runBrowserJob,
  type BrowserJob,
  type BrowserRunOutput,
  type BrowserStep,
  type RunBrowserOptions,
} from '@sdlc-studio/core/browser';
import type { DocType } from '@sdlc-studio/core/docstore';
import type { CheckDefinition, Collector } from '@sdlc-studio/core/gate';
import type { Repo } from '@sdlc-studio/core/git';
import { ok, systemClock, type Clock, type Result } from '@sdlc-studio/core/kernel';
import { defaultParams, readProject, type Viewport } from '@sdlc-studio/core/project';

import {
  A11Y_KIND,
  FLOWS_KIND,
  S4_CHECKS,
  type A11yCollected,
  type FlowRun,
  type FlowsCollected,
  type PageFailure,
} from './checks.js';
import type { A11yViolation, ScreenDesign, ScreenFlow } from './model.js';
import { servePrototype, type ServedPrototype } from './serve.js';
import { readS4Data } from './store.js';

/** Phần mà một gói giai đoạn đăng ký với bộ máy cổng (cùng dạng với gói giai đoạn 1, 2, 3). */
export interface StagePack {
  readonly stage: number;
  readonly docTypes: readonly DocType[];
  /** Loại mã mà cổng của giai đoạn chịu trách nhiệm cho CHK-COR-04. */
  readonly layers: readonly string[];
  readonly checks: readonly CheckDefinition[];
  readonly collectors: Readonly<Record<string, Collector>>;
}

/** Số lời gọi `browser.run` đồng thời tối đa của bước thu thập. */
export const BROWSER_CONCURRENCY = 4;

export type RunBrowser = (
  job: BrowserJob,
  options: RunBrowserOptions,
) => Promise<Result<BrowserRunOutput>>;

export interface S4PackDeps {
  readonly clock?: Clock;
  /** Thay `browser.run` trong kiểm thử. */
  readonly runBrowser?: RunBrowser;
  /** Thay máy chủ tạm của prototype trong kiểm thử. */
  readonly serve?: (repo: Repo, commit: string) => Promise<Result<ServedPrototype>>;
  /** Kích thước dùng khi bấm thử và kiểm tra; mặc định đọc `ProjectParams` của dự án. */
  readonly viewports?: readonly Viewport[];
  readonly concurrency?: number;
  /** Thời gian chờ (mili giây), mặc định của API-07; kiểm thử rút ngắn. */
  readonly openTimeoutMs?: number;
  readonly stepTimeoutMs?: number;
}

/** Chạy `run` trên từng phần tử, tối đa `limit` lời gọi cùng lúc, giữ thứ tự kết quả. */
export async function mapLimit<T, R>(
  items: readonly T[],
  limit: number,
  run: (item: T) => Promise<R>,
): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await run(items[i] as T);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, worker));
  return out;
}

/** Giá trị trong ngoặc kép của bộ chọn CSS. */
export function cssString(s: string): string {
  return `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\a ')}"`;
}

/**
 * Bước bấm thử một luồng (mục 5.4): mở trang `default` của nút đầu, chờ `main[data-scr]`; với mỗi cạnh
 * theo thứ tự, bấm `a[data-action]` trỏ tới màn hình đích rồi chờ `main[data-scr="<đích>"]`. Hàm thuần.
 */
export function flowSteps(flow: Pick<ScreenFlow, 'nodes' | 'edges'>): BrowserStep[] {
  const start = flow.nodes[0] ?? flow.edges[0]?.from ?? '';
  const steps: BrowserStep[] = [
    { action: 'open', value: `${start}/default.html` },
    { action: 'wait', selector: `main[data-scr=${cssString(start)}]` },
  ];
  for (const e of flow.edges)
    steps.push(
      {
        action: 'click',
        selector: `a[data-action=${cssString(e.action)}][href$=${cssString(`${e.to}/default.html`)}]`,
      },
      { action: 'wait', selector: `main[data-scr=${cssString(e.to)}]` },
    );
  return steps;
}

/** Kết quả một luồng từ kết quả từng bước của `flowSteps`. Hàm thuần. */
export function flowRunFrom(
  flow: Pick<ScreenFlow, 'uc' | 'edges'>,
  out: Result<BrowserRunOutput>,
): FlowRun {
  if (!out.ok) {
    const reason = out.error.params['reason'];
    return {
      uc: flow.uc,
      steps: 0,
      pass: false,
      message: `${out.error.code}${typeof reason === 'string' ? `: ${reason}` : ''}`,
    };
  }
  const failed = out.value.steps.find((s) => !s.pass);
  const done = out.value.steps.filter((s) => s.pass && s.action === 'wait' && s.index >= 3).length;
  if (failed === undefined && out.value.steps.length === 2 + flow.edges.length * 2)
    return { uc: flow.uc, steps: flow.edges.length, pass: true };
  const edge =
    failed !== undefined && failed.index >= 2 ? flow.edges[(failed.index - 2) >> 1] : undefined;
  return {
    uc: flow.uc,
    steps: done,
    pass: false,
    ...(edge === undefined ? {} : { edge }),
    ...(failed?.error === undefined ? {} : { message: failed.error }),
  };
}

async function viewportOf(deps: S4PackDeps, repo: Repo, commit: string): Promise<Viewport> {
  const fromDeps = deps.viewports?.[0];
  if (fromDeps) return fromDeps;
  const p = await readProject(repo, commit);
  const first = p.ok ? p.value.value.params.viewports[0] : undefined;
  return first ?? (defaultParams().viewports[0] as Viewport);
}

const isoNow = (clock: Clock) =>
  clock
    .now()
    .toISOString()
    .replace(/\.\d{3}Z$/, 'Z');

/** Dữ liệu, máy chủ tạm và tùy chọn chung của một lần thu thập. */
async function prepare(
  deps: S4PackDeps,
  repo: Repo,
  commit: string,
): Promise<
  Result<{
    served: ServedPrototype;
    flows: readonly ScreenFlow[];
    screens: readonly ScreenDesign[];
    viewport: Viewport;
    options: RunBrowserOptions;
  }>
> {
  const read = await readS4Data(repo, commit);
  if (!read.ok) return read;
  const served = await (deps.serve ?? servePrototype)(repo, commit);
  if (!served.ok) return served;
  return ok({
    served: served.value,
    flows: read.value.data.flows,
    screens: read.value.data.screens,
    viewport: await viewportOf(deps, repo, commit),
    options: {
      allowOrigins: [served.value.origin],
      ...(deps.openTimeoutMs === undefined ? {} : { openTimeoutMs: deps.openTimeoutMs }),
      ...(deps.stepTimeoutMs === undefined ? {} : { stepTimeoutMs: deps.stepTimeoutMs }),
    },
  });
}

/** Máy thiếu Chromium hoặc trình duyệt không chạy được: cả bước thu thập lỗi. */
const fatal = (r: Result<unknown>) => !r.ok && r.error.code === 'SYS-07';

/** Hàm thu thập `flows`: bấm thử mọi luồng của `flows.yaml` tại commit nội dung (mục 5.4). */
export function flowsCollector(deps: S4PackDeps = {}): Collector {
  const run = deps.runBrowser ?? runBrowserJob;
  return async ({ repo, contentCommit }) => {
    const p = await prepare(deps, repo, contentCommit);
    if (!p.ok) return p;
    const { served, flows, viewport, options } = p.value;
    try {
      let stop: Result<never> | undefined;
      const runs = await mapLimit(flows, deps.concurrency ?? BROWSER_CONCURRENCY, async (f) => {
        if (stop) return undefined;
        const out = await run(
          {
            url: served.baseUrl,
            viewport: { width: viewport.width, height: viewport.height },
            steps: flowSteps(f),
            job: 'script',
            ref: f.uc,
          },
          options,
        );
        if (fatal(out) && !out.ok) stop = out;
        return flowRunFrom(f, out);
      });
      if (stop) return stop;
      const result: FlowsCollected = {
        checkedAt: isoNow(deps.clock ?? systemClock),
        commit: contentCommit,
        flows: runs.filter((r): r is FlowRun => r !== undefined),
      };
      return ok(result);
    } finally {
      await served.close();
    }
  };
}

/**
 * Hàm thu thập `a11y`: chạy axe-core (WCAG 2.2 mức AA) trên mọi cặp (SCR, trạng thái) của
 * `screens.yaml` ở kích thước đầu tiên (mục 5.3). Trang không mở được ghi ERR-S4-04 cho cặp đó.
 */
export function a11yCollector(deps: S4PackDeps = {}): Collector {
  const run = deps.runBrowser ?? runBrowserJob;
  return async ({ repo, contentCommit }) => {
    const p = await prepare(deps, repo, contentCommit);
    if (!p.ok) return p;
    const { served, screens, viewport, options } = p.value;
    try {
      let stop: Result<never> | undefined;
      const results = await mapLimit(
        screens,
        deps.concurrency ?? BROWSER_CONCURRENCY,
        async (d) => {
          if (stop) return { violations: [] as A11yViolation[] };
          const out = await run(
            {
              url: new URL(d.file.replace(/^prototype\//, ''), served.baseUrl).href,
              viewport: { width: viewport.width, height: viewport.height },
              job: 'a11y',
              ref: d.scr,
            },
            options,
          );
          if (!out.ok) {
            if (fatal(out)) stop = out;
            const reason = out.error.params['reason'];
            const failed: PageFailure = {
              scr: d.scr,
              state: d.state,
              code: out.error.code,
              ...(typeof reason === 'string' ? { message: reason } : {}),
            };
            return { violations: [] as A11yViolation[], failed };
          }
          return {
            violations: out.value.a11yViolations.map((x): A11yViolation => ({
              scr: d.scr,
              state: d.state,
              rule: x.rule,
              impact: x.impact,
              element: x.target,
              commit: contentCommit,
            })),
          };
        },
      );
      if (stop) return stop;
      const result: A11yCollected = {
        checkedAt: isoNow(deps.clock ?? systemClock),
        commit: contentCommit,
        checked: screens.length,
        violations: results.flatMap((r) => r.violations),
        failed: results.flatMap((r) => ('failed' in r && r.failed ? [r.failed] : [])),
      };
      return ok(result);
    } finally {
      await served.close();
    }
  };
}

/** Gói giai đoạn 4. */
export function s4Pack(deps: S4PackDeps = {}): StagePack {
  return {
    stage: 4,
    docTypes: ['UIUX'],
    layers: ['SCR'],
    checks: S4_CHECKS,
    collectors: { [FLOWS_KIND]: flowsCollector(deps), [A11Y_KIND]: a11yCollector(deps) },
  };
}
