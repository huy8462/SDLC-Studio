/**
 * Nhật ký vận hành `<thư mục dữ liệu>/logs/app.log` (mục 9 của DDD tổng quan, ADR-021).
 *
 * Dùng pino; mọi đối tượng và chuỗi thông điệp đi qua bộ che bí mật trước khi ghi (NFR-13). Tệp
 * xoay vòng 10 tệp x 10 MB: `app.log` là tệp đang ghi, `app.log.1` đến `app.log.9` là tệp cũ.
 * Mỗi lần ghi mở, ghi thêm, đóng tệp, để không giữ tệp mở (Windows từ chối đổi tên tệp đang mở,
 * yêu cầu thay đổi số 6).
 */
import { appendFileSync, mkdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { dirname } from 'node:path';

import { pino, type Logger, type LoggerOptions } from 'pino';

import { redact, redactString } from './redact.js';

export const APP_LOG_MAX_BYTES = 10 * 1024 * 1024;
export const APP_LOG_FILES = 10;

export interface RotationOptions {
  /** Kích thước tối đa của một tệp, tính bằng byte. */
  readonly maxBytes?: number;
  /** Tổng số tệp giữ lại, kể cả tệp đang ghi. */
  readonly files?: number;
}

/** Luồng ghi tệp có xoay vòng theo kích thước; pino ghi vào qua hàm `write`. */
export class RotatingFileStream {
  readonly file: string;
  readonly #maxBytes: number;
  readonly #files: number;
  #size: number;

  constructor(file: string, options: RotationOptions = {}) {
    this.file = file;
    this.#maxBytes = options.maxBytes ?? APP_LOG_MAX_BYTES;
    this.#files = Math.max(1, options.files ?? APP_LOG_FILES);
    mkdirSync(dirname(file), { recursive: true });
    try {
      this.#size = statSync(file).size;
    } catch {
      this.#size = 0;
    }
  }

  /** Tên của tệp cũ thứ `n` (1 là mới nhất). */
  rotated(n: number): string {
    return `${this.file}.${n}`;
  }

  #rotate(): void {
    rmSync(this.rotated(this.#files - 1), { force: true });
    for (let n = this.#files - 2; n >= 1; n -= 1) {
      try {
        renameSync(this.rotated(n), this.rotated(n + 1));
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
      }
    }
    if (this.#files > 1) renameSync(this.file, this.rotated(1));
    else rmSync(this.file, { force: true });
    this.#size = 0;
  }

  write(chunk: string): boolean {
    const bytes = Buffer.byteLength(chunk);
    if (this.#size > 0 && this.#size + bytes > this.#maxBytes) {
      try {
        this.#rotate();
      } catch {
        // Không xoay được (tệp đang bị chương trình khác mở): ghi tiếp vào tệp hiện tại.
      }
    }
    appendFileSync(this.file, chunk);
    this.#size += bytes;
    return true;
  }
}

export interface AppLoggerOptions extends RotationOptions {
  readonly level?: LoggerOptions['level'];
}

/** Tạo bộ ghi nhật ký vận hành vào `file` (thường là `InstallPaths.appLog`). */
export function createAppLogger(file: string, options: AppLoggerOptions = {}): Logger {
  const stream = new RotatingFileStream(file, options);
  return pino(
    {
      level: options.level ?? 'info',
      base: { pid: process.pid },
      timestamp: pino.stdTimeFunctions.isoTime,
      formatters: {
        level: (label) => ({ level: label }),
        log: (object) => redact(object),
      },
      hooks: {
        logMethod(args, method) {
          const clean = args.map((a) => (typeof a === 'string' ? redactString(a) : a));
          return method.apply(this, clean as Parameters<typeof method>);
        },
      },
    },
    stream,
  );
}
