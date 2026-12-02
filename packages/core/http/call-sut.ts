/**
 * CMP-20 Bộ gọi HTTP ra ngoài, thao tác `http.callSut` của API-10 (integrations.yaml; mục 9 của
 * DDD-06; TSK-133). Gọi hệ thống được kiểm thử ở môi trường SIT cho một bước của TC API.
 *
 * - Chỉ gọi dưới địa chỉ gốc `Environment.address` của môi trường được chọn: `path` phải là đường
 *   dẫn tương đối bắt đầu bằng `/`; địa chỉ tuyệt đối, `//host` hay đường dẫn ra khỏi địa chỉ gốc bị
 *   từ chối trước khi gửi (BR-S6-04). Không theo chuyển hướng: mã 3xx trả nguyên như phản hồi.
 * - Môi trường production không bao giờ được gọi.
 * - Thời gian chờ 30 giây, không gọi lại (quá thời gian hoặc lỗi mạng: ERR-S6-07).
 * - Thông tin xác thực lấy từ kho bí mật theo `Environment.secretRef` ngay lúc gọi. Giá trị là một
 *   đối tượng JSON tiêu đề và giá trị, hoặc một chuỗi dùng làm tiêu đề `Authorization`.
 * - Bằng chứng (yêu cầu, phản hồi) thay giá trị tiêu đề xác thực bằng `***` (Authorization, Cookie,
 *   Set-Cookie, X-Api-Key, Proxy-Authorization và tiêu đề có tên giống bí mật) và che giá trị bí mật
 *   đã đăng ký trong thân (NFR-13). Thân phản hồi giữ tối đa 1 MB.
 */
import { Buffer } from 'node:buffer';

import { REDACTED, redactString, registerSecret, SECRET_KEY_NAME } from '../audit/redact.js';
import { SECRET_KEY_PATTERN, secretKey, type SecretStore } from '../install/secret-store.js';
import { err, ok, type AppError, type Result } from '../kernel/index.js';
import type { Environment } from '../project/environments.js';

export const SUT_TIMEOUT_MS = 30_000;
export const SUT_BODY_LIMIT = 1024 * 1024;
export const SUT_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
export type SutMethod = (typeof SUT_METHODS)[number];

/** Tiêu đề luôn bị che trong bằng chứng, ngoài các tên khớp `SECRET_KEY_NAME`. */
const MASKED_HEADERS = new Set([
  'authorization',
  'proxy-authorization',
  'cookie',
  'set-cookie',
  'x-api-key',
]);

/** Một bước gọi của TC API (đầu vào của API-10 trừ `baseUrl`, lấy từ môi trường). */
export interface SutRequest {
  readonly method: SutMethod;
  readonly path: string;
  readonly headers?: Readonly<Record<string, string>>;
  /** Chuỗi gửi nguyên văn; giá trị khác gửi dạng JSON. */
  readonly body?: unknown;
}

/** Bằng chứng của một lời gọi, đã che. */
export interface SutEvidence {
  readonly request: {
    readonly method: SutMethod;
    readonly url: string;
    readonly headers: Readonly<Record<string, string>>;
    readonly body?: string;
  };
  readonly response?: {
    readonly status: number;
    readonly headers: Readonly<Record<string, string>>;
    readonly body: string;
    readonly truncated: boolean;
  };
  readonly durationMs: number;
  /** Lý do khi không có phản hồi: `timeout`, `network`. */
  readonly failure?: 'timeout' | 'network';
}

/** Đầu ra của `http.callSut`. */
export interface SutResponse {
  readonly status: number;
  /** Thân phản hồi: đối tượng khi là JSON đọc được, còn lại là chuỗi. */
  readonly body: unknown;
  readonly headers: Readonly<Record<string, string>>;
  readonly durationMs: number;
  readonly evidence: SutEvidence;
}

export interface CallSutOptions {
  readonly secrets?: SecretStore;
  readonly timeoutMs?: number;
  readonly now?: () => number;
}

/** Khóa kho bí mật của `secretRef`: khóa đầy đủ giữ nguyên, tên ngắn thành `sdlc-studio/environment/<tên>`. */
export function environmentSecretKey(secretRef: string): string {
  return SECRET_KEY_PATTERN.test(secretRef) ? secretRef : secretKey('environment', secretRef);
}

/** Che giá trị tiêu đề xác thực (bản sao, tên tiêu đề viết thường). */
export function maskHeaders(headers: Readonly<Record<string, string>>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers)) {
    const name = k.toLowerCase();
    out[name] = MASKED_HEADERS.has(name) || SECRET_KEY_NAME.test(name) ? REDACTED : redactString(v);
  }
  return out;
}

/**
 * Địa chỉ đầy đủ của `path` dưới `address`, hoặc lý do từ chối. Phần đường dẫn của địa chỉ gốc được
 * giữ (`http://h/app` với `/api` là `http://h/app/api`).
 */
export function sutUrl(address: string, path: string): Result<URL> {
  const bad = (reason: string) => err('SYS-02', { field: 'path', value: path, reason });
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\'))
    return bad('phải là đường dẫn tương đối bắt đầu bằng /');
  if ([...path].some((c) => c.charCodeAt(0) < 0x20 || c === '\u007f'))
    return bad('có ký tự điều khiển');
  const base = new URL(address);
  const url = new URL(base.href.replace(/\/+$/, '') + path);
  const prefix = base.pathname.replace(/\/+$/, '');
  if (url.origin !== base.origin) return bad('ra ngoài địa chỉ môi trường');
  if (prefix !== '' && url.pathname !== prefix && !url.pathname.startsWith(`${prefix}/`))
    return bad('ra ngoài địa chỉ môi trường');
  return ok(url);
}

