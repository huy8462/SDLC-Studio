/**
 * Gói ngữ cảnh của TSK (mục 5.2 của DDD-05; FR-S5-03, FR-S5-14; TSK-126).
 *
 * Mục của gói là con trỏ tới nội dung ở một commit (`ContextItem`): mục tài liệu (`docId` là mã tài
 * liệu, `sectionId` là mục) hoặc phần của tệp dữ liệu (`docId` là đường dẫn trong repo, `sectionId` là
 * khóa trong tệp: tên thực thể, operationId, mã SCR, `*` cho cả tệp). Hệ thống lập theo năm bước của
 * mục 5.2; người dùng thêm, bớt trên SCR-54 (dòng `user_add`, `user_remove`). Gói được ghi vào
 * `.sdlc/stages/S5/context/<TSK>.yaml` khi giao việc (đóng băng) hoặc khi người dùng sửa; chưa có tệp
 * thì gói được lập mới ở đầu nhánh mỗi lần đọc. Lập lại giữ các dòng sửa tay.
 *
 * Không mục nào trỏ tới tệp bí mật (`.env`, khóa, chứng chỉ; `isSecretPath`); nội dung đọc ra
 * (`resolveContextPack`) đi qua bộ che bí mật của lõi.
 */
import { Buffer } from 'node:buffer';

import { redactString } from '@sdlc-studio/core/audit';
import { loadDocumentFiles, type DocLanguage, type DocumentFile } from '@sdlc-studio/core/docstore';
import { buildGateSnapshot, type GateSnapshot } from '@sdlc-studio/core/gate';
import { gitText, headCommit, listFiles, readBlobs, type Repo } from '@sdlc-studio/core/git';
import {
  compileSchema,
  err,
  ok,
  parseYamlValue,
  stringifyYaml,
  type Result,
} from '@sdlc-studio/core/kernel';
import { authorize, type Actor, type OpenedProject } from '@sdlc-studio/core/project';
import type { Index } from '@sdlc-studio/core/trace';

import { listOf } from './coverage.js';
import type { Task } from './model.js';
import { writeS5, type Ctx } from './plan-io.js';
import { readS5Data, S5_DIR } from './store.js';

// ---------------------------------------------------------------------------------------------
// Mô hình

export const CONTEXT_SOURCES = ['system', 'user_add', 'user_remove'] as const;
export type ContextSource = (typeof CONTEXT_SOURCES)[number];

export interface ContextItem {
  readonly docId: string;
  readonly sectionId: string;
  readonly commit: string;
  readonly source: ContextSource;
}

export interface ContextPack {
  readonly task: string;
  readonly items: readonly ContextItem[];
}

export const CONTEXT_DIR = `${S5_DIR}/context`;
export const contextPath = (task: string) => `${CONTEXT_DIR}/${task}.yaml`;
const HEADER = '# ContextPack theo DDD-05 mục 3.2. Ghi bằng SDLC Studio (giai đoạn 5).\n';

export const ENTITIES_FILE = 'docs/DDD/_data/entities.yaml';
export const ENDPOINTS_FILE = 'docs/DDD/_data/endpoints.yaml';
export const TOKENS_FILE = 'docs/UIUX/tokens.json';
export const SCREENS_FILE = 'docs/UIUX/screens.yaml';
export const SCREENSHOTS_DIR = '.sdlc/stages/S4/screenshots';
export const DEFECTS_DIR = '.sdlc/stages/S6/defects';
/** `sectionId` của mục trỏ cả tệp. */
export const WHOLE_FILE = '*';

const ITEM_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['docId', 'sectionId', 'commit', 'source'],
  properties: {
    docId: { type: 'string', minLength: 1, maxLength: 300 },
    sectionId: { type: 'string', minLength: 1, maxLength: 200 },
    commit: { type: 'string', pattern: '^[0-9a-f]{40,64}$' },
    source: { enum: [...CONTEXT_SOURCES] },
  },
} as const;
const PACK_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['task', 'items'],
  properties: {
    task: { type: 'string', pattern: '^TSK-[0-9]{3,}$' },
    items: { type: 'array', items: ITEM_SCHEMA },
  },
} as const;
const validatePack = compileSchema<ContextPack>(PACK_SCHEMA);

