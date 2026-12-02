/**
 * Phụ thuộc dùng chung giữa cây chính và cây phụ của TSK (TSK-150): cây phụ mới không có
 * `node_modules`, nên tác tử code không chạy được lệnh build, test, lint của `tools.yaml` cho tới khi
 * cài lại. Thay vì cài lại, mỗi thư mục `node_modules` của cây chính (gốc và các gói con tới độ sâu 3)
 * được dựng lại trong cây phụ thành một thư mục thật chứa liên kết tới từng mục của cây chính
 * (junction trên Windows, không cần quyền quản trị). Liên kết của gói trong workspace (trỏ vào chính
 * repo) được trỏ sang gói tương ứng của cây phụ, để test trong cây phụ dùng mã nguồn của nhánh TSK.
 *
 * Chỉ dùng chung khi `package-lock.json` của hai cây giống nhau; khác thì để bước kiểm tra tự cài.
 * Thư mục dựng ra có tệp đánh dấu `.sdlc-shared`; `unshareDeps` gỡ các liên kết trước khi xóa cây phụ
 * để việc xóa không đi theo liên kết vào cây chính.
 */
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { isAbsolute, join, relative } from 'node:path';

const DEPS = 'node_modules';
export const SHARED_MARK = '.sdlc-shared';
const MAX_DEPTH = 3;
const SKIP = new Set([DEPS, 'dist', 'build', 'coverage']);

/** Đường dẫn tương đối của các thư mục `node_modules` dưới `root` (gốc và tới độ sâu 3). */
export function depDirs(root: string): string[] {
  const out: string[] = [];
  const walk = (rel: string, depth: number): void => {
    let names: string[];
    try {
      names = readdirSync(join(root, rel));
    } catch {
      return;
    }
    if (names.includes(DEPS) && lstatSync(join(root, rel, DEPS)).isDirectory())
      out.push(rel === '' ? DEPS : join(rel, DEPS));
    if (depth >= MAX_DEPTH) return;
    for (const n of names) {
      if (n.startsWith('.') || SKIP.has(n)) continue;
      const p = join(root, rel, n);
      if (lstatSync(p).isDirectory()) walk(rel === '' ? n : join(rel, n), depth + 1);
    }
  };
  walk('', 0);
  return out;
}

const inside = (parent: string, child: string): boolean => {
  const r = relative(parent, child);
  return r !== '' && !r.startsWith('..') && !isAbsolute(r);
};

/** Một mục của `node_modules` cây chính sang cây phụ. */
function linkEntry(main: string, wt: string, from: string, to: string): void {
  const st = lstatSync(from);
  if (st.isSymbolicLink()) {
    let real: string;
    try {
      real = realpathSync(from);
    } catch {
      return; // liên kết hỏng ở cây chính: bỏ qua
    }
    // Gói của workspace (trỏ vào repo, ngoài mọi node_modules): trỏ sang bản trong cây phụ.
    const rel = relative(main, real);
    const own = inside(main, real) && !rel.split(/[\\/]/).includes(DEPS);
    const target = own ? join(wt, rel) : real;
    symlinkSync(target, to, 'junction');
  } else if (st.isDirectory()) {
    if (/^@/.test(from.split(/[\\/]/).pop() ?? '')) {
      mkdirSync(to);
      for (const n of readdirSync(from)) linkEntry(main, wt, join(from, n), join(to, n));
    } else {
      symlinkSync(from, to, 'junction');
    }
  } else if (st.isFile()) {
    copyFileSync(from, to);
  }
}

/**
 * Dựng `node_modules` của cây phụ `wt` từ cây chính `main`. Thư mục đã có ở cây phụ thì giữ nguyên;
 * cây phụ không có thư mục cha tương ứng thì bỏ qua. Trả các thư mục đã dựng.
 */
export function shareDeps(main: string, wt: string): string[] {
  // Tệp khóa phụ thuộc khác cây chính (nhánh đổi phụ thuộc): không dùng chung, để bước kiểm tra cài.
  if (!sameLock(main, wt)) return [];
  const made: string[] = [];
  for (const rel of depDirs(main)) {
    const to = join(wt, rel);
    const parent = join(to, '..');
    if (!existsSync(parent) || existsSync(to)) continue;
    mkdirSync(to);
    writeFileSync(join(to, SHARED_MARK), '');
    const from = join(main, rel);
    for (const n of readdirSync(from)) {
      if (n === SHARED_MARK) continue;
      linkEntry(main, wt, join(from, n), join(to, n));
    }
    made.push(rel);
  }
  return made;
}

const LOCK = 'package-lock.json';

function sameLock(main: string, wt: string): boolean {
  const a = join(main, LOCK);
  const b = join(wt, LOCK);
  if (!existsSync(a) && !existsSync(b)) return true;
  if (!existsSync(a) || !existsSync(b)) return false;
  return readFileSync(a).equals(readFileSync(b));
}

function unlinkAll(dir: string): void {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    const st = lstatSync(p);
    if (st.isSymbolicLink()) unlinkSync(p);
    else if (st.isDirectory() && n.startsWith('@')) unlinkAll(p);
  }
}

/** Gỡ `node_modules` do `shareDeps` dựng trong cây phụ (chỉ thư mục có tệp đánh dấu). */
export function unshareDeps(wt: string): void {
  if (!existsSync(wt)) return;
  for (const rel of depDirs(wt)) {
    const dir = join(wt, rel);
    if (!existsSync(join(dir, SHARED_MARK))) continue;
    unlinkAll(dir);
    rmSync(dir, { recursive: true, force: true });
  }
}
