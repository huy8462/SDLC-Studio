/**
 * Quy tắc của phần thiết kế test giai đoạn 6 (mục 3.3, 5.1 của DDD-06; FR-S6-01 đến FR-S6-05,
 * BR-S6-21; TSK-106). Mọi hàm ở đây là hàm thuần trên văn bản hoặc dữ liệu đã đọc:
 *
 * 1. Bảng TC 9 cột sau `<!-- sdlc:table declares=TC -->`: mã; yêu cầu nguồn; điều kiện trước; dữ liệu;
 *    các bước; kết quả mong đợi; loại; cách chạy; ưu tiên (FR-S6-01).
 * 2. Đếm `G` (số ngưỡng trong điều kiện KHI) và `N` (số NGOẠI LỆ) của một BR, số TC tối thiểu
 *    `1 + 2 × G + N`, cặp giá trị biên của từng ngưỡng (BR-S6-21, FR-S6-02).
 * 3. TC từ ví dụ số: khối `sdlc-example` của SRS và TC loại "ví dụ số" chép đúng biến, kết quả
 *    (FR-S6-03).
 * 4. TC từ API: một TC luồng đúng, một TC cho mỗi trường bắt buộc bị thiếu, một TC cho mỗi mã lỗi
 *    (FR-S6-04).
 * 5. Quét dữ liệu giả của tệp `test-data`: có `sample: true`, không có dữ liệu cá nhân theo mẫu của gói
 *    miền và không có bí mật (FR-S6-05, NFR-02).
 *
 * Cách đếm theo đúng mục 5.1 của DDD-06: `G` là số lần xuất hiện của một phép so với một số (hoặc một
 * tham số viết hoa như `N`) trong đoạn từ KHI tới THÌ, trên các cụm "lớn hơn", "nhỏ hơn", "bằng",
 * "từ ... đến" và các dấu `>`, `<`, `≥`, `≤`, `=`; "lớn hơn hoặc bằng" là một phép so; "từ A đến B" là
 * hai ngưỡng (hai đầu khoảng). `N` là số cụm "NGOẠI LỆ:" (có dấu hai chấm, để câu nhắc tới khái niệm
 * NGOẠI LỆ không bị đếm). Đây là sàn để kiểm; người soạn sửa trong `br-thresholds.yaml`.
 */
import {
  allTables,
  columnOf,
  declaredTables,
  isBlankCell,
  proseMask,
  type TableRow,
} from '@sdlc-studio/core/docstore';
import { parseYamlValue } from '@sdlc-studio/core/kernel';

import type { BrThreshold } from './model.js';

// ---------------------------------------------------------------- tiện ích chung

