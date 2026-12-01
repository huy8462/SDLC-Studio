/**
 * Quy tắc của giai đoạn 2 (mục 3.3, 5 của DDD-02; TSK-083): bộ đọc bảng `readSpecTables` cho FR, BR,
 * NFR, ERR; bảng phạm vi theo pha; nhãn Phạm vi, KHI, THÌ của BR; chỉ tiêu đo được của NFR; bảng trường
 * của SCR. Tên cột so khớp không phân biệt hoa thường, nhận cả tên tiếng Việt và tiếng Anh. Mọi hàm là
 * hàm thuần trên văn bản.
 */
import { allTables, columnOf, declaredTables, isBlankCell, type TableRow } from './text.js';

/** Mẫu tên cột của các bảng đặc tả. */
export const COLUMNS = {
  code: /^(mã|code|id)$/i,
  statement: /^(yêu cầu|requirement|mô tả|description)$/i,
  brq: /^(brq nguồn|brq|source brqs?|brqs?)$/i,
  priority: /^(ưu tiên|priority)$/i,
  phase: /^(pha|phase)$/i,
  parent: /^(cha|brq cha|parent|parent brq)$/i,
  /** Cột tên của BR khi bảng có cột điều kiện riêng ("Quy tắc" của template là tên). */
  brName: /^(tên|name|quy tắc|rule)$/i,
  /** Cột quy tắc có nhãn Phạm vi, KHI, THÌ. */
  brCondition: /^(điều kiện|conditions?)/i,
  brRule: /^(quy tắc|rule)/i,
  result: /^(kết quả|result)/i,
  target: /^(chỉ tiêu|target|measure)/i,
  field: /^(trường|field)$/i,
  fieldType: /^(loại|type)$/i,
  fieldCheck: /^(kiểm tra|validation|checks?)/i,
} as const;

/** Ba giá trị ưu tiên (MoSCoW không có Won't). */
export const PRIORITIES = ['bắt buộc', 'nên có', 'tùy chọn', 'must', 'should', 'could'] as const;
export const MUST = new Set(['bắt buộc', 'must']);

export const normPriority = (s: string | undefined) =>
  (s ?? '').replace(/\*/g, '').trim().toLowerCase();

/** Pha mặc định khi SRS không có bảng phạm vi theo pha (Pha 0 đến Pha 4 của sản phẩm). */
export const DEFAULT_SCOPE_PHASES: readonly number[] = [0, 1, 2, 3, 4];

const cell = (row: TableRow, i: number) => (i < 0 ? '' : (row.cells[i] ?? '').trim());
const CODE_IN = (prefix: string) => new RegExp(`\\b${prefix}-[A-Z0-9]+(?:-[A-Z0-9]+)*\\b`, 'g');

/** Mã có tiền tố `prefix` trong một ô. */
export function codesIn(text: string | undefined, prefix: string): string[] {
  return [...(text ?? '').matchAll(CODE_IN(prefix))].map((m) => m[0]);
}

/** Số nguyên trong ô pha ("1", "0, 1", "Pha 2"). */
export function phasesIn(text: string | undefined): number[] {
  return [...(text ?? '').matchAll(/\d+/g)].map((m) => Number(m[0]));
}

export interface FrRow {
  readonly code: string;
  readonly line: number;
  /** Dòng tiêu đề của bảng chứa dòng. */
  readonly tableLine: number;
  readonly statement: string;
  readonly brqs: readonly string[];
  readonly priority: string;
  readonly phase: string;
  /** Bảng không có cột BRQ nguồn, ưu tiên hoặc pha. */
  readonly missingColumns: readonly string[];
}

export interface BrRow {
  readonly code: string;
  readonly line: number;
  readonly name: string;
  readonly rule: string;
  readonly result: string;
}

export interface NfrRow {
  readonly code: string;
  readonly line: number;
  readonly statement: string;
  readonly target: string;
  readonly phase: string;
}

export interface ErrRow {
  readonly code: string;
  readonly line: number;
}

export interface BrqRow {
  readonly code: string;
  readonly line: number;
  readonly priority: string;
  readonly phase: string;
  /** BRQ cha (cột "Cha"). */
  readonly parents: readonly string[];
}

