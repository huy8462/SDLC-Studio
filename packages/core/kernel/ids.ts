/**
 * Bộ sinh khóa của lõi (DDD tổng quan mục 4.4). Lõi không gọi `randomUUID()` trực tiếp mà sinh
 * khóa qua `Ids`, để kiểm thử thay bằng bộ sinh giả có thứ tự cố định.
 */
import { randomUUID } from 'node:crypto';

export interface Ids {
  /** Một khóa mới, duy nhất. Có tiền tố thì khóa có dạng `<tiền tố>-<phần duy nhất>`. */
  next(prefix?: string): string;
}

function withPrefix(prefix: string | undefined, id: string): string {
  return prefix ? `${prefix}-${id}` : id;
}

/** Bộ sinh khóa thật: UUID phiên bản 4. */
export const randomIds: Ids = {
  next: (prefix) => withPrefix(prefix, randomUUID()),
};

/** Bộ sinh khóa giả cho kiểm thử: 000001, 000002, … theo thứ tự gọi. */
export class FakeIds implements Ids {
  #n = 0;

  next(prefix?: string): string {
    this.#n += 1;
    return withPrefix(prefix, String(this.#n).padStart(6, '0'));
  }

  reset(): void {
    this.#n = 0;
  }
}
