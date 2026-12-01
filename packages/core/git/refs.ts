/**
 * Đọc mã commit của HEAD thẳng từ tệp trong thư mục `.git` (NFR-09; Pha 1 xử lý điểm 29 của yêu
 * cầu thay đổi số 12): trên Windows mỗi lệnh git là một tiến trình tốn hàng chục mili giây, còn
 * đọc hai tệp nhỏ thì gần như tức thời.
 *
 * Chỉ dùng đường nhanh khi bố cục thư mục là bố cục tệp quen thuộc (HEAD trỏ tới nhánh có tệp ref
 * rời hoặc dòng trong `packed-refs`, hoặc HEAD tách rời chứa mã commit). Mọi trường hợp khác
 * (kho `reftable`, tham chiếu tượng trưng lồng nhau, tệp lạ) trả `undefined` để nơi gọi hỏi git.
 */
import { readFileSync, statSync } from 'node:fs';
import { isAbsolute, join, resolve } from 'node:path';

import type { Repo } from './repo.js';

const HASH = /^[0-9a-f]{40}([0-9a-f]{24})?$/;

function readText(path: string): string | undefined {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return undefined;
  }
}

/** Thư mục chung của repo: chính `gitDir`, hoặc thư mục ghi trong `commondir` (cây làm việc phụ). */
export function commonGitDir(gitDir: string): string {
  const common = readText(join(gitDir, 'commondir'))?.trim();
  if (!common) return gitDir;
  return isAbsolute(common) ? common : resolve(gitDir, common);
}

interface Packed {
  readonly mtimeMs: number;
  readonly size: number;
  readonly refs: ReadonlyMap<string, string>;
}

const PACKED = new Map<string, Packed>();

/** Bảng `packed-refs`, nhớ theo thời điểm sửa và cỡ tệp. */
function packedRefs(common: string): ReadonlyMap<string, string> {
  const file = join(common, 'packed-refs');
  let st;
  try {
    st = statSync(file);
  } catch {
    return new Map();
  }
  const hit = PACKED.get(file);
  if (hit && hit.mtimeMs === st.mtimeMs && hit.size === st.size) return hit.refs;
  const refs = new Map<string, string>();
  for (const line of (readText(file) ?? '').split(/\r?\n/)) {
    if (line === '' || line.startsWith('#') || line.startsWith('^')) continue;
    const sp = line.indexOf(' ');
    if (sp > 0) refs.set(line.slice(sp + 1), line.slice(0, sp));
  }
  PACKED.set(file, { mtimeMs: st.mtimeMs, size: st.size, refs });
  return refs;
}

/**
 * Mã commit đầu nhánh đọc từ tệp, hoặc `undefined` khi không chắc (để hỏi git). Repo chưa có commit
 * nào cũng trả `undefined`.
 */
export function readHeadFromFiles(repo: Pick<Repo, 'gitDir'>): string | undefined {
  const head = readText(join(repo.gitDir, 'HEAD'))?.trim();
  if (head === undefined) return undefined;
  if (HASH.test(head)) return head;
  const m = /^ref: (refs\/heads\/\S+)$/.exec(head);
  if (!m?.[1]) return undefined;
  const name = m[1];
  const common = commonGitDir(repo.gitDir);
  // Kho tham chiếu kiểu reftable đặt HEAD trỏ tới "refs/heads/.invalid": không đọc tệp được.
  if (name === 'refs/heads/.invalid' || readText(join(common, 'reftable', 'tables.list'))) {
    return undefined;
  }
  const loose = readText(join(common, ...name.split('/')))?.trim();
  if (loose !== undefined) return HASH.test(loose) ? loose : undefined;
  const packed = packedRefs(common).get(name);
  return packed !== undefined && HASH.test(packed) ? packed : undefined;
}
