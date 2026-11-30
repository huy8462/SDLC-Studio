/**
 * Xuất bản cho một dự án đã mở (`createExport`, `listExports`, `downloadExport` ở mục 6 của DDD-00;
 * trình tự UC-5.1 ở mục 7.5; TSK-062): kiểm quyền đọc, đọc tài liệu hoặc ma trận truy vết tại commit
 * đầu nhánh kèm trạng thái tính từ hồ sơ cổng (nhãn Bản nháp), rồi giao cho CMP-08.
 */
import { loadDocument } from '../docstore/index.js';
import { headCommit, readBlobs } from '../git/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import {
  checkExportRequest,
  createExport,
  listExports,
  projectExportsDir,
  readExport,
  type CreateExportOptions,
  type ExportFile,
  type ExportRequest,
  type ExportSource,
} from '../publish/index.js';
import { traceIndexAt, traceMatrix } from '../trace/index.js';
import { authorize } from './authorize.js';
import type { OpenedProject, ProjectContext } from './context.js';
import { projectCache, statusResolver, type TraceOptions } from './documents.js';
import type { Actor } from './model.js';

const dirOf = (ctx: Pick<ProjectContext, 'paths'>, opened: OpenedProject) =>
  projectExportsDir(ctx.paths.exportsDir, opened.ref.code);

async function sourceOf(
  ctx: Pick<ProjectContext, 'paths'>,
  opened: OpenedProject,
  request: ExportRequest,
  commit: string,
  trace: TraceOptions,
): Promise<Result<ExportSource>> {
  const cache = projectCache(ctx, opened);
  const snap = { repo: opened.repo, commit };
  if (request.kind === 'trace_matrix') {
    const index = await traceIndexAt(snap, { ...trace, ...cache });
    if (!index.ok) return index;
    const matrix = traceMatrix(index.value, {});
    if (!matrix.ok) return matrix;
    return ok({ kind: 'trace_matrix', matrix: matrix.value, projectCode: opened.ref.code });
  }
  const statusOf = await statusResolver(opened, commit);
  if (!statusOf.ok) return statusOf;
  const loaded = await loadDocument(snap, request.docId ?? '', request.language, {
    ...cache,
    statusOf: statusOf.value,
  });
  if (!loaded.ok) return loaded;
  const blobs = await readBlobs(opened.repo, [loaded.value.file.blobHash]);
  if (!blobs.ok) return blobs;
  const bytes = blobs.value[0];
  if (bytes === undefined) return err('SYS-03', { docId: request.docId ?? '' });
  const d = loaded.value.document;
  return ok({
    kind: request.kind,
    source: Buffer.from(bytes).toString('utf8'),
    meta: { id: d.docId, type: d.type, title: d.title, version: d.version, status: d.status },
  });
}

/** Tạo bản xuất từ commit đầu nhánh. Cần quyền đọc. */
export async function createProjectExport(
  ctx: Pick<ProjectContext, 'paths' | 'clock'>,
  opened: OpenedProject,
  actor: Actor,
  request: ExportRequest,
  trace: TraceOptions,
  options: Pick<CreateExportOptions, 'packDir' | 'render'>,
): Promise<Result<ExportFile>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const checked = checkExportRequest(request);
  if (!checked.ok) return checked;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const source = await sourceOf(ctx, opened, request, head.value, trace);
  if (!source.ok) return source;
  return createExport(request, source.value, {
    ...options,
    dir: dirOf(ctx, opened),
    commit: head.value,
    now: ctx.clock.now(),
  });
}

/** Các bản xuất của dự án, mới nhất trước. Cần quyền đọc. */
export function listProjectExports(
  ctx: Pick<ProjectContext, 'paths'>,
  opened: OpenedProject,
  actor: Actor,
): Result<ExportFile[]> {
  const allowed = authorize(actor, 'project.read');
  return allowed.ok ? ok(listExports(dirOf(ctx, opened))) : allowed;
}

/** Tệp của một bản xuất. Cần quyền đọc; không có: SYS-03. */
export function readProjectExport(
  ctx: Pick<ProjectContext, 'paths'>,
  opened: OpenedProject,
  actor: Actor,
  exportId: string,
): ReturnType<typeof readExport> {
  const allowed = authorize(actor, 'project.read');
  return allowed.ok ? readExport(dirOf(ctx, opened), exportId) : allowed;
}
