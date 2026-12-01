/**
 * Tác tử của giai đoạn 6, phần thiết kế test (mục 2.2, 5.1 của DDD-06; TSK-107; FR-S6-02, FR-S6-18):
 * soạn kế hoạch kiểm thử, bộ test case, kịch bản UAT và dữ liệu kiểm thử (`test-design`), và phần skill
 * riêng của tác tử review cổng 6 (CHK-S6-10). Nội dung skill đọc từ `skills/<thư mục>/SKILL.md` của gói.
 * Tác tử `test-script` của phần SIT (TSK-136) viết kịch bản tự động cho TC tự động của bộ đã duyệt.
 *
 * Bảng tính sẵn (mục 5.1 của DDD-06): trước phiên, gói tính cho từng BR của đợt `G`, `N`, số TC tối
 * thiểu `1 + 2 × G + N` (đã áp dòng sửa của `br-thresholds.yaml`), cặp giá trị biên của từng ngưỡng, ô
 * dữ liệu và kết quả của TC cho từng ví dụ số, TC cần có của từng API, kèm TC đã có. Bảng ghi ra một
 * tệp YAML trong thư mục tạm riêng của lần chạy, ngoài repo, và vào danh sách đầu vào dưới dạng đường
 * dẫn tuyệt đối (bộ điều phối cho phiên đọc thư mục đó, như bảng thuật ngữ của tác tử dịch).
 *
 * Phạm vi ghi do bộ điều phối của lõi kiểm (`writeDirs`); `beforeUnit` của `test-design` thu hẹp trong
 * `docs/TEST` và quét dữ liệu giả (FR-S6-05, NFR-02) trước khi lõi kiểm và commit đơn vị.
 */
import {
  lstatSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  OUT_OF_SCOPE,
  REVIEW_DEFINITION,
  REVIEW_SKILL,
  type AgentDefinition,
  type DefinitionContext,
} from '@sdlc-studio/core/agent';
import { buildGateSnapshot, type GateSnapshot } from '@sdlc-studio/core/gate';
import { git, listFiles, worktreeChanges } from '@sdlc-studio/core/git';
import { err, ok, stringifyYaml, type Result } from '@sdlc-studio/core/kernel';

import { brsInPhase, isTranslationText } from './checks.js';
import { brMinimumsOf, inPhase, s6ViewOf, tcsByRequirement } from './coverage.js';
import {
  apiCaseGaps,
  apiCases,
  boundaryValues,
  exampleTcCells,
  matchExample,
  readTcTables,
  readTestCases,
  scanTestData,
  TC_KIND_LABEL,
  tcStructureProblems,
  TEST_DATA_DIR,
  type ApiCase,
  type PersonalDataPattern,
  type TestCase,
  type TestDataFinding,
} from './rules.js';
import { SCRIPTS_DIR } from './api-script.js';
import { scriptProblems, scriptTc } from './script-scan.js';
import { executionOpen } from './sit.js';
import { S6_FILES, TEST_DIR } from './store.js';

export const S6_SKILLS = ['test-design', 'review-s6', 'test-script'] as const;
export type S6Skill = (typeof S6_SKILLS)[number];

/** Nội dung `skills/<tên>/SKILL.md` của gói giai đoạn 6. */
export function readSkill(name: S6Skill): string {
  return readFileSync(new URL(`../skills/${name}/SKILL.md`, import.meta.url), 'utf8');
}

export const TEST_DESIGN_AGENT = 'test-design';
/** Tên tệp bảng tính sẵn của `test-design` và của tác tử review cổng 6. */
export const DESIGN_INPUT_FILE = 'bang-tinh-san-thiet-ke-test.yaml';
export const REVIEW_INPUT_FILE = 'br-va-tc-cho-review.yaml';
/** Tài liệu của phần SIT và UAT (Pha 3), tác tử `test-design` không ghi. */
const EXECUTION_DOC = /^bien-ban-nghiem-thu\./;

const SRS_DIR = 'docs/SRS';
const READ = ['Read', 'Glob', 'Grep'] as const;
const FORMULA = '1 + 2 × G + N';