export interface SpecTables {
  readonly fr: readonly FrRow[];
  readonly br: readonly BrRow[];
  readonly nfr: readonly NfrRow[];
  readonly err: readonly ErrRow[];
}

const codeOf = (row: TableRow, header: readonly string[], prefix: string) => {
  const i = columnOf(header, COLUMNS.code);
  const c = cell(row, i < 0 ? 0 : i);
  return new RegExp(`^${prefix}-[A-Z0-9]`).test(c) ? c : undefined;
};

/** `readSpecTables`: các dòng FR, BR, NFR, ERR của một tệp SRS. */
export function readSpecTables(text: string): SpecTables {
  const fr: FrRow[] = [];
  const br: BrRow[] = [];
  const nfr: NfrRow[] = [];
  const err: ErrRow[] = [];
  for (const t of declaredTables(text)) {
    const h = t.header;
    if (t.kind === 'FR') {
      const brq = columnOf(h, COLUMNS.brq);
      const priority = columnOf(h, COLUMNS.priority);
      const phase = columnOf(h, COLUMNS.phase);
      const missingColumns = [
        ...(brq < 0 ? ['BRQ nguồn'] : []),
        ...(priority < 0 ? ['Ưu tiên'] : []),
        ...(phase < 0 ? ['Pha'] : []),
      ];
      for (const r of t.rows) {
        const code = codeOf(r, h, 'FR');
        if (!code) continue;
        fr.push({
          code,
          line: r.line,
          tableLine: t.line,
          statement: cell(r, columnOf(h, COLUMNS.statement)),
          brqs: codesIn(cell(r, brq), 'BRQ'),
          priority: cell(r, priority),
          phase: cell(r, phase),
          missingColumns,
        });
      }
    } else if (t.kind === 'BR') {
      const condition = columnOf(h, COLUMNS.brCondition);
      const rule = condition >= 0 ? condition : columnOf(h, COLUMNS.brRule);
      const name = condition >= 0 ? columnOf(h, COLUMNS.brName) : columnOf(h, /^(tên|name)$/i);
      for (const r of t.rows) {
        const code = codeOf(r, h, 'BR');
        if (!code) continue;
        br.push({
          code,
          line: r.line,
          name: cell(r, name),
          rule: cell(r, rule),
          result: cell(r, columnOf(h, COLUMNS.result)),
        });
      }
    } else if (t.kind === 'NFR') {
      for (const r of t.rows) {
        const code = codeOf(r, h, 'NFR');
        if (!code) continue;
        nfr.push({
          code,
          line: r.line,
          statement: cell(r, columnOf(h, COLUMNS.statement)),
          target: cell(r, columnOf(h, COLUMNS.target)),
          phase: cell(r, columnOf(h, COLUMNS.phase)),
        });
      }
    } else if (t.kind === 'ERR') {
      for (const r of t.rows) {
        const code = codeOf(r, h, 'ERR');
        if (code) err.push({ code, line: r.line });
      }
    }
  }
  return { fr, br, nfr, err };
}

/** Dòng BRQ của một tệp BRD: ưu tiên và pha (đầu vào của CHK-S2-01). */
export function readBrqRows(text: string): BrqRow[] {
  return declaredTables(text)
    .filter((t) => t.kind === 'BRQ')
    .flatMap((t) =>
      t.rows.flatMap((r) => {
        const code = codeOf(r, t.header, 'BRQ');
        return code
          ? [
              {
                code,
                line: r.line,
                priority: cell(r, columnOf(t.header, COLUMNS.priority)),
                phase: cell(r, columnOf(t.header, COLUMNS.phase)),
                parents: codesIn(cell(r, columnOf(t.header, COLUMNS.parent)), 'BRQ'),
              },
            ]
          : [];
      }),
    );
}

/**
 * BRQ được phủ: có FR liên kết lên nó, hoặc lên một BRQ con cháu của nó (BRQ cha của BRD tổng quan
 * được phủ qua BRQ chi tiết).
 */
export function coveredBrqs(rows: readonly BrqRow[], linked: ReadonlySet<string>): Set<string> {
  const out = new Set(linked);
  let changed = true;
  while (changed) {
    changed = false;
    for (const r of rows) {
      if (!out.has(r.code)) continue;
      for (const p of r.parents) {
        if (!out.has(p)) {
          out.add(p);
          changed = true;
        }
      }
    }
  }
  return out;
}

