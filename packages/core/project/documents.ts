/**
 * Thao tác trên tài liệu của một dự án đã mở (nhóm điểm cuối "Tài liệu", "Truy vết" ở mục 6 của
 * DDD-00; TSK-022): ghép kiểm quyền của CMP-05 (bước 1 của `saveSection`), kho tài liệu CMP-01 và
 * kiểm tra truy vết CMP-03 (bước 7 của `saveSection`, FR-TRC-05). Máy chủ web và dòng lệnh gọi các
 * hàm này, không tự kiểm quyền.
 *
 * Bước 3 của `saveSection` (tài liệu Đã ký, ERR-DOC-03 kèm xác nhận) và dòng `Sdlc-Cr` của bước 6
 * dùng trạng thái tính của bộ máy cổng CMP-04 và CR của CMP-10 (TSK-070).
 */
import { join } from 'node:path';

import {
  allocateCode,
  diffVersions,
  getDocumentView,
  isOpenItemPending,
  listVersions,
  loadOpenItems,
  listDocuments,
  loadDocument,
  loadDocumentFiles,
  retireItem,
  saveSection,
  type Actor as Author,
  type SaveGuard,
  type DocLanguage,
  type Document,
  type DocumentFilter,
  type DocumentView,
  type DocumentVersion,
  type LoadOptions,
  type OpenItem,
  type SectionDiff,
} from '../docstore/index.js';
import { listCrViews, openCrsOfDoc } from '../change/index.js';
import { documentStatusResolver, readGateInputs } from '../gate/index.js';
import {
  documentTranslationStatus,
  markStale,
  translationPair,
  translationStatus,
  type SectionTranslation,
} from '../i18n/index.js';
import { headCommit, type Repo } from '../git/index.js';
import { err, ok, timed, type Result } from '../kernel/index.js';
import {
  checkTrace,
  createDiskCache,
  createMemo,
  createReportMemo,
  declarationTexts,
  neighbors,
  resolveCommit,
  searchCodes,
  traceIndexAt,
  traceMatrix,
  violationCounts,
  type BuildOptions,
  type CodeEntry,
  type CodeNeighbors,
  type IndexMemo,
  type MatrixFilter,
  type Memo,
  type ReportMemo,
  type TraceMatrix,
  type TraceReport,
  type Violation,
} from '../trace/index.js';
import { authorize } from './authorize.js';
import type { OpenedProject, ProjectContext } from './context.js';
import type { Actor, Project } from './model.js';

/** Bộ nạp mã của gói giai đoạn mà nơi gọi truyền vào, như của `sdlc check`. */
export type TraceOptions = Pick<BuildOptions, 'loaders'>;

interface ProjectMemos {
  readonly reports: ReportMemo;
  readonly indexes: IndexMemo;
  /** Văn bản vùng khai báo theo mã, theo commit, cho `searchCodes`. */
  readonly texts: Memo<Map<string, string>>;
}

const memos = new Map<string, ProjectMemos>();

/**
 * Bộ đệm phân tích tệp nguồn của dự án trong thư mục dữ liệu (mục 4.7 của DDD tổng quan), cộng bộ
 * nhớ kết quả kiểm tra và chỉ mục theo commit của dự án trong tiến trình.
 */
export function projectCache(
  ctx: Pick<ProjectContext, 'paths'>,
  opened: Pick<OpenedProject, 'ref'>,
): LoadOptions & ProjectMemos {
  const dir = join(ctx.paths.cacheDir, opened.ref.code);
  let m = memos.get(dir);
  if (m === undefined) {
    m = { reports: createReportMemo(), indexes: createMemo(2), texts: createMemo(2) };
    memos.set(dir, m);
  }
  return { cache: createDiskCache(dir), ...m };
}

function author(actor: Actor): Author {
  return { name: actor.displayName, email: actor.email };
}

/** Số vi phạm theo loại của một tài liệu: đủ 5 loại, không có khóa tổng. */
export function documentCounts(report: TraceReport, docId: string): Record<string, number> {
  const counts: Record<string, number> = {
    ...violationCounts({ violations: violationsOf(report, docId) }),
  };
  delete counts['total'];
  return counts;
}

/** Vi phạm thuộc một tài liệu. */
export function violationsOf(report: Pick<TraceReport, 'violations'>, docId: string): Violation[] {
  return report.violations.filter((v) => v.docId === docId);
}