// ---------------------------------------------------------------- bảng tính sẵn (hàm thuần)

/** Một ngưỡng của BR kèm cặp giá trị biên (khi vế phải là số). */
export interface ThresholdInput {
  readonly text: string;
  readonly op: string;
  readonly operand: string;
  /** Đúng giá trị ngưỡng. */
  readonly at?: string;
  /** Giá trị kề ngưỡng ở phía làm đổi kết quả. */
  readonly beside?: string;
}

/** TC đã có của một mã yêu cầu (rút gọn). */
export interface TcBrief {
  readonly code: string;
  readonly kind: string;
  readonly data: string;
  readonly expected: string;
}

/** Một dòng của bảng ngưỡng: BR của đợt với `G`, `N`, số TC tối thiểu. */
export interface BrInput {
  readonly br: string;
  readonly docId: string;
  readonly line: number;
  readonly name: string;
  readonly rule: string;
  readonly phase?: number;
  readonly G: number;
  readonly N: number;
  readonly minimum: number;
  /** Số đếm tự động trên câu quy tắc. */
  readonly auto: { readonly G: number; readonly N: number };
  /** `G`, `N` lấy từ `br-thresholds.yaml` (người soạn đã sửa). */
  readonly overridden: boolean;
  readonly note?: string;
  readonly thresholds: readonly ThresholdInput[];
  readonly tcs: readonly TcBrief[];
}

/** TC cần có cho một khối `sdlc-example` (FR-S6-03): ô dữ liệu và kết quả chép nguyên. */
export interface ExampleInput {
  readonly br: string;
  readonly docId: string;
  readonly line: number;
  readonly expression: string;
  readonly data: string;
  readonly expected: string;
  /** TC loại "ví dụ số" đã chép đúng ví dụ; vắng khi chưa có. */
  readonly tc?: string;
}

/** TC cần có của một API (FR-S6-04). */
export interface ApiInput {
  readonly api: string;
  readonly frs: readonly string[];
  readonly requiredInputs: readonly string[];
  readonly errors: readonly string[];
  readonly cases: readonly string[];
  /** Trường hợp chưa TC nào liên kết lên API đáp ứng. */
  readonly missing: readonly string[];
  readonly tcs: readonly string[];
}

/** Bảng tính sẵn của phần thiết kế test tại một commit cho đợt `phase`. */
export interface DesignInputs {
  readonly commit: string;
  readonly phase: number;
  readonly formula: string;
  readonly brs: readonly BrInput[];
  readonly examples: readonly ExampleInput[];
  readonly apis: readonly ApiInput[];
}

/** Mô tả một TC cần có của API. */
export function apiCaseText(c: ApiCase): string {
  if (c.kind === 'positive') return 'luồng đúng';
  if (c.kind === 'missing_field') return `thiếu trường bắt buộc "${c.field}"`;
  return `mã lỗi ${c.code}`;
}

const brief = (t: TestCase): TcBrief => ({
  code: t.code,
  kind: t.kind ? TC_KIND_LABEL[t.kind] : t.kindText,
  data: t.data,
  expected: t.expected,
});

/**
 * Bảng tính sẵn từ ảnh chụp của cổng 6 (BR-S6-21, FR-S6-02 đến FR-S6-04): BR của đợt (như CHK-S6-01)
 * với `G`, `N`, số TC tối thiểu và giá trị biên; ví dụ số của BR còn hiệu lực thuộc đợt (như CHK-S6-02);
 * API thuộc đợt với TC cần có. `br-thresholds.yaml` sai lược đồ thì ERR-TRC-01. Hàm thuần.
 */
