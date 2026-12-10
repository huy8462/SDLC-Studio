/**
 * `commitUnit` (mục 5.6 của DDD-00; TSK-054 bước 2): kiểm một đơn vị mà tác tử vừa ghi trong cây
 * làm việc phụ rồi chép sang nhánh chính bằng một commit `agent.unit`, hoặc loại đơn vị và bỏ thay
 * đổi của nó.
 *
 * Kiểm phạm vi ghi: tệp nằm trong thư mục được ghi của định nghĩa tác tử, không thuộc `.sdlc/`,
 * `.git/`, không phải liên kết tượng trưng, tối đa 2 MB (bị loại: ERR-PRJ-05). Kiểm cấu trúc: tệp
 * `.md` qua `parseDocument`, tệp `_data/*.yaml` đọc được (bị loại: mã lỗi của bộ đọc).
 */
import { lstatSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import { parseDocument } from '../docstore/parse.js';
import {
  commit,
  discardChanges,
  git,
  worktreeChanges,
  COMMITTER_EMAIL,
  COMMITTER_NAME,
  type CommitAuthor,
  type CommitOptions,
  type Repo,
  type WorktreeChange,
} from '../git/index.js';
import { ok, parseYamlValue, type AppError, type Result } from '../kernel/index.js';
import type { AgentDefinition, UnitWarning } from './definition.js';
import type { RunUnit } from './model.js';

export const UNIT_MAX_BYTES = 2 * 1024 * 1024;
/** Mã ghi vào `rejectReason` khi tác tử ghi ngoài phạm vi được phép. */
export const OUT_OF_SCOPE = 'ERR-PRJ-05';

export interface UnitContext {
  readonly repo: Repo;
  /** Thư mục cây làm việc phụ. */
  readonly dir: string;
  readonly def: Pick<
    AgentDefinition,
    'agentType' | 'writeDirs' | 'writeFiles' | 'keepOut' | 'beforeEmptyUnit'
  >;
  readonly runId: string;
  readonly author: CommitAuthor;
  readonly commitOptions?: CommitOptions;
  /** Việc của định nghĩa tác tử trước khi kiểm đơn vị (`AgentDefinition.beforeUnit`). */
  // eslint-disable-next-line @typescript-eslint/no-invalid-void-type -- Result<void> của hàm cũ vẫn hợp lệ
  readonly prepare?: (name: string) => Promise<Result<void | UnitWarning>>;
}

export interface UnitVerdict {
  readonly unit: RunUnit;
  /** Tệp vi phạm khi bị loại. */
  readonly offending: readonly string[];
}

const inDir = (path: string, dir: string) =>
  dir === '.' || dir === '' || path === dir || path.startsWith(`${dir.replace(/\/$/, '')}/`);

/** Tệp nằm ngoài phạm vi ghi của định nghĩa tác tử. */
export function outOfScope(
  def: UnitContext['def'],
  dir: string,
  changes: readonly WorktreeChange[],
): string[] {
  return changes
    .filter((c) => {
      const p = c.path;
      if (p === '.git' || p.startsWith('.git/') || p.startsWith('.sdlc/')) return true;
      const allowed = def.writeDirs.some((d) => inDir(p, d)) || (def.writeFiles ?? []).includes(p);
      if (!allowed) return true;
      if (c.kind === 'deleted') return false;
      const st = lstatSync(join(dir, p));
      return st.isSymbolicLink() || st.size > UNIT_MAX_BYTES;
    })
    .map((c) => c.path);
}

/** Lỗi cấu trúc đầu tiên của các tệp được ghi; không có thì `undefined`. */
const verdictOf = (e: AppError, file: string) => {
  const detail = errorDetail(e, file);
  return detail === undefined ? { code: e.code } : { code: e.code, detail };
};

/** Chi tiết đọc được của một lỗi: các tham số, dạng `khóa: giá trị` ngăn bằng dấu chấm phẩy. */
export function errorDetail(e: AppError, file?: string): string | undefined {
  const parts: string[] = file === undefined ? [] : [`file: ${file}`];
  for (const [k, v] of Object.entries(e.params ?? {}))
    if (v !== undefined && !(k === 'file' && v === file)) parts.push(`${k}: ${String(v)}`);
  const text = parts.join('; ');
  return text === '' ? undefined : text.slice(0, 2000);
}

function structureError(
  dir: string,
  changes: readonly WorktreeChange[],
): { code: string; detail?: string } | undefined {
  for (const c of changes) {
    if (c.kind === 'deleted') continue;
    const bytes = readFileSync(join(dir, c.path));
    if (c.path.endsWith('.md')) {
      const parsed = parseDocument(c.path, bytes);
      if (!parsed.ok) return verdictOf(parsed.error, c.path);
    } else if (/(^|\/)_data\/[^/]+\.ya?ml$/.test(c.path)) {
      const parsed = parseYamlValue(bytes.toString('utf8'), c.path);
      if (!parsed.ok) return verdictOf(parsed.error, c.path);
    }
  }
  return undefined;
}

/**
 * Kiểm và commit đơn vị `name`. Không có tệp nào đổi (ngoài tệp `keepOut`) thì `undefined`.
 */
export async function commitUnit(
  ctx: UnitContext,
  name: string,
): Promise<Result<UnitVerdict | undefined>> {
  const before = await worktreeChanges(ctx.dir);
  if (!before.ok) return before;
  const keepOut = new Set(ctx.def.keepOut ?? []);
  const empty = before.value.every((c) => keepOut.has(c.path));
  if (empty && !ctx.def.beforeEmptyUnit) return ok(undefined);
  const prepared = ctx.prepare ? await ctx.prepare(name) : ok(undefined);
  const listed = await worktreeChanges(ctx.dir);
  if (!listed.ok) return listed;
  const changes = listed.value.filter((c) => !keepOut.has(c.path));
  if (empty && changes.length === 0) return ok(undefined);
  const files = changes.map((c) => c.path);
  const reject = async (
    reason: string,
    offending: string[],
    detail?: string,
  ): Promise<Result<UnitVerdict>> => {
    const discarded = await discardChanges(ctx.dir, ctx.def.keepOut ?? []);
    if (!discarded.ok) return discarded;
    const unit: RunUnit = {
      name,
      status: 'rejected',
      files,
      rejectReason: reason,
      ...(detail === undefined ? {} : { rejectDetail: detail }),
    };
    return ok({ unit, offending });
  };
  if (!prepared.ok) return reject(prepared.error.code, files, errorDetail(prepared.error));
  // DEF-P4-008: định nghĩa tác tử đã hoàn nguyên phần ngoài phạm vi; không còn gì hợp lệ thì loại.
  const warning = typeof prepared.value === 'object' ? prepared.value : undefined;
  if (warning !== undefined && changes.length === 0) {
    const all = before.value.filter((c) => !keepOut.has(c.path)).map((c) => c.path);
    const discarded = await discardChanges(ctx.dir, ctx.def.keepOut ?? []);
    if (!discarded.ok) return discarded;
    const unit: RunUnit = {
      name,
      status: 'rejected',
      files: all,
      rejectReason: warning.code,
      ...(warning.detail === undefined ? {} : { rejectDetail: warning.detail }),
    };
    return ok({ unit, offending: all });
  }
  const outside = outOfScope(ctx.def, ctx.dir, changes);
  if (outside.length > 0) return reject(OUT_OF_SCOPE, outside, `files: ${outside.join(', ')}`);
  const broken = structureError(ctx.dir, changes);
  if (broken !== undefined) return reject(broken.code, files, broken.detail);

  const written = changes.filter((c) => c.kind !== 'deleted');
  const done = await commit(
    ctx.repo,
    {
      files: written.map((c) => ({ path: c.path, content: readFileSync(join(ctx.dir, c.path)) })),
      deletes: changes.filter((c) => c.kind === 'deleted').map((c) => c.path),
      message: `${name} (tác tử ${ctx.def.agentType}, lần chạy ${ctx.runId})`,
      trailers: { 'Sdlc-Action': 'agent.unit', 'Sdlc-Run': ctx.runId },
      author: ctx.author,
    },
    ctx.commitOptions,
  );
  if (!done.ok) return done;
  // Ghi mốc trong cây phụ để đơn vị sau chỉ thấy thay đổi của riêng nó.
  const added = await git(ctx.dir, ['add', '-A', '--', ...files]);
  if (!added.ok) return added;
  const mark = await git(ctx.dir, [
    '-c',
    `user.name=${COMMITTER_NAME}`,
    '-c',
    `user.email=${COMMITTER_EMAIL}`,
    'commit',
    '-q',
    '--no-verify',
    '-m',
    `unit: ${name}`,
  ]);
  if (!mark.ok) return mark;
  const partial =
    warning === undefined
      ? {}
      : {
          warning: warning.code,
          ...(warning.detail === undefined ? {} : { warningDetail: warning.detail }),
        };
  return ok({
    unit: { name, status: 'committed', commit: done.value.commit, files, ...partial },
    offending: [],
  });
}

/**
 * Hoàn nguyên `paths` trong cây phụ `dir` về commit đầu của cây (trước đơn vị đang kiểm): tệp có ở
 * đó thì lấy lại nội dung cũ, tệp mới thì xóa (DEF-P4-008: loại phần ngoài phạm vi, giữ phần còn lại).
 */
export async function revertPaths(dir: string, paths: readonly string[]): Promise<Result<void>> {
  for (const p of paths) {
    const known = await git(dir, ['cat-file', '-e', `HEAD:${p}`]);
    if (known.ok) {
      const back = await git(dir, ['checkout', 'HEAD', '--', p]);
      if (!back.ok) return back;
    } else {
      rmSync(join(dir, p), { force: true });
      const unstaged = await git(dir, ['rm', '-q', '--cached', '--ignore-unmatch', '--', p]);
      if (!unstaged.ok) return unstaged;
    }
  }
  return ok(undefined);
}
