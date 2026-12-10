/**
 * Mục OPS, UG cần cập nhật theo REL (mục 4, 5.6 của DDD-08; FR-S8-11; BR-S8-22; TSK-173).
 *
 * Khi `createRelease` của CMP-27 ghi REL mới, `releaseUpdatesHook` lập `updates/<REL>.yaml` trong cùng
 * commit:
 * 1. Danh sách đã đổi: FR của REL; SCR liên kết lên các FR đó (cột FR của bảng SCR) cộng SCR có vùng
 *    khai báo trong SRS khác giữa commit của REL trước và commit hiện tại; CMP được gán các FR đó (dòng
 *    bảng của TSD có cả mã FR và mã CMP); cảnh báo có nội dung đổi từ REL trước.
 * 2. Mục UG cần cập nhật khi SCR của một bước, hoặc SCR, FR liên quan, thuộc danh sách.
 * 3. Mục OPS cần cập nhật khi CMP liên quan hoặc cảnh báo liên quan (cả cảnh báo trỏ tới mục) thuộc danh sách.
 * 4. Mỗi mục một `UpdateItem` với `cause` là các mã gây ra, `status = pending`, `baseHash` là mã băm mục.
 * REL đầu tiên: danh sách rỗng.
 *
 * `resolveUpdateItem`: `no_change` đòi lý do 5 đến 500 ký tự; `updated` chỉ nhận khi mã băm hiện tại
 * của mục khác `baseHash`.
 */
import { declaredTables, allTables } from '@sdlc-studio/core/docstore';
import { commit, headCommit, log, type Repo } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  type Actor,
  type OpenedProject,
  type ProjectContext,
  type Project,
} from '@sdlc-studio/core/project';
import { readReleases, releasePath, textsUnder, TSD_DIR, type Release } from './s7-data.js';

import { normalizeName, type Alert, type UpdateItem } from './model.js';
import { readOpsItems, type OpsItem } from './ops.js';
import { formatS8, readS8Data, s8Path, s8Writes, ALERTS_FILE } from './store.js';
import { codesIn, contentHash, readItems } from './text.js';
import { readUgSources, SRS_DIR, type UgItem } from './ug.js';
import { validateAlerts } from './model.js';
import { parseYamlValue } from '@sdlc-studio/core/kernel';

type Ctx = Pick<ProjectContext, 'clock' | 'commitOptions'>;

export interface ChangeSet {
  readonly frs: readonly string[];
  readonly scrs: readonly string[];
  readonly cmps: readonly string[];
  readonly alerts: readonly string[];
}

/** SCR liên kết lên từng FR (cột FR của bảng `declares=SCR`). Hàm thuần. */
export function scrsByFr(srsTexts: readonly string[]): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const text of srsTexts)
    for (const t of declaredTables(text).filter((x) => x.kind === 'SCR'))
      for (const r of t.rows) {
        const scr = codesIn(r.cells[0], 'SCR')[0];
        if (scr === undefined) continue;
        for (const fr of codesIn(r.cells.slice(1).join(' | '), 'FR'))
          out.set(fr, [...new Set([...(out.get(fr) ?? []), scr])]);
      }
  return out;
}

/** CMP được gán từng FR: dòng bảng của TSD có cả mã FR và mã CMP. Hàm thuần. */
export function cmpsByFr(tsdTexts: readonly string[]): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const text of tsdTexts)
    for (const t of allTables(text))
      for (const r of t.rows) {
        const row = r.cells.join(' | ');
        const cmps = codesIn(row, 'CMP');
        for (const fr of codesIn(row, 'FR'))
          out.set(fr, [...new Set([...(out.get(fr) ?? []), ...cmps])]);
      }
  return out;
}

/** Văn bản khai báo của từng SCR trong SRS: dòng bảng SCR và vùng `sdlc:item code=SCR-..`. Hàm thuần. */
export function scrDeclarations(srsTexts: readonly string[]): Map<string, string> {
  const out = new Map<string, string>();
  const add = (k: string, v: string) => out.set(k, `${out.get(k) ?? ''}\n${v}`);
  for (const text of srsTexts) {
    const lines = text.split('\n');
    for (const t of declaredTables(text).filter((x) => x.kind === 'SCR'))
      for (const r of t.rows) {
        const scr = codesIn(r.cells[0], 'SCR')[0];
        if (scr) add(scr, lines[r.line - 1] ?? '');
      }
    for (const it of readItems(text, 'SCR')) add(it.code, it.text);
  }
  return new Map([...out].map(([k, v]) => [k, contentHash(v)]));
}

