/**
 * DEF đang mở của dự án cho tác tử `plan` (TSK-150): DEF ở `.sdlc/stages/S6/defects/` (DDD-06) có trạng
 * thái khác Đã đóng (`closed`) và Không phải lỗi (`not_a_defect`). Gói giai đoạn 5 chỉ đọc vài trường
 * của tệp, không phụ thuộc gói giai đoạn 6.
 */
import { Buffer } from 'node:buffer';

import { listFiles, readBlobs, type Repo } from '@sdlc-studio/core/git';
import { ok, parseYamlValue, type Result } from '@sdlc-studio/core/kernel';

import { DEFECTS_DIR } from './context.js';

const DEF_FILE = /\/(DEF-[0-9]{3,})\.yaml$/;
const CLOSED = new Set(['closed', 'not_a_defect']);

export interface OpenDefect {
  readonly code: string;
  readonly status: string;
  readonly severity: string;
  /** FR, BR hoặc mã khác mà DEF vi phạm (nếu có). */
  readonly requirement?: string;
  readonly tc?: string;
  readonly summary: string;
}

const text = (v: unknown): string | undefined =>
  typeof v === 'string' && v !== '' ? v : undefined;

/** DEF đang mở từ nội dung tệp theo đường dẫn, theo mã. Tệp sai dạng bị bỏ qua. Hàm thuần. */
export function openDefectsFrom(files: ReadonlyMap<string, string>): OpenDefect[] {
  const out: OpenDefect[] = [];
  for (const [path, content] of files) {
    const code = DEF_FILE.exec(path)?.[1];
    if (code === undefined) continue;
    const v = parseYamlValue(content, path);
    if (!v.ok || typeof v.value !== 'object' || v.value === null) continue;
    const d = v.value as Record<string, unknown>;
    const status = text(d['status']);
    if (status === undefined || CLOSED.has(status)) continue;
    const firstLine = (text(d['reproSteps']) ?? '').split('\n')[0] ?? '';
    const requirement = text(d['requirement']);
    const tc = text(d['tc']);
    out.push({
      code,
      status,
      severity: text(d['severity']) ?? '',
      ...(requirement ? { requirement } : {}),
      ...(tc ? { tc } : {}),
      summary: [...firstLine].slice(0, 200).join(''),
    });
  }
  return out.sort((a, b) => a.code.localeCompare(b.code, 'en', { numeric: true }));
}

/** DEF đang mở tại `commit`; chưa có thư mục DEF thì danh sách rỗng. */
export async function readOpenDefects(repo: Repo, commit: string): Promise<Result<OpenDefect[]>> {
  const listed = await listFiles(repo, commit, [DEFECTS_DIR]);
  if (!listed.ok) return listed;
  const files = listed.value.filter((f) => DEF_FILE.test(f.path));
  const blobs = await readBlobs(
    repo,
    files.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  return ok(
    openDefectsFrom(
      new Map(
        files.map((f, i) => [f.path, Buffer.from(blobs.value[i] ?? []).toString('utf8')] as const),
      ),
    ),
  );
}
