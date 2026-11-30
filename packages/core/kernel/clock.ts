/**
 * Đồng hồ của lõi (DDD tổng quan mục 4.4). Lõi không gọi `new Date()` trực tiếp mà lấy thời gian
 * qua `Clock`, để kiểm thử thay bằng đồng hồ giả và cho kết quả lặp lại được (NFR-11).
 *
 * Thời gian lưu ở dạng RFC 3339 giờ UTC, làm tròn tới giây theo hướng xuống (bỏ phần mili giây),
 * ví dụ `2026-11-29T07:13:59Z`.
 */

export interface Clock {
  now(): Date;
}

export const systemClock: Clock = {
  now: () => new Date(),
};

/** Định dạng một thời điểm thành RFC 3339 giờ UTC, bỏ phần dưới giây. */
export function toTimestamp(date: Date): string {
  if (Number.isNaN(date.getTime())) throw new RangeError('Thời điểm không hợp lệ');
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/** Thời điểm hiện tại của đồng hồ, ở dạng lưu trữ. */
export function timestamp(clock: Clock): string {
  return toTimestamp(clock.now());
}

/** Mẫu của chuỗi thời gian lưu trữ. */
export const TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

/** Đồng hồ giả cho kiểm thử: đứng yên cho tới khi được đặt lại hoặc tiến thêm. */
export class FakeClock implements Clock {
  #ms: number;

  constructor(start: Date | string = '2026-01-01T00:00:00Z') {
    this.#ms = new Date(start).getTime();
    if (Number.isNaN(this.#ms)) throw new RangeError('Thời điểm bắt đầu không hợp lệ');
  }

  now(): Date {
    return new Date(this.#ms);
  }

  set(at: Date | string): void {
    this.#ms = new Date(at).getTime();
  }

  advance(ms: number): void {
    this.#ms += ms;
  }
}