export function designInputsOf(snap: GateSnapshot, phase: number): Result<DesignInputs> {
  const view = s6ViewOf(snap);
  if (!view.data.ok) return view.data;
  const minimums = brMinimumsOf(view, view.data.value.thresholds);
  const tcs = view.tcs.map((t) => t.row);
  const by = tcsByRequirement(tcs);
  const brs = brsInPhase(view, phase).map((r): BrInput => {
    const m = minimums.get(r.code);
    const rule = view.brRules.get(r.code)?.row;
    return {
      br: r.code,
      docId: r.docId,
      line: r.line,
      name: rule?.name ?? '',
      rule: rule?.condition ?? '',
      ...(r.phase === undefined ? {} : { phase: r.phase }),
      G: m?.G ?? 0,
      N: m?.N ?? 0,
      minimum: m?.minimum ?? 1,
      auto: m?.auto ?? { G: 0, N: 0 },
      overridden: m?.overridden ?? false,
      ...(m?.note ? { note: m.note } : {}),
      thresholds: (m?.thresholds ?? []).map((t) => {
        const b = boundaryValues(t);
        return { text: t.text, op: t.op, operand: t.operand, ...(b ?? {}) };
      }),
      tcs: (by.get(r.code) ?? []).map(brief),
    };
  });
  const reqs = new Map(view.requirements.map((r) => [r.code, r]));
  const inactive = new Set(
    snap.index.codes.filter((c) => c.status === 'not_applicable').map((c) => c.code),
  );
  // Mã không có trong chỉ mục (không đọc được pha) vẫn xét, như CHK-S6-02 và CHK-S3-08.
  const wanted = (code: string) => {
    if (inactive.has(code)) return false;
    const r = reqs.get(code);
    return r === undefined || inPhase(r, phase);
  };
  const examples = view.examples
    .filter((e) => wanted(e.row.br))
    .map(({ file, row }): ExampleInput => {
      const cells = exampleTcCells(row);
      const tc = matchExample(row, tcs).tc;
      return {
        br: row.br,
        docId: file.meta.id,
        line: row.line,
        expression: row.expression,
        ...cells,
        ...(tc === undefined ? {} : { tc }),
      };
    });
  const apis = [...view.apis.values()]
    .filter((a) => wanted(a.code))
    .map((a): ApiInput => ({
      api: a.code,
      frs: a.frs,
      requiredInputs: a.requiredInputs,
      errors: a.errors,
      cases: apiCases(a).map(apiCaseText),
      missing: apiCaseGaps(a, tcs).map(apiCaseText),
      tcs: (by.get(a.code) ?? []).map((t) => t.code),
    }));
  return ok({ commit: snap.commit, phase, formula: FORMULA, brs, examples, apis });
}

const DESIGN_HEADER = [
  '# Bảng tính sẵn cho tác tử test-design (BR-S6-21, FR-S6-02 đến FR-S6-04). Chỉ đọc.',
  '# brs: BR của đợt; G là số ngưỡng trong điều kiện KHI, N là số NGOẠI LỆ, minimum = 1 + 2 × G + N.',
  '# overridden: true khi G, N lấy từ docs/TEST/_data/br-thresholds.yaml (người soạn đã sửa).',
  '# thresholds: at là đúng giá trị ngưỡng, beside là giá trị kề ngưỡng ở phía làm đổi kết quả.',
  '# examples: mỗi khối sdlc-example cần một TC loại "Ví dụ số" chép nguyên data và expected.',
  '# apis: cases là TC cần có của API; missing là trường hợp chưa có TC.',
  '# tcs: TC đã có liên kết lên mã đó.',
];

const REVIEW_HEADER = [
  '# Đầu vào của CHK-S6-10 cho tác tử review cổng 6. Chỉ đọc.',
  '# brs: từng BR của đợt với câu quy tắc, G, N, số TC tối thiểu, ngưỡng, giá trị biên và các TC của nó.',
  '# examples, apis: ví dụ số và API của đợt kèm TC đã có, để đối chiếu.',
];

/** Văn bản YAML của bảng tính sẵn, kèm dòng chú thích đầu tệp. */
export function formatDesignInputs(d: DesignInputs, kind: 'design' | 'review' = 'design'): string {
  const header = kind === 'design' ? DESIGN_HEADER : REVIEW_HEADER;
  return `${header.join('\n')}\n${stringifyYaml(d)}`;
}

// ---------------------------------------------------------------- tệp đầu vào tính sẵn

