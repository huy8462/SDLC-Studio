/**
 * Kiểu kết quả và lỗi của lõi (DDD tổng quan mục 4.2).
 *
 * Hàm nghiệp vụ trả `Result<T, AppError>`, không ném ngoại lệ cho lỗi nghiệp vụ. Thông báo cho
 * người dùng không nằm ở đây: lớp vỏ tra `code` trong bảng thông báo (`core/i18n`) và điền `params`.
 */

/** Giá trị điền vào thông báo: số cổng, mã CR, tên tệp. */
export type ErrorParams = Readonly<Record<string, string | number | boolean>>;

export interface AppError {
  /** Mã lỗi của SRS ("ERR-GAT-04") hoặc mã kỹ thuật ("SYS-03"). */
  readonly code: string;
  readonly params: ErrorParams;
  /** Nguyên nhân gốc; chỉ ghi vào nhật ký vận hành, không trả cho trình duyệt. */
  readonly cause?: unknown;
}

export interface Ok<T> {
  readonly ok: true;
  readonly value: T;
}

export interface Err<E = AppError> {
  readonly ok: false;
  readonly error: E;
}

export type Result<T, E = AppError> = Ok<T> | Err<E>;

/** Mẫu của mã lỗi hợp lệ: ERR-<NHÓM>-<số> hoặc SYS-<số>. */
export const ERROR_CODE_PATTERN = /^(ERR-[A-Z0-9]+-\d{2}|SYS-\d{2})$/;

export function ok<T>(value: T): Ok<T>;
export function ok(): Ok<void>;
export function ok<T>(value?: T): Ok<T | undefined> {
  return { ok: true, value };
}

/** Tạo một AppError. Không giữ khóa `cause` khi không có nguyên nhân. */
export function appError(code: string, params: ErrorParams = {}, cause?: unknown): AppError {
  return cause === undefined ? { code, params } : { code, params, cause };
}

/** Trả về kết quả lỗi với một AppError. */
export function err(code: string, params: ErrorParams = {}, cause?: unknown): Err<AppError> {
  return { ok: false, error: appError(code, params, cause) };
}

export function isAppError(value: unknown): value is AppError {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as { code?: unknown; params?: unknown };
  return typeof v.code === 'string' && typeof v.params === 'object' && v.params !== null;
}

/** Biến đổi giá trị của kết quả thành công; giữ nguyên lỗi. */
export function mapResult<T, U, E>(result: Result<T, E>, fn: (value: T) => U): Result<U, E> {
  return result.ok ? ok(fn(result.value)) : result;
}

/** Nối một bước có thể lỗi sau kết quả thành công. */
export function andThen<T, U, E>(
  result: Result<T, E>,
  fn: (value: T) => Result<U, E>,
): Result<U, E> {
  return result.ok ? fn(result.value) : result;
}