/** Đường dẫn trỏ tới tệp có thể chứa bí mật: không bao giờ vào gói. */
export function isSecretPath(docId: string): boolean {
  const name = docId.split('/').pop() ?? '';
  return (
    /^\.env(\..*)?$/i.test(name) ||
    /\.(pem|key|p12|pfx|jks|keystore)$/i.test(name) ||
    /(^|[._-])(secret|secrets|credential|credentials|id_rsa|id_ed25519)([._-]|$)/i.test(name) ||
    docId.split('/').some((p) => p === '.ssh' || p === '.git')
  );
}

const sameItem = (a: Pick<ContextItem, 'docId' | 'sectionId'>) => (b: ContextItem) =>
  a.docId === b.docId && a.sectionId === b.sectionId;

/** Mục còn hiệu lực: mục của hệ thống trừ dòng bớt tay, cộng dòng thêm tay; không lặp. */
export function effectiveItems(pack: Pick<ContextPack, 'items'>): ContextItem[] {
  const removed = pack.items.filter((i) => i.source === 'user_remove');
  const out: ContextItem[] = [];
  for (const i of pack.items) {
    if (i.source === 'user_remove') continue;
    if (i.source === 'system' && removed.some(sameItem(i))) continue;
    if (out.some(sameItem(i))) continue;
    out.push(i);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Lập gói (hàm thuần)

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === 'string' ? v : '');
const typeOf = (code: string) => /^([A-Z]+)-/.exec(code)?.[1] ?? '';

/** Dữ liệu đã đọc ở commit lập gói. */
export interface ContextInput {
  readonly commit: string;
  readonly index: Index;
  /** `entities.yaml`, `endpoints.yaml` đã đọc YAML. */
  readonly entities: unknown;
  readonly endpoints: unknown;
  /** Có `tokens.json`, `screens.yaml` ở commit. */
  readonly hasTokens: boolean;
  readonly hasScreens: boolean;
  /** Dòng của `screenshots/index.yaml`. */
  readonly screenshots: readonly {
    readonly scr: string;
    readonly state?: string;
    readonly file: string;
  }[];
  /** DEF có tệp, kèm TC phát hiện. */
  readonly defects: ReadonlyMap<string, { readonly tc?: string }>;
}

/**
 * Mục của hệ thống theo năm bước của mục 5.2: (1) FR và BR, SCR, API, ERR liên kết với FR; (2) mục
 * DDD tham chiếu CMP, thực thể và điểm cuối do CMP quản lý, ADR trên dòng của CMP, cùng mục thiết kế
 * của `designRefs`; (3) DEF và TC phát hiện; (4) khi có SCR: `tokens.json`, dòng của SCR trong
 * `screens.yaml`, ảnh chụp trạng thái `default`; (5) mỗi mục ghi commit lập.
 */
export function systemItems(task: Task, input: ContextInput): ContextItem[] {
  const { index, commit } = input;
  const lang = index.sourceLanguage;
  const out: ContextItem[] = [];
  const add = (docId: string, sectionId: string) => {
    if (docId === '' || sectionId === '' || isSecretPath(docId)) return;
    if (out.some(sameItem({ docId, sectionId }))) return;
    out.push({ docId, sectionId, commit, source: 'system' });
  };
  const declared = new Map<string, { docId: string; sectionId: string }>();
  for (const c of index.codes)
    if (c.language === lang && c.status === 'active' && !declared.has(c.code))
      declared.set(c.code, { docId: c.docId, sectionId: c.sectionId });
  const addCode = (code: string) => {
    const d = declared.get(code);
    if (d) add(d.docId, d.sectionId);
  };
  const neighbours = (code: string, types: readonly string[]) =>
    index.links
      .flatMap((l) => (l.from === code ? [l.to] : l.to === code ? [l.from] : []))
      .filter((c, i, all) => types.includes(typeOf(c)) && all.indexOf(c) === i)
      .sort();

  // (1) FR và mã liên kết.
  const scrs = new Set<string>();
  for (const fr of task.frCodes ?? []) {
    addCode(fr);
    for (const c of neighbours(fr, ['BR', 'SCR', 'API', 'ERR'])) {
      addCode(c);
      if (typeOf(c) === 'SCR') scrs.add(c);
    }
  }
  // (2) CMP: mục khai báo, mục DDD tham chiếu, ADR trên dòng, thực thể và điểm cuối của CMP.
  addCode(task.cmp);
  const dddSections = index.refs
    .filter((r) => r.to === task.cmp && r.language === lang && r.docId.startsWith('DDD'))
    .map((r) => [r.docId, r.sectionId] as const);
  for (const [docId, sectionId] of dddSections) add(docId, sectionId);
  for (const adr of neighbours(task.cmp, ['ADR'])) addCode(adr);
  const entities = listOf(input.entities, 'entities').filter(isRecord);
  const endpoints = listOf(input.endpoints, 'endpoints').filter(isRecord);
  for (const e of entities) if (str(e['cmp']) === task.cmp) add(ENTITIES_FILE, str(e['name']));
  for (const e of endpoints)
    if (str(e['cmp']) === task.cmp) add(ENDPOINTS_FILE, str(e['operation']));
  for (const ref of task.designRefs ?? []) {
    if (entities.some((e) => e['name'] === ref)) add(ENTITIES_FILE, ref);
    else if (endpoints.some((e) => e['operation'] === ref)) add(ENDPOINTS_FILE, ref);
    else {
      addCode(ref);
      if (typeOf(ref) === 'SCR') scrs.add(ref);
    }
  }
  // (3) DEF và TC phát hiện.
  for (const def of task.defCodes ?? []) {
    const d = input.defects.get(def);
    if (d === undefined) {
      addCode(def);
      continue;
    }
    add(`${DEFECTS_DIR}/${def}.yaml`, WHOLE_FILE);
    if (d.tc) addCode(d.tc);
  }
  // (4) Giao diện.
  if (scrs.size > 0) {
    if (input.hasTokens) add(TOKENS_FILE, WHOLE_FILE);
    for (const scr of [...scrs].sort()) {
      if (input.hasScreens) add(SCREENS_FILE, scr);
      for (const s of input.screenshots)
        if (s.scr === scr && (s.state ?? 'default') === 'default')
          add(`${SCREENSHOTS_DIR}/${s.file}`, WHOLE_FILE);
    }
  }
  return out;
}

/** Lập lại: mục của hệ thống mới, giữ các dòng sửa tay của gói cũ. */
export function rebuildItems(
  system: readonly ContextItem[],
  previous: ContextPack | undefined,
): ContextItem[] {
  return [...system, ...(previous?.items ?? []).filter((i) => i.source !== 'system')];
}

export interface ContextEdit {
  readonly add?: readonly { readonly docId: string; readonly sectionId: string }[];
  readonly remove?: readonly { readonly docId: string; readonly sectionId: string }[];
}

/**
 * Thêm, bớt tay. Thêm mục đã bớt thì gỡ dòng bớt; bớt mục đã thêm tay thì gỡ dòng thêm. Đường dẫn bí
 * mật, mục rỗng là SYS-02 kèm `field`.
 */
export function editItems(
  pack: ContextPack,
  input: unknown,
  commit: string,
): Result<ContextItem[]> {
  if (!isRecord(input)) return err('SYS-02', { field: 'body' });
  let items = [...pack.items];
  for (const kind of ['add', 'remove'] as const) {
    const list = input[kind];
    if (list === undefined) continue;
    if (!Array.isArray(list)) return err('SYS-02', { field: kind });
    for (const [i, raw] of list.entries()) {
      const docId = isRecord(raw) ? str(raw['docId']).trim() : '';
      const sectionId = isRecord(raw) ? str(raw['sectionId']).trim() : '';
      if (docId === '' || docId.length > 300) return err('SYS-02', { field: `${kind}/${i}/docId` });
      if (sectionId === '' || sectionId.length > 200)
        return err('SYS-02', { field: `${kind}/${i}/sectionId` });
      if (isSecretPath(docId))
        return err('SYS-02', { field: `${kind}/${i}/docId`, reason: 'tệp có thể chứa bí mật' });
      const key = { docId, sectionId };
      if (kind === 'add') {
        items = items.filter((x) => !(x.source === 'user_remove' && sameItem(key)(x)));
        if (!effectiveItems({ items }).some(sameItem(key)))
          items.push({ docId, sectionId, commit, source: 'user_add' });
      } else {
        items = items.filter((x) => !(x.source === 'user_add' && sameItem(key)(x)));
        if (effectiveItems({ items }).some(sameItem(key)))
          items.push({ docId, sectionId, commit, source: 'user_remove' });
      }
    }
  }
  return ok(items);
}

// ---------------------------------------------------------------------------------------------
// Đọc và ghi

export function formatContextPack(pack: ContextPack): string {
  return (
    HEADER +
    stringifyYaml({
      task: pack.task,
      items: pack.items.map((i) => ({
        docId: i.docId,
        sectionId: i.sectionId,
        commit: i.commit,
        source: i.source,
      })),
    })
  );
}

export function parseContextPack(text: string, path: string): Result<ContextPack> {
  const value = parseYamlValue(text, path);
  if (!value.ok) return value;
  return validatePack(value.value, { file: path });
}

async function readText(repo: Repo, commit: string, path: string): Promise<string | undefined> {
  const r = await gitText(repo.root, ['show', `${commit}:${path}`]);
  return r.ok ? r.value : undefined;
}

/** Gói đã ghi (đóng băng hoặc sửa tay) của TSK ở `commit`; chưa có thì `undefined`. */
export async function storedContextPack(
  repo: Repo,
  commit: string,
  task: string,
): Promise<Result<ContextPack | undefined>> {
  const text = await readText(repo, commit, contextPath(task));
  if (text === undefined) return ok(undefined);
  return parseContextPack(text, contextPath(task));
}

/** Dữ liệu lập gói ở `commit` từ ảnh chụp cổng 5 và các tệp của giai đoạn 4, 6. */
/** Bộ đệm phân tích và chỉ mục của dự án (`projectCache`) cho ảnh chụp cổng 5. */
export type SnapshotOptions = Parameters<typeof buildGateSnapshot>[3];

export async function contextInput(
  repo: Repo,
  commit: string,
  snap?: GateSnapshot,
  options?: SnapshotOptions,
): Promise<Result<ContextInput>> {
  let g = snap;
  if (g === undefined) {
    const built = await buildGateSnapshot(repo, commit, 5, options);
    if (!built.ok) return built;
    g = built.value;
  }
  const listed = await listFiles(repo, commit, [
    TOKENS_FILE,
    SCREENS_FILE,
    `${SCREENSHOTS_DIR}/index.yaml`,
    DEFECTS_DIR,
  ]);
  if (!listed.ok) return listed;
  const paths = new Set(listed.value.map((f) => f.path));
  const yamlFiles = listed.value.filter(
    (f) => f.path === `${SCREENSHOTS_DIR}/index.yaml` || f.path.startsWith(`${DEFECTS_DIR}/`),
  );
  const blobs = await readBlobs(
    repo,
    yamlFiles.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  let screenshots: ContextInput['screenshots'] = [];
  const defects = new Map<string, { tc?: string }>();
  for (const [i, f] of yamlFiles.entries()) {
    const parsed = parseYamlValue(Buffer.from(blobs.value[i] ?? []).toString('utf8'), f.path);
    if (!parsed.ok) continue;
    if (f.path.endsWith('/index.yaml') && f.path.startsWith(SCREENSHOTS_DIR)) {
      screenshots = listOf(parsed.value, 'screenshots')
        .filter(isRecord)
        .map((x) => ({
          scr: str(x['scr']),
          file: str(x['file']),
          ...(typeof x['state'] === 'string' ? { state: x['state'] } : {}),
        }))
        .filter((x) => x.scr !== '' && x.file !== '');
    } else {
      const code = /\/(DEF-[0-9]+)\.yaml$/.exec(f.path)?.[1];
      const v = parsed.value;
      if (code)
        defects.set(code, isRecord(v) && typeof v['tc'] === 'string' ? { tc: v['tc'] } : {});
    }
  }
  return ok({
    commit,
    index: g.index,
    entities: g.data.get(ENTITIES_FILE),
    endpoints: g.data.get(ENDPOINTS_FILE),
    hasTokens: paths.has(TOKENS_FILE),
    hasScreens: paths.has(SCREENS_FILE),
    screenshots,
    defects,
  });
}

export interface ContextPackView {
  readonly pack: ContextPack;
  /** Gói đã ghi vào repo (đóng băng khi giao hoặc sửa tay). */
  readonly frozen: boolean;
}

/** TSK theo mã ở `commit`; không có thì SYS-03. */
async function taskAt(repo: Repo, commit: string, code: string): Promise<Result<Task>> {
  const data = await readS5Data(repo, commit);
  if (!data.ok) return data;
  const task = data.value.tasks.get(code);
  return task ? ok(task) : err('SYS-03', { task: code });
}

/** Gói của TSK ở đầu nhánh: gói đã ghi nếu có, không thì lập mới (chưa ghi). Cần quyền đọc. */
export async function getContextPack(
  opened: OpenedProject,
  actor: Actor,
  code: string,
  options?: SnapshotOptions,
): Promise<Result<ContextPackView>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const task = await taskAt(opened.repo, head.value, code);
  if (!task.ok) return task;
  const stored = await storedContextPack(opened.repo, head.value, code);
  if (!stored.ok) return stored;
  if (stored.value) return ok({ pack: stored.value, frozen: true });
  // Không có bộ đệm thì mỗi lần mở phân tích lại toàn bộ tài liệu (gần 30 giây trên máy chậm).
  const input = await contextInput(opened.repo, head.value, undefined, options);
  if (!input.ok) return input;
  return ok({ pack: { task: code, items: systemItems(task.value, input.value) }, frozen: false });
}

/**
 * Lập gói ở đầu nhánh rồi ghi trong một commit: `rebuild` lập lại phần của hệ thống (giữ dòng sửa
 * tay), không thì giữ gói đã ghi nếu có (đóng băng lúc giao việc, mục 5.2). Trả gói đã ghi và mã commit
 * (`undefined` khi không đổi). Cần quyền Người soạn.
 */
export async function freezeContextPack(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  code: string,
  options: { readonly rebuild?: boolean } = {},
): Promise<Result<{ pack: ContextPack; commit?: string }>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const task = await taskAt(opened.repo, head.value, code);
  if (!task.ok) return task;
  const stored = await storedContextPack(opened.repo, head.value, code);
  if (!stored.ok) return stored;
  if (stored.value && !options.rebuild) return ok({ pack: stored.value });
  const input = await contextInput(opened.repo, head.value);
  if (!input.ok) return input;
  const pack: ContextPack = {
    task: code,
    items: rebuildItems(systemItems(task.value, input.value), stored.value),
  };
  if (stored.value && formatContextPack(stored.value) === formatContextPack(pack))
    return ok({ pack });
  const done = await writeS5(ctx, opened, actor, {
    files: [{ path: contextPath(code), content: formatContextPack(pack) }],
    message: `${options.rebuild ? 'Lập lại' : 'Đóng băng'} gói ngữ cảnh của ${code}`,
    action: 's5.context.freeze',
    trailers: { 'Sdlc-Task': code },
  });
  return done.ok ? ok({ pack, commit: done.value }) : done;
}

