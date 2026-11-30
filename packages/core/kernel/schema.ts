/**
 * Kiểm dữ liệu theo JSON Schema 2020-12 bằng Ajv (ADR-014), dùng chung cho tệp YAML trong `.sdlc`
 * và (sau này) dữ liệu của máy chủ.
 *
 * Dữ liệu sai lược đồ trả mã lỗi do nơi gọi chọn: tệp nguồn sai cấu trúc là ERR-TRC-01 (mặc định),
 * yêu cầu HTTP sai lược đồ là SYS-02 (DDD tổng quan mục 4.2).
 */
import { Ajv2020, type ErrorObject, type ValidateFunction } from 'ajv/dist/2020.js';
import addFormatsModule from 'ajv-formats';

import { err, ok, type Result } from './result.js';

// ajv-formats là CommonJS; tùy cách nạp, hàm nằm ở default hoặc ở chính module.
const addFormats = ((addFormatsModule as unknown as { default?: unknown }).default ??
  addFormatsModule) as unknown as (ajv: Ajv2020) => Ajv2020;

const ajv = addFormats(new Ajv2020({ allErrors: true, strict: true }));

export interface SchemaCheckOptions {
  /** Mã lỗi khi sai lược đồ. Mặc định ERR-TRC-01. */
  readonly code?: string;
  /** Tên tệp, ghi vào tham số lỗi. */
  readonly file?: string;
}

export type Validator<T> = (data: unknown, options?: SchemaCheckOptions) => Result<T>;

function describe(e: ErrorObject): string {
  return `${e.instancePath || '/'} ${e.message ?? e.keyword}`;
}

/** Biên dịch một lược đồ thành hàm kiểm. Lược đồ sai thì ném lỗi ngay (lỗi lập trình). */
export function compileSchema<T>(schema: object): Validator<T> {
  const validate: ValidateFunction = ajv.compile(schema);
  return (data, options = {}) => {
    if (validate(data)) return ok(data as T);
    const errors = validate.errors ?? [];
    const first = errors[0];
    return err(
      options.code ?? 'ERR-TRC-01',
      {
        file: options.file ?? '',
        path: first?.instancePath || '/',
        reason: errors.map(describe).join('; '),
      },
      errors,
    );
  };
}
