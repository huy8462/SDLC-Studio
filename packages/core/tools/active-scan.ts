/**
 * `tools.runActiveScan` (API-12; CMP-18; mục 5.3, 9 của DDD-07; TSK-163): quét bảo mật chủ động một
 * địa chỉ đích theo cấu hình `active_scan` của `tools.yaml` (mặc định OWASP ZAP chạy tệp kế hoạch tự
 * động).
 *
 * - Từ chối lời gọi không có `permitId` (văn bản cho phép pentest): `refused`, không chạy công cụ. Chỉ
 *   `requestScan` của CMP-27 gọi hàm này, sau năm kiểm tra của mục 5.3 (có test quét cây phụ thuộc).
 * - Kế hoạch tự động được sinh cho đúng một nguồn gốc (scheme, máy, cổng của `target`): ngữ cảnh của ZAP
 *   chỉ gồm nguồn gốc đó (`includePaths` khóa vào nguồn gốc), các bước spider, activeScan, report dạng
 *   SARIF. Tham số lệnh: `{plan}` (tệp kế hoạch), `{target}`, `{report}` (tệp SARIF đầu ra). Kế hoạch
 *   và báo cáo nằm trong thư mục tạm riêng, xóa sau lần chạy.
 * - Hẹn giờ dừng: thời gian chờ là khoảng từ lúc gọi tới `mustStopAt` (không quá `timeoutSeconds` của
 *   cấu hình); tới hạn thì `runTool` dừng cả cây tiến trình và kết quả là `stopped_at_deadline`. Báo cáo
 *   đã ghi được trước lúc dừng (nếu có) vẫn được đọc để giữ các phát hiện đã có.
 * - Không chạy được: `failed` kèm lý do (nơi gọi báo ERR-S7-06). Không ném lỗi.
 */
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { stringifyYaml } from '../kernel/index.js';
import type { ToolConfig } from './model.js';
import { runTool } from './run.js';

/** Cấu hình mẫu cho OWASP ZAP (SCR-56): chạy kế hoạch tự động ở chế độ dòng lệnh. */
export const DEFAULT_ACTIVE_SCAN_TOOL: ToolConfig = {
  checkType: 'active_scan',
  tool: 'zap',
  command: ['zap.sh', '-cmd', '-autorun', '{plan}'],
  cwd: '.',
  timeoutSeconds: 4 * 3600,
  // Báo cáo SARIF do bước `report` của kế hoạch ghi ra `{report}`; hàm này tự đọc.
  resultMode: 'exit_code',
};

export interface ActiveScanInput {
  /** Địa chỉ đích dạng URL có nguồn gốc (`http(s)://máy[:cổng]`). */
  readonly target: string;
  /** Số của văn bản cho phép; thiếu thì từ chối. */
  readonly permitId?: number;
  /** Thời điểm phải dừng (ISO 8601), bằng `endsAt` của văn bản. */
  readonly mustStopAt: string;
}

export interface ActiveScanRun {
  readonly tool: string;
  readonly outcome: 'completed' | 'stopped_at_deadline' | 'failed' | 'refused';
  /** Nội dung SARIF khi đọc được (kể cả lần bị dừng tại hạn). */
  readonly sarif?: string;
  readonly reason?: string;
  readonly startedAt: string;
  readonly endedAt: string;
}

