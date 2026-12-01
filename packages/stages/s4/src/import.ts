/**
 * Quy ước của một tệp màn hình (mục 2.2 của DDD-04), nhập thiết kế từ tệp nén và xuất thiết kế ra tệp
 * nén (mục 5.8 của DDD-04; FR-S4-11; TSK-101).
 *
 * Kiểm quy ước (`screenFileProblems`, hàm thuần) dùng chung cho tác tử `compose`, `revise` và cho
 * `importDesign`: đường dẫn `prototype/<SCR>/<trạng thái>.html`; phần tử gốc `<main data-scr
 * data-state>` khớp đường dẫn; chỉ nạp bốn tệp cục bộ `../assets/tokens.css`, `proto.css`,
 * `proto.js`, `strings.en.js`; không nạp tài nguyên từ mạng, không có mã JavaScript nội tuyến hay
 * thuộc tính sự kiện; thẻ chuyển màn hình `<a data-action href="../<SCR>/<trạng thái>.html">`; màu,
 * cỡ chữ, khoảng cách chỉ dùng biến của `tokens.json` (mục 5.5).
 *
 * Tệp nén trao đổi (định dạng riêng với từng công cụ thiết kế đặc tả bằng CR ở Pha 4): `screens.yaml`
 * và các tệp dưới `prototype/`, đường dẫn tính từ `docs/UIUX` (chấp nhận tiền tố `docs/UIUX/`).
 * `importDesign` thay trọn mỗi SCR có trong tệp nén (tệp màn hình và dòng của SCR đó trong
 * `screens.yaml`), giữ nguyên SCR khác, và ghi bằng một commit. Tệp dùng chung của prototype (thư mục
 * `assets/`, `index.html`) chỉ được có trong tệp nén khi giống hệt bản trong repo, để tệp do
 * `exportDesign` xuất nhập lại được. Mọi vi phạm là ERR-PUB-02 (theo `openapi.yaml`) kèm danh sách.
 */
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';

import { strFromU8, unzipSync, zipSync, type Unzipped } from 'fflate';

import { commit, headCommit, listFiles, readBlobs, type Repo } from '@sdlc-studio/core/git';
import { err, ok, parseYamlValue, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  type Actor,
  type OpenedProject,
  type ProjectContext,
} from '@sdlc-studio/core/project';

import { TOKENS_CSS } from './checks.js';
import { describeValueViolation, scanCss, tokenNames } from './css.js';
import { validateScreens, type DesignTokensFile, type ScreenDesign } from './model.js';
import { parseScreenHtml, SCREEN_FILE } from './rules.js';
import { formatScreens, PROTOTYPE_DIR, readS4Data, s4File, UIUX_DIR, uiuxPath } from './store.js';

// ---------------------------------------------------------------- quy ước tệp màn hình

/** Bảng định dạng nạp được từ tệp màn hình (mục 2.2 của DDD-04). */
export const SCREEN_STYLESHEETS = ['../assets/tokens.css', '../assets/proto.css'] as const;
export const SCREEN_SCRIPTS = ['../assets/proto.js', '../assets/strings.en.js'] as const;