const nfc = (s: string) => s.normalize('NFC');
const clean = (s: string) => nfc(s).replace(/\*\*/g, '').replace(/`/g, '').trim();
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Mã yêu cầu mà một TC được liên kết lên (mục 3.3 của DDD-06; sổ loại mã: TC lên FR, BR, SCR, API). */
export const TC_SOURCE_KINDS = ['FR', 'BR', 'SCR', 'API'] as const;
export type TcSourceKind = (typeof TC_SOURCE_KINDS)[number];

const SOURCE_CODE = /(?<![A-Z0-9-])(?:FR|BR|SCR|API)-[A-Z0-9]+(?:-[A-Z0-9]+)*(?![A-Z0-9-])/g;
const TC_ROW_CODE = /^TC(?:-[A-Z0-9]+)+$/;

/** Mã FR, BR, SCR, API trong một ô, theo thứ tự gặp, không lặp. */
export function sourceCodesIn(cell: string): string[] {
  return [...new Set(nfc(cell).match(SOURCE_CODE) ?? [])];
}

/**
 * Mã loại `prefix` trong một ô, kể cả khoảng "ERR-AIC-01 đến ERR-AIC-05" hoặc "FR-TRC-01 đến 04"
 * (mở rộng đủ các mã ở giữa, giữ số chữ số).
 */
export function expandCodes(cell: string, prefix: string): string[] {
  const out: string[] = [];
  const add = (c: string) => {
    if (!out.includes(c)) out.push(c);
  };
  const p = escapeRe(prefix);
  const range = new RegExp(
    `(${p}(?:-[A-Z0-9]+)*-)(\\d+)\\s*(?:đến|to|–|-)\\s*(?:${p}(?:-[A-Z0-9]+)*-)?(\\d+)(?![\\d])`,
    'g',
  );
  let rest = nfc(cell);
  for (const m of rest.matchAll(range)) {
    const stem = m[1] ?? '';
    const from = Number(m[2]);
    const to = Number(m[3]);
    const width = (m[2] ?? '').length;
    if (to >= from && to - from <= 200)
      for (let n = from; n <= to; n++) add(`${stem}${String(n).padStart(width, '0')}`);
  }
  rest = rest.replace(range, ' ');
  for (const m of rest.matchAll(new RegExp(`(?<![A-Z0-9-])${p}(?:-[A-Z0-9]+)+(?![A-Z0-9-])`, 'g')))
    add(m[0]);
  return out;
}

/** Chuẩn hóa chuỗi số: bỏ dấu ngăn nghìn, dấu phẩy thập phân thành dấu chấm, bỏ khoảng trắng. */
export function normalizeNumber(raw: string | number): string {
  if (typeof raw === 'number') return String(raw);
  const s = raw.replace(/[\s\u00a0%]/g, '').replace(/^−/, '-');
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  if (lastDot >= 0 && lastComma >= 0)
    return lastComma > lastDot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  if (lastComma >= 0)
    return (s.match(/,/g) ?? []).length > 1 ? s.replace(/,/g, '') : s.replace(',', '.');
  if ((s.match(/\./g) ?? []).length > 1) return s.replace(/\./g, '');
  // Một dấu chấm kèm đúng ba chữ số sau là dấu ngăn nghìn kiểu Việt ("1.000").
  if (/^-?\d{1,3}\.\d{3}$/.test(s)) return s.replace('.', '');
  return s;
}

/** Giá trị số của một chuỗi số đã chuẩn hóa; không phải số thì `undefined`. */
function numeric(raw: string | number): number | undefined {
  const s = normalizeNumber(raw);
  if (!/^-?\d+(?:\.\d+)?$/.test(s)) return undefined;
  return Number(s);
}

// ---------------------------------------------------------------- bảng TC (FR-S6-01)

export const TC_KINDS = ['positive', 'boundary', 'exception', 'example', 'api', 'ui'] as const;
export type TcKind = (typeof TC_KINDS)[number];
export const TC_RUN_MODES = ['auto', 'manual'] as const;
export type TcRunMode = (typeof TC_RUN_MODES)[number];
export const TC_PRIORITIES = ['must', 'should', 'could'] as const;
export type TcPriority = (typeof TC_PRIORITIES)[number];

/** Nhãn tiếng Việt (dùng trong thông báo của CHK). */
export const TC_KIND_LABEL: Readonly<Record<TcKind, string>> = {
  positive: 'thuận',
  boundary: 'biên',
  exception: 'ngoại lệ',
  example: 'ví dụ số',
  api: 'API',
  ui: 'giao diện',
};
export const TC_RUN_LABEL: Readonly<Record<TcRunMode, string>> = {
  auto: 'tự động',
  manual: 'thủ công',
};
export const TC_PRIORITY_LABEL: Readonly<Record<TcPriority, string>> = {
  must: 'Bắt buộc',
  should: 'Nên có',
  could: 'Có thể có',
};

const KIND_WORDS: readonly (readonly [RegExp, TcKind])[] = [
  [/^(thuận|luồng chính|luồng đúng|positive|happy path|main flow)$/, 'positive'],
  [/^(biên|giá trị biên|boundary)$/, 'boundary'],
  [/^(ngoại lệ|lỗi|âm tính|exception|negative|error)$/, 'exception'],
  [/^(ví dụ số|ví dụ|numeric example|example)$/, 'example'],
  [/^(api)$/, 'api'],
  [/^(giao diện|màn hình|ui|screen)$/, 'ui'],
];
const RUN_WORDS: readonly (readonly [RegExp, TcRunMode])[] = [
  [/^(tự động|automated|automatic|auto)$/, 'auto'],
  [/^(thủ công|manual)$/, 'manual'],
];
const PRIORITY_WORDS: readonly (readonly [RegExp, TcPriority])[] = [
  [/^(bắt buộc|must|must have|p1)$/, 'must'],
  [/^(nên có|should|should have|p2)$/, 'should'],
  [/^(có thể có|tùy chọn|tuỳ chọn|could|could have|optional|p3)$/, 'could'],
];

function pick<T>(words: readonly (readonly [RegExp, T])[], cell: string): T | undefined {
  const c = clean(cell).toLocaleLowerCase('vi').replace(/\s+/g, ' ');
  return words.find(([re]) => re.test(c))?.[1];
}

export const parseTcKind = (cell: string) => pick(KIND_WORDS, cell);
export const parseTcRunMode = (cell: string) => pick(RUN_WORDS, cell);
export const parseTcPriority = (cell: string) => pick(PRIORITY_WORDS, cell);

/** 9 cột của bảng TC theo thứ tự của mục 3.3 của DDD-06; tiêu đề nhận cả tiếng Việt và tiếng Anh. */
export const TC_COLUMNS = {
  code: /^(mã|mã tc|code|id|tc)$/i,
  sources: /^(yêu cầu nguồn|mã yêu cầu( nguồn)?|source requirements?|requirements?|source)$/i,
  precondition: /^(điều kiện trước|điều kiện tiên quyết|preconditions?)$/i,
  data: /^(dữ liệu|dữ liệu kiểm thử|test data|data)$/i,
  steps: /^(các bước|bước|steps)$/i,
  expected: /^(kết quả mong đợi|expected( results?)?)$/i,
  kind: /^(loại|type|kind)$/i,
  run: /^(cách chạy|execution|run mode|how to run)$/i,
  priority: /^(ưu tiên|priority)$/i,
} as const;
export type TcColumn = keyof typeof TC_COLUMNS;
export const TC_COLUMN_NAMES = Object.keys(TC_COLUMNS) as TcColumn[];

/** Tiêu đề tiếng Việt của từng cột (thông báo, bộ sinh). */
export const TC_COLUMN_LABEL: Readonly<Record<TcColumn, string>> = {
  code: 'Mã',
  sources: 'Yêu cầu nguồn',
  precondition: 'Điều kiện trước',
  data: 'Dữ liệu',
  steps: 'Các bước',
  expected: 'Kết quả mong đợi',
  kind: 'Loại',
  run: 'Cách chạy',
  priority: 'Ưu tiên',
};

/** Một TC đọc từ bảng. Giá trị phân loại vắng khi ô không thuộc danh sách cho phép. */
export interface TestCase {
  readonly code: string;
  readonly sources: readonly string[];
  readonly precondition: string;
  readonly data: string;
  readonly steps: string;
  readonly expected: string;
  readonly kind?: TcKind;
  readonly run?: TcRunMode;
  readonly priority?: TcPriority;
  /** Ô gốc của ba cột phân loại, để báo giá trị lạ. */
  readonly kindText: string;
  readonly runText: string;
  readonly priorityText: string;
  readonly line: number;
}

/** Một bảng TC: dòng đã đọc và cột còn thiếu so với 9 cột. */
export interface TcTable {
  readonly line: number;
  readonly missingColumns: readonly TcColumn[];
  readonly cases: readonly TestCase[];
}

function rowToCase(r: TableRow, idx: Readonly<Record<TcColumn, number>>): TestCase | undefined {
  const cell = (c: TcColumn) => (idx[c] < 0 ? '' : clean(r.cells[idx[c]] ?? ''));
  const code = cell('code');
  if (!TC_ROW_CODE.test(code)) return undefined;
  const kind = parseTcKind(cell('kind'));
  const run = parseTcRunMode(cell('run'));
  const priority = parseTcPriority(cell('priority'));
  return {
    code,
    sources: sourceCodesIn(cell('sources')),
    precondition: cell('precondition'),
    data: cell('data'),
    steps: cell('steps'),
    expected: cell('expected'),
    ...(kind ? { kind } : {}),
    ...(run ? { run } : {}),
    ...(priority ? { priority } : {}),
    kindText: cell('kind'),
    runText: cell('run'),
    priorityText: cell('priority'),
    line: r.line,
  };
}

/** Các bảng TC của một tệp (bảng `declares=TC`). Cột mã vắng thì lấy cột đầu. */
export function readTcTables(text: string): TcTable[] {
  return declaredTables(nfc(text))
    .filter((t) => t.kind === 'TC')
    .map((t) => {
      const header = t.header.map(clean);
      const idx = Object.fromEntries(
        TC_COLUMN_NAMES.map((c) => [c, columnOf(header, TC_COLUMNS[c])]),
      ) as Record<TcColumn, number>;
      const missingColumns = TC_COLUMN_NAMES.filter((c) => idx[c] < 0);
      if (idx.code < 0) idx.code = 0;
      return {
        line: t.line,
        missingColumns: missingColumns.filter((c) => c !== 'code'),
        cases: t.rows.flatMap((r) => rowToCase(r, idx) ?? []),
      };
    });
}

/** Mọi TC của một tệp. */
export function readTestCases(text: string): TestCase[] {
  return readTcTables(text).flatMap((t) => t.cases);
}

/** Chỗ một TC chưa đủ cấu trúc của FR-S6-01 (ô trống, giá trị phân loại lạ, không có mã nguồn). */
export function tcStructureProblems(tc: TestCase): string[] {
  const out: string[] = [];
  if (tc.sources.length === 0) out.push('cột Yêu cầu nguồn không có mã FR, BR, SCR hoặc API');
  for (const c of ['precondition', 'data', 'steps', 'expected'] as const)
    if (isBlankCell(tc[c])) out.push(`cột ${TC_COLUMN_LABEL[c]} trống`);
  if (!tc.kind)
    out.push(`loại "${tc.kindText}" không thuộc: ${Object.values(TC_KIND_LABEL).join(', ')}`);
  if (!tc.run) out.push(`cách chạy "${tc.runText}" không thuộc: tự động, thủ công`);
  if (!tc.priority)
    out.push(`ưu tiên "${tc.priorityText}" không thuộc: Bắt buộc, Nên có, Có thể có`);
  return out;
}

// ---------------------------------------------------------------- ngưỡng của BR (BR-S6-21)

/** Phép so của một ngưỡng. */
export type ThresholdOp = '>' | '<' | '≥' | '≤' | '=';

/** Một ngưỡng trong điều kiện KHI: phép so, vế phải (số hoặc tham số), đoạn văn đã khớp. */
export interface Threshold {
  readonly op: ThresholdOp;
  readonly operand: string;
  readonly text: string;
}

const NUM = String.raw`[-−]?\d[\d.,]*\d(?:\s?%)?|[-−]?\d(?:\s?%)?`;
const PARAM = String.raw`\p{Lu}[\p{Lu}\p{N}_]{0,2}(?![\p{L}\p{N}_-])`;
const OPERAND = `(?:${NUM}|${PARAM})`;
const NOT_LETTER_BEFORE = String.raw`(?<![\p{L}\p{N}_])`;

/** Cụm so sánh, cụm dài đứng trước để "lớn hơn hoặc bằng" là một phép so. */
const COMPARISONS: readonly (readonly [string, ThresholdOp])[] = [
  ['lớn hơn hoặc bằng', '≥'],
  ['nhỏ hơn hoặc bằng', '≤'],
  ['greater than or equal to', '≥'],
  ['less than or equal to', '≤'],
  ['lớn hơn', '>'],
  ['nhỏ hơn', '<'],
  ['greater than', '>'],
  ['less than', '<'],
  ['bằng', '='],
  ['equal to', '='],
  ['equals', '='],
];
const SYMBOLS: readonly (readonly [string, ThresholdOp])[] = [
  ['>=', '≥'],
  ['<=', '≤'],
  ['≥', '≥'],
  ['≤', '≤'],
  ['>', '>'],
  ['<', '<'],
  ['=', '='],
];

const OP_OF = new Map<string, ThresholdOp>([...COMPARISONS, ...SYMBOLS]);

const COMPARISON_RE = new RegExp(
  `(?:${NOT_LETTER_BEFORE}(${COMPARISONS.map(([w]) => escapeRe(w)).join('|')})(?![\\p{L}])` +
    `|(>=|<=|≥|≤|(?<![<>=!])>(?!=)|(?<![<>=!])<(?![=>])|(?<![<>=!])=(?![=>])))` +
    `\\s*(${OPERAND})`,
  'gu',
);
const RANGE_RE = new RegExp(
  `${NOT_LETTER_BEFORE}(?:từ|from|between)\\s+(${OPERAND})((?:\\s+[\\p{L}%]+){0,3})\\s+(?:đến|to|and)\\s+(${OPERAND})`,
  'gu',
);

const KEYWORD = (words: string) => `${NOT_LETTER_BEFORE}(?:${words})(?![\\p{L}])`;
const KHI_RE = new RegExp(
  `${KEYWORD('KHI|WHEN')}([\\s\\S]*?)(?=${KEYWORD('THÌ|THEN|KHI|WHEN')}|$)`,
  'gu',
);
const EXCEPTION_RE = new RegExp(`${KEYWORD('NGOẠI LỆ|EXCEPTIONS?')}\\s*:`, 'gu');

/** Các đoạn điều kiện KHI ... (tới THÌ hoặc KHI kế tiếp) của một câu quy tắc. Viết hoa mới tính. */
export function whenClauses(rule: string): string[] {
  return [...nfc(rule).matchAll(KHI_RE)].map((m) => (m[1] ?? '').trim());
}

const trimOperand = (s: string) => s.trim().replace(/[.,]+$/, '');

/** Ngưỡng trong một đoạn điều kiện: khoảng "từ A đến B" là hai ngưỡng, rồi từng phép so. */
export function thresholdsIn(clause: string): Threshold[] {
  const out: Threshold[] = [];
  let rest = nfc(clause);
  for (const m of rest.matchAll(RANGE_RE)) {
    out.push({ op: '≥', operand: trimOperand(m[1] ?? ''), text: m[0] });
    out.push({ op: '≤', operand: trimOperand(m[3] ?? ''), text: m[0] });
  }
  // Che khoảng đã đếm để "đến" không bị đếm lại.
  rest = rest.replace(RANGE_RE, (s) => ' '.repeat(s.length));
  for (const m of rest.matchAll(COMPARISON_RE)) {
    const raw = (m[1] ?? m[2] ?? '').toLocaleLowerCase('vi');
    const op = OP_OF.get(raw);
    if (op) out.push({ op, operand: trimOperand(m[3] ?? ''), text: m[0].trim() });
  }
  return out;
}

/** Ngưỡng trong mọi đoạn KHI của một câu quy tắc. */
export function ruleThresholds(rule: string): Threshold[] {
  return whenClauses(rule).flatMap(thresholdsIn);
}

/** `G` của một câu quy tắc. */
export const countThresholds = (rule: string): number => ruleThresholds(rule).length;

/** `N` của một câu quy tắc: số cụm "NGOẠI LỆ:". */
export const countExceptions = (rule: string): number =>
  [...nfc(rule).matchAll(EXCEPTION_RE)].length;

/** Số TC tối thiểu của một BR: `1 + 2 × G + N` (BR-S6-21). */
export function minTestCases(G: number, N: number): number {
  return 1 + 2 * G + N;
}

/**
 * Hai giá trị biên của một ngưỡng (BR-S6-21): `at` đúng giá trị ngưỡng, `beside` giá trị kề ngưỡng ở
 * phía làm đổi kết quả (cách một đơn vị của chữ số cuối). Vế phải là tham số thì lấy giá trị trong
 * `params`; không có giá trị số thì `undefined`.
 */
export function boundaryValues(
  t: Threshold,
  params: Readonly<Record<string, number | string>> = {},
): { at: string; beside: string } | undefined {
  const raw = params[t.operand] ?? t.operand;
  const s = normalizeNumber(raw);
  const v = numeric(s);
  if (v === undefined) return undefined;
  const decimals = s.split('.')[1]?.length ?? 0;
  const step = 10 ** -decimals;
  const dir = t.op === '<' || t.op === '≥' ? -1 : 1;
  const fmt = (x: number) => x.toFixed(decimals);
  return { at: fmt(v), beside: fmt(v + dir * step) };
}

/** Một BR đọc từ bảng `declares=BR` của SRS. */
export interface BrRule {
  readonly code: string;
  readonly name: string;
  /** Câu quy tắc dùng để đếm: cột "Điều kiện, cách xử lý", không có thì mọi cột trừ mã và tên. */
  readonly condition: string;
  readonly note: string;
  readonly line: number;
}

const BR_COLUMNS = {
  code: /^(mã|code)$/i,
  name: /^(quy tắc|tên|rule|name)$/i,
  condition: /(điều kiện|condition)/i,
  note: /(kết quả|ghi chú|result|note)/i,
};

/** BR khai báo trong các bảng `declares=BR` của một tệp. */
export function readBrRules(text: string): BrRule[] {
  return declaredTables(nfc(text))
    .filter((t) => t.kind === 'BR')
    .flatMap((t) => {
      const header = t.header.map(clean);
      const ci = Math.max(0, columnOf(header, BR_COLUMNS.code));
      const ni = columnOf(header, BR_COLUMNS.name);
      const di = columnOf(header, BR_COLUMNS.condition);
      const ri = columnOf(header, BR_COLUMNS.note);
      return t.rows.flatMap((r) => {
        const code = sourceCodesIn(r.cells[ci] ?? '').find((c) => c.startsWith('BR-'));
        if (!code) return [];
        const condition =
          di >= 0
            ? clean(r.cells[di] ?? '')
            : r.cells
                .filter((_, i) => i !== ci && i !== ni)
                .map(clean)
                .join(' ');
        return [
          {
            code,
            name: ni < 0 ? '' : clean(r.cells[ni] ?? ''),
            condition,
            note: ri < 0 ? '' : clean(r.cells[ri] ?? ''),
            line: r.line,
          },
        ];
      });
    });
}

/** `G`, `N` và số TC tối thiểu của một BR, kèm số đếm tự động khi người soạn đã sửa. */
export interface BrMinimum {
  readonly br: string;
  readonly G: number;
  readonly N: number;
  readonly minimum: number;
  /** Số đếm tự động trên câu quy tắc (0, 0 khi không đọc được câu quy tắc). */
  readonly auto: { readonly G: number; readonly N: number };
  /** `G`, `N` lấy từ `br-thresholds.yaml`. */
  readonly overridden: boolean;
  readonly thresholds: readonly Threshold[];
  readonly note?: string;
}

/** Số TC tối thiểu của một BR từ câu quy tắc (có thể vắng) và dòng sửa của người soạn (nếu có). */
export function brMinimum(br: string, rule: string | undefined, override?: BrThreshold): BrMinimum {
  const thresholds = rule === undefined ? [] : ruleThresholds(rule);
  const auto = { G: thresholds.length, N: rule === undefined ? 0 : countExceptions(rule) };
  const G = override?.G ?? auto.G;
  const N = override?.N ?? auto.N;
  return {
    br,
    G,
    N,
    minimum: minTestCases(G, N),
    auto,
    overridden: override !== undefined,
    thresholds,
    ...(override?.note ? { note: override.note } : {}),
  };
}

/** Bảng tính sẵn cho mọi BR của danh sách (đầu vào của tác tử `test-design`, CHK-S6-01). */
export function brMinimums(
  rules: readonly BrRule[],
  overrides: readonly BrThreshold[] = [],
): BrMinimum[] {
  const byBr = new Map(overrides.map((o) => [o.br, o]));
  return rules.map((r) => brMinimum(r.code, r.condition, byBr.get(r.code)));
}

// ---------------------------------------------------------------- ví dụ số (FR-S6-03)

/** Một khối `sdlc-example` của SRS (BR-S2-21). */
export interface NumericExampleBlock {
  readonly br: string;
  readonly line: number;
  readonly expression: string;
  readonly variables: Readonly<Record<string, string | number>>;
  readonly result: string;
}

function fencedBlocks(text: string, lang: string): { content: string; line: number }[] {
  const lines = text.split('\n');
  const out: { content: string; line: number }[] = [];
  for (let i = 0; i < lines.length; i++) {
    const m = /^\s*(```|~~~)\s*([\w-]+)?\s*$/.exec(lines[i] ?? '');
    if (!m) continue;
    let j = i + 1;
    while (j < lines.length && !(lines[j] ?? '').trim().startsWith(m[1] ?? '```')) j++;
    if (m[2] === lang) out.push({ content: lines.slice(i + 1, j).join('\n'), line: i + 1 });
    i = j;
  }
  return out;
}