/** Thêm, bớt mục tay (SCR-54) rồi ghi gói trong một commit. Cần quyền Người soạn. */
export async function editContextPack(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  code: string,
  input: unknown,
): Promise<Result<ContextPack>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const current = await getContextPack(opened, actor, code);
  if (!current.ok) return current;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const items = editItems(current.value.pack, input, head.value);
  if (!items.ok) return items;
  const pack: ContextPack = { task: code, items: items.value };
  if (current.value.frozen && formatContextPack(current.value.pack) === formatContextPack(pack))
    return ok(pack);
  const done = await writeS5(ctx, opened, actor, {
    files: [{ path: contextPath(code), content: formatContextPack(pack) }],
    message: `Sửa gói ngữ cảnh của ${code}`,
    action: 's5.context.edit',
    trailers: { 'Sdlc-Task': code },
  });
  return done.ok ? ok(pack) : done;
}

// ---------------------------------------------------------------------------------------------
// Nội dung của gói

export interface ResolvedItem {
  readonly item: ContextItem;
  /** Văn bản đã che bí mật; tệp nhị phân (ảnh) chỉ có đường dẫn. */
  readonly text?: string;
  /** Không đọc được ở commit của mục (đã xóa, đổi tên). */
  readonly missing?: boolean;
}

const BINARY = /\.(png|jpe?g|gif|webp|pdf)$/i;

