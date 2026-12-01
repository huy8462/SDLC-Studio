/**
 * Phục vụ tệp tĩnh của prototype (mục 2.2, 5.3 của DDD-04; dòng "Tệp tĩnh" ở mục 7 của DDD tổng quan;
 * TSK-099). Tệp đọc từ git tại một commit (commit nội dung của cổng 4), chỉ đọc; chỉ tệp nằm dưới
 * `docs/UIUX/prototype/` được trả; đường dẫn có `..`, `.`, đoạn rỗng, dấu `\` hay ký tự NUL trả 404.
 * Phản hồi không đặt cookie và mang CSP `default-src 'self'` kèm `sandbox allow-scripts` (không có
 * `allow-same-origin`): mã cục bộ của prototype chạy được nhưng không gọi được `/api`. Riêng kiểu được
 * phép viết trong trang (`style-src 'self' 'unsafe-inline'`): mục 5.5 của DDD-04 cho phép CSS nội tuyến
 * dùng biến token (CHK-S4-05 quét nó), nên ảnh chụp, kết quả axe và khung SCR-50 phải hiện đúng kiểu đó.
 * Mã nội tuyến và mọi yêu cầu ra ngoài vẫn bị chặn.
 *
 * Máy chủ web dùng các hàm thuần ở đây cho đường `/prototype/{projectId}/`; hàm thu thập của cổng 4
 * (chạy cả từ dòng lệnh, khi không có máy chủ web) dùng `servePrototype`: một máy chủ tạm trên
 * `127.0.0.1` với cổng ngẫu nhiên, cùng quy tắc.
 */
import { Buffer } from 'node:buffer';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

import { listFiles, readBlob, type Repo } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';

import { PROTOTYPE_DIR } from './store.js';

/** Tiền tố đường dẫn của prototype trên máy chủ: `/prototype/{projectId}/`. */
export const PROTOTYPE_ROUTE_PREFIX = '/prototype';

/** Tiêu đề của mọi phản hồi tệp prototype. */
export const PROTOTYPE_HEADERS: Readonly<Record<string, string>> = {
  'Content-Security-Policy':
    "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'; sandbox allow-scripts",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'SAMEORIGIN',
  'Cache-Control': 'no-cache',
};

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  json: 'application/json; charset=utf-8',
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  ico: 'image/x-icon',
  woff: 'font/woff',
  woff2: 'font/woff2',
  txt: 'text/plain; charset=utf-8',
};

/** Kiểu nội dung theo phần mở rộng; không biết thì `application/octet-stream`. */
export function prototypeContentType(path: string): string {
  const ext = /\.([a-z0-9]+)$/i.exec(path)?.[1]?.toLowerCase() ?? '';
  return CONTENT_TYPES[ext] ?? 'application/octet-stream';
}

/**
 * Đường dẫn tệp tính từ `prototype/` của phần URL sau `/prototype/{projectId}/` (còn mã hóa phần
 * trăm, không có chuỗi truy vấn). Rỗng hoặc kết thúc bằng `/` là `index.html` của thư mục đó. Đường
 * dẫn không hợp lệ (đoạn `..`, `.`, đoạn rỗng, `\`, NUL, `%2F`, mã hóa sai) trả `undefined`. Hàm thuần.
 */
export function resolvePrototypePath(rest: string): string | undefined {
  const raw = rest === '' || rest.endsWith('/') ? `${rest}index.html` : rest;
  const out: string[] = [];
  for (const seg of raw.split('/')) {
    let s: string;
    try {
      s = decodeURIComponent(seg);
    } catch {
      return undefined;
    }
    if (s === '' || s === '.' || s === '..' || /[\\/\0]/.test(s)) return undefined;
    out.push(s);
  }
  return out.join('/');
}

/** Đường dẫn trong repo của một tệp prototype. */
export const prototypeRepoPath = (file: string) => `${PROTOTYPE_DIR}/${file}`;

