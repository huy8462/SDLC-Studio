/**
 * Bước thu thập dữ liệu ngoài (mục 6.2 của DDD tổng quan; TSK-042). Chạy công cụ không tất định
 * (kiểm đường dẫn, khả năng truy cập, công cụ của dự án, kết quả đo), ghi kết quả vào
 * `.sdlc/stages/S<n>/collected/<loại>.yaml` kèm commit nội dung được đo, rồi commit `gate.collect`.
 * CHK đọc tệp này từ ảnh chụp; kết quả của commit nội dung cũ không được dùng cho commit mới.
 */
import { commit, type CommitAuthor, type CommitOptions, type Repo } from '../git/index.js';
import { err, ok, stringifyYaml, type Clock, type Result } from '../kernel/index.js';
import { checksFor, type CheckRegistry } from './checks/registry.js';
import { collectedPath, contentCommitOf } from './snapshot.js';

/** Hàm thu thập một loại dữ liệu cho cổng tại commit nội dung. */
export type Collector = (input: {
  readonly repo: Repo;
  readonly gate: number;
  readonly contentCommit: string;
}) => Promise<Result<unknown>>;

/** Loại dữ liệu ngoài mà các CHK của cổng cần. */
export function neededKinds(registry: CheckRegistry, gate: number): string[] {
  return [...new Set(checksFor(registry, gate).flatMap((c) => c.needs ?? []))].sort();
}

export interface CollectOutput {
  /** Commit sau bước thu thập; không thu gì thì là đầu nhánh. */
  readonly commit: string;
  readonly kinds: readonly string[];
}

/** Chạy bước thu thập của cổng `gate`. Thiếu hàm thu thập cho một loại cần thì SYS-07. */
export async function collectForGate(
  repo: Repo,
  gate: number,
  registry: CheckRegistry,
  collectors: Readonly<Record<string, Collector>>,
  author: CommitAuthor,
  options: CommitOptions & { readonly clock: Clock },
): Promise<Result<CollectOutput>> {
  const kinds = neededKinds(registry, gate);
  const content = await contentCommitOf(repo, 'HEAD', gate);
  if (!content.ok) return content;
  if (kinds.length === 0) return ok({ commit: content.value, kinds });
  const files: { path: string; content: string }[] = [];
  for (const kind of kinds) {
    const run = collectors[kind];
    if (run === undefined) return err('SYS-07', { tool: kind });
    const r = await run({ repo, gate, contentCommit: content.value });
    if (!r.ok) return r;
    const at = options.clock
      .now()
      .toISOString()
      .replace(/\.\d{3}Z$/, 'Z');
    files.push({
      path: collectedPath(gate, kind),
      content: stringifyYaml({ kind, commit: content.value, at, result: r.value }),
    });
  }
  const done = await commit(
    repo,
    {
      files,
      message: `Thu thập dữ liệu cho cổng ${gate}: ${kinds.join(', ')}`,
      trailers: { 'Sdlc-Action': 'gate.collect', 'Sdlc-Gate': String(gate) },
      author,
    },
    options,
  );
  return done.ok ? ok({ commit: done.value.commit, kinds }) : done;
}
