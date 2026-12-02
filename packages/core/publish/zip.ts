/**
 * Tệp nén ZIP xác định (TSK-165; gói bằng chứng của giai đoạn 7, FR-S7-12): cùng các tệp thì cùng byte
 * (thời điểm sửa cố định, thứ tự theo đường dẫn), để mã băm của gói chỉ đổi khi nội dung đổi.
 */
import { zipSync } from 'fflate';

export interface ZipEntry {
  /** Đường dẫn trong tệp nén, phân cách bằng `/`, không bắt đầu bằng `/`, không có `..`. */
  readonly path: string;
  readonly data: Uint8Array;
}

const SAFE = /^(?!\/)(?!.*(^|\/)\.\.(\/|$))[^\\:*?"<>|]+$/;

/** Nén các tệp; đường dẫn không an toàn hoặc trùng thì ném `RangeError`. */
export function zipFiles(entries: readonly ZipEntry[]): Uint8Array {
  const files: Record<string, Uint8Array> = {};
  for (const e of [...entries].sort((a, b) => a.path.localeCompare(b.path))) {
    if (!SAFE.test(e.path)) throw new RangeError(`Đường dẫn không hợp lệ trong tệp nén: ${e.path}`);
    if (e.path in files) throw new RangeError(`Đường dẫn trùng trong tệp nén: ${e.path}`);
    files[e.path] = e.data;
  }
  return zipSync(files, { level: 6, mtime: new Date('2026-01-01T00:00:00Z') });
}
