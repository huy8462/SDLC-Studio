/**
 * Môi trường của dự án (thực thể `Environment`, mục 3.2 và 5.1 của DDD-07; CMP-27; TSK-144). Dùng chung
 * cho giai đoạn 6 (đợt SIT), 7 (hiệu năng, diễn tập) và 8 (vận hành).
 *
 * - `listEnvironments`: cần `project.read`; đọc `.sdlc/project/environments.yaml` tại đầu nhánh (tệp
 *   viết tay của Pha 3 đọc nguyên trạng); chưa có tệp thì danh sách rỗng.
 * - `saveEnvironments`: cần `document.edit` (Người soạn); thay cả danh sách bằng một commit. Sai lược đồ
 *   hoặc ràng buộc (tên trùng, quá một production, `isProduction` khác `kind = production`, địa chỉ
 *   không phải http, https hay có thông tin đăng nhập, truy vấn, mảnh) là SYS-02 kèm `field` là đường
 *   dẫn tới trường sai. Thông tin xác thực không nằm trong tệp: chỉ `secretRef` (lược đồ không nhận
 *   trường lạ). Đầu nhánh đổi giữa lúc đọc và ghi: ERR-DOC-02 từ lõi.
 */
import { commit, headCommit } from '@sdlc-studio/core/git';
import { compileSchema, err, ok, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  ENVIRONMENT_SCHEMA,
  ENVIRONMENTS_FILE,
  environmentsProblem,
  formatEnvironmentsFile,
  readEnvironmentsFile,
  type Actor,
  type Environment,
  type OpenedProject,
  type ProjectContext,
} from '@sdlc-studio/core/project';

type Ctx = Pick<ProjectContext, 'commitOptions'>;

const validateBody = compileSchema<{ environments: Environment[] }>({
  type: 'object',
  additionalProperties: false,
  required: ['environments'],
  properties: { environments: { type: 'array', maxItems: 50, items: ENVIRONMENT_SCHEMA } },
});

/** Thân yêu cầu `saveEnvironments` thành danh sách đã kiểm; sai là SYS-02 kèm `field`. Hàm thuần. */
export function environmentsOf(body: unknown): Result<readonly Environment[]> {
  const v = validateBody(body);
  if (!v.ok) {
    const path = String(v.error.params?.['path'] ?? '/').replace(/^\//, '');
    return err('SYS-02', {
      field: path || 'environments',
      reason: String(v.error.params?.['reason'] ?? ''),
    });
  }
  const p = environmentsProblem(v.value.environments);
  return p
    ? err('SYS-02', { field: `environments/${p.index}/${p.field}`, reason: p.reason })
    : ok(v.value.environments);
}

/** `listEnvironments`: môi trường của dự án tại đầu nhánh. */
export async function listEnvironments(
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<readonly Environment[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const r = await readEnvironmentsFile(opened.repo, head.value);
  return r.ok ? ok(r.value.environments) : r;
}

/** `saveEnvironments`: thay danh sách môi trường bằng một commit; trả danh sách đã ghi. */
export async function saveEnvironments(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  body: unknown,
): Promise<Result<{ environments: readonly Environment[] }>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const list = environmentsOf(body);
  if (!list.ok) return list;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const before = await readEnvironmentsFile(opened.repo, head.value);
  // Tệp hiện có sai (viết tay) vẫn được thay bằng danh sách mới hợp lệ.
  const base = before.ok ? before.value.blobHash : undefined;
  const content = formatEnvironmentsFile(list.value);
  const done = await commit(
    opened.repo,
    {
      files: [
        { path: ENVIRONMENTS_FILE, content, ...(base === undefined ? {} : { baseBlobHash: base }) },
      ],
      message: 'Khai báo môi trường',
      trailers: { 'Sdlc-Action': 's7.environments.save' },
      author: { name: actor.displayName, email: actor.email },
    },
    ctx.commitOptions,
  );
  return done.ok ? ok({ environments: list.value }) : done;
}