export interface RunActiveScanOptions {
  readonly root: string;
  readonly env?: NodeJS.ProcessEnv;
  readonly platform?: NodeJS.Platform;
  readonly signal?: AbortSignal;
  /** Thời điểm hiện tại (test). */
  readonly now?: () => Date;
  /** Thay `runTool` trong test. */
  readonly run?: typeof runTool;
}

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Nguồn gốc của địa chỉ đích; không phải URL http(s) thì `undefined`. */
export function originOf(target: string): string | undefined {
  try {
    const u = new URL(target);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.origin : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Tệp kế hoạch tự động của ZAP cho đúng một nguồn gốc: ngữ cảnh chỉ gồm nguồn gốc, phạm vi khóa bằng
 * biểu thức `^<nguồn gốc>(/.*)?$`, đầu ra SARIF ở `report`. `minutes` giới hạn thời gian của từng bước.
 */
export function zapPlan(origin: string, report: string, minutes: number): string {
  const m = Math.max(1, Math.floor(minutes));
  return stringifyYaml({
    env: {
      contexts: [
        {
          name: 'sdlc-studio',
          urls: [origin],
          includePaths: [`^${escapeRe(origin)}(/.*)?$`],
        },
      ],
      parameters: { failOnError: true, failOnWarning: false, progressToStdout: true },
    },
    jobs: [
      { type: 'spider', parameters: { context: 'sdlc-studio', maxDuration: m } },
      { type: 'activeScan', parameters: { context: 'sdlc-studio', maxScanDurationInMins: m } },
      {
        type: 'report',
        parameters: {
          template: 'sarif-json',
          reportDir: path.dirname(report),
          reportFile: path.basename(report),
        },
      },
    ],
  });
}

/** `tools.runActiveScan`: chạy một lần quét chủ động có văn bản cho phép. Không ném lỗi. */
export async function runActiveScan(
  config: ToolConfig,
  input: ActiveScanInput,
  options: RunActiveScanOptions,
): Promise<ActiveScanRun> {
  const now = options.now ?? (() => new Date());
  const startedAt = now().toISOString();
  const tool = config.tool ?? path.basename(config.command[0] ?? 'active-scan');
  const done = (outcome: ActiveScanRun['outcome'], extra: Partial<ActiveScanRun> = {}) => ({
    tool,
    outcome,
    startedAt,
    endedAt: now().toISOString(),
    ...extra,
  });
  if (input.permitId === undefined || !Number.isInteger(input.permitId) || input.permitId < 1)
    return done('refused', { reason: 'Thiếu văn bản cho phép pentest (permitId)' });
  const origin = originOf(input.target);
  if (origin === undefined)
    return done('failed', { reason: 'Địa chỉ đích không phải URL http(s)' });
  const left = Math.floor((Date.parse(input.mustStopAt) - now().getTime()) / 1000);
  if (!Number.isFinite(left) || left < 1)
    return done('stopped_at_deadline', { reason: 'Đã tới thời điểm phải dừng' });
  const byDeadline = left <= config.timeoutSeconds;
  const timeoutSeconds = Math.min(left, config.timeoutSeconds);

  const dir = await mkdtemp(path.join(tmpdir(), 'sdlc-active-scan-'));
  try {
    const report = path.join(dir, 'report.sarif.json');
    const plan = path.join(dir, 'plan.yaml');
    await writeFile(plan, zapPlan(origin, report, timeoutSeconds / 60), 'utf8');
    const subst = (a: string) =>
      a.replaceAll('{plan}', plan).replaceAll('{target}', origin).replaceAll('{report}', report);
    const effective: ToolConfig = {
      ...config,
      command: config.command.map(subst),
      timeoutSeconds,
      // Báo cáo đọc ở đây (kể cả khi bị dừng), không theo cách đọc của kiểm tra TSK.
      resultMode: 'exit_code',
    };
    delete (effective as { reportPath?: string }).reportPath;
    const run = await (options.run ?? runTool)(effective, {
      root: options.root,
      ...(options.env === undefined ? {} : { env: options.env }),
      ...(options.platform === undefined ? {} : { platform: options.platform }),
      ...(options.signal === undefined ? {} : { signal: options.signal }),
      extraEnv: { SCAN_TARGET: origin, SCAN_PERMIT: String(input.permitId) },
    });
    const sarif = await readFile(report, 'utf8').catch(() => undefined);
    const withSarif = sarif !== undefined && sarif.trim() !== '' ? { sarif } : {};
    if (run.outcome === 'not_run') {
      const timedOut = (run.reason ?? '').startsWith('Quá thời gian chờ');
      if (timedOut && byDeadline)
        return done('stopped_at_deadline', { reason: run.reason ?? '', ...withSarif });
      return done('failed', { reason: run.reason ?? 'Không chạy được công cụ quét', ...withSarif });
    }
    if (sarif === undefined || sarif.trim() === '')
      return done('failed', { reason: 'Công cụ quét không ghi báo cáo SARIF' });
    return done('completed', withSarif);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