/** Danh sách tài liệu tại đầu nhánh (`listDocuments`). Cần quyền đọc. */
export async function listProjectDocuments(
  ctx: Pick<ProjectContext, 'paths'>,
  opened: OpenedProject,
  actor: Actor,
  filter: DocumentFilter = {},
): Promise<Result<Document[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const statusOf = await statusResolver(opened, head.value);
  if (!statusOf.ok) return statusOf;
  return listDocuments({ repo: opened.repo, commit: head.value }, filter, {
    ...projectCache(ctx, opened),
    statusOf: statusOf.value,
  });
}

/** Trạng thái tính của tài liệu tại `commit` từ hồ sơ cổng (mục 4.2 của DDD-00). */
export async function statusResolver(
  opened: { readonly repo: Repo; readonly project: { readonly value: Project } },
  commit: string,
): Promise<Result<NonNullable<LoadOptions['statusOf']>>> {
  const inputs = await timed('gate', () =>
    readGateInputs(opened.repo, commit, opened.project.value),
  );
  if (!inputs.ok) return inputs;
  return ok(documentStatusResolver(inputs.value, opened.project.value.retiredDocs));
}

/**
 * Tài liệu để hiển thị (`getDocument`) tại `commit` hoặc đầu nhánh, kèm số vi phạm theo loại của
 * chính tài liệu đó trên cùng commit. Cần quyền đọc.
 */
export async function openDocumentView(
  ctx: Pick<ProjectContext, 'paths'>,
  opened: OpenedProject,
  actor: Actor,
  docId: string,
  language: DocLanguage,
  trace: TraceOptions,
  commit?: string,
): Promise<Result<DocumentView>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const cache = projectCache(ctx, opened);
  const report = await checkTrace(
    { repo: opened.repo, commit: commit ?? 'HEAD' },
    { ...trace, ...cache },
  );
  if (!report.ok) return report;
  const statusOf = await statusResolver(opened, report.value.commit);
  if (!statusOf.ok) return statusOf;
  const snap = { repo: opened.repo, commit: report.value.commit };
  const view = await timed('view', () =>
    getDocumentView(snap, docId, language, documentCounts(report.value, docId), {
      ...cache,
      statusOf: statusOf.value,
    }),
  );
  if (!view.ok || view.value.document.translationOf === undefined) return view;
  // Bản dịch: mục thuộc mục cấp 2 đã lệch so với bản gốc mang dấu "chưa cập nhật" (FR-PUB-07).
  const status = await timed('translation', () =>
    documentTranslationStatus(snap, docId, language, cache),
  );
  if (!status.ok) return status;
  return ok({ ...view.value, sections: markStale(view.value.sections, status.value) });
}

/** Kết quả của `saveSection` ở điểm cuối: commit mới và vi phạm của tài liệu trên commit đó. */
export interface SaveSectionResult {
  readonly commit: string;
  readonly violations: readonly Violation[];
}

/** Lưu một mục (bước 1 đến 7 của `saveSection` ở mục 5.1 của DDD-00). Cần quyền `document.edit`. */
export async function saveDocumentSection(
  ctx: Pick<ProjectContext, 'paths' | 'commitOptions'>,
  opened: OpenedProject,
  actor: Actor,
  input: {
    readonly docId: string;
    readonly sectionId: string;
    readonly content: string;
    readonly baseHash: string;
    readonly language: DocLanguage;
    /** Người dùng đã xác nhận sửa tài liệu Đã ký khi không có CR (bước 3). */
    readonly confirmUnsigned?: boolean;
  },
  trace: TraceOptions,
  guards: readonly SaveGuard[] = [],
): Promise<Result<SaveSectionResult>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const files = await loadDocumentFiles(
    { repo: opened.repo, commit: head.value },
    projectCache(ctx, opened),
  );
  if (!files.ok) return files;
  const file = files.value.find((f) => f.meta.id === input.docId);
  if (file === undefined) return err('SYS-03', { docId: input.docId });
  const statusOf = await statusResolver(opened, head.value);
  if (!statusOf.ok) return statusOf;
  // Bước 3: tài liệu Đã ký mà không có CR mở nào tác động (CR mở làm tài liệu thành Cần cập nhật).
  if (statusOf.value(file.meta) === 'signed' && input.confirmUnsigned !== true) {
    return err('ERR-DOC-03', { docId: input.docId, confirmable: true });
  }
  const crs = await listCrViews(opened.repo, head.value, opened.project.value);
  if (!crs.ok) return crs;
  const open = openCrsOfDoc(crs.value, input.docId);
  const saved = await saveSection(
    opened.repo,
    author(actor),
    input.docId,
    input.sectionId,
    input.content,
    input.baseHash,
    {
      ...ctx.commitOptions,
      language: input.language,
      guards,
      // Bước 6: tài liệu thuộc danh sách tác động của đúng một CR đang mở.
      ...(open.length === 1 && open[0] ? { trailers: { 'Sdlc-Cr': open[0].code } } : {}),
    },
  );
  if (!saved.ok) return saved;
  const report = await checkTrace(
    { repo: opened.repo, commit: saved.value.commit },
    { ...trace, ...projectCache(ctx, opened) },
  );
  if (!report.ok) return report;
  return ok({ commit: report.value.commit, violations: violationsOf(report.value, input.docId) });
}