/** Một tệp prototype đã đọc. */
export interface PrototypeFile {
  readonly data: Uint8Array;
  readonly blobHash: string;
  readonly contentType: string;
}

/**
 * Đọc tệp `file` (tính từ `prototype/`) tại `commit`. Tệp không có trong `docs/UIUX/prototype` của
 * commit thì `undefined`.
 */
export async function readPrototypeFile(
  repo: Repo,
  commit: string,
  file: string,
): Promise<Result<PrototypeFile | undefined>> {
  const listed = await listFiles(repo, commit, [PROTOTYPE_DIR]);
  if (!listed.ok) return listed;
  const path = prototypeRepoPath(file);
  const entry = listed.value.find((e) => e.path === path);
  if (entry === undefined) return ok(undefined);
  const data = await readBlob(repo, entry.blobHash);
  if (!data.ok) return data;
  return ok({
    data: data.value,
    blobHash: entry.blobHash,
    contentType: prototypeContentType(file),
  });
}

/** Phần URL sau `/prototype/{projectId}/`; URL không thuộc tiền tố đó thì `undefined`. */
export function prototypeRest(url: string, projectId: string): string | undefined {
  const path = url.split('?')[0] ?? '';
  const prefix = `${PROTOTYPE_ROUTE_PREFIX}/${encodeURIComponent(projectId)}/`;
  return path.startsWith(prefix) ? path.slice(prefix.length) : undefined;
}

/** Prototype đang được phục vụ bởi máy chủ tạm. */
export interface ServedPrototype {
  /** Nguồn gốc, ví dụ `http://127.0.0.1:41234`: đích duy nhất được phép của `browser.run`. */
  readonly origin: string;
  /** Địa chỉ của thư mục prototype, kết thúc bằng `/`. */
  readonly baseUrl: string;
  close(): Promise<void>;
}

/** Mã dự án dùng trong đường dẫn của máy chủ tạm. */
export const LOCAL_PROJECT_ID = 'local';

function notFound(res: ServerResponse): void {
  res.writeHead(404, { ...PROTOTYPE_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('404');
}

/**
 * Máy chủ tạm phục vụ `docs/UIUX/prototype` tại `commit` trên `127.0.0.1` (cổng do hệ điều hành
 * chọn), cùng quy tắc với đường `/prototype/{projectId}/` của máy chủ web. Chỉ nhận GET và HEAD.
 */
export async function servePrototype(
  repo: Repo,
  commit: string,
  projectId: string = LOCAL_PROJECT_ID,
): Promise<Result<ServedPrototype>> {
  const handle = async (req: IncomingMessage, res: ServerResponse) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { ...PROTOTYPE_HEADERS, Allow: 'GET, HEAD' });
      res.end();
      return;
    }
    const rest = prototypeRest(req.url ?? '', projectId);
    const file = rest === undefined ? undefined : resolvePrototypePath(rest);
    if (file === undefined) return notFound(res);
    const read = await readPrototypeFile(repo, commit, file);
    if (!read.ok || read.value === undefined) return notFound(res);
    res.writeHead(200, {
      ...PROTOTYPE_HEADERS,
      'Content-Type': read.value.contentType,
      'Content-Length': String(read.value.data.byteLength),
      ETag: `"${read.value.blobHash}"`,
    });
    res.end(req.method === 'HEAD' ? undefined : Buffer.from(read.value.data));
  };
  const server = createServer((req, res) => {
    handle(req, res).catch(() => {
      if (!res.headersSent) notFound(res);
      else res.end();
    });
  });
  try {
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', () => resolve());
    });
  } catch (e) {
    return err('SYS-01', { tool: 'prototype-server', reason: String(e) }, e);
  }
  const port = (server.address() as AddressInfo).port;
  const origin = `http://127.0.0.1:${port}`;
  return ok({
    origin,
    baseUrl: `${origin}${PROTOTYPE_ROUTE_PREFIX}/${encodeURIComponent(projectId)}/`,
    close: () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  });
}
