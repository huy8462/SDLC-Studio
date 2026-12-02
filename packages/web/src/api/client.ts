/**
 * Lớp gọi API của giao diện web (CMP-16; mục 5.16 của DDD-00; mục 7 của DDD tổng quan).
 *
 * Kiểu của thân yêu cầu và phản hồi lấy từ `schema.d.ts` sinh từ openapi.yaml; giao diện không nhập
 * mã của lõi. Quy tắc lỗi:
 * - Không kết nối được, quá {@link TIMEOUT_MS} hoặc máy chủ báo lỗi không mang mã ERR riêng (5xx,
 *   mã SYS-nn, thân không đọc được): lỗi ERR-PRJ-06 "Không tải được dữ liệu" kèm nút "Thử lại".
 * - Máy chủ trả mã ERR riêng (ví dụ ERR-PRJ-01, ERR-PRJ-05): giữ nguyên mã đó.
 * - 401 (SYS-04, phiên hết hạn hoặc chưa có): gọi `onUnauthorized` để ứng dụng hiện màn hình
 *   "Chưa có phiên làm việc".
 * Mã gốc của máy chủ luôn giữ ở `serverCode` để màn hình nhập liệu đặt lỗi SYS-02 vào đúng trường.
 */
import type { components, operations } from './schema.js';

export type Schemas = components['schemas'];

export const API_BASE = '/api/v1';
/** Thời gian chờ tối đa của một lời gọi; quá thì coi như không tải được dữ liệu (ERR-PRJ-06). */
export const TIMEOUT_MS = 30_000;
/** Mã lỗi chung khi màn hình không tải được dữ liệu (SRS-00 mục 9). */
export const LOAD_ERROR = 'ERR-PRJ-06';

export class ApiError extends Error {
  /** Mã hiển thị cho người dùng: mã ERR của máy chủ, hoặc ERR-PRJ-06. */
  readonly code: string;
  /** Mã HTTP; 0 khi không có phản hồi (mất kết nối, quá thời gian). */
  readonly status: number;
  /** Mã máy chủ trả (ERR-... hoặc SYS-...), nếu có. */
  readonly serverCode: string | undefined;
  readonly details: Readonly<Record<string, unknown>>;
  /** Thông báo máy chủ trả, dùng khi giao diện chưa có chuỗi cho mã này. */
  readonly serverMessage: string | undefined;

