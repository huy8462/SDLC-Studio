/**
 * Che bí mật trước khi ghi bất kỳ dòng nhật ký hay lưu vết nào (mục 9 của DDD tổng quan, NFR-13,
 * ADR-013).
 *
 * Ba lớp che, áp cho mọi giá trị lồng nhau:
 * 1. Giá trị của khóa có tên khớp `key|token|secret|password|authorization|cookie` (không phân biệt
 *    hoa thường) thành `***`.
 * 2. Mọi chuỗi con khớp mẫu khóa API của Anthropic (`sk-ant-...`) thành `***`.
 * 3. Mọi giá trị đã đăng ký là bí mật (kho bí mật gọi `registerSecret` khi đọc hoặc ghi) thành `***`.
 */

export const REDACTED = '***';
export const SECRET_KEY_NAME = /key|token|secret|password|authorization|cookie/i;
/** Khóa API của Anthropic: `sk-ant-` rồi loại khóa và phần ngẫu nhiên (chữ, số, `-`, `_`). */
export const ANTHROPIC_KEY_PATTERN = /sk-ant-[A-Za-z0-9_-]{8,}/g;
/** Bí mật ngắn hơn độ dài này không được đăng ký, để không che nhầm từ thông thường. */
export const MIN_REGISTERED_LENGTH = 8;

const registered = new Set<string>();

/** Đăng ký một giá trị bí mật để bộ che thay nó bằng `***` ở mọi dòng ghi sau đó. */
export function registerSecret(value: string): void {
  if (value.length >= MIN_REGISTERED_LENGTH) registered.add(value);
}

/** Bỏ đăng ký (khi bí mật bị xóa khỏi kho). */
export function forgetSecret(value: string): void {
  registered.delete(value);
}

/** Che bí mật trong một chuỗi (lớp 2 và 3). */
export function redactString(text: string): string {
  let out = text.replace(ANTHROPIC_KEY_PATTERN, REDACTED);
  for (const secret of registered) {
    if (out.includes(secret)) out = out.split(secret).join(REDACTED);
  }
  return out;
}

function redactAny(value: unknown, seen: WeakSet<object>): unknown {
  if (typeof value === 'string') return redactString(value);
  if (typeof value !== 'object' || value === null) return value;
  if (seen.has(value)) return '[Circular]';
  seen.add(value);
  if (Array.isArray(value)) return value.map((v) => redactAny(v, seen));
  const out: Record<string, unknown> = {};
  if (value instanceof Error) {
    out['type'] = value.name;
    out['message'] = redactString(value.message);
    if (value.stack !== undefined) out['stack'] = redactString(value.stack);
  }
  for (const [k, v] of Object.entries(value)) {
    out[k] = SECRET_KEY_NAME.test(k) ? REDACTED : redactAny(v, seen);
  }
  return out;
}

/** Bản sao đã che của một giá trị bất kỳ; giá trị gốc không đổi. */
export function redact<T>(value: T): T {
  return redactAny(value, new WeakSet()) as T;
}

/** 4 ký tự cuối của một bí mật, để ghi vào lưu vết và hiện trên màn hình (NFR-13). */
export function secretTail(value: string): string {
  return value.slice(-4);
}
