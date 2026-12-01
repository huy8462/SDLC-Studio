/**
 * Thao tác của các điểm cuối giai đoạn 2 (mục 6 của DDD-02; TSK-085). Mỗi hàm kiểm quyền ở dòng đầu
 * (CMP-05), đọc dữ liệu tại đầu nhánh và ghi trong đúng một commit. Máy chủ ánh xạ `operationId` tới
 * các hàm này (`packages/server/src/routes/stages.ts`); `rewriteSection` chạy tác tử qua bộ điều phối
 * nên nằm ở máy chủ, `scanVagueWords` nhận danh mục từ của gói miền từ máy chủ.
 */
import { loadDocumentFiles, type DocLanguage, type DocumentFile } from '@sdlc-studio/core/docstore';
import { scanVagueWords, type VagueWord } from '@sdlc-studio/core/gate';
import { commit, headCommit, readFileAt, type CommitFile } from '@sdlc-studio/core/git';
import { err, ok, timestamp, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  projectCache,
  statusResolver,
  type Actor,
  type OpenedProject,
  type ProjectContext,
} from '@sdlc-studio/core/project';

import { checkExample, readExamples, type ExampleCheck } from './examples.js';
import { scopeTable, type ScopeTable } from './rules.js';
import {
  FUNCTION_NAME_MAX,
  validateFunctions,
  type BrdReviewLine,
  type FunctionItem,
  type FunctionListApproval,
  type NumericExample,
  type OpenItem,
  type VagueWordHit,
} from './model.js';
import {
  APPROVAL_PATH,
  formatApproval,
  isApproved,
  listHash,
  readS2Data,
  S2_FILES,
  s2File,
  type S2Read,
} from './store.js';

type Ctx = Pick<ProjectContext, 'paths' | 'clock' | 'commitOptions'>;

const author = (actor: Actor) => ({ name: actor.displayName, email: actor.email });

async function atHead(opened: OpenedProject): Promise<Result<S2Read & { head: string }>> {
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS2Data(opened.repo, head.value);
  return read.ok ? ok({ head: head.value, ...read.value }) : read;
}

async function write(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  files: readonly CommitFile[],
  message: string,
  action: string,
): Promise<Result<string>> {
  const done = await commit(
    opened.repo,
    { files, message, trailers: { 'Sdlc-Action': action }, author: author(actor) },
    ctx.commitOptions,
  );
  return done.ok ? ok(done.value.commit) : done;
}

/** Tệp SRS (cả hai ngôn ngữ) tại `commit`. */
async function srsFiles(
  ctx: Ctx,
  opened: OpenedProject,
  at: string,
): Promise<Result<DocumentFile[]>> {
  const files = await loadDocumentFiles(
    { repo: opened.repo, commit: at },
    projectCache(ctx, opened),
  );
  return files.ok ? ok(files.value.filter((f) => f.meta.type === 'SRS')) : files;
}

// ---------------------------------------------------------------------------------------------
// Đánh giá BRD (FR-S2-01, FR-S2-02)