/** Thư mục tạm của tệp tính sẵn theo bối cảnh của lần chạy, để `finish` dọn. */
const COMPUTED_DIRS = new WeakMap<DefinitionContext, string>();

/** Tiền tố thư mục tạm; kèm mã tiến trình để tiến trình sau dọn được thư mục của tiến trình đã chết. */
const COMPUTED_PREFIX = 'sdlc-s6-';

/** Thư mục tạm còn sống trong tiến trình này (để dọn khi tiến trình thoát). */
const LIVE_DIRS = new Set<string>();

const dropDir = (dir: string): void => {
  rmSync(dir, { recursive: true, force: true });
  LIVE_DIRS.delete(dir);
};

/**
 * Lõi chỉ gọi `finish` khi lần chạy hoàn tất; lần chạy bị dừng hay lỗi không gọi, và gói giai đoạn không
 * có móc nào khác. Nên thư mục tạm còn được dọn: khi bối cảnh của lần chạy bị thu gom (lần chạy đã kết
 * thúc), khi tiến trình thoát, và ở lần tính sau (thư mục của tiến trình đã chết).
 */
const FINALIZER = new FinalizationRegistry<string>((dir) => {
  try {
    dropDir(dir);
  } catch {
    // Dọn hỏng thì thôi: lần tính sau hoặc lúc thoát dọn lại.
  }
});

let exitHookSet = false;
function ensureExitHook(): void {
  if (exitHookSet) return;
  exitHookSet = true;
  process.once('exit', () => {
    for (const dir of [...LIVE_DIRS]) {
      try {
        dropDir(dir);
      } catch {
        // Bỏ qua: tiến trình đang thoát.
      }
    }
  });
}

/** Tiến trình `pid` còn chạy không (gửi tín hiệu 0). */
function processAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === 'EPERM';
  }
}

/**
 * Xóa các thư mục tạm `sdlc-s6-<pid>-*` trong `root` của tiến trình đã chết (bị tắt ngang nên không
 * dọn được); trả tên các thư mục đã xóa. `alive` thay được trong test.
 */
export function sweepStaleComputedDirs(
  root: string = tmpdir(),
  alive: (pid: number) => boolean = processAlive,
): string[] {
  let names: string[];
  try {
    names = readdirSync(root);
  } catch {
    return [];
  }
  const removed: string[] = [];
  for (const name of names) {
    const m = /^sdlc-s6-(\d+)-/.exec(name);
    if (!m) continue;
    const pid = Number(m[1]);
    if (pid === process.pid || alive(pid)) continue;
    try {
      rmSync(join(root, name), { recursive: true, force: true });
      removed.push(name);
    } catch {
      // Không xóa được thì để lần sau.
    }
  }
  return removed;
}

/**
 * Tính bảng tại commit của lần chạy (đợt là pha hiện tại của dự án) và ghi vào thư mục tạm riêng; trả
 * đường dẫn tuyệt đối của tệp.
 */
export async function writeComputedInput(
  ctx: DefinitionContext,
  kind: 'design' | 'review',
): Promise<Result<string>> {
  const snap = await buildGateSnapshot(ctx.repo, ctx.commit, 6);
  if (!snap.ok) return snap;
  const d = designInputsOf(snap.value, ctx.project.currentPhase);
  if (!d.ok) return d;
  const prev = COMPUTED_DIRS.get(ctx);
  if (prev !== undefined) {
    dropDir(prev);
    FINALIZER.unregister(ctx);
  }
  sweepStaleComputedDirs();
  ensureExitHook();
  // Dạng dài (`realpath`): `%TEMP%` trên Windows có thể ở dạng 8.3 (`ADMINI~1`), còn `--add-dir` luôn
  // dạng dài; chỉ dẫn và `--add-dir` phải cùng một đường dẫn (test Windows Pha 2).
  const dir = realpathSync.native(mkdtempSync(join(tmpdir(), `${COMPUTED_PREFIX}${process.pid}-`)));
  COMPUTED_DIRS.set(ctx, dir);
  LIVE_DIRS.add(dir);
  FINALIZER.register(ctx, dir, ctx);
  const path = join(dir, kind === 'design' ? DESIGN_INPUT_FILE : REVIEW_INPUT_FILE);
  writeFileSync(path, formatDesignInputs(d.value, kind));
  return ok(path);
}

