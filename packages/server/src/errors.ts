/**
 * Ánh xạ lỗi của lõi sang phản hồi HTTP (mục 4.2 và 7 của DDD tổng quan; CMP-15 mục 5.15 của
 * DDD-00).
 *
 * Thân lỗi theo lược đồ `Error` của openapi.yaml: `code`, `message` theo ngôn ngữ giao diện của bản
 * cài đặt, `details` là tham số của lỗi. `cause` không bao giờ được trả cho trình duyệt; với SYS-01
 * cũng không trả `details`, vì lỗi không lường trước có thể mang đường dẫn hay dữ liệu nội bộ.
 */
import { formatMessage, type Language } from '@sdlc-studio/core/i18n';
import type { AppError } from '@sdlc-studio/core/kernel';

/** Mã kỹ thuật và mã ERR có mã HTTP riêng; mọi mã ERR khác là 422. */
const STATUS: Readonly<Record<string, number>> = {
  'SYS-01': 500,
  'SYS-02': 400,
  'SYS-03': 404,
  'SYS-04': 401,
  'SYS-05': 403,
  'SYS-06': 503,
  'SYS-07': 503,
  'SYS-08': 409,
  'ERR-PRJ-05': 403,
  'ERR-DOC-02': 409,
  'ERR-GAT-07': 409,
  'ERR-AIC-06': 409,
};

export function httpStatusOf(code: string): number {
  return STATUS[code] ?? (code.startsWith('ERR-') ? 422 : 500);
}

export interface ErrorBody {
  readonly code: string;
  readonly message: string;
  readonly details?: Readonly<Record<string, unknown>>;
}

/** Thân lỗi cho một AppError. */
export function errorBody(error: AppError, lang: Language): ErrorBody {
  if (error.code === 'SYS-01' || httpStatusOf(error.code) === 500) {
    return { code: 'SYS-01', message: formatMessage('SYS-01', {}, lang) };
  }
  const details = { ...error.params };
  return {
    code: error.code,
    message: formatMessage(error.code, error.params, lang),
    ...(Object.keys(details).length === 0 ? {} : { details }),
  };
}

/** Lỗi nghiệp vụ được ném qua Fastify để bộ xử lý lỗi chung trả về. */
export class AppErrorResponse extends Error {
  readonly appError: AppError;

  constructor(error: AppError) {
    super(error.code);
    this.name = 'AppErrorResponse';
    this.appError = error;
  }
}