/**
 * Pha thuộc phạm vi của SRS: dòng của bảng có cột đầu "Pha" và ô đầu dạng "0. Nền móng" (bảng phạm vi
 * theo pha của SRS tổng quan). Không có bảng nào thì Pha 0 đến Pha 4.
 */
export function scopePhases(texts: readonly string[]): number[] {
  const out = new Set<number>();
  for (const text of texts) {
    for (const t of allTables(text)) {
      if (!COLUMNS.phase.test((t.header[0] ?? '').replace(/\*/g, '').trim())) continue;
      for (const r of t.rows) {
        const m = /^(?:Pha\s+|Phase\s+)?(\d+)\s*[.:]/i.exec(cell(r, 0));
        if (m?.[1]) out.add(Number(m[1]));
      }
    }
  }
  return out.size > 0 ? [...out].sort((a, b) => a - b) : [...DEFAULT_SCOPE_PHASES];
}

/** Bảng phạm vi theo pha (để hiện trên SCR-32) và các pha của bảng, theo thứ tự. */
export interface ScopeTable {
  readonly header: readonly string[];
  readonly rows: readonly (readonly string[])[];
  readonly phases: readonly { readonly no: number; readonly label: string }[];
}

/** Bảng phạm vi theo pha đầu tiên tìm thấy trong `texts`; không có thì `undefined`. */
export function scopeTable(texts: readonly string[]): ScopeTable | undefined {
  for (const text of texts) {
    for (const t of allTables(text)) {
      if (!COLUMNS.phase.test((t.header[0] ?? '').replace(/\*/g, '').trim())) continue;
      const phases = t.rows.flatMap((r) => {
        const label = cell(r, 0);
        const m = /^(?:Pha\s+|Phase\s+)?(\d+)\s*[.:]/i.exec(label);
        return m?.[1] ? [{ no: Number(m[1]), label }] : [];
      });
      if (phases.length > 0) return { header: t.header, rows: t.rows.map((r) => r.cells), phases };
    }
  }
  return undefined;
}

/** Dòng ghi mã `code` kèm "Không áp dụng: <lý do>" (miễn CHK-S2-01). */
export function notApplicableLine(text: string, code: string): number | undefined {
  const re = new RegExp(
    `(?<![\\w-])${code}(?![\\w-]).*(?:Không áp dụng|Not applicable)\\s*:\\s*\\S|(?:Không áp dụng|Not applicable)\\s*:.*(?<![\\w-])${code}(?![\\w-])`,
    'iu',
  );
  const i = text.split('\n').findIndex((l) => re.test(l));
  return i < 0 ? undefined : i + 1;
}

// ---------------------------------------------------------------------------------------------
// BR: nhãn Phạm vi, KHI, THÌ (CHK-S2-06)

const LABELS = [
  { name: 'Phạm vi', re: /(?<![\p{L}\p{N}])(?:Phạm vi|Scope)\s*:/u },
  { name: 'KHI', re: /(?<![\p{L}\p{N}])(?:KHI|WHEN)(?![\p{L}\p{N}])/u },
  { name: 'THÌ', re: /(?<![\p{L}\p{N}])(?:THÌ|THEN)(?![\p{L}\p{N}])/u },
] as const;
const NEXT_LABEL =
  /(?<![\p{L}\p{N}])(?:Phạm vi\s*:|Scope\s*:|KHI|WHEN|THÌ|THEN|NGOẠI LỆ|EXCEPTION)(?![\p{L}\p{N}])/u;

/** BR được miễn CHK-S2-06: giữ nguyên từ BRD ở dạng làm rõ. */
export const isClarifyBr = (name: string) => /\((làm rõ|clarify|clarification)\)/i.test(name);