/**
 * Khối `sdlc-example` của một tệp có đủ biến và kết quả. Mã BR lấy từ khóa `br`, không thì `brAt(dòng)`;
 * khối không đọc được hoặc thiếu phần thì bỏ qua (CHK-S2 của giai đoạn 2 đã báo).
 */
export function readNumericExamples(
  text: string,
  brAt: (line: number) => string | undefined = () => undefined,
): NumericExampleBlock[] {
  return fencedBlocks(nfc(text), 'sdlc-example').flatMap((b) => {
    const parsed = parseYamlValue(b.content, `sdlc-example:${b.line}`);
    if (!parsed.ok || typeof parsed.value !== 'object' || parsed.value === null) return [];
    const raw = parsed.value as Record<string, unknown>;
    const br = typeof raw['br'] === 'string' && raw['br'] !== '' ? raw['br'] : brAt(b.line);
    const vars = raw['variables'];
    if (br === undefined || raw['result'] === undefined || raw['result'] === '') return [];
    if (typeof vars !== 'object' || vars === null || Array.isArray(vars)) return [];
    return [
      {
        br,
        line: b.line,
        expression: String(raw['expression'] ?? ''),
        variables: Object.fromEntries(
          Object.entries(vars as Record<string, unknown>).map(([k, v]) => [
            k,
            typeof v === 'number' ? v : String(v),
          ]),
        ),
        result: String(raw['result']),
      },
    ];
  });
}

