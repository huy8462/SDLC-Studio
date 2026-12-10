/**
 * Xuất bản cho một dự án đã mở (`createExport`, `listExports`, `downloadExport` ở mục 6 của DDD-00;
 * trình tự UC-5.1 ở mục 7.5; TSK-062): kiểm quyền đọc, đọc tài liệu hoặc ma trận truy vết tại commit
 * đầu nhánh kèm trạng thái tính từ hồ sơ cổng (nhãn Bản nháp), rồi giao cho CMP-08.
 */
import { loadDocument } from '../docstore/index.js';
import { listFiles, readBlobs, type Repo } from '../git/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import {
  imageRefs,
  localizeImage,
  repoPathOf,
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
import { filterMatrixRows, resolveCommit, traceIndexAt, traceMatrix } from '../trace/index.js';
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
    // Xuất đúng các dòng, cột đang hiển thị (DEF-P4-029): tầng, pha, tình trạng, cụm tìm.
    const matrix = traceMatrix(index.value, {
      ...(request.layers ? { layers: request.layers } : {}),
      ...(request.phase === undefined ? {} : { phase: request.phase }),
    });
    if (!matrix.ok) return matrix;
    const rows = filterMatrixRows(matrix.value, {
      ...(request.status ? { status: request.status } : {}),
      ...(request.query ? { query: request.query } : {}),
    });
    return ok({ kind: 'trace_matrix', matrix: rows, projectCode: opened.ref.code });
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
  const source = Buffer.from(bytes).toString('utf8');
  const images = await imagesOf(
    opened.repo,
    commit,
    loaded.value.file.path,
    source,
    request.language,
  );
  if (!images.ok) return images;
  return ok({
    kind: request.kind,
    source,
    meta: { id: d.docId, type: d.type, title: d.title, version: d.version, status: d.status },
    ...(images.value.size > 0 ? { images: images.value } : {}),
  });
}

/**
 * Ảnh PNG mà tài liệu `docPath` ghi, đọc tại `commit` (FR-S8-12; TSK-171): đường dẫn ảnh hướng dẫn
 * được đổi sang thư mục của ngôn ngữ bản xuất khi tệp đó có, nếu không thì giữ đường dẫn gốc. Ảnh
 * không có trong repo bị bỏ qua (bản xuất giữ chữ thay thế).
 */
export async function imagesOf(
  repo: Repo,
  commit: string,
  docPath: string,
  source: string,
  language: string,
): Promise<Result<Map<string, Uint8Array>>> {
  const refs = imageRefs(source);
  const out = new Map<string, Uint8Array>();
  if (refs.length === 0) return ok(out);
  const wanted = refs.map((src) => ({
    src,
    paths: [repoPathOf(docPath, localizeImage(src, language)), repoPathOf(docPath, src)],
  }));
  const dirs = [
    ...new Set(wanted.flatMap((w) => w.paths.map((p) => p.split('/').slice(0, -1).join('/')))),
  ];
  const listed = await listFiles(repo, commit, dirs);
  if (!listed.ok) return listed;
  const blobOf = new Map(listed.value.map((f) => [f.path, f.blobHash]));
  const picks = wanted.flatMap((w) => {
    const p = w.paths.find((x) => blobOf.has(x));
    return p === undefined ? [] : [{ src: w.src, blob: blobOf.get(p) ?? '' }];
  });
  const blobs = await readBlobs(
    repo,
    picks.map((p) => p.blob),
  );
  if (!blobs.ok) return blobs;
  picks.forEach((p, i) => {
    const b = blobs.value[i];
    if (b !== undefined) out.set(p.src, b);
  });
  return ok(out);
}

/**
 * Tạo bản xuất từ commit đầu nhánh, hoặc từ `request.commit` (FR-PUB-03, DEF-P4-030: đọc tệp
 * nguồn tại commit đó và ghi mã commit đó lên tệp). Commit không có: SYS-03. Cần quyền đọc.
 */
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
  const commit = await resolveCommit({
    repo: opened.repo,
    commit: request.commit?.trim() || 'HEAD',
  });
  if (!commit.ok) return commit;
  const source = await sourceOf(ctx, opened, request, commit.value, trace);
  if (!source.ok) return source;
  return createExport(request, source.value, {
    ...options,
    dir: dirOf(ctx, opened),
    commit: commit.value,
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
