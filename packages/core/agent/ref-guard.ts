/**
 * Bộ canh ref của một lần chạy tác tử (TSK-113; cờ bảo mật 2 của review cổng 3, Pha 2).
 *
 * Cây làm việc phụ của lần chạy dùng chung `.git` với repo, nên tác tử có shell có thể đổi nhánh
 * chính hoặc ref khác (`git update-ref`, `git commit` trên nhánh khác). Trước phiên, lõi chụp mọi
 * ref; sau phiên so lại. Ref không thuộc lần chạy mà bị đổi, thêm hoặc xóa là vi phạm, trừ khi mọi
 * commit mới trên ref đó do chính tiến trình lõi tạo (`isOwnCommit`). Lần chạy có vi phạm kết thúc
 * lỗi ERR-PRJ-05. Ref vi phạm được khôi phục khi an toàn:
 *
 * - ref bị xóa thì tạo lại; ref mới thì xóa;
 * - ref đổi mà không commit mới nào là của lõi và không commit nào đứng tên người commit của lõi
 *   thì đưa về giá trị cũ; còn lại chỉ báo (có thể là commit của tiến trình lõi khác, như dòng
 *   lệnh `sdlc`, chạy cùng lúc; không viết lại lịch sử có thể chứa việc của người dùng).
 */
import { COMMITTER_EMAIL, gitRaw, gitText, isOwnCommit } from '../git/index.js';

export type RefSnapshot = ReadonlyMap<string, string>;

export interface RefViolation {
  readonly ref: string;
  readonly before?: string;
  readonly after?: string;
  /** Ref đã được đưa về như trước phiên. */
  readonly restored: boolean;
}

/** Tiền tố ref của lần chạy khác (cây phụ của tác tử, nhánh TSK): lõi tự tạo và gỡ trong lúc chạy. */
export const SHARED_REF_PREFIXES: readonly string[] = ['refs/heads/sdlc/run/', 'refs/heads/tsk/'];

/** Mọi ref (trừ `HEAD` của từng cây) kèm mã commit. */
export async function snapshotRefs(root: string): Promise<RefSnapshot> {
  const out = await gitText(root, ['for-each-ref', '--format=%(refname) %(objectname)']);
  const map = new Map<string, string>();
  if (!out.ok) return map;
  for (const line of out.value.split('\n')) {
    const sp = line.lastIndexOf(' ');
    if (sp > 0) map.set(line.slice(0, sp), line.slice(sp + 1));
  }
  return map;
}

async function commitsBetween(root: string, before: string, after: string): Promise<string[]> {
  const out = await gitText(root, ['rev-list', `${before}..${after}`]);
  return out.ok ? out.value.split('\n').filter((x) => x !== '') : [];
}

async function committerIsCore(root: string, sha: string): Promise<boolean> {
  const out = await gitText(root, ['log', '-1', '--format=%ce', sha]);
  return out.ok && out.value === COMMITTER_EMAIL;
}

async function setRef(root: string, ref: string, value: string | undefined): Promise<boolean> {
  const args = value === undefined ? ['update-ref', '-d', ref] : ['update-ref', ref, value];
  const r = await gitRaw(root, args);
  return r.ok && r.value.code === 0;
}

/**
 * So ref sau phiên với ảnh chụp trước phiên. `owned(ref)` là ref thuộc lần chạy (nhánh của cây
 * phụ, nhánh TSK của tác tử code): được đổi tùy ý.
 */
export async function checkRefs(
  root: string,
  before: RefSnapshot,
  owned: (ref: string) => boolean,
): Promise<RefViolation[]> {
  const after = await snapshotRefs(root);
  const names = new Set([...before.keys(), ...after.keys()]);
  const out: RefViolation[] = [];
  for (const ref of [...names].sort()) {
    if (owned(ref) || SHARED_REF_PREFIXES.some((p) => ref.startsWith(p))) continue;
    const b = before.get(ref);
    const a = after.get(ref);
    if (a === b) continue;
    if (b !== undefined && a !== undefined) {
      const fresh = await commitsBetween(root, b, a);
      const core = fresh.map((c) => isOwnCommit(c));
      // Ref chỉ tiến thêm bằng commit của lõi: hợp lệ (đơn vị của chính lần chạy, lần chạy khác).
      if (fresh.length > 0 && core.every(Boolean)) continue;
      const looksCore = await Promise.all(fresh.map((c) => committerIsCore(root, c)));
      const safe = !core.some(Boolean) && !looksCore.some(Boolean);
      const restored = safe ? await setRef(root, ref, b) : false;
      out.push({ ref, before: b, after: a, restored });
      continue;
    }
    // Ref bị xóa hoặc ref mới.
    const restored = await setRef(root, ref, b);
    out.push({
      ref,
      ...(b !== undefined ? { before: b } : {}),
      ...(a !== undefined ? { after: a } : {}),
      restored,
    });
  }
  return out;
}
