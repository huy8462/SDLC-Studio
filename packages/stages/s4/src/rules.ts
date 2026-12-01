/**
 * Quy tắc của giai đoạn 4 (mục 2.2, 5.1, 5.2 và 8 của DDD-04; TSK-099). Mọi hàm ở đây là hàm thuần.
 *
 * - Đọc SRS (bảng Markdown): danh mục SCR (cột "Quyền" tách thành mức phân quyền), bảng trường của
 *   từng SCR, bảng ERR, danh sách UC, pha của FR. Cách nhận bảng giống `tools/uiux/srs.py`: bảng
 *   trường là bảng có cột "STT", "Trường" mà dòng văn bản ngay trước bắt đầu bằng mã SCR.
 * - `requiredStates` (BR-S4-21): 4 trạng thái chung cộng một trạng thái `role-<tên quyền>` cho mỗi mức
 *   phân quyền; SCR "không tải dữ liệu" bỏ `loading`, `empty`.
 * - `fieldDiff` (BR-S4-03): so tập trường của SRS với `data-field` của thiết kế theo tên đã chuẩn hóa.
 * - Đọc một tệp màn hình của prototype theo quy ước ở mục 2.2: phần tử `main[data-scr][data-state]`,
 *   `data-field`, `a[data-action]`, `data-err`, CSS nội tuyến, tài nguyên nạp từ mạng.
 */
import { allTables, columnOf, type PlainTable } from '@sdlc-studio/core/docstore';

import { BASE_STATES, DATA_LOAD_STATES, ROLE_STATE_PREFIX } from './model.js';

// ---------------------------------------------------------------- SRS

/** Một tệp SRS (bản ngôn ngữ gốc) cần đọc. */
export interface SrsText {
  readonly path: string;
  readonly text: string;
  readonly docId?: string;
}

/** Một mức phân quyền của SCR, tách từ cột "Quyền" theo dấu chấm phẩy (mục 5.1 của DDD-04). */
export interface RoleLevel {
  /** Nguyên văn phần của cột "Quyền". */
  readonly text: string;
  /** Thao tác được làm (viết thường); `*` là mọi thao tác; rỗng là chỉ xem. */
  readonly verbs: readonly string[];
  /** Quyền hệ thống được nêu. */
  readonly subject: string;
  /** Tên trạng thái thiết kế: `role-<tên quyền không dấu>`. */
  readonly state: string;
}

export interface SrsScreen {
  readonly code: string;
  readonly name: string;
  readonly purpose: string;
  /** Nguyên văn cột FR. */
  readonly fr: string;
  /** Mã FR nêu trong cột FR (khoảng `FR-S4-02 đến 06` được mở ra). */
  readonly frCodes: readonly string[];
  readonly permission: string;
  readonly levels: readonly RoleLevel[];
  /** Pha: cột "Pha" của dòng khi có, không thì pha nhỏ nhất của các FR; không xác định thì vắng. */
  readonly phase?: number;
  readonly path: string;
  readonly docId?: string;
  readonly line: number;
}

export interface SrsFieldRow {
  readonly name: string;
  readonly type: string;
  readonly required: string;
  readonly defaultValue: string;
  readonly note: string;
  readonly line: number;
}

/** Một bảng trường của màn hình nhập liệu. */
export interface SrsFieldTable {
  /** Dòng văn bản ngay trước bảng, bỏ dấu hai chấm cuối. */
  readonly title: string;
  readonly scrs: readonly string[];
  readonly path: string;
  readonly line: number;
  readonly rows: readonly SrsFieldRow[];
}

export interface SrsError {
  readonly code: string;
  readonly condition: string;
  /** Cột "Thông báo cho người dùng". */
  readonly message: string;
  readonly reaction: string;
  readonly action: string;
  readonly screens: readonly string[];
  /** Cột màn hình ghi "Mọi màn hình". */
  readonly allScreens: boolean;
  readonly path: string;
  readonly line: number;
}

export interface SrsUseCase {
  readonly code: string;
  readonly name: string;
  readonly actor: string;
  readonly frCodes: readonly string[];
  readonly phase?: number;
  readonly path: string;
  readonly line: number;
}

