/**
 * Tìm tệp dữ liệu đi kèm bản cài đặt (đặc tả API, bộ đề, gói miền) theo vị trí của mô-đun gọi.
 *
 * Trong repo, mô-đun đã build nằm ở `packages/<gói>/dist/...`; trong gói npm đã đóng (TSK-033), nó
 * nằm ở `node_modules/@sdlc-studio/<gói>/dist/...` của gói chính. Hai bố cục khác số cấp thư mục,
 * nên hàm đi dần từ thư mục của mô-đun lên gốc và dừng ở thư mục đầu tiên có `relPath`.
 */
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Đường dẫn tuyệt đối của `relPath` ở thư mục gần nhất phía trên `from`; không có thì `undefined`. */
export function findUp(from: string | URL, relPath: string): string | undefined {
  const start = typeof from === 'string' && !from.startsWith('file:') ? from : fileURLToPath(from);
  let dir = dirname(start);
  for (;;) {
    const candidate = join(dir, relPath);
    if (existsSync(candidate)) return candidate;
    const parent = dirname(dir);
    if (parent === dir) return undefined;
    dir = parent;
  }
}
