/**
 * `tools.runLoad` (API-11; CMP-18; mục 5.2, 9 của DDD-07; TSK-161): chạy công cụ kiểm thử tải theo
 * cấu hình `load_test` của `tools.yaml` (mặc định k6) với một kịch bản, địa chỉ gốc (`BASE_URL`), số
 * người dùng ảo và thời gian; đọc tệp tóm tắt và lấy giá trị của chỉ số.
 *
 * - Lệnh đi qua `runTool` (tham số không qua trình thông dịch lệnh, biến môi trường theo danh sách cho
 *   phép, dừng cả cây tiến trình khi quá thời gian chờ). Trong tham số: `{script}` (tệp kịch bản),
 *   `{vus}`, `{duration}` (giây, dạng `60s`), `{baseUrl}`, `{report}` (tệp tóm tắt). Biến môi trường:
 *   `BASE_URL`, `K6_VUS`, `K6_DURATION`, `SUT_HEADERS` (tiêu đề xác thực dạng JSON, nếu môi trường có);
 *   k6 đọc biến môi trường hệ thống vào `__ENV`.
 * - Thời gian chờ bằng thời gian chạy cộng 10 phút; không gọi lại.
 * - Không chạy được, quá thời gian chờ, không có tệp tóm tắt hoặc tệp không có chỉ số: `not_run` kèm lý
 *   do (nơi gọi báo ERR-S7-06). Mã thoát khác 0 (ví dụ ngưỡng riêng của k6 không đạt) vẫn đọc tóm tắt.
 * - Từ chối môi trường production là việc của CMP-27, trước khi gọi hàm này.
 *
 * Phép so BR-S7-23 trên số thập phân (`meetsThreshold`) ở đây để mọi nơi dùng chung một cách so.
 */
import type { ToolConfig } from './model.js';
import { runTool, type ToolRun } from './run.js';

/** Thời gian chờ thêm sau thời gian chạy của kịch bản (mục 9 của DDD-07). */
export const LOAD_GRACE_SECONDS = 600;

/** Cấu hình mẫu cho k6 (SCR-56): xuất tóm tắt ra `{report}`. */
export const DEFAULT_LOAD_TOOL: ToolConfig = {
  checkType: 'load_test',
  tool: 'k6',
  command: ['k6', 'run', '--quiet', '--summary-export', '{report}', '{script}'],
  cwd: '.',
  timeoutSeconds: LOAD_GRACE_SECONDS,
  resultMode: 'exit_code',
};

export interface LoadInput {
  /** Tệp kịch bản, tương đối so với gốc repo. */
  readonly script: string;
  readonly baseUrl: string;
  readonly vus: number;
  readonly durationSeconds: number;
  /** Chỉ số cần đọc: `<tên chỉ số>.<thống kê>`, ví dụ `http_req_duration.p(95)`. */
  readonly metric: string;
  /**
   * Tiêu đề xác thực của môi trường (từ kho bí mật theo `secretRef`), truyền cho kịch bản qua biến
   * `SUT_HEADERS` (JSON); không ghi vào tệp tóm tắt hay kết quả.
   */
  readonly headers?: Readonly<Record<string, string>>;
}

export interface LoadRun {
  readonly tool: string;
  readonly outcome: 'measured' | 'not_run';
  /** Giá trị đo dạng thập phân (dấu chấm) khi `measured`. */
  readonly measured?: string;
  /** Nội dung tệp tóm tắt (kết quả thô) khi đọc được. */
  readonly summary?: string;
  readonly reason?: string;
  readonly exitCode?: number;
  readonly durationMs: number;
}

export interface RunLoadOptions {
  readonly root: string;
  readonly env?: NodeJS.ProcessEnv;
  readonly platform?: NodeJS.Platform;
  readonly signal?: AbortSignal;
  /** Thay `runTool` trong test. */
  readonly run?: typeof runTool;
}