/** `getBrdReview`. Cần quyền đọc. */
export async function getReview(
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<readonly BrdReviewLine[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const d = await atHead(opened);
  return d.ok ? ok(d.value.data.brdReview) : d;
}

export const ANSWER_MAX = 5000;
export const RECOMMENDATION_MAX = 500;
const CR_CODE = /^CR-[0-9]+$/;

/** Hai phương án mặc định của điểm mở tạo từ một dòng đánh giá. */
export const REVIEW_OPEN_ITEM_OPTIONS = [
  'Giữ nguyên như BRD',
  'Sửa theo câu trả lời của nghiệp vụ',
] as const;

export interface ReviewAnswer {
  /** `answered` (mặc định), `open_item` (ghi thành điểm mở của SRS), `cr` (đã tạo CR trên BRD). */
  readonly status?: 'answered' | 'open_item' | 'cr';
  readonly answer?: string;
  readonly crCode?: string;
  /** Khuyến nghị cho điểm mở (tối đa 500 ký tự), dùng khi `status = open_item`. */
  readonly recommendation?: string;
}

/**
 * `answerBrdReviewLine` (sơ đồ trạng thái mục 4 của DDD-02): ghi câu trả lời; hoặc chuyển dòng thành
 * điểm mở của SRS (thêm điểm mở cùng commit); hoặc ghi mã CR đã tạo từ dòng. Cần quyền
 * `document.edit`.
 */
export async function answerReview(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  id: number,
  input: ReviewAnswer,
): Promise<Result<BrdReviewLine>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const status = input.status ?? 'answered';
  const answer = input.answer?.trim() ?? '';
  if ([...answer].length > ANSWER_MAX) return err('SYS-02', { field: 'answer' });
  const recommendation = input.recommendation?.trim() ?? '';
  if ([...recommendation].length > RECOMMENDATION_MAX)
    return err('SYS-02', { field: 'recommendation' });
  if (status === 'answered' && answer === '') return err('SYS-02', { field: 'answer' });
  if (status === 'cr' && !CR_CODE.test(input.crCode ?? ''))
    return err('SYS-02', { field: 'crCode' });
  const d = await atHead(opened);
  if (!d.ok) return d;
  const lines = d.value.data.brdReview;
  const line = lines.find((l) => l.id === id);
  if (!line) return err('SYS-03', { lineId: id });
  const next: BrdReviewLine = {
    ...line,
    status,
    ...(answer === '' ? {} : { answer }),
    ...(status === 'cr' ? { crCode: input.crCode as string } : {}),
  };
  const files: CommitFile[] = [
    s2File(
      'brdReview',
      lines.map((l) => (l.id === id ? next : l)),
      d.value.blobs.brdReview,
    ),
  ];
  if (status === 'open_item' && line.status !== 'open_item') {
    const items = d.value.data.openItems;
    const item: OpenItem = {
      no: items.reduce((m, o) => Math.max(m, o.no), 0) + 1,
      content: `${line.brqCodes.join(', ')}: ${line.content}`,
      options: [...REVIEW_OPEN_ITEM_OPTIONS],
      ...(recommendation === '' ? {} : { recommendation }),
      blocking: 'blocks_srs',
    };
    files.push(s2File('openItems', [...items, item], d.value.blobs.openItems));
  }
  const done = await write(
    ctx,
    opened,
    actor,
    files,
    `Đánh giá BRD: dòng ${id} (${status})`,
    's2.brdReview',
  );
  return done.ok ? ok(next) : done;
}

export interface CrPrefill {
  readonly title: string;
  readonly description: string;
  readonly changedCodes: readonly string[];
}

export const CR_TITLE_MAX = 150;

/** Dữ liệu điền sẵn cho biểu mẫu CR trên BRD từ một dòng đánh giá (mục 5.1). Hàm thuần. */
export function crPrefillOf(line: BrdReviewLine): CrPrefill {
  const title = line.content.replace(/\s+/g, ' ').trim();
  return {
    title: [...title].slice(0, CR_TITLE_MAX).join(''),
    description: line.answer ? `${line.content}\n\nTrả lời: ${line.answer}` : line.content,
    changedCodes: line.brqCodes,
  };
}

/** `createCrFromReviewLine`: không tạo CR, trả dữ liệu điền sẵn. Cần quyền `cr.create`. */
export async function crPrefill(
  opened: OpenedProject,
  actor: Actor,
  id: number,
): Promise<Result<CrPrefill>> {
  const allowed = authorize(actor, 'cr.create');
  if (!allowed.ok) return allowed;
  const d = await atHead(opened);
  if (!d.ok) return d;
  const line = d.value.data.brdReview.find((l) => l.id === id);
  return line ? ok(crPrefillOf(line)) : err('SYS-03', { lineId: id });
}

// ---------------------------------------------------------------------------------------------
// Danh sách chức năng (FR-S2-03, FR-S2-16)

export interface FunctionList {
  readonly functions: readonly FunctionItem[];
  /** Có khi danh sách hiện tại đã duyệt (mã băm khớp). */
  readonly approval?: FunctionListApproval;
  /** Bảng phạm vi theo pha của SRS (nguồn duy nhất của cột Pha). */
  readonly scope?: ScopeTable;
}

/** Văn bản của các tệp SRS bản gốc tại `head`. */
async function srsTexts(ctx: Ctx, opened: OpenedProject, head: string): Promise<Result<string[]>> {
  const files = await srsFiles(ctx, opened, head);
  if (!files.ok) return files;
  const out: string[] = [];
  for (const f of files.value.filter((x) => !x.meta.translationOf)) {
    const text = await readFileAt(opened.repo, head, f.path);
    if (!text.ok) return text;
    out.push(text.value.content);
  }
  return ok(out);
}

/** `listFunctions`: danh sách, bản duyệt còn hiệu lực, bảng phạm vi theo pha. Cần quyền đọc. */
export async function listFunctionList(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<FunctionList>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const d = await atHead(opened);
  if (!d.ok) return d;
  const texts = await srsTexts(ctx, opened, d.value.head);
  if (!texts.ok) return texts;
  const scope = scopeTable(texts.value);
  const approved = isApproved(d.value.approval, d.value.functionsText);
  return ok({
    functions: d.value.data.functions,
    ...(approved && d.value.approval ? { approval: d.value.approval } : {}),
    ...(scope ? { scope } : {}),
  });
}

