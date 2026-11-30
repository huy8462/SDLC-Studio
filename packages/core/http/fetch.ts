/**
 * CMP-20 Bộ gọi HTTP ra ngoài, thao tác `http.checkLink` của API-06 (integrations.yaml; mục 5.18
 * của DDD-00; TSK-075).
 *
 * - Chỉ `http:` và `https:`; nếu bên gọi truyền danh sách tên miền cho phép thì đích phải thuộc
 *   danh sách (trùng tên hoặc là tên miền con).
 * - Từ chối đích phân giải về dải nội bộ (127.0.0.0/8, 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16,
 *   169.254.0.0/16, 0.0.0.0/8, ::1, ::, fc00::/7, fe80::/10, địa chỉ IPv4 ánh xạ sang IPv6 của các
 *   dải đó). Kiểm ở bước phân giải tên của chính kết nối (tùy chọn `lookup` của `node:http`), nên
 *   tên miền đổi địa chỉ giữa hai lần phân giải cũng bị chặn.
 * - Không theo chuyển hướng tự động: tự đếm tối đa 5 lần, kiểm lại đích sau mỗi lần.
 * - Gửi HEAD trước; máy chủ trả mã từ 400 trở lên cho HEAD thì gửi lại bằng GET (một số máy chủ
 *   không nhận HEAD). Chỉ đọc dòng trạng thái và tiêu đề, bỏ nội dung.
 * - Mỗi lần gọi chờ tối đa 15 giây; quá thời gian hoặc mã 5xx thì thử lại tối đa 2 lần, cách 5 giây.
 * - Yêu cầu chỉ có địa chỉ và tiêu đề User-Agent cố định, không có nội dung của dự án.
 */
import { lookup as dnsLookup, type LookupAddress, type LookupAllOptions } from 'node:dns';
import { request as httpRequest, type IncomingMessage } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { BlockList, isIP } from 'node:net';

import { timestamp, type Clock } from '../kernel/index.js';

export const USER_AGENT = 'SDLC-Studio-link-check/1';
export const TIMEOUT_MS = 15_000;
export const RETRY_DELAYS_MS: readonly number[] = [5_000, 5_000];
export const MAX_REDIRECTS = 5;

/** Lý do đường dẫn không đạt mà không có mã phản hồi cuối. */
export type LinkFailure =
  'invalid_url' | 'not_allowed' | 'blocked' | 'timeout' | 'network' | 'too_many_redirects';

/** Đầu ra của `http.checkLink`. */
export interface LinkCheckResult {
  readonly url: string;
  readonly checkedAt: string;
  /** Mã phản hồi cuối cùng; không có khi mọi lần gọi đều quá thời gian hoặc bị chặn. */
  readonly finalStatus?: number;
  /** `true` khi `finalStatus` từ 200 đến 299 sau tối đa 5 lần chuyển hướng. */
  readonly pass: boolean;
  readonly redirects: number;
  readonly failure?: LinkFailure;
}

export interface CheckLinkOptions {
  readonly clock: Clock;
  readonly timeoutMs?: number;
  readonly retryDelaysMs?: readonly number[];
  readonly maxRedirects?: number;
  /** Tên miền được phép; bỏ trống là mọi tên miền công khai. */
  readonly allowHosts?: readonly string[];
  /** Địa chỉ bị chặn; mặc định là các dải nội bộ. Kiểm thử truyền hàm khác để gọi máy chủ cục bộ. */
  readonly isBlocked?: (address: string) => boolean;
  readonly sleep?: (ms: number) => Promise<void>;
}

const PRIVATE = new BlockList();
for (const [net, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.168.0.0', 16],
] as const) {
  PRIVATE.addSubnet(net, prefix, 'ipv4');
}
PRIVATE.addAddress('::1', 'ipv6');
PRIVATE.addAddress('::', 'ipv6');
PRIVATE.addSubnet('fc00::', 7, 'ipv6');
PRIVATE.addSubnet('fe80::', 10, 'ipv6');

/** Địa chỉ IP có thuộc dải nội bộ không. Chuỗi không phải địa chỉ IP thì coi là bị chặn. */
export function isPrivateAddress(address: string): boolean {
  const ip = address.replace(/^\[|\]$/g, '');
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (mapped?.[1] !== undefined) return PRIVATE.check(mapped[1], 'ipv4');
  const family = isIP(ip);
  if (family === 4) return PRIVATE.check(ip, 'ipv4');
  if (family === 6) return PRIVATE.check(ip, 'ipv6');
  return true;
}

/** Tên miền có thuộc danh sách cho phép không (trùng tên hoặc tên miền con). */
export function hostAllowed(host: string, allow: readonly string[] | undefined): boolean {
  if (allow === undefined) return true;
  const h = host.toLowerCase();
  return allow.some((a) => {
    const d = a.toLowerCase();
    return h === d || h.endsWith(`.${d}`);
  });
}