/** Tên (đã chuẩn hóa) các cảnh báo có nội dung khác giữa hai danh sách. Hàm thuần. */
export function changedAlerts(before: readonly Alert[], after: readonly Alert[]): string[] {
  const key = (a: Alert) =>
    JSON.stringify([a.meaning, a.level, a.emitter, a.cmp ?? '', a.ops ?? '']);
  const old = new Map(before.map((a) => [normalizeName(a.name), key(a)]));
  return after.filter((a) => old.get(normalizeName(a.name)) !== key(a)).map((a) => a.name);
}

/** Bước 2 đến 4 của mục 5.6. Hàm thuần. */
export function buildUpdateItems(
  rel: string,
  changed: ChangeSet,
  ugItems: readonly UgItem[],
  opsItems: readonly OpsItem[],
  alerts: readonly Alert[],
): UpdateItem[] {
  const scr = new Set(changed.scrs);
  const fr = new Set(changed.frs);
  const cmp = new Set(changed.cmps);
  const alert = new Set(changed.alerts.map(normalizeName));
  const out: UpdateItem[] = [];
  for (const u of ugItems) {
    const cause = [
      ...new Set([
        ...u.steps.flatMap((s) => s.scrs).filter((c) => scr.has(c)),
        ...u.scrs.filter((c) => scr.has(c)),
        ...u.frs.filter((c) => fr.has(c)),
      ]),
    ];
    if (cause.length > 0)
      out.push({ rel, target: u.code, cause, status: 'pending', baseHash: u.hash });
  }
  for (const o of opsItems) {
    const pointing = alerts.filter((a) => a.ops === o.code).map((a) => a.name);
    const names = [...new Set([...o.alerts, ...pointing])].filter((n) =>
      alert.has(normalizeName(n)),
    );
    const cause = [...o.cmps.filter((c) => cmp.has(c)), ...names];
    if (cause.length > 0)
      out.push({ rel, target: o.code, cause, status: 'pending', baseHash: o.hash });
  }
  return out;
}

async function alertsAt(repo: Repo, commitRef: string): Promise<Result<Alert[]>> {
  const files = await textsUnder(repo, commitRef, [ALERTS_FILE]);
  if (!files.ok) return files;
  const f = files.value.find((x) => x.path === ALERTS_FILE);
  if (f === undefined) return ok([]);
  const v = parseYamlValue(f.text, ALERTS_FILE);
  if (!v.ok) return v;
  const a = validateAlerts(v.value, { file: ALERTS_FILE });
  return a.ok ? ok(a.value.alerts) : a;
}

const srcTexts = async (repo: Repo, commitRef: string, dir: string, language: string) => {
  const files = await textsUnder(repo, commitRef, [dir]);
  return files.ok
    ? ok(files.value.filter((f) => f.path.endsWith(`.${language}.md`)).map((f) => f.text))
    : files;
};

/** Bước 1 đến 4 của mục 5.6 cho REL mới `release` tại commit `head`. REL đầu tiên: rỗng. */
export async function updateItemsFor(
  repo: Repo,
  head: string,
  project: Pick<Project, 'sourceLanguage' | 'currentPhase'>,
  release: Release,
  previous: readonly Release[],
): Promise<Result<UpdateItem[]>> {
  const prev = previous.at(-1);
  if (prev === undefined) return ok([]);
  const history = await log(repo, releasePath(prev.code), head);
  if (!history.ok) return history;
  const prevCommit = history.value.at(-1)?.commit;
  const lang = project.sourceLanguage;
  const srsNow = await srcTexts(repo, head, SRS_DIR, lang);
  if (!srsNow.ok) return srsNow;
  const tsd = await srcTexts(repo, head, TSD_DIR, lang);
  if (!tsd.ok) return tsd;
  const byFr = scrsByFr(srsNow.value);
  const cmpOf = cmpsByFr(tsd.value);
  const scrs = new Set(release.frCodes.flatMap((f) => byFr.get(f) ?? []));
  const now = scrDeclarations(srsNow.value);
  let alertsBefore: Alert[] = [];
  if (prevCommit !== undefined) {
    const srsThen = await srcTexts(repo, prevCommit, SRS_DIR, lang);
    if (!srsThen.ok) return srsThen;
    const then = scrDeclarations(srsThen.value);
    for (const [c, h] of now) if (then.get(c) !== h) scrs.add(c);
    const a = await alertsAt(repo, prevCommit);
    if (!a.ok) return a;
    alertsBefore = a.value;
  }
  const alertsNow = await alertsAt(repo, head);
  if (!alertsNow.ok) return alertsNow;
  const ug = await readUgSources(repo, head, lang, project.currentPhase ?? 99);
  if (!ug.ok) return ug;
  const ops = await readOpsItems(repo, head, lang);
  if (!ops.ok) return ops;
  return ok(
    buildUpdateItems(
      release.code,
      {
        frs: release.frCodes,
        scrs: [...scrs],
        cmps: [...new Set(release.frCodes.flatMap((f) => cmpOf.get(f) ?? []))],
        alerts: changedAlerts(alertsBefore, alertsNow.value),
      },
      ug.value.items,
      ops.value,
      alertsNow.value,
    ),
  );
}