/** Cấp mã kế tiếp cho tiền tố `prefix` trong tài liệu `docId`. Cần quyền `code.allocate`. */
export async function allocateDocumentCode(
  ctx: Pick<ProjectContext, 'paths' | 'commitOptions'>,
  opened: OpenedProject,
  actor: Actor,
  docId: string,
  prefix: string,
): Promise<Result<{ code: string; commit: string }>> {
  const allowed = authorize(actor, 'code.allocate');
  if (!allowed.ok) return allowed;
  const docs = await listProjectDocuments(ctx, opened, actor);
  if (!docs.ok) return docs;
  if (!docs.value.some((d) => d.docId === docId)) return err('SYS-03', { docId });
  return allocateCode(opened.repo, author(actor), prefix, ctx.commitOptions);
}

/**
 * Bỏ mục có mã `code` của tài liệu `docId` (ghi "Không áp dụng" kèm lý do) ở bản ngôn ngữ nguồn
 * của dự án. Cần quyền `item.retire`; thiếu lý do thì ERR-DOC-04; mã không thuộc tài liệu thì SYS-03.
 */
export async function retireDocumentItem(
  ctx: Pick<ProjectContext, 'paths' | 'commitOptions'>,
  opened: OpenedProject,
  actor: Actor,
  docId: string,
  code: string,
  reason: string,
): Promise<Result<{ commit: string }>> {
  const allowed = authorize(actor, 'item.retire');
  if (!allowed.ok) return allowed;
  const language = opened.project.value.sourceLanguage;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const loaded = await loadDocument(
    { repo: opened.repo, commit: head.value },
    docId,
    language,
    projectCache(ctx, opened),
  );
  if (!loaded.ok) return loaded;
  if (reason.trim() === '') return err('ERR-DOC-04', { code });
  if (!loaded.value.file.parsed.declarations.some((d) => d.code === code)) {
    return err('SYS-03', { docId, code });
  }
  const done = await retireItem(opened.repo, author(actor), code, reason, {
    ...ctx.commitOptions,
    language,
  });
  return done.ok ? ok({ commit: done.value.commit }) : done;
}

/** Kiểm tra truy vết (`checkTrace`) tại `commit` hoặc đầu nhánh. Cần quyền `trace.check`. */
export async function checkProjectTrace(
  ctx: Pick<ProjectContext, 'paths'>,
  opened: OpenedProject,
  actor: Actor,
  trace: TraceOptions,
  commit?: string,
): Promise<Result<TraceReport>> {
  const allowed = authorize(actor, 'trace.check');
  if (!allowed.ok) return allowed;
  return checkTrace(
    { repo: opened.repo, commit: commit ?? 'HEAD' },
    { ...trace, ...projectCache(ctx, opened) },
  );
}

/**
 * Kết quả kiểm tra truy vết để xem (`getTraceReport`; DEF-P4-012): cùng báo cáo như `checkTrace`
 * nhưng chỉ cần quyền đọc, để SCR-07 hiện số vi phạm cho mọi quyền.
 */
export async function getProjectTraceReport(
  ctx: Pick<ProjectContext, 'paths'>,
  opened: OpenedProject,
  actor: Actor,
  trace: TraceOptions,
  commit?: string,
): Promise<Result<TraceReport>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  return checkTrace(
    { repo: opened.repo, commit: commit ?? 'HEAD' },
    { ...trace, ...projectCache(ctx, opened) },
  );
}

/** Các phiên bản của tài liệu ở ngôn ngữ nguồn của dự án (`listVersions`). Cần quyền đọc. */
export async function listDocumentVersions(
  ctx: Pick<ProjectContext, 'paths'>,
  opened: OpenedProject,
  actor: Actor,
  docId: string,
): Promise<Result<DocumentVersion[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  return listVersions(
    { repo: opened.repo, commit: head.value },
    docId,
    opened.project.value.sourceLanguage,
    projectCache(ctx, opened),
  );
}