/** Một tài liệu SRS bản gốc Đã ký: sửa phải qua CR (ERR-DOC-03). */
async function srsSigned(ctx: Ctx, opened: OpenedProject, head: string): Promise<Result<boolean>> {
  const files = await srsFiles(ctx, opened, head);
  if (!files.ok) return files;
  const statusOf = await statusResolver(opened, head);
  if (!statusOf.ok) return statusOf;
  return ok(files.value.some((f) => !f.meta.translationOf && statusOf.value(f.meta) === 'signed'));
}

/**
 * `saveFunctions`: kiểm lược đồ (tên tối đa 150 ký tự, pha), số thứ tự không trùng; SRS Đã ký thì
 * ERR-DOC-03. Danh sách đổi làm bản duyệt mất hiệu lực. Cần quyền `document.edit`.
 */
export async function saveFunctionList(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  functions: unknown,
): Promise<Result<{ functions: readonly FunctionItem[] }>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const checked = validateFunctions({ items: functions }, { file: S2_FILES.functions });
  if (!checked.ok)
    return err('SYS-02', {
      field: 'functions',
      reason: String(checked.error.params['reason'] ?? ''),
    });
  const items = checked.value.items.map((f) => ({ ...f, name: f.name.trim() }));
  const nos = new Set(items.map((f) => f.no));
  if (nos.size !== items.length) return err('SYS-02', { field: 'functions', reason: 'số lặp lại' });
  if (items.some((f) => f.name === '' || [...f.name].length > FUNCTION_NAME_MAX))
    return err('SYS-02', { field: 'functions', reason: 'tên' });
  const d = await atHead(opened);
  if (!d.ok) return d;
  const signed = await srsSigned(ctx, opened, d.value.head);
  if (!signed.ok) return signed;
  if (signed.value) return err('ERR-DOC-03', { document: 'SRS' });
  const done = await write(
    ctx,
    opened,
    actor,
    [s2File('functions', items, d.value.blobs.functions)],
    'Sửa danh sách chức năng',
    's2.functions',
  );
  return done.ok ? ok({ functions: items }) : done;
}

/**
 * `approveFunctions` (FR-S2-16): người giữ vai trò ký của cổng 2 duyệt danh sách hiện tại; bản ghi
 * duyệt mang mã băm SHA-256 của `functions.yaml`. Danh sách rỗng thì SYS-02.
 */