/**
 * Hàm mà `createRelease` của giai đoạn 7 gọi để thêm `updates/<REL>.yaml` vào commit tạo REL
 * (sự kiện CMP-27 gọi CMP-28). REL đầu tiên: tệp có danh sách rỗng.
 */
export function releaseUpdatesHook(project: Pick<Project, 'sourceLanguage' | 'currentPhase'>) {
  return async (
    repo: Repo,
    head: string,
    release: Release,
    previous: readonly Release[],
  ): Promise<Result<{ path: string; content: string }[]>> => {
    const items = await updateItemsFor(repo, head, project, release, previous);
    if (!items.ok) return items;
    return ok([{ path: s8Path.updates(release.code), content: formatS8.updates(items.value) }]);
  };
}

/** `listUpdateItems` (FR-S8-11). REL chưa có danh sách: rỗng. */
export async function listUpdateItems(
  opened: OpenedProject,
  actor: Actor,
  rel: string,
): Promise<Result<UpdateItem[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS8Data(opened.repo, head.value);
  if (!read.ok) return read;
  return ok([...(read.value.data.updates.find((u) => u.rel === rel)?.items ?? [])]);
}

export interface ResolveInput {
  readonly status?: unknown;
  readonly noChangeReason?: unknown;
}

/** Mã băm hiện tại của mục OPS hoặc UG (bản ngôn ngữ gốc). */
async function currentHash(
  repo: Repo,
  head: string,
  project: Pick<Project, 'sourceLanguage' | 'currentPhase'>,
  target: string,
): Promise<Result<string | undefined>> {
  if (target.startsWith('OPS-')) {
    const ops = await readOpsItems(repo, head, project.sourceLanguage);
    return ops.ok ? ok(ops.value.find((o) => o.code === target)?.hash) : ops;
  }
  const ug = await readUgSources(repo, head, project.sourceLanguage, project.currentPhase ?? 99);
  return ug.ok ? ok(ug.value.items.find((u) => u.code === target)?.hash) : ug;
}

/** `resolveUpdateItem` (FR-S8-11; mục 4 của DDD-08). `itemId` là mã mục (OPS-nn, UG-nn). */
export async function resolveUpdateItem(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  rel: string,
  itemId: string,
  input: ResolveInput,
): Promise<Result<UpdateItem>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  if (input.status !== 'updated' && input.status !== 'no_change')
    return err('SYS-02', { field: 'status' });
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS8Data(opened.repo, head.value);
  if (!read.ok) return read;
  const list = read.value.data.updates.find((u) => u.rel === rel)?.items ?? [];
  const at = list.findIndex((x) => x.target === itemId);
  const item = list[at];
  if (item === undefined) return err('SYS-03', { rel, itemId });
  let next: UpdateItem;
  if (input.status === 'no_change') {
    const reason = typeof input.noChangeReason === 'string' ? input.noChangeReason.trim() : '';
    if (reason.length < 5 || reason.length > 500)
      return err('SYS-02', { field: 'noChangeReason', reason: 'từ 5 đến 500 ký tự' });
    next = { ...item, status: 'no_change', noChangeReason: reason };
  } else {
    const h = await currentHash(opened.repo, head.value, opened.project.value, itemId);
    if (!h.ok) return h;
    if (h.value === undefined || h.value === item.baseHash)
      return err('SYS-02', {
        field: 'status',
        reason: 'nội dung mục chưa đổi từ lúc lập danh sách',
      });
    const { noChangeReason, ...rest } = item;
    void noChangeReason;
    next = { ...rest, status: 'updated' };
  }
  const items = list.map((x, i) => (i === at ? next : x));
  const files = s8Writes(read.value, [
    { path: s8Path.updates(rel), content: formatS8.updates(items) },
  ]);
  if (!files.ok) return files;
  const done = await commit(
    opened.repo,
    {
      files: files.value,
      message: `${rel}: mục ${itemId} ${next.status === 'updated' ? 'đã cập nhật' : 'không cần đổi'}`,
      trailers: { 'Sdlc-Action': 's8.update.resolve' },
      author: { name: actor.displayName, email: actor.email },
    },
    ctx.commitOptions,
  );
  return done.ok ? ok(next) : done;
}

/** Trạng thái REL của giai đoạn 7 dùng ở CHK và giao diện. */
export async function releasesAt(
  repo: Repo,
  commitRef: string,
): Promise<Result<readonly Release[]>> {
  const s7 = await readReleases(repo, commitRef);
  return s7.ok ? ok(s7.value) : s7;
}
