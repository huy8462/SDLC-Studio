/**
 * Bộ đệm kết quả phân tích từng tệp nguồn theo mã băm blob của git (mục 4.7 của DDD tổng quan),
 * đặt ở `<thư mục dữ liệu>/cache/<projectId>/`. Xóa lúc nào cũng được: không có thì dựng lại.
 */
import { mkdir, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';

import { PARSER_VERSION, type ParseCache, type ParsedDocument } from '../docstore/index.js';
import { writeFileAtomic } from '../git/index.js';

type Cached = Omit<ParsedDocument, 'path'>;

/** Thư mục bộ đệm của một dự án trong thư mục dữ liệu của bản cài đặt. */
export function cacheDirFor(dataDir: string, projectId: string): string {
  return join(dataDir, 'cache', projectId);
}

/**
 * Bộ đệm trên đĩa: mỗi blob một tệp `<mã băm>.v<phiên bản bộ đọc>.json`. Tệp hỏng hoặc không đọc
 * được coi như chưa có; lỗi khi ghi bị bỏ qua vì bộ đệm chỉ để chạy nhanh hơn.
 */
export function createDiskCache(dir: string): ParseCache & { clear(): Promise<void> } {
  const fileOf = (blobHash: string): string => join(dir, `${blobHash}.v${PARSER_VERSION}.json`);
  return {
    async get(blobHash) {
      if (!/^[0-9a-f]{40,64}$/.test(blobHash)) return undefined;
      try {
        const value = JSON.parse(await readFile(fileOf(blobHash), 'utf8')) as Cached;
        return Array.isArray(value.sections) && Array.isArray(value.declarations)
          ? value
          : undefined;
      } catch {
        return undefined;
      }
    },
    async set(blobHash, parsed) {
      if (!/^[0-9a-f]{40,64}$/.test(blobHash)) return;
      try {
        await mkdir(dir, { recursive: true });
        await writeFileAtomic(fileOf(blobHash), JSON.stringify(parsed));
      } catch {
        // Không ghi được bộ đệm thì lần sau phân tích lại.
      }
    },
    async clear() {
      await rm(dir, { recursive: true, force: true });
    },
  };
}
