/**
 * Thao tác của 11 điểm cuối giai đoạn 1 (mục 6 của DDD-01; TSK-079). Mỗi hàm kiểm quyền ở dòng đầu
 * (CMP-05), đọc dữ liệu tại đầu nhánh và ghi trong đúng một commit. Máy chủ ánh xạ `operationId`
 * tới các hàm này (`packages/server/src/routes/stages.ts`), không tự kiểm quyền.
 */
import {
  listDocuments,
  loadDocumentFiles,
  applyBump,
  changelogDate,
  nextVersion,
  type Document,
  type DocumentFile,
} from '@sdlc-studio/core/docstore';
import { collectedPath, collectForGate, createRegistry } from '@sdlc-studio/core/gate';
import { commit, headCommit, listFiles, readFileAt, type CommitFile } from '@sdlc-studio/core/git';
import { err, ok, parseYamlValue, timestamp, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  projectCache,
  statusResolver,
  type Actor,
  type OpenedProject,
  type ProjectContext,
} from '@sdlc-studio/core/project';

import { MARKET_REPORT, marketReportCommit } from './agents.js';
import { LINK_CHECK_KIND, roleOf, S1_CHECKS } from './checks.js';
import {
  validateLinkChecks,
  type ClarifyQuestion,
  type IdeaBrief,
  type LinkCheck,
  type OpenItem,
  type Source,
  type SourceStatus,
} from './model.js';
import { linkCheckCollector, type S1PackDeps } from './pack.js';
import {
  answerQuestion,
  checkAttachment,
  checkIdea,
  decideOpenItem,
  decisionChangeText,
  markSource,
  resolveOpenItemMarkers,
  reviewValid,
  splitBrd,
  type AnswerInput,
  type SplitPart,
} from './rules.js';
import {
  formatMarketReview,
  MARKET_REVIEW_PATH,
  readMarketReview,
  readS1Data,
  s1File,
  type S1BlobHashes,
  type S1Data,
} from './store.js';

type Ctx = Pick<ProjectContext, 'paths' | 'clock' | 'commitOptions'>;

const author = (actor: Actor) => ({ name: actor.displayName, email: actor.email });

async function dataAtHead(
  opened: OpenedProject,
): Promise<Result<{ head: string; data: S1Data; blobs: S1BlobHashes }>> {
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS1Data(opened.repo, head.value);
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

const EMPTY_IDEA: IdeaBrief = { problem: '', users: '', outcome: '', constraints: '' };

/** `getIdeaBrief`; chưa có phiếu thì bốn trường rỗng. Cần quyền đọc. */
export async function getIdea(opened: OpenedProject, actor: Actor): Promise<Result<IdeaBrief>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const d = await dataAtHead(opened);
  return d.ok ? ok(d.value.data.idea ?? EMPTY_IDEA) : d;
}

/** `saveIdeaBrief`: kiểm 4 trường (ERR-S1-01), ghi `idea.yaml`. Cần quyền `document.edit`. */
export async function saveIdea(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  input: IdeaBrief,
): Promise<Result<IdeaBrief>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const idea = checkIdea(input);
  if (!idea.ok) return idea;
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  const done = await write(
    ctx,
    opened,
    actor,
    [s1File('idea', idea.value, d.value.blobs.idea)],
    'Lưu phiếu ý tưởng',
    's1.idea',
  );
  return done.ok ? ok(idea.value) : done;
}

/**
 * `uploadIdeaAttachment`: kiểm tệp (ERR-S1-04), ghi vào `docs/BRD/_data/attachments/` và thêm vào
 * danh sách tệp đính kèm của phiếu ý tưởng nếu phiếu đã có. Cần quyền `document.edit`.
 */
export async function uploadAttachment(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  name: string,
  bytes: Uint8Array,
): Promise<Result<{ path: string }>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const checked = checkAttachment(name, bytes);
  if (!checked.ok) return checked;
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  const path = checked.value.path;
  const files: CommitFile[] = [{ path, content: bytes }];
  const idea = d.value.data.idea;
  if (idea && !(idea.attachments ?? []).includes(path)) {
    files.push(
      s1File(
        'idea',
        { ...idea, attachments: [...(idea.attachments ?? []), path] },
        d.value.blobs.idea,
      ),
    );
  }
  const done = await write(ctx, opened, actor, files, `Đính kèm ${path}`, 's1.attach');
  return done.ok ? ok({ path }) : done;
}