/** Xóa thư mục tạm của tệp tính sẵn của lần chạy (nếu có). */
export function removeComputedInput(ctx: DefinitionContext): void {
  const dir = COMPUTED_DIRS.get(ctx);
  if (dir === undefined) return;
  dropDir(dir);
  FINALIZER.unregister(ctx);
  COMPUTED_DIRS.delete(ctx);
}

/** Thư mục tạm hiện có của lần chạy (cho test). */
export const computedInputDir = (ctx: DefinitionContext): string | undefined =>
  COMPUTED_DIRS.get(ctx);

// ---------------------------------------------------------------- kiểm đơn vị (hàm thuần)

/** Tệp được `test-design` ghi: tài liệu `.md` ngay trong `docs/TEST` (trừ biên bản nghiệm thu). */
export function isDesignDoc(path: string): boolean {
  if (!path.startsWith(`${TEST_DIR}/`)) return false;
  const rest = path.slice(TEST_DIR.length + 1);
  return !rest.includes('/') && rest.endsWith('.md') && !EXECUTION_DOC.test(rest);
}

/** Tệp dữ liệu kiểm thử `docs/TEST/_data/test-data/<tên bộ>.yaml`. */
export function isTestDataFile(path: string): boolean {
  if (!path.startsWith(`${TEST_DATA_DIR}/`)) return false;
  const rest = path.slice(TEST_DATA_DIR.length + 1);
  return !rest.includes('/') && /\.ya?ml$/.test(rest);
}

/** Lỗi cấu trúc của các bảng TC trong một tài liệu (FR-S6-01). Hàm thuần. */
export function tcTableProblems(path: string, text: string): string[] {
  if (isTranslationText(text)) return [];
  const out: string[] = [];
  for (const t of readTcTables(text)) {
    if (t.missingColumns.length > 0)
      out.push(`${path}, bảng TC dòng ${t.line}: thiếu cột ${t.missingColumns.join(', ')}`);
    for (const tc of t.cases)
      for (const p of tcStructureProblems(tc)) out.push(`${path}, ${tc.code}: ${p}`);
  }
  return out;
}

/** Mã TC xuất hiện ở hơn một dòng trong các tài liệu ngôn ngữ gốc. Hàm thuần. */
export function duplicateTcCodes(texts: ReadonlyMap<string, string>): string[] {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const text of texts.values()) {
    if (isTranslationText(text)) continue;
    for (const t of readTestCases(text)) {
      if (seen.has(t.code)) dup.add(t.code);
      seen.add(t.code);
    }
  }
  return [...dup].sort();
}

/** Mã TC của các tài liệu ngôn ngữ gốc. */
function tcCodes(texts: Iterable<string>): Set<string> {
  const out = new Set<string>();
  for (const text of texts) {
    if (isTranslationText(text)) continue;
    for (const t of readTestCases(text)) out.add(t.code);
  }
  return out;
}

/**
 * Phát hiện dữ liệu thật trong một tệp mà tác tử ghi (FR-S6-05, NFR-02): tệp dữ liệu kiểm thử qua
 * `scanTestData` (đọc được YAML, có `sample: true`, không có dữ liệu cá nhân, bí mật); tài liệu `.md`
 * chỉ quét mẫu dữ liệu cá nhân và bí mật (ô "Dữ liệu" của TC cũng phải là dữ liệu giả). Hàm thuần.
 */
export function realDataFindings(
  path: string,
  text: string,
  patterns?: readonly PersonalDataPattern[],
): TestDataFinding[] {
  const all = scanTestData(path, text, patterns);
  return isTestDataFile(path)
    ? all
    : all.filter((f) => f.kind === 'personal_data' || f.kind === 'secret');
}