const VALUE_TOKEN = String.raw`[-−]?\d[\d.,]*|"[^"]*"|'[^']*'|[^\s,;|)}\]]+`;

/** Ô dữ liệu có cặp `tên = giá trị` (hoặc `tên: giá trị`) với đúng giá trị (so theo số khi là số). */
export function hasVariable(data: string, name: string, value: string | number): boolean {
  const re = new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRe(name)}\\s*[:=]\\s*(${VALUE_TOKEN})`, 'gu');
  const want = numeric(value);
  for (const m of nfc(data).matchAll(re)) {
    const got = (m[1] ?? '').replace(/^["']|["']$/g, '').replace(/[.,]+$/, '');
    if (want !== undefined ? numeric(got) === want : got === String(value).trim()) return true;
  }
  return false;
}

/** Ô kết quả mong đợi chứa kết quả của ví dụ (so theo số khi là số). */
export function hasResult(expected: string, result: string): boolean {
  const want = numeric(result);
  if (want === undefined) return nfc(expected).includes(nfc(result).trim());
  const tokens = nfc(expected).match(/[-−]?\d[\d.,]*\d|[-−]?\d/g) ?? [];
  return tokens.some((t) => numeric(t) === want);
}

/** TC của một ví dụ số: TC đạt, hoặc chỗ thiếu của từng TC ứng viên (cùng BR, loại "ví dụ số"). */
export interface ExampleMatch {
  readonly example: NumericExampleBlock;
  readonly tc?: string;
  /** TC loại "ví dụ số" của BR nhưng chưa chép đúng ví dụ, kèm chỗ thiếu. */
  readonly near: readonly { readonly tc: string; readonly missing: readonly string[] }[];
}

/** Đối chiếu một ví dụ số với các TC (CHK-S6-02). */
export function matchExample(ex: NumericExampleBlock, tcs: readonly TestCase[]): ExampleMatch {
  const candidates = tcs.filter((t) => t.kind === 'example' && t.sources.includes(ex.br));
  const near: { tc: string; missing: string[] }[] = [];
  for (const t of candidates) {
    const missing = Object.entries(ex.variables)
      .filter(([k, v]) => !hasVariable(t.data, k, v))
      .map(([k, v]) => `${k} = ${String(v)}`);
    if (!hasResult(t.expected, ex.result)) missing.push(`kết quả ${ex.result}`);
    if (missing.length === 0) return { example: ex, tc: t.code, near: [] };
    near.push({ tc: t.code, missing });
  }
  return { example: ex, near };
}

/** Cột dữ liệu và kết quả mong đợi của TC sinh từ một ví dụ số: chép nguyên biến và kết quả. */
export function exampleTcCells(ex: NumericExampleBlock): { data: string; expected: string } {
  return {
    data: Object.entries(ex.variables)
      .map(([k, v]) => `${k} = ${String(v)}`)
      .join(', '),
    expected: ex.result,
  };
}

// ---------------------------------------------------------------- API (FR-S6-04)

/** Đặc tả một API của SRS, đủ cho việc sinh TC. */
export interface SrsApiSpec {
  readonly code: string;
  readonly frs: readonly string[];
  /** Trường đầu vào (theo dòng "Đầu vào" hoặc bảng trường). */
  readonly inputs: readonly string[];
  /** Trường đầu vào bắt buộc: chỉ khi bảng trường có cột bắt buộc ghi M. */
  readonly requiredInputs: readonly string[];
  readonly errors: readonly string[];
}

const SPEC_ROW = {
  input: /^(đầu vào|input|inputs)$/i,
  errors: /^(mã lỗi|error codes?|errors?)$/i,
  frs: /^(fr liên quan|related frs?|frs?)$/i,
};
const FIELD_COL = {
  field: /^(trường|tên trường|field|field name|name)$/i,
  required: /^(bắt buộc|m\/o|required|mandatory)$/i,
  direction: /^(chiều|direction)$/i,
};
const API_CODE = /API-\d+/g;

const apisIn = (s: string) => [...new Set(nfc(s).match(API_CODE) ?? [])];

function splitFields(cell: string): string[] {
  let s = clean(cell);
  // Bỏ phần trong ngoặc (kể cả ngoặc lồng) trước khi tách, vì phần giải thích có thể chứa dấu chấm phẩy.
  for (let prev = ''; prev !== s;) {
    prev = s;
    s = s.replace(/\([^()]*\)/g, '');
  }
  return s
    .split(/;/)
    .map((x) => x.trim())
    .filter((x) => x !== '' && !isBlankCell(x));
}

/** API trong tiêu đề gần nhất phía trên dòng `line` (tính từ 1). */
function headingApis(lines: readonly string[], prose: readonly boolean[], line: number): string[] {
  for (let i = line - 2; i >= 0; i--)
    if (prose[i] && /^#{1,6}\s/.test(lines[i] ?? '')) return apisIn(lines[i] ?? '');
  return [];
}

/**
 * Đặc tả API của các tệp SRS: bảng "Mục | Nội dung" (một API theo tiêu đề phía trên) hoặc "Mục | API-nn
 * ... | API-mm ..." (mỗi cột một API) với các dòng FR liên quan, Đầu vào, Mã lỗi; bảng trường có cột
 * bắt buộc dưới tiêu đề của API; và dòng của bảng `declares=API`. Gộp theo mã.
 */
export function readApiSpecs(texts: readonly string[]): SrsApiSpec[] {
  const by = new Map<
    string,
    { frs: string[]; inputs: string[]; requiredInputs: string[]; errors: string[] }
  >();
  const get = (code: string) => {
    let p = by.get(code);
    if (!p) {
      p = { frs: [], inputs: [], requiredInputs: [], errors: [] };
      by.set(code, p);
    }
    return p;
  };
  const key = (x: string) => x.toLocaleLowerCase('vi');
  const push = (to: string[], items: readonly string[]) => {
    for (const x of items) if (!to.some((y) => key(y) === key(x))) to.push(x);
  };
  for (const raw of texts) {
    const text = nfc(raw);
    for (const t of declaredTables(text))
      if (t.kind === 'API')
        for (const r of t.rows) {
          const code = apisIn(r.cells[0] ?? '')[0];
          if (code)
            push(
              get(code).frs,
              r.cells.slice(1).flatMap((c) => expandCodes(c, 'FR')),
            );
        }
    const lines = text.split('\n');
    const prose = proseMask(lines);
    for (const t of allTables(text)) {
      const head = t.header.map(clean);
      if (/^(mục|item)$/i.test(head[0] ?? '')) {
        const cols = head.slice(1).map((h) => apisIn(h)[0]);
        const multi = cols.some((c) => c !== undefined);
        const owners = multi
          ? cols.map((c) => (c ? [c] : []))
          : [headingApis(lines, prose, t.line)];
        owners.forEach((codes, k) => {
          for (const code of codes)
            for (const r of t.rows) {
              const label = clean(r.cells[0] ?? '');
              const cell = r.cells[k + 1] ?? '';
              const p = get(code);
              if (SPEC_ROW.input.test(label)) push(p.inputs, splitFields(cell));
              else if (SPEC_ROW.errors.test(label)) push(p.errors, expandCodes(cell, 'ERR'));
              else if (SPEC_ROW.frs.test(label)) push(p.frs, expandCodes(cell, 'FR'));
            }
        });
        continue;
      }
      const fi = columnOf(head, FIELD_COL.field);
      const qi = columnOf(head, FIELD_COL.required);
      if (fi < 0 || qi < 0) continue;
      const di = columnOf(head, FIELD_COL.direction);
      for (const code of headingApis(lines, prose, t.line))
        for (const r of t.rows) {
          const name = clean(r.cells[fi] ?? '');
          if (name === '') continue;
          const dir = di < 0 ? '' : clean(r.cells[di] ?? '').toLocaleLowerCase('vi');
          if (/^(ra|đầu ra|out|output)$/.test(dir)) continue;
          const p = get(code);
          push(p.inputs, [name]);
          const req = clean(r.cells[qi] ?? '').toLocaleLowerCase('vi');
          if (/^(m|có|x|yes|y|bắt buộc|required|✓)$/.test(req)) push(p.requiredInputs, [name]);
        }
    }
  }
  return [...by.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([code, p]) => ({ code, ...p }));
}

/** Một TC cần có của một API. */
export type ApiCase =
  | { readonly kind: 'positive' }
  | { readonly kind: 'missing_field'; readonly field: string }
  | { readonly kind: 'error'; readonly code: string };

/** TC cần có của một API (FR-S6-04): luồng đúng, mỗi trường bắt buộc bị thiếu, mỗi mã lỗi. */
export function apiCases(api: SrsApiSpec): ApiCase[] {
  return [
    { kind: 'positive' },
    ...api.requiredInputs.map((field) => ({ kind: 'missing_field' as const, field })),
    ...api.errors.map((code) => ({ kind: 'error' as const, code })),
  ];
}

const caseText = (t: TestCase) =>
  [t.precondition, t.data, t.steps, t.expected].join(' ').toLocaleLowerCase('vi');

/**
 * TC cần có của một API mà chưa TC nào liên kết lên API đó đáp ứng: mã lỗi chưa TC nào nhắc tới;
 * trường bắt buộc chưa TC nào (ngoài loại thuận, ví dụ số) nhắc tên; luồng đúng khi không có TC loại
 * thuận, hoặc loại API không nhắc mã lỗi.
 */
export function apiCaseGaps(api: SrsApiSpec, tcs: readonly TestCase[]): ApiCase[] {
  const linked = tcs.filter((t) => t.sources.includes(api.code));
  return apiCases(api).filter((c) => {
    if (c.kind === 'error') return !linked.some((t) => caseText(t).includes(c.code.toLowerCase()));
    if (c.kind === 'missing_field')
      return !linked.some(
        (t) =>
          t.kind !== 'positive' &&
          t.kind !== 'example' &&
          caseText(t).includes(c.field.toLocaleLowerCase('vi')),
      );
    return !linked.some(
      (t) =>
        t.kind === 'positive' || (t.kind === 'api' && !/\berr-[a-z0-9]+-\d+/.test(caseText(t))),
    );
  });
}

// ---------------------------------------------------------------- dữ liệu giả (FR-S6-05)

/** Thư mục dữ liệu kiểm thử: mỗi tệp `<tên bộ>.yaml` có `sample: true` (mục 2.1 của DDD-06). */
export const TEST_DATA_DIR = 'docs/TEST/_data/test-data';

/**
 * Một mẫu dữ liệu cá nhân hoặc bí mật. Mẫu là dữ liệu (chuỗi biểu thức chính quy) để gói miền khai báo
 * được; `validator` lọc thêm: `luhn` (số thẻ hợp lệ theo Luhn, trừ số thẻ thử công khai),
 * `real_domain` (thư điện tử có tên miền không thuộc tên miền dành riêng cho ví dụ, kiểm thử).
 */
export interface PersonalDataPattern {
  readonly id: string;
  readonly label: string;
  readonly kind: 'personal_data' | 'secret';
  readonly regex: string;
  readonly validator?: 'luhn' | 'real_domain';
}

/** Mẫu mặc định khi gói miền chưa khai báo: số định danh, số thẻ, thư điện tử có tên miền thật. */
export const DEFAULT_PERSONAL_DATA_PATTERNS: readonly PersonalDataPattern[] = [
  {
    id: 'national-id',
    label: 'số định danh cá nhân (12 chữ số)',
    kind: 'personal_data',
    regex: String.raw`(?<![\d])0\d{2}[ .]?\d{3}[ .]?\d{3}[ .]?\d{3}(?![\d])`,
  },
  {
    id: 'card-number',
    label: 'số thẻ thanh toán',
    kind: 'personal_data',
    regex: String.raw`(?<![\d])\d(?:[ -]?\d){12,18}(?![\d])`,
    validator: 'luhn',
  },
  {
    id: 'email',
    label: 'thư điện tử có tên miền thật',
    kind: 'personal_data',
    regex: String.raw`[A-Za-z0-9._%+-]+@((?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,})`,
    validator: 'real_domain',
  },
];

/** Mẫu bí mật tối thiểu của bộ quét (khóa riêng, khóa API dạng phổ biến). */
export const DEFAULT_SECRET_PATTERNS: readonly PersonalDataPattern[] = [
  {
    id: 'private-key',
    label: 'khóa riêng',
    kind: 'secret',
    regex: String.raw`-----BEGIN [A-Z ]*PRIVATE KEY-----`,
  },
  {
    id: 'api-key',
    label: 'khóa API',
    kind: 'secret',
    regex: String.raw`\b(?:sk-[A-Za-z0-9_-]{16,}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,})\b`,
  },
];

/** Số thẻ thử công khai của các tổ chức thẻ (không phải số thẻ thật). */
export const PUBLIC_TEST_CARD_NUMBERS: ReadonlySet<string> = new Set([
  '4111111111111111',
  '4242424242424242',
  '4012888888881881',
  '5555555555554444',
  '5105105105105100',
  '378282246310005',
  '371449635398431',
  '6011111111111117',
  '3530111333300000',
]);

/** Tên miền dành riêng cho ví dụ, kiểm thử (RFC 2606, RFC 6761). */
const RESERVED_DOMAIN = /(^|\.)(example\.(com|net|org)|example|test|invalid|localhost|local)$/i;

/**
 * Số thẻ thật (hợp lệ Luhn, không phải số thẻ thử công khai) trong một đoạn khớp mẫu `card-number`, nếu có.
 * Mẫu tham lam nên nuốt cả nhóm số đứng sau (hạn dùng, CVV: "4532 0151 1283 0366 12/27"); vì vậy thử mọi
 * cửa sổ 13 đến 19 chữ số ghép từ các nhóm liền nhau (tách bởi dấu cách hoặc gạch), không chỉ cả đoạn.
 * Hàm thuần.
 */
export function cardNumberIn(hit: string): string | undefined {
  const groups = hit.split(/[ -]/).filter((g) => g !== '');
  for (let from = 0; from < groups.length; from += 1) {
    let digits = '';
    for (let to = from; to < groups.length; to += 1) {
      digits += groups[to];
      if (digits.length > 19) break;
      if (digits.length >= 13 && luhnValid(digits) && !PUBLIC_TEST_CARD_NUMBERS.has(digits))
        return digits;
    }
  }
  return undefined;
}

/** Kiểm Luhn của một dãy chữ số. */
export function luhnValid(digits: string): boolean {
  const d = digits.replace(/\D/g, '');
  if (d.length < 13 || d.length > 19) return false;
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return sum % 10 === 0;
}

/** Một phát hiện của bộ quét dữ liệu kiểm thử. */
export interface TestDataFinding {
  readonly kind: 'unreadable' | 'not_sample' | 'personal_data' | 'secret';
  readonly path: string;
  readonly line?: number;
  readonly pattern?: string;
  readonly message: string;
}

/** Che giá trị bị phát hiện: chỉ giữ 4 ký tự cuối. */
const mask = (s: string) => `${'*'.repeat(Math.max(0, s.length - 4))}${s.slice(-4)}`;

/**
 * Quét một tệp dữ liệu kiểm thử (FR-S6-05, NFR-02): phải đọc được YAML, có `sample: true` ở gốc; mỗi
 * dòng không được khớp mẫu dữ liệu cá nhân (theo gói miền, mặc định `DEFAULT_PERSONAL_DATA_PATTERNS`)
 * hoặc mẫu bí mật. Có phát hiện thì đơn vị bị loại; giá trị trong thông báo đã bị che.
 */
export function scanTestData(
  path: string,
  text: string,
  patterns: readonly PersonalDataPattern[] = DEFAULT_PERSONAL_DATA_PATTERNS,
  secrets: readonly PersonalDataPattern[] = DEFAULT_SECRET_PATTERNS,
): TestDataFinding[] {
  const out: TestDataFinding[] = [];
  const parsed = parseYamlValue(text, path);
  if (!parsed.ok)
    out.push({
      kind: 'unreadable',
      path,
      message: `${path} không đọc được dạng YAML: ${String(parsed.error.params['reason'] ?? parsed.error.code)}`,
    });
  else {
    const v = parsed.value;
    const sample =
      typeof v === 'object' && v !== null && !Array.isArray(v)
        ? (v as Record<string, unknown>)['sample']
        : undefined;
    if (sample !== true)
      out.push({
        kind: 'not_sample',
        path,
        message: `${path} thiếu "sample: true" ở gốc: dữ liệu kiểm thử phải được đánh dấu là dữ liệu mẫu`,
      });
  }
  const all = [...patterns, ...secrets];
  const compiled = all.map((p) => ({ p, re: new RegExp(p.regex, 'gu') }));
  text.split('\n').forEach((lineText, i) => {
    for (const { p, re } of compiled)
      for (const m of lineText.matchAll(re)) {
        const hit = m[0];
        if (p.validator === 'luhn' && cardNumberIn(hit) === undefined) continue;
        if (p.validator === 'real_domain' && RESERVED_DOMAIN.test(m[1] ?? '')) continue;
        out.push({
          kind: p.kind,
          path,
          line: i + 1,
          pattern: p.id,
          message: `${path}, dòng ${i + 1}: có ${p.label} (${mask(hit)})`,
        });
      }
  });
  return out;
}
