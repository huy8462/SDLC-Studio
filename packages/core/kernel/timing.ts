/**
 * Đo thời gian theo phần của một yêu cầu (TSK-114 bước 1; NFR-09): máy chủ chạy mỗi yêu cầu trong
 * một `withTimings`, lõi bọc phần tốn thời gian bằng `timed` (đọc git, phân tích Markdown, dựng chỉ
 * mục, trạng thái cổng, dựng trang). Kết quả thành tiêu đề `Server-Timing`, xem được trong công cụ
 * phát triển của trình duyệt. Ngoài `withTimings` thì `timed` chỉ gọi hàm.
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { performance } from 'node:perf_hooks';

/** Tổng thời gian (ms) và số lần của từng phần. */
export type Timings = Map<string, { ms: number; count: number }>;

const store = new AsyncLocalStorage<Timings>();

/** Chạy `fn` với một bộ đếm thời gian mới; trả kết quả và bộ đếm. */
export async function withTimings<T>(
  fn: () => Promise<T>,
): Promise<{ value: T; timings: Timings }> {
  const timings: Timings = new Map();
  const value = await store.run(timings, fn);
  return { value, timings };
}

/** Cộng thời gian chạy `fn` vào phần `name` của yêu cầu hiện tại (nếu có). */
export async function timed<T>(name: string, fn: () => Promise<T>): Promise<T> {
  const timings = store.getStore();
  if (timings === undefined) return fn();
  const start = performance.now();
  try {
    return await fn();
  } finally {
    const prev = timings.get(name) ?? { ms: 0, count: 0 };
    timings.set(name, { ms: prev.ms + performance.now() - start, count: prev.count + 1 });
  }
}

/** Giá trị tiêu đề `Server-Timing`, ví dụ `parse;dur=812.4;desc="x3", index;dur=40.1`. */
export function serverTimingHeader(timings: Timings): string {
  return [...timings]
    .map(([name, t]) => {
      const desc = t.count > 1 ? `;desc="x${t.count}"` : '';
      return `${name.replace(/[^A-Za-z0-9_-]/g, '_')};dur=${t.ms.toFixed(1)}${desc}`;
    })
    .join(', ');
}