const LIST_MAX = 10;
const listed = (items: readonly string[]) =>
  items.length > LIST_MAX
    ? `${items.slice(0, LIST_MAX).join('; ')}; và ${items.length - LIST_MAX} chỗ khác`
    : items.join('; ');

// ---------------------------------------------------------------- đọc cây phụ

/** Phần đầu (tương đối với `dir`) của `path` là liên kết tượng trưng; không có thì `undefined`. */
function symlinkOn(dir: string, path: string): string | undefined {
  const parts = path.split('/').filter((p) => p !== '' && p !== '.');
  for (let i = 1; i <= parts.length; i++) {
    const sub = parts.slice(0, i).join('/');
    let link: boolean;
    try {
      link = lstatSync(join(dir, sub)).isSymbolicLink();
    } catch {
      return undefined;
    }
    if (link) return sub;
  }
  return undefined;
}

/** Văn bản các tài liệu `.md` ngay trong `docs/TEST` ở commit đầu của cây phụ `dir`. */
async function headDocs(dir: string): Promise<Result<Map<string, string>>> {
  const names = await git(dir, ['ls-tree', '-z', '--name-only', 'HEAD', '--', `${TEST_DIR}/`]);
  if (!names.ok) return names;
  const out = new Map<string, string>();
  for (const path of names.value.toString('utf8').split('\0')) {
    if (!isDesignDoc(path)) continue;
    const text = await git(dir, ['show', `HEAD:${path}`]);
    if (text.ok) out.set(path, text.value.toString('utf8'));
  }
  return ok(out);
}

/**
 * Đơn vị của `test-design` trong cây phụ `dir`, theo thứ tự:
 * 1. Chỉ ghi tài liệu `.md` ngay trong `docs/TEST` (kế hoạch, bộ test case, kịch bản UAT; không biên
 *    bản nghiệm thu) và `_data/test-data/<tên bộ>.yaml`; không xóa tài liệu, không qua liên kết tượng
 *    trưng; `br-thresholds.yaml` là của người soạn, `scripts/` là của tác tử `test-script` (ERR-PRJ-05).
 * 2. Dữ liệu thật trong tệp dữ liệu kiểm thử hoặc tài liệu vừa ghi (`realDataFindings`): SYS-02.
 * 3. Không làm mất mã TC đã có (ERR-DOC-04).
 * 4. Bảng TC của tài liệu vừa ghi đủ 9 cột và từng TC đủ cấu trúc; mã TC không trùng (SYS-02).
 */
export async function checkDesignUnit(
  dir: string,
  patterns?: readonly PersonalDataPattern[],
): Promise<Result<void>> {
  const changes = await worktreeChanges(dir);
  if (!changes.ok) return changes;
  const offending: string[] = [];
  const written: string[] = [];
  for (const c of changes.value) {
    if (!c.path.startsWith(`${TEST_DIR}/`)) continue; // bộ kiểm phạm vi của lõi loại tệp ngoài
    const link = symlinkOn(dir, c.path);
    if (link !== undefined) offending.push(`${link} (liên kết tượng trưng)`);
    else if (c.path === S6_FILES.thresholds)
      offending.push(`${c.path} (bảng ngưỡng do người soạn sửa)`);
    else if (isTestDataFile(c.path)) {
      if (c.kind !== 'deleted') written.push(c.path);
    } else if (!isDesignDoc(c.path)) offending.push(c.path);
    else if (c.kind === 'deleted') offending.push(`${c.path} (không xóa tài liệu)`);
    else written.push(c.path);
  }
  if (offending.length > 0) return err(OUT_OF_SCOPE, { files: offending.join(', ') });

  const texts = new Map(written.map((p) => [p, readFileSync(join(dir, p), 'utf8')]));
  const findings = [...texts].flatMap(([p, text]) => realDataFindings(p, text, patterns));
  if (findings.length > 0)
    return err('SYS-02', {
      files: [...new Set(findings.map((f) => f.path))].join(', '),
      reason: `dữ liệu kiểm thử phải là dữ liệu giả: ${listed(findings.map((f) => f.message))}`,
    });

  const before = await headDocs(dir);
  if (!before.ok) return before;
  const now = new Map(before.value);
  for (const [p, text] of texts) if (isDesignDoc(p)) now.set(p, text);
  const kept = tcCodes(now.values());
  const lost = [...tcCodes(before.value.values())].filter((c) => !kept.has(c));
  if (lost.length > 0) return err('ERR-DOC-04', { codes: lost.join(', ') });

  const problems = [...texts]
    .filter(([p]) => isDesignDoc(p))
    .flatMap(([p, text]) => tcTableProblems(p, text));
  const dup = duplicateTcCodes(now);
  if (dup.length > 0) problems.push(`mã TC trùng: ${dup.join(', ')}`);
  return problems.length === 0
    ? ok(undefined)
    : err('SYS-02', { files: written.join(', '), reason: listed(problems) });
}

