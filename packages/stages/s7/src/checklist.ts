/**
 * Checklist go-live của một REL (FR-S7-10; mục 3.2, 5.5 của DDD-07; BR-S7-25; TSK-165).
 *
 * Tám mục cố định (`CHECKLIST_KEYS`, thứ tự của bảng thực thể ở mục 3.2) cộng mục dự án thêm. Mục
 * `ops_docs` là giá trị tính: Hoàn thành khi cổng 8 Đã ký; không lưu, `saveChecklistItem` từ chối sửa
 * (SYS-02 kèm lý do). Mục chưa ghi có `done = false`, người chịu trách nhiệm trống.
 *
 * - `getChecklist(rel)`: quyền đọc; REL không có: SYS-03.
 * - `saveChecklistItem(rel, item)`: người ký giữ vai trò Vận hành của cổng 7; khóa mới (đúng mẫu
 *   `^[a-z][a-z0-9_]{0,39}$`) là mục dự án thêm. Một commit.
 */
import { commit, headCommit } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  type Actor,
  type OpenedProject,
  type ProjectContext,
} from '@sdlc-studio/core/project';

import { gateStatusReader, type GateStatusOf } from './gates.js';
import { CHECKLIST_KEYS, type ChecklistItem } from './model.js';
import { authorizeOps } from './roles.js';
import { formatS7, readS7Data, s7Path, s7Writes, type S7Data } from './store.js';

type Ctx = Pick<ProjectContext, 'clock' | 'commitOptions'>;

export const OPS_DOCS = 'ops_docs';
const KEY_RE = /^[a-z][a-z0-9_]{0,39}$/;
const author = (actor: Actor) => ({ name: actor.displayName, email: actor.email });

export interface ChecklistDeps {
  readonly gateStatus?: GateStatusOf;
}

/** Checklist đầy đủ của REL từ mục đã lưu và trạng thái cổng 8 (BR-S7-25). Hàm thuần. */
export function checklistOf(
  stored: readonly ChecklistItem[],
  gate8Signed: boolean,
): ChecklistItem[] {
  const byKey = new Map(stored.map((x) => [x.key, x]));
  const fixed = CHECKLIST_KEYS.map((key) => {
    const s = byKey.get(key);
    const item: ChecklistItem = s ?? { key, owner: '', done: false };
    return key === OPS_DOCS ? { ...item, done: gate8Signed } : item;
  });
  const extra = stored.filter((x) => !(CHECKLIST_KEYS as readonly string[]).includes(x.key));
  return [...fixed, ...extra];
}

const storedOf = (data: S7Data, rel: string) =>
  data.checklists.find((c) => c.rel === rel)?.items ?? [];

/** `getChecklist` (FR-S7-10). */
export async function getChecklist(
  opened: OpenedProject,
  actor: Actor,
  rel: string,
  deps: ChecklistDeps = {},
): Promise<Result<ChecklistItem[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS7Data(opened.repo, head.value);
  if (!read.ok) return read;
  if (!read.value.data.releases.some((r) => r.code === rel)) return err('SYS-03', { rel });
  const g8 = await (deps.gateStatus ?? gateStatusReader(opened))(8);
  if (!g8.ok) return g8;
  return ok(checklistOf(storedOf(read.value.data, rel), g8.value === 'signed'));
}

export interface ChecklistItemInput {
  readonly done?: unknown;
  readonly owner?: unknown;
  readonly note?: unknown;
}

/** `saveChecklistItem` (FR-S7-10; BR-S7-25). */
export async function saveChecklistItem(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  rel: string,
  key: string,
  input: ChecklistItemInput,
): Promise<Result<ChecklistItem>> {
  const allowed = authorizeOps(actor, opened.project.value);
  if (!allowed.ok) return allowed;
  if (key === OPS_DOCS)
    return err('SYS-02', { field: 'item', value: key, reason: 'tính từ trạng thái cổng 8' });
  if (!KEY_RE.test(key)) return err('SYS-02', { field: 'item', value: key });
  if (typeof input.done !== 'boolean') return err('SYS-02', { field: 'done' });
  if (input.owner !== undefined && (typeof input.owner !== 'string' || input.owner.length > 100))
    return err('SYS-02', { field: 'owner' });
  if (input.note !== undefined && (typeof input.note !== 'string' || input.note.length > 2000))
    return err('SYS-02', { field: 'note' });
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS7Data(opened.repo, head.value);
  if (!read.ok) return read;
  if (!read.value.data.releases.some((r) => r.code === rel)) return err('SYS-03', { rel });
  const stored = storedOf(read.value.data, rel);
  const old = stored.find((x) => x.key === key);
  const owner = typeof input.owner === 'string' ? input.owner.trim() : (old?.owner ?? '');
  const note = typeof input.note === 'string' ? input.note.trim() : old?.note;
  const item: ChecklistItem = {
    key,
    owner,
    done: input.done,
    ...(note === undefined || note === '' ? {} : { note }),
  };
  const next =
    old === undefined ? [...stored, item] : stored.map((x) => (x.key === key ? item : x));
  // Thứ tự lưu: mục cố định theo `CHECKLIST_KEYS`, rồi mục dự án theo lần thêm.
  const rank = (k: string) => {
    const i = (CHECKLIST_KEYS as readonly string[]).indexOf(k);
    return i < 0 ? CHECKLIST_KEYS.length : i;
  };
  const sorted = next
    .map((x, i) => ({ x, i }))
    .sort((a, b) => rank(a.x.key) - rank(b.x.key) || a.i - b.i)
    .map((e) => e.x);
  const files = s7Writes(read.value, [
    { path: s7Path.checklist(rel), content: formatS7.checklist(sorted) },
  ]);
  if (!files.ok) return files;
  const done = await commit(
    opened.repo,
    {
      files: files.value,
      message: `Checklist go-live ${rel}: ${key} ${item.done ? 'hoàn thành' : 'chưa hoàn thành'}`,
      trailers: { 'Sdlc-Action': 's7.checklist.save' },
      author: author(actor),
    },
    ctx.commitOptions,
  );
  return done.ok ? ok(item) : done;
}