/** Thuộc tính làm khóa của phần tử trong tệp dữ liệu (thực thể, điểm cuối, dòng màn hình). */
const ENTRY_KEYS = ['name', 'operation', 'scr', 'code', 'id'] as const;

/** Các phần tử của tệp dữ liệu có khóa `sectionId` (màn hình có một dòng mỗi trạng thái), dạng YAML. */
function dataEntry(text: string, path: string, key: string): string | undefined {
  const parsed = parseYamlValue(text, path);
  if (!parsed.ok) return undefined;
  const found: unknown[] = [];
  const visit = (v: unknown, depth: number): void => {
    if (depth > 3) return;
    if (Array.isArray(v)) for (const e of v) visit(e, depth + 1);
    else if (isRecord(v)) {
      if (ENTRY_KEYS.some((k) => v[k] === key)) found.push(v);
      else for (const x of Object.values(v)) visit(x, depth + 1);
    }
  };
  visit(parsed.value, 0);
  return found.length > 0 ? stringifyYaml(found) : undefined;
}

/**
 * Nội dung của từng mục còn hiệu lực, đọc ở commit ghi trên mục: mục tài liệu là các dòng của mục trong
 * tệp nguồn; phần của tệp dữ liệu là phần tử có khóa đó; `*` là cả tệp. Mọi văn bản đi qua bộ che bí
 * mật; mục trỏ tệp bí mật bị bỏ.
 */