/**
 * Tiêu đề xác thực của môi trường từ kho bí mật theo `secretRef` (tên tiêu đề viết thường); không có
 * `secretRef` thì rỗng. Dùng cho lời gọi API-10 và kịch bản giao diện của đợt SIT (L14 của test
 * Windows Pha 3).
 */
export async function credentialHeaders(
  environment: Environment,
  secrets: SecretStore | undefined,
): Promise<Result<Record<string, string>>> {
  if (environment.secretRef === undefined) return ok({});
  const missing = () => err('ERR-S6-07', { environment: environment.name, reason: 'credential' });
  if (secrets === undefined) return missing();
  const value = await secrets.get(environmentSecretKey(environment.secretRef));
  if (!value.ok) return value;
  if (value.value === undefined || value.value === '') return missing();
  const raw = value.value;
  registerSecret(raw);
  if (!raw.trimStart().startsWith('{')) return ok({ authorization: raw });
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return missing();
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v !== 'string') return missing();
      registerSecret(v);
      out[k.toLowerCase()] = v;
    }
    return ok(out);
  } catch {
    return missing();
  }
}

async function readLimited(res: Response): Promise<{ text: string; truncated: boolean }> {
  if (res.body === null) return { text: '', truncated: false };
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  let truncated = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (size + value.byteLength > SUT_BODY_LIMIT) {
      chunks.push(value.subarray(0, SUT_BODY_LIMIT - size));
      truncated = true;
      await reader.cancel();
      break;
    }
    chunks.push(value);
    size += value.byteLength;
  }
  return { text: Buffer.concat(chunks).toString('utf8'), truncated };
}

/**
 * `http.callSut` (API-10). Lỗi trước khi gửi: SYS-02 (đường dẫn), ERR-S6-01 (môi trường không có
 * địa chỉ hoặc là production). Không có phản hồi: ERR-S6-07, bằng chứng của yêu cầu đã gửi đọc bằng
 * `failureEvidence`.
 */
export async function callSut(
  environment: Environment,
  request: SutRequest,
  options: CallSutOptions = {},
): Promise<Result<SutResponse>> {
  if (environment.address === undefined || environment.isProduction)
    return err('ERR-S6-01', { field: 'environment', value: environment.name });
  if (!SUT_METHODS.includes(request.method))
    return err('SYS-02', { field: 'method', value: String(request.method) });
  const url = sutUrl(environment.address, request.path);
  if (!url.ok) return url;
  const auth = await credentialHeaders(environment, options.secrets);
  if (!auth.ok) return auth;

  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(request.headers ?? {})) headers[k.toLowerCase()] = v;
  let body: string | undefined;
  if (request.body !== undefined && request.method !== 'GET') {
    body = typeof request.body === 'string' ? request.body : JSON.stringify(request.body);
    if (typeof request.body !== 'string') headers['content-type'] ??= 'application/json';
  }
  Object.assign(headers, auth.value);

  const now = options.now ?? (() => performance.now());
  const evidenceRequest = {
    method: request.method,
    url: url.value.href,
    headers: maskHeaders(headers),
    ...(body === undefined ? {} : { body: redactString(body) }),
  };
  const started = now();
  let res: Response;
  try {
    res = await fetch(url.value, {
      method: request.method,
      headers,
      ...(body === undefined ? {} : { body }),
      redirect: 'manual',
      signal: AbortSignal.timeout(options.timeoutMs ?? SUT_TIMEOUT_MS),
    });
  } catch (e) {
    const name = (e as { name?: string }).name;
    const failure = name === 'TimeoutError' || name === 'AbortError' ? 'timeout' : 'network';
    const evidence: SutEvidence = {
      request: evidenceRequest,
      durationMs: Math.round(now() - started),
      failure,
    };
    return err('ERR-S6-07', { environment: environment.name, reason: failure }, evidence);
  }
  let read: { text: string; truncated: boolean };
  try {
    read = await readLimited(res);
  } catch {
    const evidence: SutEvidence = {
      request: evidenceRequest,
      durationMs: Math.round(now() - started),
      failure: 'timeout',
    };
    return err('ERR-S6-07', { environment: environment.name, reason: 'timeout' }, evidence);
  }
  const durationMs = Math.round(now() - started);
  const resHeaders: Record<string, string> = {};
  res.headers.forEach((v, k) => {
    resHeaders[k] = v;
  });
  let parsed: unknown = read.text;
  if (!read.truncated && /\bjson\b/i.test(res.headers.get('content-type') ?? '')) {
    try {
      parsed = JSON.parse(read.text) as unknown;
    } catch {
      parsed = read.text;
    }
  }
  const evidence: SutEvidence = {
    request: evidenceRequest,
    response: {
      status: res.status,
      headers: maskHeaders(resHeaders),
      body: redactString(read.text),
      truncated: read.truncated,
    },
    durationMs,
  };
  return ok({ status: res.status, body: parsed, headers: resHeaders, durationMs, evidence });
}

/** Bằng chứng của lời gọi không có phản hồi (ERR-S6-07), để ghi vào kết quả TC. */
export function failureEvidence(error: AppError): SutEvidence | undefined {
  const c = error.cause as Partial<SutEvidence> | undefined;
  return error.code === 'ERR-S6-07' && c?.request !== undefined ? (c as SutEvidence) : undefined;
}
