/**
 * Phần thuần của SCR-57 đến SCR-59 (TSK-109): đọc kế hoạch kiểm thử và bảng TC từ văn bản tài liệu
 * TEST (giao diện không nhập mã của gói giai đoạn, mục 5.16 của DDD-00), như bộ đọc của gói giai đoạn 6
 * (`readTestCases`, mục 3.3 của DDD-06), cùng các quy tắc của màn hình: trạng thái duyệt của từng TC
 * (FR-S6-19), lý do sửa kết quả mong đợi 10 đến 2.000 ký tự (BR-S6-05), số liệu của ma trận độ phủ
 * (FR-S6-06).
 */
import type { DocumentView, Section } from '../../api/endpoints.js';
import { sourceLines } from '../../lib/doc-source.js';
import { columnOf, tablesOf } from '../s2/s2-text.js';

// ------------------------------------------------------------------------------- bảng TC

export const TC_KINDS = ['positive', 'boundary', 'exception', 'example', 'api', 'ui'] as const;
export type TcKind = (typeof TC_KINDS)[number];
export const TC_RUN_MODES = ['auto', 'manual'] as const;
export type TcRunMode = (typeof TC_RUN_MODES)[number];
export const TC_PRIORITIES = ['must', 'should', 'could'] as const;
export type TcPriority = (typeof TC_PRIORITIES)[number];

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