export async function approveFunctionList(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<FunctionListApproval>> {
  const signRoles = opened.project.value.gates.find((g) => g.gate === 2)?.signRoles ?? [];
  const allowed = authorize(actor, 'gate.approve', { signRoles });
  if (!allowed.ok) return allowed;
  const d = await atHead(opened);
  if (!d.ok) return d;
  if (d.value.functionsText === undefined || d.value.data.functions.length === 0)
    return err('SYS-02', { field: 'functions', reason: 'danh sách rỗng' });
  const approval: FunctionListApproval = {
    approvedBy: actor.userId,
    approvedAt: timestamp(ctx.clock),
    listHash: listHash(d.value.functionsText),
  };
  const done = await write(
    ctx,
    opened,
    actor,
    [
      {
        path: APPROVAL_PATH,
        content: formatApproval(approval),
        ...(d.value.approvalBlob ? { baseBlobHash: d.value.approvalBlob } : {}),
      },
    ],
    'Duyệt danh sách chức năng',
    's2.functions.approve',
  );
  return done.ok ? ok(approval) : done;
}

// ---------------------------------------------------------------------------------------------
// Từ mơ hồ, ví dụ số (FR-S2-13, FR-S2-06)

/** `scanVagueWords` trên mọi tệp SRS tại đầu nhánh, theo danh mục của ngôn ngữ từng tệp. */
export async function vagueWordHits(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  words: Readonly<Partial<Record<DocLanguage, readonly VagueWord[]>>>,
): Promise<Result<VagueWordHit[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const files = await srsFiles(ctx, opened, head.value);
  if (!files.ok) return files;
  const out: VagueWordHit[] = [];
  for (const f of files.value) {
    const text = await readFileAt(opened.repo, head.value, f.path);
    if (!text.ok) return text;
    out.push(...scanVagueWords(f, text.value.content, words[f.meta.language] ?? []));
  }
  return ok(out);
}

/** Kết quả tính lại một ví dụ kèm vị trí; ví dụ thiếu phần ghi ERR-S2-02 ở `problem`. */
export interface ExampleResult {
  readonly br: string;
  readonly docId?: string;
  readonly line?: number;
  readonly example?: NumericExample;
  readonly computed?: string;
  readonly matches: boolean;
  readonly problem?: string;
  readonly missing?: readonly string[];
}

const fromCheck = (c: ExampleCheck, at: { docId?: string; line?: number } = {}): ExampleResult => ({
  br: c.example.br,
  ...at,
  example: c.example,
  ...(c.computed === undefined ? {} : { computed: c.computed }),
  matches: c.matches,
  ...(c.problem === undefined ? {} : { problem: c.problem }),
});

/** BR có vùng khai báo chứa dòng, hoặc BR khai báo gần nhất phía trước. */
function brAtOf(file: DocumentFile): (line: number) => string | undefined {
  const brs = file.parsed.declarations
    .filter((d) => d.kind === 'BR')
    .sort((a, b) => a.line - b.line);
  return (line) =>
    brs.find((d) => d.regionStart <= line && line <= d.regionEnd)?.code ??
    brs.filter((d) => d.line < line).at(-1)?.code;
}

/**
 * `recomputeExamples` (FR-S2-06): tính lại mọi khối `sdlc-example` của SRS bản gốc và mọi ví dụ của
 * `examples.yaml`. Không ghi gì. Cần quyền đọc.
 */
export async function recompute(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<ExampleResult[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const d = await atHead(opened);
  if (!d.ok) return d;
  const files = await srsFiles(ctx, opened, d.value.head);
  if (!files.ok) return files;
  const out: ExampleResult[] = [];
  for (const f of files.value.filter((x) => !x.meta.translationOf)) {
    const text = await readFileAt(opened.repo, d.value.head, f.path);
    if (!text.ok) return text;
    for (const b of readExamples(text.value.content, brAtOf(f))) {
      const at = { docId: f.meta.id, line: b.line };
      if (b.example) out.push(fromCheck(checkExample(b.example), at));
      else
        out.push({
          br: b.br,
          ...at,
          matches: false,
          problem: 'ERR-S2-02',
          ...(b.missing ? { missing: b.missing } : {}),
        });
    }
  }
  for (const ex of d.value.data.examples) out.push(fromCheck(checkExample(ex)));
  return ok(out);
}

// ---------------------------------------------------------------------------------------------
// Sơ đồ (FR-S2-11)

/** Loại sơ đồ được nhận và từ khóa đầu của mô tả Mermaid tương ứng (mục 5.5). */
export const DIAGRAM_KINDS: Readonly<Record<string, RegExp>> = {
  flowchart: /^\s*(flowchart|graph)\b/,
  sequence: /^\s*sequenceDiagram\b/,
  state: /^\s*stateDiagram-v2\b/,
  usecase: /^\s*(flowchart|graph)\b/,
};

export const DIAGRAM_SOURCE_MAX = 20_000;

export type RenderSvg = (
  diagrams: readonly { id: string; source: string }[],
) => Promise<Result<readonly { id: string; svg: string }[]>>;

/**
 * `renderDiagram`: vẽ một sơ đồ qua CMP-19 (`render`). Loại không nhận hoặc mô tả không khớp loại
 * thì SYS-02; lỗi cú pháp của Mermaid là ERR-S2-04 kèm dòng lỗi; máy chưa có trình duyệt giữ
 * ERR-PUB-02. Cần quyền đọc.
 */
export async function drawDiagram(
  actor: Actor,
  source: string,
  type: string,
  render: RenderSvg,
): Promise<Result<{ svg: string }>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const kind = DIAGRAM_KINDS[type];
  if (!kind) return err('SYS-02', { field: 'type' });
  if (source.trim() === '' || source.length > DIAGRAM_SOURCE_MAX)
    return err('SYS-02', { field: 'source' });
  if (!kind.test(source)) return err('ERR-S2-04', { line: 1, reason: `không phải sơ đồ ${type}` });
  const drawn = await render([{ id: 'diagram', source }]);
  if (!drawn.ok) {
    const p = drawn.error.params;
    if (p['reason'] === 'no_browser' || p['diagram'] === undefined) return drawn;
    return err('ERR-S2-04', {
      ...(p['line'] === undefined ? {} : { line: p['line'] }),
      reason: String(p['reason'] ?? ''),
    });
  }
  const svg = drawn.value[0]?.svg;
  return svg === undefined ? err('ERR-S2-04', { reason: 'không có hình' }) : ok({ svg });
}
