/**
 * Thao tác của các điểm cuối giai đoạn 5 (mục 6 của DDD-05). Mỗi hàm kiểm quyền ở dòng đầu, đọc dữ
 * liệu tại đầu nhánh và ghi trong đúng một commit. Máy chủ ánh xạ `operationId` tới các hàm này
 * (`packages/server/src/routes/stages.ts`).
 *
 * Cấu hình công cụ (SCR-56; TSK-120): đọc cần `project.read`; lưu và chạy thử cần `document.edit`
 * (người soạn). Chưa có `tools.yaml` thì trả cấu hình mặc định cho dự án Node.js (ADR-016) kèm cờ
 * `isDefault`; lưu lần đầu mới tạo tệp.
 */
import { Buffer } from 'node:buffer';

import { commit, headCommit, listFiles, readBlobs } from '@sdlc-studio/core/git';
import { ok, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  type Actor,
  type OpenedProject,
  type ProjectContext,
} from '@sdlc-studio/core/project';
import {
  parseToolsFile,
  runTool,
  TOOLS_FILE,
  type TaskCheckType,
  type ToolConfig,
  type ToolRun,
} from '@sdlc-studio/core/tools';

import { formatTools } from './store.js';
import {
  checkToolConfig,
  checkToolConfigs,
  defaultNodeTools,
  missingBlocking,
} from './tools-config.js';

type Ctx = Pick<ProjectContext, 'commitOptions'>;

export interface ToolConfigView {
  readonly tools: readonly ToolConfig[];
  /** Chưa có `tools.yaml`: `tools` là cấu hình mặc định, chưa lưu. */
  readonly isDefault: boolean;
  /** Loại kiểm tra Chặn chưa cấu hình (cảnh báo; BR-S5-23). */
  readonly missingBlocking: readonly TaskCheckType[];
}

interface ToolsAtHead {
  readonly head: string;
  /** `undefined`: tệp chưa có. */
  readonly tools?: readonly ToolConfig[];
  readonly blobHash?: string;
}

async function toolsAtHead(opened: OpenedProject): Promise<Result<ToolsAtHead>> {
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const listed = await listFiles(opened.repo, head.value, [TOOLS_FILE]);
  if (!listed.ok) return listed;
  const file = listed.value.find((f) => f.path === TOOLS_FILE);
  if (file === undefined) return ok({ head: head.value });
  const blobs = await readBlobs(opened.repo, [file.blobHash]);
  if (!blobs.ok) return blobs;
  const parsed = parseToolsFile(Buffer.from(blobs.value[0] ?? []).toString('utf8'));
  if (!parsed.ok) return parsed;
  return ok({ head: head.value, tools: parsed.value.tools, blobHash: file.blobHash });
}

/** `getToolConfig`. Cần quyền đọc. */
export async function getToolConfig(
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<ToolConfigView>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const at = await toolsAtHead(opened);
  if (!at.ok) return at;
  const tools = at.value.tools ?? defaultNodeTools();
  return ok({
    tools,
    isDefault: at.value.tools === undefined,
    missingBlocking: missingBlocking(tools),
  });
}

/**
 * `saveToolConfig`: chuẩn hóa, kiểm (SYS-02), thay toàn bộ `tools.yaml` trong một commit. Thiếu loại
 * Chặn vẫn lưu, kèm danh sách để giao diện cảnh báo. Cần quyền `document.edit`.
 */
export async function putToolConfig(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  input: unknown,
): Promise<Result<Omit<ToolConfigView, 'isDefault'>>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const checked = checkToolConfigs(input);
  if (!checked.ok) return checked;
  const at = await toolsAtHead(opened);
  if (!at.ok) return at;
  const done = await commit(
    opened.repo,
    {
      files: [
        {
          path: TOOLS_FILE,
          content: formatTools(checked.value),
          ...(at.value.blobHash !== undefined ? { baseBlobHash: at.value.blobHash } : {}),
        },
      ],
      message: 'Sửa cấu hình công cụ kiểm tra',
      trailers: { 'Sdlc-Action': 's5.tools' },
      author: { name: actor.displayName, email: actor.email },
    },
    ctx.commitOptions,
  );
  if (!done.ok) return done;
  return ok({ tools: checked.value, missingBlocking: missingBlocking(checked.value) });
}

/**
 * `testToolConfig`: chạy thử một cấu hình (chưa cần lưu) trong cây làm việc của repo, `{ref}` là đầu
 * nhánh. Không chạy được, quá thời gian chờ là kết quả `not_run` (ERR-S5-05 hiện trên giao diện), không
 * phải lỗi của lời gọi. Cần quyền `document.edit`.
 */
export async function testToolConfig(
  opened: OpenedProject,
  actor: Actor,
  input: unknown,
  options: { readonly signal?: AbortSignal; readonly env?: NodeJS.ProcessEnv } = {},
): Promise<Result<ToolRun>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const checked = checkToolConfig(input);
  if (!checked.ok) return checked;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  return ok(
    await runTool(checked.value, {
      root: opened.repo.root,
      ref: head.value,
      ...(options.signal ? { signal: options.signal } : {}),
      ...(options.env ? { env: options.env } : {}),
    }),
  );
}