const clean = (s: string) => s.normalize('NFC').replace(/\*\*/g, '').replace(/`/g, '').trim();

function pick<T>(words: readonly (readonly [RegExp, T])[], cell: string): T | undefined {
  const c = clean(cell).toLocaleLowerCase('vi').replace(/\s+/g, ' ');
  return words.find(([re]) => re.test(c))?.[1];
}

/** 9 cột của bảng TC (mục 3.3 của DDD-06), tiêu đề tiếng Việt hoặc tiếng Anh. */
const TC_COLUMNS = {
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
type TcColumn = keyof typeof TC_COLUMNS;

const SOURCE_CODE = /(?<![A-Z0-9-])(?:FR|BR|SCR|API)-[A-Z0-9]+(?:-[A-Z0-9]+)*(?![A-Z0-9-])/g;
const TC_ROW_CODE = /^TC(?:-[A-Z0-9]+)+$/;

/** Một TC đọc từ bảng `declares=TC` của tài liệu TEST. */
export interface TestCaseRow {
  readonly docId: string;
  readonly code: string;
  /** Mã FR, BR, SCR, API ở cột Yêu cầu nguồn. */
  readonly sources: readonly string[];
  /** Ô Yêu cầu nguồn nguyên văn (có thể có mã khác như ERR). */
  readonly sourcesText: string;
  readonly precondition: string;
  readonly data: string;
  readonly steps: string;
  readonly expected: string;
  readonly kind?: TcKind;
  readonly run?: TcRunMode;
  readonly priority?: TcPriority;
  readonly kindText: string;
  readonly runText: string;
  readonly priorityText: string;
  /** Dòng của TC trong tệp, đếm từ 1. */
  readonly line: number;
}

/** Mọi TC của một tài liệu TEST, theo thứ tự trong tệp. */
export function testCasesOf(docId: string, source: string): TestCaseRow[] {
  return tablesOf(docId, source.normalize('NFC'), 'TC').flatMap((t) => {
    const header = t.header.map(clean);
    const idx = Object.fromEntries(
      (Object.keys(TC_COLUMNS) as TcColumn[]).map((c) => [c, columnOf(header, TC_COLUMNS[c])]),
    ) as Record<TcColumn, number>;
    if (idx.code < 0) idx.code = 0;
    return t.rows.flatMap((r) => {
      const cell = (c: TcColumn) => (idx[c] < 0 ? '' : clean(r.cells[idx[c]] ?? ''));
      const code = cell('code');
      if (!TC_ROW_CODE.test(code)) return [];
      const kind = pick(KIND_WORDS, cell('kind'));
      const run = pick(RUN_WORDS, cell('run'));
      const priority = pick(PRIORITY_WORDS, cell('priority'));
      return [
        {
          docId,
          code,
          sources: [...new Set(cell('sources').match(SOURCE_CODE) ?? [])],
          sourcesText: cell('sources'),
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
        },
      ];
    });
  });
}

/** TC của nhiều tài liệu, mã đầu tiên gặp (tài liệu sắp theo docId như bộ đọc của gói). */
export function allTestCases(views: readonly DocumentView[]): TestCaseRow[] {
  const seen = new Set<string>();
  return [...views]
    .sort((a, b) => a.document.docId.localeCompare(b.document.docId))
    .flatMap((v) => testCasesOf(v.document.docId, v.source))
    .filter((c) => (seen.has(c.code) ? false : (seen.add(c.code), true)));
}

/** Văn bản hiển thị của một ô: `<br>` thành xuống dòng, bỏ thoát `\|`. */
export const cellDisplay = (s: string) => s.replace(/<br\s*\/?>/gi, '\n').replace(/\\\|/g, '|');

/** Một bước của TC để hiển thị (cột Thao tác và Kết quả mong đợi của SCR-58). */
export interface TcStep {
  readonly n: number;
  readonly action: string;
  readonly expected: string;
}

/** Tách một ô viết "1. ... 2. ..." (hoặc nhiều dòng) thành các phần đánh số; không đánh số thì một phần. */
export function numberedParts(cell: string): { n: number; text: string }[] {
  const text = cellDisplay(cell).trim();
  if (text === '') return [];
  const re = /(?:^|\s)(\d{1,2})[.)]\s+/g;
  const marks: { n: number; at: number; body: number }[] = [];
  let expect = 1;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const n = Number(m[1]);
    if (n !== expect) continue;
    marks.push({ n, at: m.index, body: m.index + m[0].length });
    expect += 1;
  }
  if (marks.length < 2 || (marks[0]?.at ?? 0) > 0) return [{ n: 1, text }];
  return marks.map((m, i) => ({
    n: m.n,
    text: text.slice(m.body, marks[i + 1]?.at ?? text.length).trim(),
  }));
}

/**
 * Bảng bước của một TC: mỗi phần đánh số của cột Các bước là một bước. Kết quả mong đợi đánh số khớp
 * số bước thì gắn theo từng bước; không thì cả ô gắn vào bước cuối.
 */
export function stepsOf(tc: Pick<TestCaseRow, 'steps' | 'expected'>): TcStep[] {
  const steps = numberedParts(tc.steps);
  const expected = numberedParts(tc.expected);
  const rows = steps.length > 0 ? steps : [{ n: 1, text: '' }];
  const byStep = expected.length > 1 && expected.length <= rows.length;
  return rows.map((s, i) => ({
    n: s.n,
    action: s.text,
    expected: byStep
      ? (expected.find((e) => e.n === s.n)?.text ?? '')
      : i === rows.length - 1
        ? cellDisplay(tc.expected).trim()
        : '',
  }));
}

export interface TcFilter {
  /** Chuỗi tìm trong mã TC và cột Yêu cầu nguồn (không phân biệt hoa thường). */
  readonly requirement: string;
  readonly kind: TcKind | '';
  readonly run: TcRunMode | '';
}

/** TC thỏa bộ lọc của SCR-58. */
export function filterTestCases(tcs: readonly TestCaseRow[], f: TcFilter): TestCaseRow[] {
  const q = f.requirement.trim().toUpperCase();
  return tcs.filter(
    (c) =>
      (q === '' || c.code.includes(q) || c.sourcesText.toUpperCase().includes(q)) &&
      (f.kind === '' || c.kind === f.kind) &&
      (f.run === '' || c.run === f.run),
  );
}

// ------------------------------------------------------------------------- duyệt (FR-S6-19)

export type TcApprovalState = 'approved' | 'pending';

/** Một lần sửa kết quả mong đợi; `reason`, `editedBy`, `editedAt` có khi máy chủ trả. */
export interface ExpectedEditView {
  readonly tc: string;
  readonly commit: string;
  readonly oldValue: string;
  readonly newValue: string;
  readonly reason?: string;
  readonly editedBy?: string;
  readonly editedAt?: string;
}

const sameCell = (a: string, b: string) => clean(a) === clean(b);

/**
 * Trạng thái duyệt của từng TC so với bộ test case tại commit duyệt (`baseline`): TC có ở mốc duyệt,
 * mọi ô trừ Kết quả mong đợi không đổi, và Kết quả mong đợi bằng giá trị lúc duyệt hoặc bằng giá trị
 * mới của lần sửa được ghi gần nhất (BR-S6-05) là Đã duyệt; còn lại Chờ duyệt. Chưa duyệt lần nào
 * (`baseline` vắng) thì mọi TC chờ duyệt.
 */
export function approvalStates(
  current: readonly TestCaseRow[],
  baseline: readonly TestCaseRow[] | undefined,
  edits: readonly ExpectedEditView[] = [],
): Map<string, TcApprovalState> {
  const base = new Map((baseline ?? []).map((c) => [c.code, c]));
  const lastEdit = new Map<string, ExpectedEditView>();
  for (const e of edits) lastEdit.set(e.tc, e);
  const out = new Map<string, TcApprovalState>();
  for (const c of current) {
    const b = base.get(c.code);
    const same =
      b !== undefined &&
      (
        [
          'sourcesText',
          'precondition',
          'data',
          'steps',
          'kindText',
          'runText',
          'priorityText',
        ] as const
      ).every((k) => sameCell(b[k], c[k]));
    const edit = lastEdit.get(c.code);
    const expectedOk =
      b !== undefined &&
      (sameCell(b.expected, c.expected) ||
        (edit !== undefined && sameCell(edit.newValue, c.expected)));
    out.set(c.code, same && expectedOk ? 'approved' : 'pending');
  }
  return out;
}

export const REASON_MIN = 10;
export const REASON_MAX = 2000;

/** Lý do sửa như máy chủ đếm: ngắt dòng thành dấu cách, bỏ khoảng trắng hai đầu, đếm theo ký tự. */
export function reasonLength(reason: string): number {
  return [
    ...reason
      .normalize('NFC')
      .replace(/\r\n|[\r\n\u0085\u2028\u2029]/g, ' ')
      .trim(),
  ].length;
}

export const reasonValid = (reason: string) => {
  const n = reasonLength(reason);
  return n >= REASON_MIN && n <= REASON_MAX;
};

/** Lỗi của biểu mẫu sửa kết quả mong đợi, theo thứ tự kiểm; `undefined` là gửi được. */
export function expectedEditProblem(
  current: string,
  next: string,
  reason: string,
): 'empty' | 'unchanged' | 'reason' | undefined {
  if (next.trim() === '') return 'empty';
  if (sameCell(cellDisplay(current), next)) return 'unchanged';
  if (!reasonValid(reason)) return 'reason';
  return undefined;
}

/**
 * Vai trò ký được duyệt bộ test case: vai trò ký của cổng 6 có chữ "kiểm thử" hoặc "test"; không có
 * thì mọi vai trò ký của cổng 6 (như `testLeadSignRoles` của gói giai đoạn 6).
 */
export function testLeadRoles(
  gates: readonly { readonly gate: number; readonly signRoles: readonly string[] }[],
): string[] {
  const roles = gates.find((g) => g.gate === 6)?.signRoles ?? [];
  const leads = roles.filter((r) => /kiểm thử|test/i.test(r));
  return leads.length > 0 ? leads : [...roles];
}

// ------------------------------------------------------------------- kế hoạch kiểm thử (FR-S6-18)

/** Giá trị `template` ở phần đầu YAML của tài liệu, nếu có. */
export function templateOf(source: string): string | undefined {
  const lines = sourceLines(source);
  if (lines[0] !== '---') return undefined;
  for (let i = 1; i < lines.length && lines[i] !== '---'; i++) {
    const m = /^template:\s*["']?([^"'\s#]+)/.exec(lines[i] ?? '');
    if (m?.[1]) return m[1];
  }
  return undefined;
}

/** Kế hoạch kiểm thử: tài liệu có template `test-plan`, không thì tài liệu có tiêu đề "Kế hoạch kiểm thử". */
export function planViewOf(views: readonly DocumentView[]): DocumentView | undefined {
  return (
    views.find((v) => templateOf(v.source)?.startsWith('test-plan') === true) ??
    views.find(
      (v) =>
        /kế hoạch kiểm thử|test plan/i.test(v.document.title) &&
        testCasesOf(v.document.docId, v.source).length === 0,
    )
  );
}

export const PLAN_PARTS = ['scope', 'environment', 'entry', 'exit'] as const;
export type PlanPart = (typeof PLAN_PARTS)[number];

const PLAN_TITLES: Readonly<Record<PlanPart, RegExp>> = {
  scope: /phạm vi|scope/i,
  environment: /môi trường|environment/i,
  entry: /tiêu chí vào|entry/i,
  exit: /tiêu chí ra|exit/i,
};

export interface PlanBlock {
  readonly sectionId: string;
  readonly title: string;
  /** Nội dung mục kể cả mục con, bỏ dòng tiêu đề. */
  readonly markdown: string;
}

export interface PlanContent {
  readonly parts: Partial<Record<PlanPart, PlanBlock>>;
  /** Các mục cấp cao nhất khác (chiến lược, điểm mở...). */
  readonly others: readonly PlanBlock[];
}

/** Bỏ số mục ở đầu tiêu đề ("2. Môi trường" thành "Môi trường"). */
const bareTitle = (s: string) => s.replace(/^[\d.]+\s*/, '').trim();

/**
 * Chia kế hoạch kiểm thử theo mục: các mục cấp cao nhất dưới tiêu đề tài liệu (cấp nhỏ nhất có từ hai
 * mục trở lên) gán vào phạm vi, môi trường, tiêu chí vào, tiêu chí ra theo tiêu đề; mục còn lại để riêng.
 */
export function planContentOf(view: Pick<DocumentView, 'source' | 'sections'>): PlanContent {
  const lines = sourceLines(view.source);
  const levels = [...new Set(view.sections.map((s) => s.level))].sort((a, b) => a - b);
  const level =
    levels.find((l) => view.sections.filter((s) => s.level === l).length > 1) ?? levels[0];
  const top = view.sections.filter((s) => s.level === level);
  const block = (s: Section): PlanBlock => ({
    sectionId: s.id,
    title: bareTitle(s.title),
    markdown: lines
      .slice(s.lineStart, s.lineEnd)
      .join('\n')
      .replace(/<!--[\s\S]*?-->/g, '')
      .trim(),
  });
  const parts: Partial<Record<PlanPart, PlanBlock>> = {};
  const others: PlanBlock[] = [];
  for (const s of top) {
    const title = bareTitle(s.title);
    // "Tiêu chí vào và ra" khớp cả hai: gán vào tiêu chí vào.
    const part = PLAN_PARTS.find((p) => PLAN_TITLES[p].test(title) && parts[p] === undefined);
    if (part) parts[part] = block(s);
    else others.push(block(s));
  }
  return { parts, others };
}

// --------------------------------------------------------------------- ma trận độ phủ (FR-S6-06)

export const COVERAGE_KINDS = ['FR', 'BR', 'SCR', 'API'] as const;
export type CoverageKind = (typeof COVERAGE_KINDS)[number];

/** Một dòng của `getTestCoverage` (`TestCoverageRow` của gói giai đoạn 6). */
export interface CoverageRowView {
  readonly code: string;
  readonly kind: CoverageKind;
  readonly docId: string;
  readonly phase?: number;
  readonly tcCount: number;
  readonly tcs: readonly string[];
  readonly minimum?: number;
  readonly missing: boolean;
  readonly belowMinimum: boolean;
  readonly lastResult?: string;
  readonly lastRunAt?: string;
}

/** Đọc các dòng trả về (lược đồ dòng trong openapi.yaml để mở), bỏ dòng thiếu mã hoặc loại lạ. */
export function coverageRowsOf(rows: readonly unknown[]): CoverageRowView[] {
  const kinds = new Set<string>(COVERAGE_KINDS);
  return rows.flatMap((x) => {
    const r = (typeof x === 'object' && x !== null ? x : {}) as Record<string, unknown>;
    const code = typeof r['code'] === 'string' ? r['code'] : '';
    const kind = typeof r['kind'] === 'string' ? r['kind'] : '';
    if (code === '' || !kinds.has(kind)) return [];
    const tcs = Array.isArray(r['tcs']) ? r['tcs'].filter((t) => typeof t === 'string') : [];
    const tcCount = typeof r['tcCount'] === 'number' ? r['tcCount'] : tcs.length;
    const num = (k: string) => (typeof r[k] === 'number' ? { [k]: r[k] } : {});
    const str = (k: string) => (typeof r[k] === 'string' && r[k] !== '' ? { [k]: r[k] } : {});
    return [
      {
        code,
        kind: kind as CoverageKind,
        docId: typeof r['docId'] === 'string' ? r['docId'] : '',
        ...num('phase'),
        tcCount,
        tcs,
        ...num('minimum'),
        missing: typeof r['missing'] === 'boolean' ? r['missing'] : tcCount === 0,
        belowMinimum:
          typeof r['belowMinimum'] === 'boolean'
            ? r['belowMinimum']
            : tcCount < (typeof r['minimum'] === 'number' ? r['minimum'] : 1),
        ...str('lastResult'),
        ...str('lastRunAt'),
      } as CoverageRowView,
    ];
  });
}

export interface CoverageStat {
  readonly kind: CoverageKind;
  readonly covered: number;
  readonly total: number;
}

/** Số mã có TC trên tổng số mã của từng loại. */
export function coverageStats(rows: readonly CoverageRowView[]): CoverageStat[] {
  return COVERAGE_KINDS.map((kind) => {
    const of = rows.filter((r) => r.kind === kind);
    return { kind, covered: of.filter((r) => !r.missing).length, total: of.length };
  });
}

/** Màu và khóa chuỗi của kết quả lần chạy gần nhất; Pha 2 chưa có đợt chạy nên là "Chưa chạy". */
export function lastResultOf(
  r: Pick<CoverageRowView, 'missing' | 'lastResult'>,
): 'noTc' | 'passed' | 'failed' | 'notRun' {
  if (r.missing) return 'noTc';
  const v = (r.lastResult ?? '').toLowerCase();
  if (/^(pass|passed|đạt)$/.test(v)) return 'passed';
  if (/^(fail|failed|không đạt)$/.test(v)) return 'failed';
  return 'notRun';
}