// ---------------------------------------------------------------- điều kiện trước

/** Tệp dưới các thư mục `dirs` tại commit của lần chạy. */
async function filesUnder(ctx: DefinitionContext, dirs: string[]): Promise<Result<string[]>> {
  const out = await listFiles(ctx.repo, ctx.commit, dirs);
  return out.ok ? ok(out.value.map((f) => f.path)) : out;
}

/** Điều kiện của `test-design`: có SRS để sinh test case (thư mục `docs/SRS` có tài liệu `.md`). */
export async function srsPresent(ctx: DefinitionContext): Promise<Result<void>> {
  const files = await filesUnder(ctx, [SRS_DIR]);
  if (!files.ok) return files;
  return files.value.some((p) => p.endsWith('.md'))
    ? ok(undefined)
    : err('SYS-02', { file: SRS_DIR, reason: 'chưa có SRS để sinh test case' });
}

// ---------------------------------------------------------------- định nghĩa

export const TEST_DESIGN_DEFINITION: AgentDefinition = {
  agentType: TEST_DESIGN_AGENT,
  stages: [6],
  compose: true,
  skill: readSkill('test-design'),
  // Kế hoạch, bộ test case, kịch bản UAT, `test-data/`; `checkDesignUnit` thu hẹp trong `docs/TEST`.
  writeDirs: [TEST_DIR],
  allowedTools: [...READ, 'Write', 'Edit'],
  inputs: async (ctx) => {
    const files = await filesUnder(ctx, [SRS_DIR, TEST_DIR]);
    if (!files.ok) return files;
    const computed = await writeComputedInput(ctx, 'design');
    return computed.ok ? ok([...files.value, computed.value]) : computed;
  },
  precondition: srsPresent,
  beforeUnit: (dir) => checkDesignUnit(dir),
  finish: (_dir, _run, ctx) => {
    removeComputedInput(ctx);
    return Promise.resolve(ok(undefined));
  },
};

/**
 * Tác tử review của cổng 6: định nghĩa dùng chung kèm skill riêng (CHK-S6-10). Đầu vào thêm SRS (chỉ
 * đọc) và bảng từng BR kèm các TC của nó, tính tại commit lần nộp.
 */
export const S6_REVIEW_DEFINITION: AgentDefinition = {
  ...REVIEW_DEFINITION,
  stages: [6],
  skill: `${REVIEW_SKILL}\n${readSkill('review-s6')}`,
  inputs: async (ctx) => {
    const base = await REVIEW_DEFINITION.inputs(ctx);
    if (!base.ok) return base;
    const srs = await filesUnder(ctx, [SRS_DIR]);
    if (!srs.ok) return srs;
    const computed = await writeComputedInput(ctx, 'review');
    return computed.ok ? ok([...base.value, ...srs.value, computed.value]) : computed;
  },
  finish: async (dir, run, ctx) => {
    const done = (await REVIEW_DEFINITION.finish?.(dir, run, ctx)) ?? ok(undefined);
    removeComputedInput(ctx);
    return done;
  },
};

// ---------------------------------------------------------------- tác tử viết kịch bản (TSK-136)

export const TEST_SCRIPT_AGENT = 'test-script';
const DDD_API_DIR = 'docs/DDD/api';
const UIUX_DIR = 'docs/UIUX';