/** `listClarifyQuestions`. Cần quyền đọc. */
export async function listQuestions(
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<ClarifyQuestion[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const d = await dataAtHead(opened);
  return d.ok ? ok([...d.value.data.questions]) : d;
}

/** Số điểm mở kế tiếp: lớn hơn mọi số đã có trong danh sách và trong chuỗi "(chờ xác nhận, Open item n)". */
async function nextOpenItemNo(opened: OpenedProject, head: string, items: readonly OpenItem[]) {
  const files = await loadDocumentFiles({ repo: opened.repo, commit: head });
  if (!files.ok) return files;
  let max = items.reduce((a, o) => Math.max(a, o.no), 0);
  for (const f of files.value) {
    if (f.meta.type !== 'BRD') continue;
    for (const s of f.parsed.infoStates) max = Math.max(max, s.openItem ?? 0);
  }
  return ok(max + 1);
}

/**
 * `answerClarifyQuestion`: trả lời, hoặc "chưa quyết định" kèm tạo điểm mở, trong một commit
 * (mục 5.1). Trả lời trống: ERR-S1-01. Cần quyền `document.edit`.
 */
export async function answer(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  questionId: number,
  input: AnswerInput,
): Promise<Result<ClarifyQuestion>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  const next = await nextOpenItemNo(opened, d.value.head, d.value.data.openItems);
  if (!next.ok) return next;
  const r = answerQuestion(
    d.value.data.questions,
    d.value.data.openItems,
    questionId,
    input,
    next.value,
  );
  if (!r.ok) return r;
  const files: CommitFile[] = [s1File('questions', r.value.questions, d.value.blobs.questions)];
  if (r.value.created) files.push(s1File('openItems', r.value.openItems, d.value.blobs.openItems));
  const done = await write(
    ctx,
    opened,
    actor,
    files,
    `Trả lời câu hỏi làm rõ số ${questionId}`,
    's1.answer',
  );
  return done.ok ? ok(r.value.question) : done;
}

/** `listSources`: nguồn, số liệu, nhận định. Cần quyền đọc. */
/** Báo cáo thị trường hiện có và lần rà soát của nó (phần thêm của `listSources`, SCR-27). */
export interface MarketReportInfo {
  readonly docId: string;
  readonly language: 'vi' | 'en';
  /** Lần rà soát gần nhất; `current` là false khi báo cáo đã đổi sau đó (ERR-S1-05). */
  readonly review?: { readonly reviewer: string; readonly at: string; readonly current: boolean };
}

export interface SourceSetView extends Pick<S1Data, 'sources' | 'dataPoints' | 'claims'> {
  readonly report?: MarketReportInfo;
  /** Kết quả kiểm tra đường dẫn của lần thu thập gần nhất (có thể của commit nội dung cũ). */
  readonly linkChecks: LinkCheck[];
}

/** Kết quả kiểm tra đường dẫn đã thu thập tại `ref`; chưa thu thập thì danh sách rỗng. */
async function storedLinkChecks(opened: OpenedProject, ref: string): Promise<Result<LinkCheck[]>> {
  const path = collectedPath(1, LINK_CHECK_KIND);
  const file = await readFileAt(opened.repo, ref, path);
  if (!file.ok) return file.error.code === 'SYS-03' ? ok([]) : file;
  const value = parseYamlValue(file.value.content, path);
  if (!value.ok) return value;
  return validateLinkChecks((value.value as { result?: unknown }).result ?? [], { file: path });
}

/**
 * `listSources`: nguồn, số liệu, nhận định; kèm báo cáo thị trường (mã tài liệu, lần rà soát) và kết
 * quả kiểm tra đường dẫn gần nhất để SCR-27 hiện. Cần quyền đọc.
 */
export async function listSourceSet(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<SourceSetView>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  const { sources, dataPoints, claims } = d.value.data;
  const files = await loadDocumentFiles(
    { repo: opened.repo, commit: d.value.head },
    projectCache(ctx, opened),
  );
  if (!files.ok) return files;
  const market = files.value.filter((f) => roleOf(f) === 'market');
  const src = market.find((f) => !f.meta.translationOf) ?? market[0];
  let report: MarketReportInfo | undefined;
  if (src) {
    const review = await readMarketReview(opened.repo, d.value.head);
    if (!review.ok) return review;
    const content = await marketReportCommit(opened.repo, d.value.head);
    if (!content.ok) return content;
    const r = review.value.review;
    report = {
      docId: src.meta.id,
      language: src.meta.language,
      ...(r
        ? {
            review: {
              reviewer: r.reviewer,
              at: r.at,
              current: content.value !== undefined && reviewValid(r, content.value),
            },
          }
        : {}),
    };
  }
  const linkChecks = await storedLinkChecks(opened, d.value.head);
  if (!linkChecks.ok) return linkChecks;
  return ok({
    sources,
    dataPoints,
    claims,
    ...(report ? { report } : {}),
    linkChecks: linkChecks.value,
  });
}

