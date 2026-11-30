/**
 * Chống giả mạo yêu cầu (mục 7 của DDD tổng quan; NFR-14; ADR-009).
 *
 * - Máy chủ chỉ nghe trên 127.0.0.1.
 * - Mọi yêu cầu phải có tiêu đề `Host` là `127.0.0.1:<cổng>` hoặc `localhost:<cổng>`.
 * - Yêu cầu có tác dụng ghi (POST, PUT, PATCH, DELETE) phải có `Origin` trùng `http://<Host>`.
 * Sai: 403 SYS-05.
 */
export const LISTEN_HOST = '127.0.0.1';

export const WRITE_METHODS: readonly string[] = ['POST', 'PUT', 'PATCH', 'DELETE'];

/** Các giá trị `Host` được chấp nhận ở cổng `port`. */
export function allowedHosts(port: number): string[] {
  return [`127.0.0.1:${port}`, `localhost:${port}`];
}

/** Yêu cầu có qua được kiểm `Host` và `Origin` không. */
export function checkRequestOrigin(
  method: string,
  host: string | undefined,
  origin: string | undefined,
  port: number,
): boolean {
  if (host === undefined || !allowedHosts(port).includes(host.toLowerCase())) return false;
  if (!WRITE_METHODS.includes(method.toUpperCase())) return true;
  return origin !== undefined && origin.toLowerCase() === `http://${host.toLowerCase()}`;
}

/** Tiêu đề an toàn của mọi phản hồi; tệp tĩnh chỉ nạp tài nguyên từ chính máy chủ. */
export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'Content-Security-Policy': "default-src 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
};

/**
 * Khung vẽ sơ đồ mermaid của giao diện web (mục 5.16 của DDD-00; yêu cầu thay đổi số 12): trang
 * duy nhất được dùng kiểu nội tuyến, vì mermaid chèn thẻ `<style>` khi đo và vẽ; script vẫn chỉ từ
 * chính máy chủ. Trang chỉ được nhúng bởi trang cùng nguồn.
 */
export const MERMAID_FRAME_PATH = '/mermaid-frame.html';

export const MERMAID_FRAME_HEADERS: Readonly<Record<string, string>> = {
  ...SECURITY_HEADERS,
  'Content-Security-Policy':
    "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'",
  'X-Frame-Options': 'SAMEORIGIN',
};

/** Tiêu đề an toàn theo đường dẫn của yêu cầu. */
export function securityHeadersFor(path: string): Readonly<Record<string, string>> {
  return path === MERMAID_FRAME_PATH ? MERMAID_FRAME_HEADERS : SECURITY_HEADERS;
}