/** Dữ liệu của bộ SRS mà giai đoạn 4 dùng. */
export interface SrsCatalog {
  readonly screens: ReadonlyMap<string, SrsScreen>;
  readonly fieldTables: readonly SrsFieldTable[];
  readonly errors: ReadonlyMap<string, SrsError>;
  readonly useCases: ReadonlyMap<string, SrsUseCase>;
  /** Pha của từng FR (cột "Pha" của bảng FR). */
  readonly frPhases: ReadonlyMap<string, number>;
}

export const EMPTY_SRS_CATALOG: SrsCatalog = {
  screens: new Map(),
  fieldTables: [],
  errors: new Map(),
  useCases: new Map(),
  frPhases: new Map(),
};

const SCR_CODE = /SCR-\d{2,3}/g;
const FR_CODE = /FR-[A-Z0-9]{2,4}-\d{2}/g;
const FR_RANGE = /(FR-[A-Z0-9]{2,4}-)(\d{2})\s*(?:đến|to|–|—)\s*(?:FR-[A-Z0-9]{2,4}-)?(\d{2})/g;

const COLUMNS = {
  code: /^(Mã|Code)$/i,
  name: /^(Tên|Name)$/i,
  purpose: /^(Mục đích|Purpose)/i,
  fr: /^FR$/i,
  permission: /^(Quyền|Permission)/i,
  phase: /^(Pha|Phase)$/i,
  no: /^(STT|No\.?|#)$/i,
  field: /^(Trường|Field)$/i,
  type: /^(Loại|Type)$/i,
  required: /^(Bắt buộc|Mandatory|Required)$/i,
  defaultValue: /^(Mặc định|Default)$/i,
  note: /^(Kiểm tra|Validation)/i,
  condition: /^(Điều kiện phát sinh|Trigger condition)/i,
  message: /^(Thông báo cho người dùng|Message to the user)/i,
  reaction: /^(Phản ứng hệ thống|System response)/i,
  action: /^(Hành động khuyến nghị|Recommended action)/i,
  screen: /^(Màn hình|Screens?)$/i,
  actor: /^(Tác nhân|Actors?)$/i,
  mainFr: /^(FR chính|Main FRs?)$/i,
  requirement: /^(Yêu cầu|Requirement)/i,
} as const;

const cellAt = (cells: readonly string[], i: number): string => (i < 0 ? '' : (cells[i] ?? ''));

/** Mã FR trong một ô, mở các khoảng `FR-S4-02 đến 06`; giữ thứ tự, không trùng. */
export function frCodesIn(cell: string): string[] {
  const out = new Set<string>();
  for (const m of cell.matchAll(FR_RANGE)) {
    const [, prefix = '', a = '', b = ''] = m;
    const from = Number(a);
    const to = Number(b);
    if (to >= from && to - from <= 50)
      for (let n = from; n <= to; n++) out.add(`${prefix}${String(n).padStart(2, '0')}`);
  }
  for (const m of cell.match(FR_CODE) ?? []) out.add(m);
  return [...out].sort();
}

/** Pha nhỏ nhất ghi trong một ô (các số từ 0 đến 9). */
export function minPhase(cell: string): number | undefined {
  const ps = (cell.match(/\d+/g) ?? []).map(Number).filter((n) => n <= 9);
  return ps.length > 0 ? Math.min(...ps) : undefined;
}

/** Tên không dấu, viết thường, nối bằng `-` (như `slug` của `tools/uiux/srs.py`). */
export function slug(s: string): string {
  return s
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Mức phân quyền của cột "Quyền" (mục 5.1 của DDD-04): tách theo dấu chấm phẩy; phần có dấu hai chấm
 * là "thao tác: quyền"; phần có chữ "chỉ xem" là quyền chỉ xem; phần còn lại là mọi thao tác.
 */
export function roleLevels(permission: string): RoleLevel[] {
  const out: RoleLevel[] = [];
  for (const raw of permission.split(';')) {
    const part = raw.trim();
    if (part === '') continue;
    let verbs: string[];
    let subject: string;
    const colon = part.indexOf(':');
    if (colon >= 0) {
      verbs = part
        .slice(0, colon)
        .split(',')
        .map((v) => v.trim().toLowerCase());
      subject = part.slice(colon + 1);
    } else if (/chỉ xem|read[- ]only/i.test(part)) {
      verbs = [];
      subject = part;
    } else {
      verbs = ['*'];
      subject = part;
    }
    out.push({
      text: part,
      verbs,
      subject: subject.trim(),
      state: ROLE_STATE_PREFIX + slug(subject),
    });
  }
  return out;
}

/** Dòng văn bản khác rỗng ngay trước dòng `line` (đếm từ 1). */
function leadLine(lines: readonly string[], line: number): string {
  for (let i = line - 2; i >= 0; i--) {
    const l = (lines[i] ?? '').trim();
    if (l !== '') return l;
  }
  return '';
}

const isHeader = (t: PlainTable, ...cols: RegExp[]) =>
  cols.every((c, i) => c.test((t.header[i] ?? '').replace(/\*/g, '').trim()));

/** SCR của bảng trường theo dòng dẫn (như `tools/uiux/srs.py`). */
function fieldTableScrs(lead: string): string[] {
  const scope = lead.includes(' và ') || lead.includes(' and ') ? lead : (lead.split(',')[0] ?? '');
  return [...new Set(scope.match(SCR_CODE) ?? [])];
}

/** Đọc bộ SRS. Mã khai báo hai lần thì lấy lần đầu (theo thứ tự tệp truyền vào). */
export function readSrsCatalog(files: readonly SrsText[]): SrsCatalog {
  const screens = new Map<string, SrsScreen>();
  const fieldTables: SrsFieldTable[] = [];
  const errors = new Map<string, SrsError>();
  const ucRows: Omit<SrsUseCase, 'phase'>[] = [];
  const frPhases = new Map<string, number>();
  const scrRows: { row: Omit<SrsScreen, 'phase'>; phase?: number }[] = [];
  for (const file of files) {
    const lines = file.text.split('\n');
    const doc = file.docId === undefined ? {} : { docId: file.docId };
    for (const t of allTables(file.text)) {
      const h = t.header;
      if (isHeader(t, COLUMNS.code, COLUMNS.name, COLUMNS.purpose)) {
        const ci = {
          fr: columnOf(h, COLUMNS.fr),
          perm: columnOf(h, COLUMNS.permission),
          phase: columnOf(h, COLUMNS.phase),
        };
        for (const r of t.rows) {
          const code = cellAt(r.cells, 0);
          if (!/^SCR-\d{2,3}$/.test(code) || scrRows.some((s) => s.row.code === code)) continue;
          const fr = cellAt(r.cells, ci.fr);
          const permission = cellAt(r.cells, ci.perm);
          const phase = ci.phase < 0 ? undefined : minPhase(cellAt(r.cells, ci.phase));
          scrRows.push({
            row: {
              code,
              name: cellAt(r.cells, 1),
              purpose: cellAt(r.cells, 2),
              fr,
              frCodes: frCodesIn(fr),
              permission,
              levels: roleLevels(permission),
              path: file.path,
              ...doc,
              line: r.line,
            },
            ...(phase === undefined ? {} : { phase }),
          });
        }
      } else if (isHeader(t, COLUMNS.no, COLUMNS.field)) {
        const lead = leadLine(lines, t.line);
        if (!/^SCR-\d/.test(lead)) continue;
        const ci = {
          type: columnOf(h, COLUMNS.type),
          required: columnOf(h, COLUMNS.required),
          defaultValue: columnOf(h, COLUMNS.defaultValue),
          note: columnOf(h, COLUMNS.note),
        };
        fieldTables.push({
          title: lead.replace(/:\s*$/, ''),
          scrs: fieldTableScrs(lead),
          path: file.path,
          line: t.line,
          rows: t.rows.map((r) => ({
            name: cellAt(r.cells, 1),
            type: cellAt(r.cells, ci.type),
            required: cellAt(r.cells, ci.required),
            defaultValue: cellAt(r.cells, ci.defaultValue),
            note: cellAt(r.cells, ci.note),
            line: r.line,
          })),
        });
      } else if (isHeader(t, COLUMNS.code, COLUMNS.condition, COLUMNS.message)) {
        const ci = {
          reaction: columnOf(h, COLUMNS.reaction),
          action: columnOf(h, COLUMNS.action),
          screen: columnOf(h, COLUMNS.screen),
        };
        for (const r of t.rows) {
          const code = cellAt(r.cells, 0);
          if (!/^ERR-/.test(code) || errors.has(code)) continue;
          const scr = cellAt(r.cells, ci.screen);
          errors.set(code, {
            code,
            condition: cellAt(r.cells, 1),
            message: cellAt(r.cells, 2),
            reaction: cellAt(r.cells, ci.reaction),
            action: cellAt(r.cells, ci.action),
            screens: [...new Set(scr.match(SCR_CODE) ?? [])],
            allScreens: /Mọi màn hình|All screens/i.test(scr),
            path: file.path,
            line: r.line,
          });
        }
      } else if (isHeader(t, COLUMNS.code, COLUMNS.name, COLUMNS.actor)) {
        const fi = columnOf(h, COLUMNS.mainFr);
        for (const r of t.rows) {
          const code = cellAt(r.cells, 0);
          if (!/^UC-\d/.test(code) || ucRows.some((u) => u.code === code)) continue;
          ucRows.push({
            code,
            name: cellAt(r.cells, 1),
            actor: cellAt(r.cells, 2),
            frCodes: frCodesIn(cellAt(r.cells, fi)),
            path: file.path,
            line: r.line,
          });
        }
      } else if (isHeader(t, COLUMNS.code, COLUMNS.requirement)) {
        const pi = columnOf(h, COLUMNS.phase);
        if (pi < 0) continue;
        for (const r of t.rows) {
          const code = cellAt(r.cells, 0);
          const p = minPhase(cellAt(r.cells, pi));
          if (/^FR-/.test(code) && p !== undefined && !frPhases.has(code)) frPhases.set(code, p);
        }
      }
    }
  }
  const phaseOfFrs = (codes: readonly string[]): number | undefined => {
    const ps = codes.flatMap((c) => {
      const p = frPhases.get(c);
      return p === undefined ? [] : [p];
    });
    return ps.length > 0 ? Math.min(...ps) : undefined;
  };
  for (const { row, phase } of scrRows) {
    const p = phase ?? phaseOfFrs(row.frCodes);
    screens.set(row.code, { ...row, ...(p === undefined ? {} : { phase: p }) });
  }
  const useCases = new Map<string, SrsUseCase>();
  for (const u of ucRows) {
    const p = phaseOfFrs(u.frCodes);
    useCases.set(u.code, { ...u, ...(p === undefined ? {} : { phase: p }) });
  }
  return { screens, fieldTables, errors, useCases, frPhases };
}

/** Tên trường trong mọi bảng trường của SCR, theo thứ tự trong SRS. */
export function srsFieldNames(catalog: SrsCatalog, scr: string): string[] {
  return catalog.fieldTables
    .filter((t) => t.scrs.includes(scr))
    .flatMap((t) => t.rows.map((r) => r.name));
}

/** Mã ERR mà SRS gắn với SCR (cột màn hình của bảng ERR). */
export function srsErrorsOf(catalog: SrsCatalog, scr: string): SrsError[] {
  return [...catalog.errors.values()].filter((e) => e.screens.includes(scr));
}

/** Mục nằm trong phạm vi pha hiện tại; mục không xác định được pha thì luôn được xét. */
export function inPhase(item: { readonly phase?: number }, currentPhase: number): boolean {
  return item.phase === undefined || item.phase <= currentPhase;
}

// ---------------------------------------------------------------- BR-S4-21, BR-S4-03

/**
 * Trạng thái bắt buộc của một SCR (BR-S4-21): `default`, `loading`, `empty`, `error`, cộng một trạng
 * thái `role-<tên quyền>` cho mỗi mức phân quyền. `noDataLoad` (kèm lý do) bỏ `loading`, `empty`.
 */
export function requiredStates(
  levels: readonly Pick<RoleLevel, 'state'>[],
  noDataLoad = false,
): string[] {
  const skip: readonly string[] = noDataLoad ? DATA_LOAD_STATES : [];
  const out: string[] = BASE_STATES.filter((s) => !skip.includes(s));
  for (const l of levels) if (!out.includes(l.state)) out.push(l.state);
  return out;
}

/** SCR được đánh dấu "không tải dữ liệu" kèm lý do trong `screens.yaml`. */
export function isNoDataLoad(
  designs: readonly { readonly noDataLoad: boolean; readonly noDataLoadReason?: string }[],
): boolean {
  return designs.some((d) => d.noDataLoad && (d.noDataLoadReason ?? '').trim() !== '');
}

/** Chuẩn hóa tên trường để so (mục 5.2 của DDD-04): bỏ khoảng trắng đầu cuối, không phân biệt hoa thường. */
export function normFieldName(name: string): string {
  return name.normalize('NFC').trim().toLowerCase();
}

export interface FieldDiff {
  /** Trường của SRS không có trên thiết kế (`A \ B`). */
  readonly missing: readonly string[];
  /** Trường trên thiết kế không có trong SRS (`B \ A`). */
  readonly extra: readonly string[];
}

/**
 * `fieldDiff` (BR-S4-03): A là tên trường của SRS, B là giá trị `data-field` của thiết kế trạng thái
 * `default`. Trả tên nguyên văn (lần đầu xuất hiện), theo thứ tự của danh sách gốc.
 */
export function fieldDiff(
  srsFields: readonly string[],
  designFields: readonly string[],
): FieldDiff {
  const a = new Set(srsFields.map(normFieldName));
  const b = new Set(designFields.map(normFieldName));
  const pick = (list: readonly string[], other: ReadonlySet<string>) => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const name of list) {
      const k = normFieldName(name);
      if (other.has(k) || seen.has(k)) continue;
      seen.add(k);
      out.push(name.trim());
    }
    return out;
  };
  return { missing: pick(srsFields, b), extra: pick(designFields, a) };
}