/** Tên thư mục của một SCR. */
export const SCR_DIR = /^SCR-\d+$/;
/** Tên tệp trạng thái: bốn trạng thái chung hoặc `role-<tên quyền>` (mục 5.1 của DDD-04). */
export const STATE_NAME = /^(default|loading|empty|error|role-[a-z0-9]+(-[a-z0-9]+)*)$/;
/** Đích của thẻ chuyển màn hình. */
export const ACTION_HREF = /^\.\.\/(SCR-\d+)\/([a-z0-9-]+)\.html$/;
/** Tài nguyên ảnh, âm thanh cục bộ của prototype: `data:` hoặc tệp trong `../assets/`. */
const LOCAL_MEDIA = /^(data:|\.\.\/assets\/[^/?#]+$)/i;
/** Thẻ không được có trong tệp màn hình. */
const FORBIDDEN_TAGS = new Set(['iframe', 'frame', 'embed', 'object', 'base', 'applet']);
const MEDIA_TAGS = new Set(['img', 'source', 'audio', 'video', 'track', 'input']);
/** Mã gọi máy chủ hoặc mạng trong tệp `.js` của prototype (mục 2.2). */
const NETWORK_API =
  /\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts|RTCPeerConnection)\b|\bimport\s*\(/;

/** Một vi phạm quy ước; `file` tính từ `docs/UIUX`. */
export interface ConventionProblem {
  readonly file: string;
  readonly line?: number;
  readonly message: string;
}

/** Mô tả một vi phạm trên một dòng: `tệp:dòng: nội dung`. */
export function describeProblem(p: ConventionProblem): string {
  return `${p.file}${p.line === undefined ? '' : `:${p.line}`}: ${p.message}`;
}

interface RawTag {
  readonly name: string;
  readonly attrs: ReadonlyMap<string, string>;
  readonly line: number;
  readonly end: number;
}

const ATTR = /([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

/** Thẻ mở của HTML (bỏ chú thích), với thuộc tính viết thường tên. */
function rawTags(html: string): RawTag[] {
  // Chú thích thay bằng khoảng trắng cùng độ dài, giữ dấu xuống dòng để đếm dòng.
  const text = html.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' '));
  const out: RawTag[] = [];
  const re = /<([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
  let line = 1;
  let at = 0;
  for (let m = re.exec(text); m !== null; m = re.exec(text)) {
    for (; at < m.index; at++) if (text.charCodeAt(at) === 10) line++;
    const attrs = new Map<string, string>();
    for (const a of (m[2] ?? '').matchAll(ATTR)) {
      const name = (a[1] ?? '').toLowerCase();
      if (!attrs.has(name)) attrs.set(name, a[2] ?? a[3] ?? a[4] ?? '');
    }
    out.push({ name: (m[1] ?? '').toLowerCase(), attrs, line, end: m.index + m[0].length });
  }
  return out;
}

/** Nội dung của phần tử `<script>` bắt đầu sau thẻ mở (vị trí `end`). */
function scriptBody(html: string, end: number): string {
  const close = html.toLowerCase().indexOf('</script', end);
  return html.slice(end, close < 0 ? html.length : close);
}

/**
 * Vi phạm quy ước của tệp màn hình `file` (tính từ `docs/UIUX`, ví dụ `prototype/SCR-01/default.html`)
 * với nội dung `html`. `tokens` là bộ quy chuẩn để kiểm giá trị CSS nội tuyến (mục 5.5); vắng thì bỏ
 * qua phần đó. Hàm thuần.
 */
export function screenFileProblems(
  file: string,
  html: string,
  tokens?: DesignTokensFile,
): ConventionProblem[] {
  const out: ConventionProblem[] = [];
  const add = (message: string, line?: number) =>
    out.push({ file, ...(line === undefined ? {} : { line }), message });
  const m = SCREEN_FILE.exec(file);
  const scr = m?.[1] ?? '';
  const state = m?.[2] ?? '';
  if (!m || !SCR_DIR.test(scr) || !STATE_NAME.test(state)) {
    add('đường dẫn không theo quy ước prototype/<SCR>/<trạng thái>.html');
    return out;
  }
  const parsed = parseScreenHtml(html);
  if (parsed.main === undefined) add('thiếu phần tử gốc <main data-scr="..." data-state="...">');
  else {
    if (parsed.main.scr !== scr)
      add(`data-scr="${parsed.main.scr}" khác thư mục ${scr}`, parsed.main.line);
    if (parsed.main.state !== state)
      add(`data-state="${parsed.main.state ?? ''}" khác tên tệp ${state}`, parsed.main.line);
  }
  for (const r of parsed.remote) add(`nạp tài nguyên từ mạng (${r.attr}="${r.url}")`, r.line);
  for (const tag of rawTags(html)) {
    const a = tag.attrs;
    for (const [name, value] of a) {
      if (/^on[a-z]+$/.test(name)) add(`thuộc tính sự kiện nội tuyến ${name}`, tag.line);
      if (
        (name === 'href' || name === 'src' || name === 'action') &&
        /^\s*javascript:/i.test(value)
      )
        add(`địa chỉ javascript: ở ${name}`, tag.line);
    }
    if (FORBIDDEN_TAGS.has(tag.name)) add(`không dùng thẻ <${tag.name}>`, tag.line);
    if (tag.name === 'script') {
      const src = a.get('src');
      if (src === undefined) {
        if (scriptBody(html, tag.end).trim() !== '') add('mã JavaScript nội tuyến', tag.line);
        else add('thẻ <script> không có src', tag.line);
      } else if (!(SCREEN_SCRIPTS as readonly string[]).includes(src))
        add(`nạp mã ngoài bốn tệp cục bộ (${src})`, tag.line);
    }
    if (tag.name === 'link') {
      const href = a.get('href') ?? '';
      if (!(SCREEN_STYLESHEETS as readonly string[]).includes(href))
        add(`nạp tệp ngoài bốn tệp cục bộ (${href})`, tag.line);
    }
    if (MEDIA_TAGS.has(tag.name)) {
      const src = a.get('src');
      if (src !== undefined && !LOCAL_MEDIA.test(src.trim()))
        add(`tài nguyên ngoài thư mục assets (${src})`, tag.line);
    }
  }
  for (const act of parsed.actions) {
    const href = act.href ?? '';
    if (!ACTION_HREF.test(href))
      add(
        `thẻ chuyển màn hình "${act.action}" phải trỏ tới ../<SCR>/<trạng thái>.html (${href})`,
        act.line,
      );
  }
  if (tokens !== undefined) {
    const names = tokenNames(tokens);
    for (const s of parsed.styles)
      for (const v of scanCss(s.css, names, { line: s.line, inline: s.kind === 'attribute' }))
        add(describeValueViolation(v), v.line);
  }
  return out;
}

/**
 * Vi phạm của tệp dùng chung trong `prototype/` (tính từ `docs/UIUX`): tệp `.js` không gọi mạng hay
 * máy chủ; tệp `.css` chỉ dùng biến của bộ quy chuẩn (trừ `tokens.css`, sinh từ `tokens.json`). Hàm
 * thuần.
 */
export function assetFileProblems(
  file: string,
  text: string,
  tokens?: DesignTokensFile,
): ConventionProblem[] {
  const out: ConventionProblem[] = [];
  if (file.endsWith('.js')) {
    const lines = text.split('\n');
    lines.forEach((l, i) => {
      if (NETWORK_API.test(l))
        out.push({
          file,
          line: i + 1,
          message: 'mã gọi mạng hoặc máy chủ (fetch, XHR, WebSocket)',
        });
    });
  } else if (file.endsWith('.css') && tokens !== undefined && file !== TOKENS_CSS) {
    for (const v of scanCss(text, tokenNames(tokens)))
      out.push({ file, line: v.line, message: describeValueViolation(v) });
  }
  return out;
}

// ---------------------------------------------------------------- tệp nén

/** Giới hạn của tệp nén nhập vào. */
export const IMPORT_LIMITS = {
  /** Số tệp tối đa. */
  files: 5000,
  /** Kích thước tối đa của một tệp sau khi giải nén (như giới hạn của một tệp tác tử ghi). */
  fileBytes: 2 * 1024 * 1024,
  /** Tổng kích thước sau khi giải nén. */
  totalBytes: 200 * 1024 * 1024,
} as const;

const IMPORT_ERROR = 'ERR-PUB-02';
const SCREENS_ENTRY = 'screens.yaml';
const UIUX_PREFIX = `${UIUX_DIR}/`;

const fail = (reason: string, file = '') => err(IMPORT_ERROR, { file, reason });

/** Đường dẫn trong tệp nén, tính từ `docs/UIUX`; không hợp lệ thì `undefined`. */
export function archivePath(name: string): string | undefined {
  if (name.includes('\\') || name.startsWith('/') || /^[a-z]:/i.test(name)) return undefined;
  const rel = name.startsWith(UIUX_PREFIX) ? name.slice(UIUX_PREFIX.length) : name;
  const parts = rel.split('/');
  if (parts.some((p) => p === '' || p === '.' || p === '..')) return undefined;
  return rel;
}

/** Kích thước nhỏ nhất của một mục trong thư mục trung tâm của zip (không tên, không phần thêm). */
const CENTRAL_ENTRY_MIN_BYTES = 46;

const u16 = (d: Uint8Array, at: number) => (d[at] ?? 0) | ((d[at + 1] ?? 0) << 8);
const u32 = (d: Uint8Array, at: number) => (u16(d, at) | (u16(d, at + 2) << 16)) >>> 0;

/**
 * Số mục mà bản ghi cuối thư mục trung tâm (EOCD, hoặc bản ZIP64 nếu có) của tệp nén khai báo, đọc
 * theo đúng cách `unzipSync` của fflate đọc; không tìm thấy bản ghi EOCD thì `undefined`. Hàm thuần.
 */
export function declaredEntryCount(zip: Uint8Array): number | undefined {
  for (let e = zip.length - 22; e >= 0 && zip.length - e <= 65558; e--) {
    if (u32(zip, e) !== 0x06054b50) continue;
    let count = u16(zip, e + 8);
    if (count !== 0 && e >= 20 && u32(zip, e - 20) === 0x07064b50) {
      const ze = u32(zip, e - 12);
      if (u32(zip, ze) === 0x06064b50) count = u32(zip, ze + 32);
    }
    return count;
  }
  return undefined;
}

/** Lỗi dừng việc duyệt tệp nén giữa chừng khi vượt giới hạn. */
class ArchiveLimit extends Error {
  constructor(
    readonly reason: string,
    readonly file = '',
  ) {
    super(reason);
  }
}

/**
 * Đọc tệp nén (zip) thành bản đồ đường dẫn (tính từ `docs/UIUX`) tới nội dung; bỏ mục thư mục. Tệp nén
 * hỏng, đường dẫn không an toàn, trùng, vượt giới hạn: ERR-PUB-02. Số mục khai báo được kiểm trước khi
 * giải nén, và việc duyệt dừng ngay khi vượt giới hạn, để một tệp nén nhỏ khai báo hàng tỉ mục không
 * giữ luồng của máy chủ. Hàm thuần.
 */
export function readDesignArchive(zip: Uint8Array): Result<Map<string, Uint8Array>> {
  const declared = declaredEntryCount(zip);
  if (declared !== undefined && declared > IMPORT_LIMITS.files)
    return fail(`tệp nén có hơn ${IMPORT_LIMITS.files} tệp`);
  if (declared !== undefined && declared * CENTRAL_ENTRY_MIN_BYTES > zip.length)
    return fail('tệp nén không đọc được (số mục khai báo vượt kích thước tệp)');
  let entries: Unzipped;
  let seen = 0;
  let total = 0;
  try {
    entries = unzipSync(zip, {
      filter: (f) => {
        // Đếm cả mục thư mục: mọi mục đều tốn một lượt duyệt.
        seen++;
        if (seen > IMPORT_LIMITS.files)
          throw new ArchiveLimit(`tệp nén có hơn ${IMPORT_LIMITS.files} tệp`);
        if (f.name.endsWith('/')) return false;
        total += f.originalSize;
        if (f.originalSize > IMPORT_LIMITS.fileBytes)
          throw new ArchiveLimit(`tệp lớn hơn ${IMPORT_LIMITS.fileBytes} byte`, f.name);
        if (total > IMPORT_LIMITS.totalBytes)
          throw new ArchiveLimit(`tệp nén lớn hơn ${IMPORT_LIMITS.totalBytes} byte khi giải nén`);
        return true;
      },
    });
  } catch (e) {
    if (e instanceof ArchiveLimit) return fail(e.reason, e.file);
    return fail(`tệp nén không đọc được (${e instanceof Error ? e.message : String(e)})`);
  }
  const out = new Map<string, Uint8Array>();
  for (const [name, bytes] of Object.entries(entries)) {
    const path = archivePath(name);
    if (path === undefined) return fail('đường dẫn không an toàn', name);
    if (out.has(path)) return fail('tệp trùng đường dẫn', name);
    if (bytes.length > IMPORT_LIMITS.fileBytes)
      return fail(`tệp lớn hơn ${IMPORT_LIMITS.fileBytes} byte`, name);
    out.set(path, bytes);
  }
  return ok(out);
}

/** Mã băm blob của git cho nội dung (SHA-1, hoặc SHA-256 khi repo dùng định dạng đối tượng đó). */
export function gitBlobHash(content: Uint8Array, algorithm: 'sha1' | 'sha256' = 'sha1'): string {
  return createHash(algorithm).update(`blob ${content.length}\0`).update(content).digest('hex');
}

/** Trạng thái hiện tại của `docs/UIUX` mà kế hoạch nhập so với. */
export interface DesignState {
  readonly screens: readonly ScreenDesign[];
  /** Tệp dưới `prototype/` (tính từ `docs/UIUX`) và mã băm blob của git. */
  readonly prototype: ReadonlyMap<string, string>;
  readonly tokens?: DesignTokensFile;
}

/** Kế hoạch ghi của một lần nhập. */
export interface DesignImportPlan {
  /** Dòng của các SCR được nhập, theo thứ tự trong `screens.yaml` mới. */
  readonly screens: readonly ScreenDesign[];
  /** Toàn bộ dòng của `screens.yaml` sau khi nhập. */
  readonly allScreens: readonly ScreenDesign[];
  /** Tệp ghi (tính từ gốc repo), chỉ tệp khác bản trong repo. */
  readonly files: readonly { readonly path: string; readonly content: Uint8Array }[];
  /** Tệp xóa (tính từ gốc repo): tệp của SCR được nhập không còn trong tệp nén. */
  readonly deletes: readonly string[];
  /** `screens.yaml` đổi. */
  readonly screensChanged: boolean;
}

const scrNumber = (code: string) => Number(code.slice(4));
const decode = (bytes: Uint8Array) => strFromU8(bytes);

/** Dòng của `screens.yaml` sau khi thay trọn các SCR `imported`, theo thứ tự mã SCR (ổn định). */
export function mergeScreens(
  current: readonly ScreenDesign[],
  imported: readonly ScreenDesign[],
): ScreenDesign[] {
  const scrs = new Set(imported.map((s) => s.scr));
  const rows = [...current.filter((s) => !scrs.has(s.scr))];
  for (const scr of scrs) {
    const at = current.findIndex((s) => s.scr === scr);
    const mine = imported.filter((s) => s.scr === scr);
    // SCR đã có: chèn vào chỗ dòng đầu của nó; SCR mới: cuối danh sách, rồi xếp theo mã.
    const pos = at < 0 ? rows.length : current.slice(0, at).filter((s) => !scrs.has(s.scr)).length;
    rows.splice(pos, 0, ...mine);
  }
  return rows
    .map((s, i) => ({ s, i }))
    .sort((a, b) => scrNumber(a.s.scr) - scrNumber(b.s.scr) || a.i - b.i)
    .map((x) => x.s);
}

/**
 * Kiểm tệp nén đã đọc (`entries`, đường dẫn tính từ `docs/UIUX`) với trạng thái hiện tại và lập kế
 * hoạch ghi. Vi phạm: ERR-PUB-02 với `reason` liệt kê (tối đa 20 dòng) và `count`. Hàm thuần.
 */
export function planImport(
  entries: ReadonlyMap<string, Uint8Array>,
  current: DesignState,
): Result<DesignImportPlan> {
  const problems: ConventionProblem[] = [];
  const add = (file: string, message: string) => problems.push({ file, message });
  const screenFiles = new Map<string, string>();
  for (const [path, bytes] of entries) {
    if (path === SCREENS_ENTRY) continue;
    if (!path.startsWith('prototype/')) {
      add(path, 'tệp ngoài quy ước (chỉ nhận screens.yaml và tệp dưới prototype/)');
      continue;
    }
    const m = SCREEN_FILE.exec(path);
    if (m && m[1] !== 'assets') {
      screenFiles.set(path, decode(bytes));
      continue;
    }
    // Tệp dùng chung: chỉ nhận khi giống hệt bản trong repo.
    const known = current.prototype.get(path);
    const algorithm = known?.length === 64 ? 'sha256' : 'sha1';
    if (known === undefined || known !== gitBlobHash(bytes, algorithm))
      add(path, 'tệp dùng chung của prototype khác bản trong repo (sửa qua tác tử soạn)');
  }
  const raw = entries.get(SCREENS_ENTRY);
  if (raw === undefined) return fail('tệp nén thiếu screens.yaml', SCREENS_ENTRY);
  const parsed = parseYamlValue(decode(raw), SCREENS_ENTRY);
  if (!parsed.ok) return fail(String(parsed.error.params['reason'] ?? 'YAML lỗi'), SCREENS_ENTRY);
  const valid = validateScreens(parsed.value ?? { screens: [] }, {
    code: IMPORT_ERROR,
    file: SCREENS_ENTRY,
  });
  if (!valid.ok) return valid;
  const rows = valid.value.screens;
  if (screenFiles.size === 0) return fail('tệp nén không có tệp màn hình nào');

  const scrs = new Set([...screenFiles.keys()].map((p) => SCREEN_FILE.exec(p)?.[1] ?? ''));
  for (const r of rows) scrs.add(r.scr);
  const imported = rows.filter((r) => scrs.has(r.scr));
  const pairs = new Set<string>();
  for (const r of imported) {
    const pair = `${r.scr}/${r.state}`;
    if (pairs.has(pair)) add(SCREENS_ENTRY, `dòng (${r.scr}, ${r.state}) lặp`);
    pairs.add(pair);
    const want = `prototype/${r.scr}/${r.state}.html`;
    if (r.file !== want) add(SCREENS_ENTRY, `dòng (${r.scr}, ${r.state}) phải trỏ tới ${want}`);
    else if (!screenFiles.has(want)) add(want, `tệp nén thiếu tệp của dòng (${r.scr}, ${r.state})`);
  }
  for (const [path, html] of screenFiles) {
    const m = SCREEN_FILE.exec(path);
    if (m && !pairs.has(`${m[1] ?? ''}/${m[2] ?? ''}`))
      add(path, 'tệp màn hình không có dòng trong screens.yaml');
    problems.push(...screenFileProblems(path, html, current.tokens));
  }
  if (problems.length > 0)
    return err(IMPORT_ERROR, {
      file: problems[0]?.file ?? '',
      reason: problems.slice(0, 20).map(describeProblem).join('; '),
      count: problems.length,
    });

  const files: { path: string; content: Uint8Array }[] = [];
  for (const path of screenFiles.keys()) {
    const bytes = entries.get(path) ?? new Uint8Array();
    const known = current.prototype.get(path);
    const algorithm = known?.length === 64 ? 'sha256' : 'sha1';
    if (known !== gitBlobHash(bytes, algorithm))
      files.push({ path: uiuxPath(path), content: bytes });
  }
  const deletes = [...current.prototype.keys()]
    .filter((p) => {
      const m = SCREEN_FILE.exec(p);
      return m !== null && scrs.has(m[1] ?? '') && !screenFiles.has(p);
    })
    .map(uiuxPath);
  const allScreens = mergeScreens(current.screens, imported);
  const same = (a: readonly ScreenDesign[], b: readonly ScreenDesign[]) =>
    JSON.stringify(a) === JSON.stringify(b);
  return ok({
    screens: allScreens.filter((s) => scrs.has(s.scr)),
    allScreens,
    files: files.sort((a, b) => (a.path < b.path ? -1 : 1)),
    deletes: deletes.sort(),
    screensChanged: !same(current.screens, allScreens),
  });
}

/** Trạng thái `docs/UIUX` tại `commitRef` cho `planImport`. */
export async function designStateAt(
  repo: Repo,
  commitRef: string,
): Promise<Result<DesignState & { readonly screensBlob?: string }>> {
  const read = await readS4Data(repo, commitRef);
  if (!read.ok) return read;
  const listed = await listFiles(repo, commitRef, [PROTOTYPE_DIR]);
  if (!listed.ok) return listed;
  const { data, blobs } = read.value;
  return ok({
    screens: data.screens,
    prototype: new Map(listed.value.map((e) => [e.path.slice(UIUX_DIR.length + 1), e.blobHash])),
    ...(data.tokens ? { tokens: data.tokens } : {}),
    ...(blobs.screens === undefined ? {} : { screensBlob: blobs.screens }),
  });
}

/** Kết quả của `importDesign`: dòng `ScreenDesign` của các SCR được nhập và commit (nếu có đổi). */
export interface ImportResult {
  readonly screens: readonly ScreenDesign[];
  readonly commit?: string;
}

/**
 * `importDesign` (mục 5.8 của DDD-04): người soạn (`document.edit`) nhập tệp nén `archive`; kiểm
 * quy ước trên đầu nhánh rồi ghi tệp màn hình và `screens.yaml` bằng một commit. Không có gì khác bản
 * trong repo thì không tạo commit.
 */
export async function importDesign(
  ctx: Pick<ProjectContext, 'commitOptions'>,
  opened: Pick<OpenedProject, 'repo'>,
  actor: Actor,
  archive: Uint8Array,
): Promise<Result<ImportResult>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const entries = readDesignArchive(archive);
  if (!entries.ok) return entries;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const state = await designStateAt(opened.repo, head.value);
  if (!state.ok) return state;
  const plan = planImport(entries.value, state.value);
  if (!plan.ok) return plan;
  const p = plan.value;
  const files = [
    ...p.files,
    ...(p.screensChanged
      ? [s4File('screens', formatScreens(p.allScreens), state.value.screensBlob)]
      : []),
  ];
  if (files.length === 0 && p.deletes.length === 0) return ok({ screens: p.screens });
  const scrs = [...new Set(p.screens.map((s) => s.scr))];
  const done = await commit(
    opened.repo,
    {
      files,
      deletes: [...p.deletes],
      message: `Nhập thiết kế ${scrs.join(', ')}`,
      trailers: { 'Sdlc-Action': 's4.import' },
      author: { name: actor.displayName, email: actor.email },
    },
    ctx.commitOptions,
  );
  return done.ok ? ok({ screens: p.screens, commit: done.value.commit }) : done;
}

// ---------------------------------------------------------------- xuất

/** Thời điểm cố định ghi vào tệp nén để hai lần xuất cùng nội dung cho cùng tệp. */
const ZIP_MTIME = new Date('2026-01-01T00:00:00Z');

/**
 * Tệp nén từ bản đồ đường dẫn (tính từ `docs/UIUX`) tới nội dung, theo thứ tự tên; cùng nội dung cho
 * cùng tệp nén. Hàm thuần.
 */
export function designArchive(files: ReadonlyMap<string, Uint8Array | string>): Uint8Array {
  const sorted = [...files].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return zipSync(
    Object.fromEntries(
      sorted.map(([path, content]) => [
        path,
        [
          typeof content === 'string' ? Buffer.from(content, 'utf8') : content,
          { mtime: ZIP_MTIME },
        ],
      ]),
    ),
    { level: 6 },
  );
}

/**
 * Xuất thiết kế tại `commitRef` (FR-S4-11): `screens.yaml` và mọi tệp của `prototype/` (cả tệp dùng
 * chung, để mở được ngoài SDLC Studio). `scrs` giới hạn tệp màn hình và dòng `screens.yaml` theo SCR.
 * Tệp xuất ra nhập lại được bằng `importDesign`.
 */
export async function exportDesign(
  repo: Repo,
  commitRef: string,
  scrs?: readonly string[],
): Promise<Result<Uint8Array>> {
  const read = await readS4Data(repo, commitRef);
  if (!read.ok) return read;
  const listed = await listFiles(repo, commitRef, [PROTOTYPE_DIR]);
  if (!listed.ok) return listed;
  const keep = scrs && scrs.length > 0 ? new Set(scrs) : undefined;
  const wanted = listed.value.filter((e) => {
    const m = SCREEN_FILE.exec(e.path.slice(UIUX_DIR.length + 1));
    return keep === undefined || m === null || m[1] === 'assets' || keep.has(m[1] ?? '');
  });
  const blobs = await readBlobs(
    repo,
    wanted.map((e) => e.blobHash),
  );
  if (!blobs.ok) return blobs;
  const screens = read.value.data.screens.filter((s) => keep === undefined || keep.has(s.scr));
  const files = new Map<string, Uint8Array | string>([[SCREENS_ENTRY, formatScreens(screens)]]);
  wanted.forEach((e, i) =>
    files.set(e.path.slice(UIUX_DIR.length + 1), blobs.value[i] ?? new Uint8Array()),
  );
  return ok(designArchive(files));
}
