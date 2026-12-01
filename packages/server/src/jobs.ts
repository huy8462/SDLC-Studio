/**
 * Thao tác lâu chạy nền (TSK-114 bước 2; L4 của test Windows Pha 2): yêu cầu có tiêu đề
 * `Prefer: respond-async` (RFC 7240) nhận ngay 202 kèm `runId`; việc chạy tiếp trong tiến trình máy
 * chủ, tiến độ đi qua luồng sự kiện của lần chạy (`streamRunEvents`), sự kiện `ended` mang kết quả
 * dạng JSON: `{"status": 201, "body": ...}` khi xong, `{"status": 422, "error": ...}` khi lỗi. Dữ
 * liệu mà việc ghi (ảnh chụp, lần nộp) vẫn đọc lại được bằng các điểm cuối đọc như cũ. Không có
 * tiêu đề thì thao tác chạy đồng bộ như trước (dòng lệnh, kiểm thử).
 */
import { newRunId, type RunHandle } from '@sdlc-studio/core/agent';
import { appError, err, ok, type Result } from '@sdlc-studio/core/kernel';

import type { Call, Outcome } from './app.js';
import { errorBody, httpStatusOf } from './errors.js';

/** Yêu cầu muốn chạy nền. */
export function wantsAsync(call: Pick<Call, 'request'>): boolean {
  const prefer = call.request.headers['prefer'];
  const values = Array.isArray(prefer) ? prefer : prefer === undefined ? [] : [prefer];
  return values.some((v) => /(^|[\s,])respond-async($|[\s,;])/i.test(v));
}

/** Kết quả mang trong sự kiện `ended` của việc nền. */
export type JobResult =
  | { readonly status: number; readonly body: unknown }
  | { readonly status: number; readonly error: ReturnType<typeof errorBody> };

export interface JobInfo {
  readonly projectCode: string;
  readonly stage: number;
  /** Loại việc, ví dụ `s4.capture`, `gate.submit`; mỗi dự án một việc mỗi loại cùng lúc. */
  readonly type: string;
}

/**
 * Chạy `work` như việc nền nếu yêu cầu muốn, ngược lại chạy đồng bộ. Việc nền nhận `signal` của lần
 * chạy (nút Dừng, `stopRun`). Một việc cùng loại đang chạy
 * trên dự án thì ERR-AIC-06 kèm `runId` của việc đó.
 */
export async function maybeJob(
  call: Pick<Call, 'request' | 'deps' | 'lang'>,
  info: JobInfo,
  work: (progress: (message: string) => void, signal?: AbortSignal) => Promise<Result<Outcome>>,
): Promise<Result<Outcome>> {
  if (!wantsAsync(call)) return work(() => {});
  const manager = call.deps.agents.manager;
  const running = manager.activeJob(info.projectCode, info.type);
  if (running !== undefined) return err('ERR-AIC-06', { stage: info.stage, runId: running });
  const runId = newRunId(call.deps.clock);
  const handle = manager.register({
    runId,
    projectCode: info.projectCode,
    stage: info.stage,
    agentType: info.type,
    compose: false,
    kind: 'job',
  });
  const done = runJob(handle, call.lang, work);
  void done;
  return ok({ status: 202, body: { runId } });
}

async function runJob(
  handle: RunHandle,
  lang: Call['lang'],
  work: (progress: (message: string) => void, signal?: AbortSignal) => Promise<Result<Outcome>>,
): Promise<void> {
  let result: JobResult;
  try {
    const r = await work((message) => handle.emit('step', message), handle.signal);
    result = r.ok
      ? { status: r.value.status ?? 200, body: bodyOf(r.value) }
      : { status: httpStatusOf(r.error.code), error: errorBody(r.error, lang) };
  } catch (e) {
    result = { status: 500, error: errorBody(appError('SYS-01', {}, e), lang) };
  }
  handle.end(JSON.stringify(result));
}

function bodyOf(out: Outcome): unknown {
  if (out.json !== undefined) return JSON.parse(out.json) as unknown;
  return out.body ?? null;
}