/**
 * Thông báo mà màn hình hiện cho một mã ERR (CHK-S4-10): cột "Thông báo cho người dùng" sau khi bỏ
 * phần đuôi khớp `,\s*kèm .*$` (dữ liệu đi kèm hiện ở phần tử riêng).
 */
export function uiErrorMessage(message: string): string {
  return message.replace(/,\s*kèm .*$/u, '');
}

/** Gộp khoảng trắng liên tiếp thành một dấu cách và bỏ khoảng trắng đầu cuối. */
export function normText(s: string): string {
  return s.replace(/\s+/g, ' ').trim();
}

// ---------------------------------------------------------------- tệp màn hình

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  middot: '·',
  rarr: '→',
  larr: '←',
  times: '×',
  laquo: '«',
  raquo: '»',
  copy: '©',
};

/** Giải mã thực thể HTML thường gặp (`&amp;`, `&#39;`, `&#x2192;`). */
export function unescapeHtml(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m;
    }
    return NAMED_ENTITIES[e.toLowerCase()] ?? m;
  });
}

/** Bỏ thẻ HTML, giải mã thực thể, chuẩn hóa khoảng trắng. */
export function htmlText(fragment: string): string {
  return normText(unescapeHtml(fragment.replace(/<[^>]*>/g, '')));
}