/** Nhãn thiếu hoặc có nhãn mà phần sau trống, theo thứ tự Phạm vi, KHI, THÌ. */
export function ruleLabelProblems(rule: string): string[] {
  const out: string[] = [];
  for (const l of LABELS) {
    const m = l.re.exec(rule);
    if (!m) {
      out.push(`thiếu nhãn ${l.name}`);
      continue;
    }
    const rest = rule.slice(m.index + m[0].length);
    const end = NEXT_LABEL.exec(rest);
    const body = (end ? rest.slice(0, end.index) : rest).replace(/[\s.,;:]+/g, '');
    if (body === '') out.push(`phần sau nhãn ${l.name} trống`);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// NFR: chỉ tiêu đo được (CHK-S2-04)

/** Danh mục đơn vị đo của NFR (vi, en); chữ so không phân biệt hoa thường. */
export const NFR_UNITS: readonly string[] = [
  '%',
  'ms',
  's',
  'giây',
  'phút',
  'giờ',
  'ngày',
  'tuần',
  'tháng',
  'năm',
  'lần',
  'lượt',
  'mã',
  'liên kết',
  'tệp',
  'tài liệu',
  'trang',
  'mục',
  'ký tự',
  'dòng',
  'người dùng',
  'dự án',
  'phiên',
  'yêu cầu',
  'lỗi',
  'vi phạm',
  'khác biệt',
  'commit',
  'kết nối',
  'kb',
  'mb',
  'gb',
  'tb',
  'byte',
  'đồng',
  'usd',
  'sec',
  'second',
  'seconds',
  'minute',
  'minutes',
  'hour',
  'hours',
  'day',
  'days',
  'week',
  'weeks',
  'month',
  'months',
  'year',
  'years',
  'times',
  'codes',
  'links',
  'files',
  'documents',
  'pages',
  'items',
  'characters',
  'lines',
  'users',
  'projects',
  'sessions',
  'requests',
  'errors',
  'violations',
  'differences',
  'commits',
  'connections',
  'bytes',
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const UNIT_RE = new RegExp(
  `\\d(?:[\\d.,]*\\d)?\\s*(?:${[...NFR_UNITS]
    .sort((a, b) => b.length - a.length)
    .map(escape)
    .join('|')})(?![\\p{L}\\p{N}])`,
  'iu',
);
const PENDING = /\((?:chờ xác nhận|to be confirmed|pending confirmation), Open item (\d+)\)/giu;

/** Chỉ tiêu có số kèm một đơn vị của danh mục. */
export const hasMeasuredTarget = (target: string) => UNIT_RE.test(target);

/** Số `n` của các chuỗi "(chờ xác nhận, Open item n)" trong văn bản. */
export function pendingOpenItems(text: string): number[] {
  return [...text.matchAll(PENDING)].map((m) => Number(m[1]));
}

/** Lý do chỉ tiêu NFR không đạt CHK-S2-04; đạt thì `undefined`. */
export function nfrTargetProblem(
  target: string,
  openItems: ReadonlySet<number>,
): string | undefined {
  if (hasMeasuredTarget(target)) return undefined;
  const pending = pendingOpenItems(target);
  if (pending.length === 0) return 'chỉ tiêu không có số kèm đơn vị đo, cũng không chờ xác nhận';
  const unknown = pending.filter((n) => !openItems.has(n));
  if (unknown.length > 0)
    return `Open item ${unknown.join(', ')} không có trong danh sách điểm mở của SRS`;
  return undefined;
}

// ---------------------------------------------------------------------------------------------
// Bảng trường của SCR (CHK-S2-08)

export interface FieldRowProblem {
  readonly line: number;
  readonly field: string;
  readonly missing: readonly string[];
}

/** Dòng của bảng trường (cột Trường, Loại, Kiểm tra) có cột Loại hoặc Kiểm tra trống. */
export function fieldTableProblems(text: string): FieldRowProblem[] {
  const out: FieldRowProblem[] = [];
  for (const t of allTables(text)) {
    const f = columnOf(t.header, COLUMNS.field);
    const type = columnOf(t.header, COLUMNS.fieldType);
    const check = columnOf(t.header, COLUMNS.fieldCheck);
    if (f < 0 || type < 0 || check < 0) continue;
    for (const r of t.rows) {
      // Dòng nhóm: chỉ có ô đầu.
      if (r.cells.slice(1).every((c) => isBlankCell(c))) continue;
      const missing = [
        ...(isBlankCell(r.cells[type]) ? ['Loại'] : []),
        ...(isBlankCell(r.cells[check]) ? ['Kiểm tra'] : []),
      ];
      if (missing.length > 0) out.push({ line: r.line, field: cell(r, f), missing });
    }
  }
  return out;
}