/** Khác biệt theo mục giữa hai phiên bản (`compareVersions`). Cần quyền đọc. */
export async function compareDocumentVersions(
  ctx: Pick<ProjectContext, 'paths'>,
  opened: OpenedProject,
  actor: Actor,
  docId: string,
  from: string,
  to: string,
): Promise<Result<SectionDiff[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  return diffVersions(
    { repo: opened.repo, commit: head.value },
    docId,
    opened.project.value.sourceLanguage,
    from,
    to,
    projectCache(ctx, opened),
  );
}

/**
 * Điểm mở của cả dự án (`listOpenItems`), theo thứ tự loại tài liệu rồi số. `status` là `open`
 * (chưa có quyết định) hoặc `decided`; bỏ trống thì trả tất cả. Cần quyền đọc.
 */
export async function listProjectOpenItems(
  opened: OpenedProject,
  actor: Actor,
  status?: string,
): Promise<Result<OpenItem[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const files = await loadOpenItems({ repo: opened.repo, commit: head.value });
  if (!files.ok) return files;
  const items = files.value.flatMap((f) => f.items);
  if (status === 'open') return ok(items.filter(isOpenItemPending));
  if (status === 'decided') return ok(items.filter((i) => !isOpenItemPending(i)));
  return ok(items);
}

/** Ma trận truy vết tại đầu nhánh (`getTraceMatrix`). Cần quyền đọc. */
export async function getProjectTraceMatrix(
  ctx: Pick<ProjectContext, 'paths'>,
  opened: OpenedProject,
  actor: Actor,
  trace: TraceOptions,
  filter: MatrixFilter,
): Promise<Result<TraceMatrix>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const index = await traceIndexAt(
    { repo: opened.repo, commit: 'HEAD' },
    { ...trace, ...projectCache(ctx, opened) },
  );
  return index.ok ? traceMatrix(index.value, filter) : index;
}

/** Một mã và các mã nối với nó tại đầu nhánh (`getCodeNeighbors`). Mã không có: SYS-03. */
export async function getProjectCodeNeighbors(
  ctx: Pick<ProjectContext, 'paths'>,
  opened: OpenedProject,
  actor: Actor,
  trace: TraceOptions,
  code: string,
): Promise<Result<CodeNeighbors>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const index = await traceIndexAt(
    { repo: opened.repo, commit: 'HEAD' },
    { ...trace, ...projectCache(ctx, opened) },
  );
  return index.ok ? neighbors(index.value, code) : index;
}

/** Tìm mã theo tiền tố hoặc cụm từ trong vùng khai báo tại đầu nhánh (`searchCodes`). */
export async function searchProjectCodes(
  ctx: Pick<ProjectContext, 'paths'>,
  opened: OpenedProject,
  actor: Actor,
  trace: TraceOptions,
  q: string,
): Promise<Result<CodeEntry[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const cache = projectCache(ctx, opened);
  const commit = await resolveCommit({ repo: opened.repo, commit: 'HEAD' });
  if (!commit.ok) return commit;
  const snap = { repo: opened.repo, commit: commit.value };
  const index = await traceIndexAt(snap, { ...trace, ...cache });
  if (!index.ok) return index;
  const key = `${opened.repo.root}\0${commit.value}`;
  let texts = cache.texts.get(key);
  if (texts === undefined) {
    const read = await declarationTexts(snap, index.value.sourceLanguage, cache);
    if (!read.ok) return read;
    texts = read.value;
    cache.texts.set(key, texts);
  }
  return ok(searchCodes(index.value, q, texts));
}

/**
 * Trạng thái dịch của tài liệu sang `language` tại đầu nhánh (`getTranslationStatus`), kèm giai
 * đoạn của tài liệu (để chạy tác tử dịch). Cần quyền đọc; tài liệu không có: SYS-03.
 */
export async function getProjectTranslationStatus(
  ctx: Pick<ProjectContext, 'paths'>,
  opened: OpenedProject,
  actor: Actor,
  docId: string,
  language: DocLanguage,
): Promise<Result<{ stage: number; sections: SectionTranslation[] }>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const files = await loadDocumentFiles(
    { repo: opened.repo, commit: head.value },
    projectCache(ctx, opened),
  );
  if (!files.ok) return files;
  const { source, translation } = translationPair(files.value, docId, language);
  if (!source) return err('SYS-03', { docId });
  const sections =
    source.meta.language === language
      ? []
      : translationStatus(source.parsed, {
          sections: translation?.parsed.sections ?? [],
          ...(translation?.meta.sourceHashes
            ? { sourceHashes: translation.meta.sourceHashes }
            : {}),
        });
  return ok({ stage: source.meta.stage, sections });
}