/** Tách `<tên>.<thống kê>`; tên có thể kèm thẻ `{...}` của k6. */
function splitMetric(metric: string): { name: string; stat: string } | undefined {
  const m = /^([^.{(]+(?:\{[^}]*\})?)\.(.+)$/.exec(metric);
  return m ? { name: m[1] ?? '', stat: m[2] ?? '' } : undefined;
}

/**
 * Giá trị của chỉ số trong tệp tóm tắt của k6: dạng `--summary-export` (`metrics.<tên>.<thống kê>`)
 * hoặc dữ liệu của `handleSummary` (`metrics.<tên>.values.<thống kê>`). Không có thì `undefined`.
 */
export function readLoadMetric(summary: string, metric: string): number | undefined {
  const key = splitMetric(metric);
  if (key === undefined) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(summary);
  } catch {
    return undefined;
  }
  const metrics = (parsed as { metrics?: Record<string, unknown> } | null)?.metrics;
  const entry = metrics?.[key.name] as Record<string, unknown> | undefined;
  if (entry === undefined || entry === null || typeof entry !== 'object') return undefined;
  const values = entry['values'] as Record<string, unknown> | undefined;
  const v = entry[key.stat] ?? values?.[key.stat];
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

/** Số thực thành chuỗi thập phân (tối đa 6 chữ số sau dấu chấm, bỏ số 0 thừa). */
export function decimalOf(n: number): string {
  if (!Number.isFinite(n)) throw new RangeError(`Giá trị không hữu hạn: ${n}`);
  const s = n.toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
  return s === '-0' ? '0' : s;
}

/**
 * So hai số thập phân viết bằng dấu chấm, không qua số thực: đưa về cùng số chữ số sau dấu chấm rồi
 * so như số nguyên lớn.
 */
export function compareDecimal(a: string, b: string): -1 | 0 | 1 {
  const parse = (s: string) => {
    const neg = s.startsWith('-');
    const [int = '0', frac = ''] = (neg ? s.slice(1) : s).split('.');
    return { neg, int, frac };
  };
  const x = parse(a);
  const y = parse(b);
  const scale = Math.max(x.frac.length, y.frac.length);
  const big = (p: { neg: boolean; int: string; frac: string }) =>
    (p.neg ? -1n : 1n) * BigInt(p.int + p.frac.padEnd(scale, '0'));
  const d = big(x) - big(y);
  return d < 0n ? -1 : d > 0n ? 1 : 0;
}

export type Comparator = 'lte' | 'lt' | 'gte' | 'gt';

/** BR-S7-23: giá trị đo thỏa phép so sánh với ngưỡng thì đạt. */
export function meetsThreshold(
  measured: string,
  comparator: Comparator,
  threshold: string,
): boolean {
  const c = compareDecimal(measured, threshold);
  switch (comparator) {
    case 'lte':
      return c <= 0;
    case 'lt':
      return c < 0;
    case 'gte':
      return c >= 0;
    case 'gt':
      return c > 0;
  }
}

const notRun = (r: Pick<ToolRun, 'tool' | 'durationMs' | 'exitCode'>, reason: string): LoadRun => ({
  tool: r.tool,
  outcome: 'not_run',
  reason,
  durationMs: r.durationMs,
  ...(r.exitCode === undefined ? {} : { exitCode: r.exitCode }),
});

/** `tools.runLoad`: chạy một kịch bản tải và đọc giá trị của chỉ số. Không ném lỗi. */
export async function runLoad(
  config: ToolConfig,
  input: LoadInput,
  options: RunLoadOptions,
): Promise<LoadRun> {
  const duration = `${input.durationSeconds}s`;
  const subst = (a: string) =>
    a
      .replaceAll('{script}', input.script)
      .replaceAll('{vus}', String(input.vus))
      .replaceAll('{duration}', duration)
      .replaceAll('{baseUrl}', input.baseUrl);
  const effective: ToolConfig = {
    ...config,
    command: config.command.map(subst),
    timeoutSeconds: input.durationSeconds + LOAD_GRACE_SECONDS,
    // Kết quả đọc từ tệp tóm tắt ở đây, không theo cách đọc của kiểm tra TSK.
    resultMode: 'exit_code',
  };
  const run = await (options.run ?? runTool)(effective, {
    root: options.root,
    ...(options.env === undefined ? {} : { env: options.env }),
    ...(options.platform === undefined ? {} : { platform: options.platform }),
    ...(options.signal === undefined ? {} : { signal: options.signal }),
    extraEnv: {
      BASE_URL: input.baseUrl,
      K6_VUS: String(input.vus),
      K6_DURATION: duration,
      ...(input.headers && Object.keys(input.headers).length > 0
        ? { SUT_HEADERS: JSON.stringify(input.headers) }
        : {}),
    },
    returnReport: true,
  });
  if (run.outcome === 'not_run') return notRun(run, run.reason ?? 'Không chạy được công cụ tải');
  const summary = run.reportText;
  if (summary === undefined || summary.trim() === '')
    return notRun(run, 'Công cụ tải không ghi tệp tóm tắt');
  const value = readLoadMetric(summary, input.metric);
  if (value === undefined)
    return { ...notRun(run, `Tệp tóm tắt không có chỉ số ${input.metric}`), summary };
  return {
    tool: run.tool,
    outcome: 'measured',
    measured: decimalOf(value),
    summary,
    durationMs: run.durationMs,
    ...(run.exitCode === undefined ? {} : { exitCode: run.exitCode }),
  };
}
