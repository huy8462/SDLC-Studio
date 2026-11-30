/**
 * Phiên cục bộ (mục 7 của DDD tổng quan; mục 5.15 của DDD-00; ADR-020).
 *
 * - `sdlc serve` in một địa chỉ có mã khởi động dùng một lần: 32 byte ngẫu nhiên, hết hạn sau 5
 *   phút.
 * - Trình duyệt gọi `exchangeToken`; máy chủ đặt cookie `sdlc_session` (`HttpOnly`,
 *   `SameSite=Strict`, `Path=/`). Phiên hết hạn sau 12 giờ không hoạt động.
 * - Phiên nằm trong bộ nhớ; khởi động lại máy chủ thì người dùng mở lại địa chỉ có mã mới.
 */
import { randomBytes, timingSafeEqual } from 'node:crypto';

import { systemClock, type Clock } from '@sdlc-studio/core/kernel';

export const SESSION_COOKIE = 'sdlc_session';
export const BOOT_TOKEN_BYTES = 32;
export const BOOT_TOKEN_TTL_MS = 5 * 60_000;
export const SESSION_IDLE_MS = 12 * 60 * 60_000;

export type RandomBytes = (size: number) => Buffer;

interface BootToken {
  readonly value: Buffer;
  readonly expiresAt: number;
}

export class SessionStore {
  readonly #clock: Clock;
  readonly #random: RandomBytes;
  #tokens: BootToken[] = [];
  readonly #sessions = new Map<string, number>();

  constructor(clock: Clock = systemClock, random: RandomBytes = randomBytes) {
    this.#clock = clock;
    this.#random = random;
  }

  #now(): number {
    return this.#clock.now().getTime();
  }

  /** Cấp một mã khởi động mới (dạng base64url). */
  issueBootToken(): string {
    const value = this.#random(BOOT_TOKEN_BYTES);
    this.#tokens.push({ value, expiresAt: this.#now() + BOOT_TOKEN_TTL_MS });
    return value.toString('base64url');
  }

  /**
   * Đổi mã khởi động lấy mã phiên. Mã sai, đã dùng hoặc hết hạn thì `undefined`. Mã dùng được
   * đúng một lần.
   */
  exchange(token: string): string | undefined {
    const now = this.#now();
    this.#tokens = this.#tokens.filter((t) => t.expiresAt > now);
    const given = Buffer.from(token, 'base64url');
    const index = this.#tokens.findIndex(
      (t) => t.value.length === given.length && timingSafeEqual(t.value, given),
    );
    if (index === -1) return undefined;
    this.#tokens.splice(index, 1);
    const id = this.#random(BOOT_TOKEN_BYTES).toString('base64url');
    this.#sessions.set(id, now);
    return id;
  }

  /** Phiên còn hiệu lực thì gia hạn và trả `true`. */
  touch(sessionId: string | undefined): boolean {
    if (sessionId === undefined) return false;
    const last = this.#sessions.get(sessionId);
    const now = this.#now();
    if (last === undefined) return false;
    if (now - last >= SESSION_IDLE_MS) {
      this.#sessions.delete(sessionId);
      return false;
    }
    this.#sessions.set(sessionId, now);
    return true;
  }
}