export async function resolveContextPack(
  repo: Repo,
  pack: ContextPack,
  language: DocLanguage,
): Promise<ResolvedItem[]> {
  const files = new Map<string, readonly DocumentFile[]>();
  const sections = async (docId: string, commit: string) => {
    let list = files.get(commit);
    if (list === undefined) {
      const loaded = await loadDocumentFiles({ repo, commit });
      list = loaded.ok ? loaded.value : [];
      files.set(commit, list);
    }
    const f = list.find((x) => x.meta.id === docId && x.meta.language === language);
    return f ? { path: f.path, sections: f.parsed.sections } : undefined;
  };
  const out: ResolvedItem[] = [];
  for (const item of effectiveItems(pack)) {
    if (isSecretPath(item.docId)) continue;
    if (BINARY.test(item.docId)) {
      out.push({ item });
      continue;
    }
    const isPath = item.docId.includes('/');
    if (isPath) {
      const text = await readText(repo, item.commit, item.docId);
      const part =
        text === undefined
          ? undefined
          : item.sectionId === WHOLE_FILE
            ? text
            : dataEntry(text, item.docId, item.sectionId);
      out.push(part === undefined ? { item, missing: true } : { item, text: redactString(part) });
      continue;
    }
    const doc = await sections(item.docId, item.commit);
    const sec = doc?.sections.find((s) => s.id === item.sectionId);
    const text = doc && sec ? await readText(repo, item.commit, doc.path) : undefined;
    if (text === undefined || sec === undefined) {
      out.push({ item, missing: true });
      continue;
    }
    const lines = text.split('\n').slice(sec.lineStart - 1, sec.lineEnd);
    out.push({ item, text: redactString(lines.join('\n')) });
  }
  return out;
}
