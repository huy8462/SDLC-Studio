/**
 * Ánh xạ kết cục của một tiến trình `claude` sang mã lỗi và quyết định gọi lại (bảng "Ánh xạ lỗi
 * và gọi lại" ở mục 5.7 của DDD-00; dấu hiệu đo ở mục 5 của báo cáo phép thử TSK-003).
 */
import { appError, type AppError } from '../kernel/index.js';
import type { StreamSignals } from './normalize.js';

/** Khoảng chờ trước lần gọi lại thứ 1, 2, 3 (API-01: 5, 15, 45 giây). */
export const RETRY_DELAYS_MS: readonly number[] = [5_000, 15_000, 45_000];

/** Kết cục của tiến trình, không kể luồng. */
export interface ProcessExit {
  readonly exitCode?: number;
  readonly timedOut: boolean;
  /** Bị dừng theo yêu cầu (nút Dừng). */
  readonly stopped?: boolean;
  /** Mã lỗi hệ thống khi không tạo được tiến trình (ví dụ `ENOENT`). */
  readonly spawnErrorCode?: string;
  /** Phần cuối đầu ra lỗi chuẩn, chỉ dùng để nhận biết dấu hiệu. */
  readonly stderr?: string;
}

/** Kết luận của một lần tạo tiến trình. */
export interface Verdict {
  /** Không có lỗi: phiên hoàn thành. */
  readonly error?: AppError;
  /** Lỗi tạm thời (mạng, 5xx, 529, quá thời gian): được gọi lại nếu chưa ghi tệp nào. */
  readonly retryable: boolean;
  readonly stopped: boolean;
}

const AUTH_ERRORS = new Set(['authentication_failed', 'oauth_org_not_allowed']);
const QUOTA_ERRORS = new Set(['rate_limit', 'billing_error']);
const MODEL_ERRORS = new Set(['model_not_found']);
const TRANSIENT_ERRORS = new Set(['server_error', 'overloaded', 'api_error', 'unknown']);

const AUTH_TEXT =
  /not logged in|please run \/login|invalid api key|invalid x-api-key|authentication/i;
const QUOTA_TEXT = /usage limit|limit reached|quota|credit balance|out of (extra )?usage/i;
/** Công cụ chạy lệnh của Claude Code; không tác tử nào được cấp. */
const SHELL_TOOLS: ReadonlySet<string> = new Set(['Bash', 'PowerShell', 'BashOutput', 'KillShell']);

const MISSING_TEXT = /not recognized as an internal or external command|command not found/i;

/** Kết luận lần chạy từ luồng đã chuẩn hóa và kết cục tiến trình. */
export function classify(signals: StreamSignals, exit: ProcessExit): Verdict {
  if (exit.stopped) return { retryable: false, stopped: true };
  if (exit.spawnErrorCode === 'ENOENT' || exit.spawnErrorCode === 'EACCES') {
    return fail(appError('ERR-AIC-01', { reason: 'claude_code_missing' }), false);
  }
  if (signals.result === undefined && MISSING_TEXT.test(exit.stderr ?? '')) {
    return fail(appError('ERR-AIC-01', { reason: 'claude_code_missing' }), false);
  }
  const status = signals.apiErrorStatus;
  const result = signals.result;
  const finished = result !== undefined && !result.isError && (exit.exitCode ?? 0) === 0;
  // Dấu hiệu bằng chữ chỉ xét khi phiên đã lỗi: văn bản kết quả của phiên thành công là nội dung.
  const text = finished ? '' : `${result?.text ?? ''}\n${exit.stderr ?? ''}`;
  const has = (set: ReadonlySet<string>): boolean => signals.errors.some((e) => set.has(e));

  if (has(AUTH_ERRORS) || status === 401 || status === 403 || AUTH_TEXT.test(text)) {
    return fail(appError('ERR-AIC-02', {}), false);
  }
  if (
    has(QUOTA_ERRORS) ||
    status === 429 ||
    signals.rateLimit?.status === 'rejected' ||
    QUOTA_TEXT.test(text)
  ) {
    return fail(appError('ERR-AIC-03', {}), false);
  }
  if (has(MODEL_ERRORS) || status === 404) {
    return fail(appError('ERR-AIC-04', { model: signals.model ?? '' }), false);
  }
  // Lệnh shell bị từ chối không làm hỏng phiên đã hoàn tất: tác tử không được cấp shell và đã làm
  // xong việc bằng công cụ khác. Bị từ chối ghi tệp thì vẫn là ERR-PRJ-04.
  const denial = signals.denials.find((d) => !(finished && SHELL_TOOLS.has(d.tool)));
  if (denial !== undefined) {
    return fail(appError('ERR-PRJ-04', { tool: denial.tool, path: denial.path ?? '' }), false);
  }
  if (exit.timedOut) return fail(appError('ERR-AIC-05', { reason: 'timeout' }), true);
  if (finished) return { retryable: false, stopped: false };
  // Mất kết nối, 5xx, 529 quá tải, hoặc tiến trình thoát không có dòng kết quả.
  const transient =
    has(TRANSIENT_ERRORS) || status === undefined || status >= 500 || result === undefined;
  return fail(
    appError('ERR-AIC-05', {
      reason: result?.terminalReason ?? (result === undefined ? 'no_result' : 'error'),
      ...(status !== undefined ? { status } : {}),
    }),
    transient,
  );
}

function fail(error: AppError, retryable: boolean): Verdict {
  return { error, retryable, stopped: false };
}