/** `markSource`: đánh dấu nguồn và cờ "cần sửa" trong một commit (mục 5.2). Cần quyền `document.edit`. */
export async function setSourceStatus(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  no: number,
  status: SourceStatus,
): Promise<Result<Source>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  const r = markSource(d.value.data, no, status);
  if (!r.ok) return r;
  const b = d.value.blobs;
  const done = await write(
    ctx,
    opened,
    actor,
    [
      s1File('sources', r.value.sources, b.sources),
      ...(d.value.data.dataPoints.length > 0
        ? [s1File('dataPoints', r.value.dataPoints, b.dataPoints)]
        : []),
      ...(d.value.data.claims.length > 0 ? [s1File('claims', r.value.claims, b.claims)] : []),
    ],
    `Đánh dấu nguồn số ${no} ${status === 'unused' ? 'không dùng' : 'dùng lại'}`,
    's1.source',
  );
  return done.ok ? ok(r.value.source) : done;
}

/**
 * `checkSourceLinks`: chạy bước thu thập `link-check` của cổng 1 (commit `gate.collect`) và trả kết
 * quả của từng nguồn đường dẫn đang dùng. Cần quyền `document.edit`.
 */
export async function checkLinks(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  deps: Omit<S1PackDeps, 'clock'> = {},
): Promise<Result<LinkCheck[]>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const done = await collectForGate(
    opened.repo,
    1,
    createRegistry(S1_CHECKS),
    { [LINK_CHECK_KIND]: linkCheckCollector({ ...deps, clock: ctx.clock }) },
    author(actor),
    { ...ctx.commitOptions, clock: ctx.clock },
  );
  if (!done.ok) return done;
  return storedLinkChecks(opened, 'HEAD');
}

/**
 * `completeMarketReview`: ghi người rà soát, thời điểm và commit nội dung của báo cáo thị trường
 * (mục 5.2). Chưa có báo cáo: SYS-03. Cần quyền `document.edit`.
 */
export async function completeReview(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<void>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const listed = await listFiles(opened.repo, 'HEAD', ['docs/BRD']);
  if (!listed.ok) return listed;
  if (!listed.value.some((f) => MARKET_REPORT.test(f.path))) {
    return err('SYS-03', { document: 'MKT' });
  }
  const report = await marketReportCommit(opened.repo, 'HEAD');
  if (!report.ok) return report;
  if (report.value === undefined) return err('SYS-03', { document: 'MKT' });
  const current = await readFileAt(opened.repo, 'HEAD', MARKET_REVIEW_PATH);
  const done = await write(
    ctx,
    opened,
    actor,
    [
      {
        path: MARKET_REVIEW_PATH,
        content: formatMarketReview({
          reviewer: actor.userId,
          at: timestamp(ctx.clock),
          contentCommit: report.value,
        }),
        ...(current.ok ? { baseBlobHash: current.value.blobHash } : {}),
      },
    ],
    'Hoàn tất rà soát báo cáo thị trường',
    's1.reviewDone',
  );
  return done.ok ? ok(undefined) : done;
}

/** Tài liệu BRD (không phải báo cáo thị trường, business case), gom theo mã. */
function brdGroups(files: readonly DocumentFile[]): Map<string, DocumentFile[]> {
  const out = new Map<string, DocumentFile[]>();
  for (const f of files) {
    if (f.meta.type !== 'BRD' || roleOf(f) !== 'brd') continue;
    out.set(f.meta.id, [...(out.get(f.meta.id) ?? []), f]);
  }
  return out;
}

/**
 * `decideOpenItem` (mục 5.3, FR-S1-12): BRD Đã ký mà không có CR Đã duyệt tác động thì ERR-S1-03.
 * Ghi quyết định, chuyển quyết định cũ vào lịch sử, tăng số thứ hai của phiên bản và thêm một dòng
 * bảng ghi nhận thay đổi cho BRD nhắc điểm mở (không có thì BRD tổng quan), trong một commit. Cần
 * quyền `document.edit` (SCR-29 "Quyết định: Người soạn", mục 7.1 của SRS-01).
 */