  constructor(
    code: string,
    status: number,
    serverCode?: string,
    details: Readonly<Record<string, unknown>> = {},
    serverMessage?: string,
  ) {
    super(code);
    this.serverMessage = serverMessage;
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.serverCode = serverCode;
    this.details = details;
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}

type Json<R> = R extends { content: { 'application/json': infer B } } ? B : undefined;
type Responses<Op extends keyof operations> = operations[Op]['responses'];
/** Thân phản hồi thành công (200, 201 hoặc 204) của một thao tác trong openapi.yaml. */
export type Ok<Op extends keyof operations> =
  | (200 extends keyof Responses<Op> ? Json<Responses<Op>[200]> : never)
  | (201 extends keyof Responses<Op> ? Json<Responses<Op>[201]> : never)
  | (204 extends keyof Responses<Op> ? undefined : never);
/** Thân yêu cầu JSON của một thao tác. */
export type Body<Op extends keyof operations> = operations[Op] extends {
  requestBody?: { content: { 'application/json': infer B } };
}
  ? B
  : never;

export interface ApiClientOptions {
  readonly fetch?: typeof fetch;
  readonly timeoutMs?: number;
  /** Gọi khi máy chủ trả 401: phiên chưa có hoặc đã hết hạn. */
  readonly onUnauthorized?: () => void;
}

export interface RequestInit {
  readonly method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  readonly body?: unknown;
  readonly query?: Readonly<Record<string, string | number | boolean | undefined>>;
  readonly signal?: AbortSignal;
  /** Thời gian chờ riêng của lời gọi (kiểm tra kết nối Claude cần tới 30 giây ở máy chủ). */
  readonly timeoutMs?: number;
  /**
   * Thao tác lâu chạy nền (TSK-114): gửi `Prefer: respond-async`; máy chủ trả 202 kèm `runId` thì
   * đợi sự kiện `ended` trên luồng `events(runId)` rồi trả kết quả (hoặc ném lỗi) như lời gọi thường.
   * Không giữ kết nối HTTP trong lúc chờ, nên không chạm thời gian chờ của trình duyệt và proxy.
   */
  readonly job?: {
    readonly events: (runId: string) => string;
    /** Sự kiện `step` của việc nền (ví dụ `12/154`). */
    readonly onProgress?: (message: string) => void;
  };
}

/** Kết quả mang trong sự kiện `ended` của việc nền (máy chủ: `jobs.ts`). */
interface JobResult {
  readonly status: number;
  readonly body?: unknown;
  readonly error?: unknown;
}

/** Đợi sự kiện `ended` của việc nền qua EventSource. */
function waitJob(
  url: string,
  onProgress: ((message: string) => void) | undefined,
  signal: AbortSignal | undefined,
): Promise<JobResult> {
  return new Promise((resolve, reject) => {
    const Source = (globalThis as { EventSource?: typeof EventSource }).EventSource;
    if (Source === undefined) {
      reject(new ApiError(LOAD_ERROR, 0));
      return;
    }
    const source = new Source(url, { withCredentials: true });
    const stop = () => {
      source.close();
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', stop, { once: true });
    const data = (m: MessageEvent<string>): { message?: string } => {
      try {
        return JSON.parse(m.data) as { message?: string };
      } catch {
        return {};
      }
    };
    source.addEventListener('step', ((m: MessageEvent<string>) => {
      const message = data(m).message;
      if (message !== undefined) onProgress?.(message);
    }) as EventListener);
    source.addEventListener('ended', ((m: MessageEvent<string>) => {
      source.close();
      signal?.removeEventListener('abort', stop);
      try {
        resolve(JSON.parse(data(m).message ?? '') as JobResult);
      } catch {
        reject(new ApiError(LOAD_ERROR, 0));
      }
    }) as EventListener);
  });
}

function errorFrom(status: number, body: unknown): ApiError {
  const b = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;
  const serverCode = typeof b['code'] === 'string' ? b['code'] : undefined;
  const details =
    typeof b['details'] === 'object' && b['details'] !== null
      ? (b['details'] as Record<string, unknown>)
      : {};
  const message = typeof b['message'] === 'string' ? b['message'] : undefined;
  const code = serverCode?.startsWith('ERR-') === true ? serverCode : LOAD_ERROR;
  return new ApiError(code, status, serverCode, details, message);
}

export interface ApiClient {
  /** Gọi một thao tác theo `operationId`; đường dẫn tính từ `/api/v1`. */
  call<Op extends keyof operations>(op: Op, path: string, init?: RequestInit): Promise<Ok<Op>>;
}

export function createApiClient(options: ApiClientOptions = {}): ApiClient {
  const doFetch = options.fetch ?? globalThis.fetch.bind(globalThis);
  const timeoutMs = options.timeoutMs ?? TIMEOUT_MS;

  return {
    async call(_op, path, init = {}) {
      const query = Object.entries(init.query ?? {}).filter(([, v]) => v !== undefined);
      const qs = query.length
        ? `?${new URLSearchParams(query.map(([k, v]) => [k, String(v)])).toString()}`
        : '';
      const timeout = new AbortController();
      const timer = setTimeout(() => timeout.abort(), init.timeoutMs ?? timeoutMs);
      const signal = init.signal ? AbortSignal.any([init.signal, timeout.signal]) : timeout.signal;
      // Tệp tải lên đi dạng multipart: trình duyệt tự đặt Content-Type kèm ranh giới.
      const form = typeof FormData !== 'undefined' && init.body instanceof FormData;
      let response: Response;
      try {
        response = await doFetch(`${API_BASE}${path}${qs}`, {
          method: init.method ?? 'GET',
          headers: {
            Accept: 'application/json',
            ...(init.body === undefined || form ? {} : { 'Content-Type': 'application/json' }),
            ...(init.job ? { Prefer: 'respond-async' } : {}),
          },
          credentials: 'same-origin',
          ...(init.body === undefined
            ? {}
            : { body: form ? (init.body as FormData) : JSON.stringify(init.body) }),
          signal,
        });
      } catch (e) {
        // Người dùng rời màn hình: để TanStack Query bỏ qua, không phải lỗi tải dữ liệu.
        if (init.signal?.aborted === true) throw e;
        throw new ApiError(LOAD_ERROR, 0);
      } finally {
        clearTimeout(timer);
      }
      if (response.status === 204) return undefined as never;
      const body: unknown = await response.json().catch(() => undefined);
      if (response.status === 202 && init.job) {
        const runId = (body as { runId?: unknown } | undefined)?.runId;
        if (typeof runId !== 'string') throw new ApiError(LOAD_ERROR, 202);
        const done = await waitJob(init.job.events(runId), init.job.onProgress, init.signal);
        if (done.status >= 200 && done.status < 300) return (done.body ?? undefined) as never;
        if (done.status === 401) options.onUnauthorized?.();
        throw errorFrom(done.status, done.error);
      }
      if (response.ok) {
        if (body === undefined) throw new ApiError(LOAD_ERROR, response.status);
        return body as never;
      }
      if (response.status === 401) options.onUnauthorized?.();
      throw errorFrom(response.status, body);
    },
  };
}