class BlockedAddress extends Error {
  constructor(readonly address: string) {
    super(`Địa chỉ nội bộ bị chặn: ${address}`);
  }
}

type Once =
  | { readonly status: number; readonly location?: string }
  | { readonly failure: 'timeout' | 'network' | 'blocked' };

type LookupCallback = (
  err: NodeJS.ErrnoException | null,
  address: string | LookupAddress[],
  family?: number,
) => void;

/** `lookup` cho `node:http`: phân giải mọi địa chỉ, chặn nếu có địa chỉ bị cấm. */
function guardedLookup(isBlocked: (a: string) => boolean) {
  return (hostname: string, options: Partial<LookupAllOptions>, cb: LookupCallback): void => {
    dnsLookup(hostname, { ...options, all: true }, (e, addresses) => {
      if (e) return cb(e, []);
      const bad = addresses.find((a) => isBlocked(a.address));
      if (bad) return cb(new BlockedAddress(bad.address), []);
      const first = addresses[0];
      if (first === undefined) return cb(new Error(`Không phân giải được ${hostname}`), []);
      if (options.all === true) return cb(null, addresses);
      return cb(null, first.address, first.family);
    });
  };
}

function requestOnce(
  url: URL,
  method: 'HEAD' | 'GET',
  opts: Required<Pick<CheckLinkOptions, 'timeoutMs' | 'isBlocked'>>,
): Promise<Once> {
  return new Promise((resolve) => {
    let done = false;
    const finish = (r: Once) => {
      if (done) return;
      done = true;
      resolve(r);
    };
    const send = url.protocol === 'https:' ? httpsRequest : httpRequest;
    const req = send(url, {
      method,
      headers: { 'User-Agent': USER_AGENT, Accept: '*/*' },
      lookup: guardedLookup(opts.isBlocked) as never,
      agent: false,
      timeout: opts.timeoutMs,
    });
    req.on('response', (res: IncomingMessage) => {
      const location = res.headers.location;
      finish({ status: res.statusCode ?? 0, ...(location ? { location } : {}) });
      res.destroy();
      req.destroy();
    });
    req.on('timeout', () => {
      finish({ failure: 'timeout' });
      req.destroy();
    });
    req.on('error', (e) => {
      const blocked =
        e instanceof BlockedAddress || (e as { cause?: unknown }).cause instanceof BlockedAddress;
      finish({ failure: blocked ? 'blocked' : 'network' });
    });
    req.end();
  });
}

const retryable = (r: Once): boolean =>
  'failure' in r ? r.failure === 'timeout' : r.status >= 500 && r.status <= 599;

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Kiểm tra một đường dẫn theo API-06. Không ném lỗi: mọi thất bại nằm trong kết quả. */
export async function checkLink(raw: string, options: CheckLinkOptions): Promise<LinkCheckResult> {
  const timeoutMs = options.timeoutMs ?? TIMEOUT_MS;
  const isBlocked = options.isBlocked ?? isPrivateAddress;
  const delays = options.retryDelaysMs ?? RETRY_DELAYS_MS;
  const maxRedirects = options.maxRedirects ?? MAX_REDIRECTS;
  const sleep = options.sleep ?? defaultSleep;
  let redirects = 0;
  let lastStatus: number | undefined;
  const result = (pass: boolean, failure?: LinkFailure): LinkCheckResult => ({
    url: raw,
    checkedAt: timestamp(options.clock),
    ...(lastStatus === undefined ? {} : { finalStatus: lastStatus }),
    pass,
    redirects,
    ...(failure ? { failure } : {}),
  });

  const attempt = async (url: URL, method: 'HEAD' | 'GET'): Promise<Once> => {
    let r = await requestOnce(url, method, { timeoutMs, isBlocked });
    for (const delay of delays) {
      if (!retryable(r)) break;
      await sleep(delay);
      r = await requestOnce(url, method, { timeoutMs, isBlocked });
    }
    return r;
  };

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return result(false, 'invalid_url');
  }
  for (;;) {
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return result(false, 'invalid_url');
    const host = url.hostname.replace(/^\[|\]$/g, '');
    if (!hostAllowed(host, options.allowHosts)) return result(false, 'not_allowed');
    // Địa chỉ IP viết thẳng không qua bước phân giải nên kiểm ở đây.
    if (isIP(host) !== 0 && isBlocked(host)) return result(false, 'blocked');
    let r = await attempt(url, 'HEAD');
    if (!('failure' in r) && r.status >= 400 && r.status <= 499) r = await attempt(url, 'GET');
    if ('failure' in r) return result(false, r.failure);
    lastStatus = r.status;
    if (r.status >= 300 && r.status <= 399 && r.location !== undefined) {
      if (redirects >= maxRedirects) return result(false, 'too_many_redirects');
      redirects += 1;
      try {
        url = new URL(r.location, url);
      } catch {
        return result(false, 'invalid_url');
      }
      continue;
    }
    return result(r.status >= 200 && r.status <= 299);
  }
}