export async function decide(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  no: number,
  decision: string,
): Promise<Result<OpenItem>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  const files = await loadDocumentFiles(
    { repo: opened.repo, commit: d.value.head },
    projectCache(ctx, opened),
  );
  if (!files.ok) return files;
  const groups = brdGroups(files.value);
  const statusOf = await statusResolver(opened, d.value.head);
  if (!statusOf.ok) return statusOf;
  // Tài liệu Đã ký mà không có CR mở nào tác động (CR Đã duyệt làm tài liệu thành Cần cập nhật).
  for (const group of groups.values()) {
    const src = group.find((f) => !f.meta.translationOf) ?? group[0];
    if (src && statusOf.value(src.meta) === 'signed') return err('ERR-S1-03', { itemId: no });
  }
  const now = ctx.clock.now();
  const previous = d.value.data.openItems.find((o) => o.no === no)?.decision;
  const r = decideOpenItem(
    d.value.data.openItems,
    d.value.data.questions,
    no,
    decision,
    now.toISOString().slice(0, 10),
  );
  if (!r.ok) return r;
  const mentioning = [...groups.entries()].filter(([, g]) =>
    g.some((f) => f.parsed.infoStates.some((s) => s.openItem === no)),
  );
  const targets =
    mentioning.length > 0
      ? mentioning
      : [...groups.entries()].filter(([, g]) => g.some((f) => !f.meta.parent));
  const writes: CommitFile[] = [
    s1File('openItems', r.value.openItems, d.value.blobs.openItems),
    ...(r.value.questions.some((q, i) => q !== d.value.data.questions[i])
      ? [s1File('questions', r.value.questions, d.value.blobs.questions)]
      : []),
  ];
  for (const [, group] of targets) {
    const src = group.find((f) => !f.meta.translationOf) ?? group[0];
    if (src === undefined) continue;
    const to = nextVersion(src.meta.version, 'minor');
    for (const f of group) {
      const text = await readFileAt(opened.repo, d.value.head, f.path);
      if (!text.ok) return text;
      const vi = f.meta.language === 'vi';
      const lang = vi ? 'vi' : 'en';
      const chosen = r.value.item.decision ?? '';
      const bumped = applyBump(text.value.content, f.parsed, f.meta.version, to, {
        date: changelogDate(now),
        location: `Open item ${no}`,
        // DEF-P4-036: đổi quyết định thì ghi cả giá trị cũ.
        description: decisionChangeText(previous, chosen, lang),
        reason: vi ? 'Quyết định của chủ sản phẩm' : 'Product owner decision',
      });
      writes.push({
        path: f.path,
        // DEF-P4-035: đoạn "(chờ xác nhận, Open item n)" được cập nhật theo quyết định.
        content: resolveOpenItemMarkers(bumped, no, chosen, lang),
        baseBlobHash: f.blobHash,
      });
    }
  }
  const done = await write(ctx, opened, actor, writes, `Quyết định điểm mở số ${no}`, 's1.decide');
  return done.ok ? ok(r.value.item) : done;
}

/**
 * `splitBrd` (mục 5.4): tách BRD tổng quan (cả hai ngôn ngữ) theo `parts` trong một commit. BRD
 * đang Đã ký: ERR-DOC-03. Cần quyền `document.edit`.
 */
export async function split(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  parts: readonly SplitPart[],
): Promise<Result<Document[]>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const cache = projectCache(ctx, opened);
  const files = await loadDocumentFiles({ repo: opened.repo, commit: head.value }, cache);
  if (!files.ok) return files;
  const overviews = [...brdGroups(files.value).values()].filter((g) =>
    g.every((f) => !f.meta.parent),
  );
  if (overviews.length !== 1) return err('SYS-02', { overview: overviews.length });
  const group = overviews[0] as DocumentFile[];
  const statusOf = await statusResolver(opened, head.value);
  if (!statusOf.ok) return statusOf;
  const src = group.find((f) => !f.meta.translationOf) ?? group[0];
  if (src && statusOf.value(src.meta) === 'signed') {
    return err('ERR-DOC-03', { docId: src.meta.id });
  }
  const existing = new Set(files.value.map((f) => f.path));
  const writes: CommitFile[] = [];
  for (const f of group) {
    const text = await readFileAt(opened.repo, head.value, f.path);
    if (!text.ok) return text;
    const r = splitBrd(
      { path: f.path, text: text.value.content, meta: f.meta, sections: f.parsed.sections },
      parts,
      changelogDate(ctx.clock.now()),
    );
    if (!r.ok) return r;
    for (const d of r.value.details) {
      if (existing.has(d.path)) return err('SYS-02', { file: d.path });
      writes.push({ path: d.path, content: d.text });
    }
    writes.push({ path: f.path, content: r.value.overview.text, baseBlobHash: f.blobHash });
  }
  const done = await write(
    ctx,
    opened,
    actor,
    writes,
    `Tách BRD ${src?.meta.id ?? ''} thành ${parts.map((p) => p.id).join(', ')}`,
    's1.split',
  );
  if (!done.ok) return done;
  const statusAfter = await statusResolver(opened, done.value);
  if (!statusAfter.ok) return statusAfter;
  const docs = await listDocuments(
    { repo: opened.repo, commit: done.value },
    { stage: 1 },
    { ...cache, statusOf: statusAfter.value },
  );
  if (!docs.ok) return docs;
  const ids = new Set(parts.map((p) => p.id));
  return ok(docs.value.filter((x) => ids.has(x.docId)));
}