interface Tag {
  readonly name: string;
  readonly attrs: ReadonlyMap<string, string>;
  /** Vị trí ký tự `<` và ngay sau `>`. */
  readonly start: number;
  readonly end: number;
}

const START_TAG =
  /<([a-zA-Z][\w-]*)((?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/g;
const ATTR = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

/** Thay chú thích và nội dung `<script>` bằng khoảng trắng, giữ nguyên vị trí và số dòng. */
function maskHtml(html: string): string {
  const blank = (s: string) => s.replace(/[^\n]/g, ' ');
  return html
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(
      /(<script\b[^>]*>)([\s\S]*?)(<\/script\s*>)/gi,
      (_m, a: string, b: string, c: string) => a + blank(b) + c,
    );
}

function tagsOf(masked: string): Tag[] {
  const out: Tag[] = [];
  for (const m of masked.matchAll(START_TAG)) {
    const attrs = new Map<string, string>();
    for (const a of (m[2] ?? '').matchAll(ATTR)) {
      const name = (a[1] ?? '').toLowerCase();
      if (!attrs.has(name)) attrs.set(name, unescapeHtml(a[2] ?? a[3] ?? a[4] ?? ''));
    }
    out.push({
      name: (m[1] ?? '').toLowerCase(),
      attrs,
      start: m.index,
      end: m.index + m[0].length,
    });
  }
  return out;
}

/** Hàm đổi vị trí ký tự thành số dòng (đếm từ 1). */
export function lineIndex(text: string): (offset: number) => number {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) starts.push(i + 1);
  return (offset) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if ((starts[mid] ?? 0) <= offset) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
}

/** Nội dung bên trong phần tử bắt đầu ở `tag`, tính cả phần tử lồng cùng tên. */
function innerHtml(masked: string, html: string, tag: Tag): string {
  const re = new RegExp(`<(/?)${tag.name}\\b[^>]*>`, 'gi');
  re.lastIndex = tag.end;
  let depth = 1;
  for (let m = re.exec(masked); m !== null; m = re.exec(masked)) {
    if (m[0].endsWith('/>')) continue;
    depth += m[1] === '/' ? -1 : 1;
    if (depth === 0) return html.slice(tag.end, m.index);
  }
  return html.slice(tag.end);
}

export interface HtmlAt {
  readonly line: number;
}

/** Một khối CSS nội tuyến: thuộc tính `style` hoặc phần tử `<style>`. */
export interface InlineCss extends HtmlAt {
  readonly css: string;
  readonly kind: 'attribute' | 'element';
}

/** Kết quả đọc một tệp màn hình theo quy ước ở mục 2.2 của DDD-04. */
export interface ScreenHtml {
  /** Phần tử `main` đầu tiên có `data-scr`. */
  readonly main?: { readonly scr: string; readonly state?: string; readonly line: number };
  readonly fields: readonly (HtmlAt & { readonly name: string })[];
  readonly actions: readonly (HtmlAt & { readonly action: string; readonly href?: string })[];
  readonly errors: readonly (HtmlAt & { readonly code: string; readonly text: string })[];
  readonly styles: readonly InlineCss[];
  /** Thuộc tính `src`, `href` trỏ ra mạng (`http:`, `https:`, `//`). */
  readonly remote: readonly (HtmlAt & { readonly attr: string; readonly url: string })[];
}

const REMOTE = /^\s*(?:https?:)?\/\//i;

/** Đọc một tệp màn hình của prototype. */
export function parseScreenHtml(html: string): ScreenHtml {
  const masked = maskHtml(html);
  const lineOf = lineIndex(html);
  const tags = tagsOf(masked);
  let main: ScreenHtml['main'];
  const fields: { name: string; line: number }[] = [];
  const actions: { action: string; href?: string; line: number }[] = [];
  const errors: { code: string; text: string; line: number }[] = [];
  const styles: InlineCss[] = [];
  const remote: { attr: string; url: string; line: number }[] = [];
  for (const tag of tags) {
    const line = lineOf(tag.start);
    const a = tag.attrs;
    const scr = a.get('data-scr');
    if (main === undefined && tag.name === 'main' && scr !== undefined) {
      const state = a.get('data-state');
      main = { scr, ...(state === undefined ? {} : { state }), line };
    }
    const field = a.get('data-field');
    if (field !== undefined) fields.push({ name: field, line });
    const action = a.get('data-action');
    if (tag.name === 'a' && action !== undefined) {
      const href = a.get('href');
      actions.push({ action, ...(href === undefined ? {} : { href }), line });
    }
    const err = a.get('data-err');
    if (err !== undefined)
      errors.push({ code: err, text: htmlText(innerHtml(masked, html, tag)), line });
    const style = a.get('style');
    if (style !== undefined) styles.push({ css: style, kind: 'attribute', line });
    if (tag.name === 'style') {
      const css = innerHtml(masked, html, tag);
      styles.push({ css, kind: 'element', line: lineOf(tag.end) });
    }
    for (const attr of ['src', 'href'] as const) {
      const url = a.get(attr);
      if (url !== undefined && REMOTE.test(url)) remote.push({ attr, url, line });
    }
  }
  return {
    ...(main === undefined ? {} : { main }),
    fields,
    actions,
    errors,
    styles,
    remote,
  };
}

/** Tệp màn hình theo quy ước `prototype/<SCR>/<trạng thái>.html` (tính từ `docs/UIUX`). */
export const SCREEN_FILE = /^prototype\/([^/]+)\/([^/]+)\.html$/;

/** Tệp là một tệp màn hình (không tính `prototype/index.html` và thư mục `assets/`). */
export function isScreenFile(file: string): boolean {
  const m = SCREEN_FILE.exec(file);
  return m !== null && m[1] !== 'assets';
}