/**
 * Đơn vị của `test-script` trong cây phụ `dir` (đơn vị là một TC): chỉ ghi hoặc sửa tệp kịch bản
 * `scripts/ui/<TC>.spec.ts`, `scripts/api/<TC>.yaml` của TC tự động trong bộ test case tại HEAD của cây
 * phụ; không xóa, không liên kết tượng trưng (OUT_OF_SCOPE). Nội dung theo `scriptProblems`: tệp giao
 * diện chỉ nhập `@playwright/test` và ghi mã TC, tệp API đúng lược đồ (SYS-02).
 */
export async function checkScriptUnit(dir: string): Promise<Result<void>> {
  const changes = await worktreeChanges(dir);
  if (!changes.ok) return changes;
  const offending: string[] = [];
  const written: string[] = [];
  for (const c of changes.value) {
    const link = symlinkOn(dir, c.path);
    if (link !== undefined) offending.push(`${link} (liên kết tượng trưng)`);
    else if (!c.path.startsWith(`${SCRIPTS_DIR}/`) || scriptTc(c.path) === undefined)
      offending.push(c.path);
    else if (c.kind === 'deleted') offending.push(`${c.path} (không xóa kịch bản)`);
    else written.push(c.path);
  }
  if (offending.length > 0) return err(OUT_OF_SCOPE, { files: offending.join(', ') });
  const docs = await headDocs(dir);
  if (!docs.ok) return docs;
  const cases = new Map<string, TestCase>();
  for (const text of docs.value.values()) {
    if (isTranslationText(text)) continue;
    for (const t of readTestCases(text)) if (!cases.has(t.code)) cases.set(t.code, t);
  }
  const problems = written.flatMap((p) =>
    scriptProblems(p, readFileSync(join(dir, p), 'utf8'), cases),
  );
  return problems.length === 0
    ? ok(undefined)
    : err('SYS-02', { files: written.join(', '), reason: listed(problems) });
}

/** Điều kiện của `test-script`: bộ test case đã được duyệt (FR-S6-19) tại commit của lần chạy. */
export async function tcSetApproved(ctx: DefinitionContext): Promise<Result<void>> {
  // `test-script` thuộc phần thực hiện (mục 2.2 của DDD-06): cổng 5 phải Đã ký (BR-COR-25).
  const open = await executionOpen({ repo: ctx.repo, project: { value: ctx.project } }, ctx.commit);
  if (!open.ok) return open;
  const files = await filesUnder(ctx, [S6_FILES.approval]);
  if (!files.ok) return files;
  return files.value.includes(S6_FILES.approval)
    ? ok(undefined)
    : err('SYS-02', { file: S6_FILES.approval, reason: 'bộ test case chưa được duyệt' });
}

export const TEST_SCRIPT_DEFINITION: AgentDefinition = {
  agentType: TEST_SCRIPT_AGENT,
  stages: [6],
  compose: true,
  skill: readSkill('test-script'),
  writeDirs: [SCRIPTS_DIR],
  allowedTools: [...READ, 'Write', 'Edit'],
  inputs: async (ctx) => {
    const files = await filesUnder(ctx, [TEST_DIR, DDD_API_DIR, UIUX_DIR]);
    if (!files.ok) return files;
    return ok(
      files.value.filter(
        (p) =>
          (p.startsWith(`${TEST_DIR}/`) && (isDesignDoc(p) || p.startsWith(`${SCRIPTS_DIR}/`))) ||
          p === `${DDD_API_DIR}/openapi.yaml` ||
          (p.startsWith(`${UIUX_DIR}/`) && p.endsWith('.md')),
      ),
    );
  },
  precondition: tcSetApproved,
  beforeUnit: (dir) => checkScriptUnit(dir),
};

/** Tác tử của gói giai đoạn 6; đặt trước định nghĩa dùng chung trong sổ để được chọn trước. */
export const S6_AGENTS: readonly AgentDefinition[] = [
  TEST_DESIGN_DEFINITION,
  TEST_SCRIPT_DEFINITION,
  S6_REVIEW_DEFINITION,
];
