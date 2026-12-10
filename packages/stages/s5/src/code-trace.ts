/**
 * Truy vết FR tới mã nguồn (FR-S5-12; mục 5.6 của DDD-05; TSK-129 bước 3).
 *
 * `getCodeTrace(phase)`: với mỗi FR của pha (cột Pha): các TSK có FR trong `frCodes`; các tệp đổi trong
 * commit gộp của các TSK đã nhận (so với cha thứ nhất, trừ `docs/` và `.sdlc/`); các tệp test ở đầu
 * nhánh chính có mã FR hoặc mã BR mà FR liên kết xuống. FR chưa có TSK `accepted` được đánh dấu.
 */
import { gitText, listFiles, readBlobs, type Repo } from '@sdlc-studio/core/git';
import { ok, type Result } from '@sdlc-studio/core/kernel';
import { authorize, type Actor, type OpenedProject } from '@sdlc-studio/core/project';

import { batchFrCodes } from './agents.js';
import { isTestFile } from './commit-rules.js';
import type { Task, TaskStatus } from './model.js';
import { planContext, tasksOf, type Ctx } from './plan-io.js';

export interface CodeTraceRow {
  readonly fr: string;
  readonly tasks: readonly { readonly code: string; readonly status: TaskStatus }[];
  readonly files: readonly string[];
  readonly tests: readonly string[];
  /** Mỗi BR mà FR liên kết xuống: các unit test ghi mã BR đó (SRS-05 SCR-55; DEF-P4-058). */
  readonly brs: readonly { readonly br: string; readonly tests: readonly string[] }[];
  /** Có ít nhất một TSK Đã nhận. */
  readonly accepted: boolean;
}

export const PROTECTED_PATH = /^(docs|\.sdlc)\//;

/** Mã có trong văn bản như một từ trọn. Hàm thuần. */
export const mentions = (text: string, code: string): boolean =>
  new RegExp(`(^|[^A-Za-z0-9-])${code.replace(/[-]/g, '\\-')}(?![0-9])`).test(text);

/** Dòng truy vết từ dữ liệu đã đọc. Hàm thuần. */
export function codeTraceRows(input: {
  readonly frs: readonly string[];
  readonly tasks: readonly {
    readonly code: string;
    readonly status: TaskStatus;
    readonly frCodes?: readonly string[];
    readonly mergeCommit?: string;
  }[];
  /** Tệp đổi theo commit gộp. */
  readonly mergeFiles: ReadonlyMap<string, readonly string[]>;
  /** BR mà từng FR liên kết xuống. */
  readonly brOf: (fr: string) => readonly string[];
  /** Tệp test ở đầu nhánh chính và nội dung. */
  readonly tests: ReadonlyMap<string, string>;
}): CodeTraceRow[] {
  return input.frs.map((fr) => {
    const tasks = input.tasks
      .filter((t) => (t.frCodes ?? []).includes(fr) && t.status !== 'not_applicable')
      .map((t) => ({ code: t.code, status: t.status, mergeCommit: t.mergeCommit }));
    const files = new Set<string>();
    for (const t of tasks)
      if (t.status === 'accepted' && t.mergeCommit !== undefined)
        for (const f of input.mergeFiles.get(t.mergeCommit) ?? []) files.add(f);
    const brs = [...input.brOf(fr)].sort();
    const codes = [fr, ...brs];
    const testsOf = (cs: readonly string[]) =>
      [...input.tests]
        .filter(([, text]) => cs.some((c) => mentions(text, c)))
        .map(([path]) => path)
        .sort();
    return {
      fr,
      tasks: tasks.map(({ code, status }) => ({ code, status })),
      files: [...files].sort(),
      tests: testsOf(codes),
      brs: brs.map((br) => ({ br, tests: testsOf([br]) })),
      accepted: tasks.some((t) => t.status === 'accepted'),
    };
  });
}

/**
 * Tệp đổi trong commit gộp của các TSK `accepted` (so với cha thứ nhất), bỏ `docs/` và `.sdlc/`. Không
 * đọc được khác biệt của một commit thì danh sách rỗng.
 */
export async function mergeFilesOf(
  repo: Repo,
  tasks: readonly Pick<Task, 'status' | 'mergeCommit'>[],
): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  for (const t of tasks) {
    if (t.status !== 'accepted' || t.mergeCommit === undefined || out.has(t.mergeCommit)) continue;
    const diff = await gitText(repo.root, [
      'diff',
      '--name-only',
      '-z',
      `${t.mergeCommit}^1`,
      t.mergeCommit,
    ]);
    out.set(
      t.mergeCommit,
      diff.ok ? diff.value.split('\0').filter((f) => f !== '' && !PROTECTED_PATH.test(f)) : [],
    );
  }
  return out;
}

/** Tệp test (ngoài `docs/`, `.sdlc/`) ở `commit` và nội dung, theo đường dẫn. */
export async function testTextsAt(
  repo: Repo,
  commit: string,
): Promise<Result<Map<string, string>>> {
  const listed = await listFiles(repo, commit, []);
  if (!listed.ok) return listed;
  const files = listed.value.filter((f) => isTestFile(f.path) && !PROTECTED_PATH.test(f.path));
  const blobs = await readBlobs(
    repo,
    files.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  return ok(
    new Map(files.map((f, i) => [f.path, Buffer.from(blobs.value[i] ?? []).toString('utf8')])),
  );
}

/** `getCodeTrace`. Cần quyền đọc. */
export async function getCodeTrace(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  phase: number,
): Promise<Result<{ rows: CodeTraceRow[] }>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const pc = await planContext(ctx, opened);
  if (!pc.ok) return pc;
  const { head, data, model } = pc.value;
  const frs = batchFrCodes(model, phase).sort();
  const tasks = tasksOf(data);
  const mergeFiles = await mergeFilesOf(
    opened.repo,
    tasks.filter((t) => t.frCodes?.some((f) => frs.includes(f))),
  );
  const tests = await testTextsAt(opened.repo, head);
  if (!tests.ok) return tests;
  const links = pc.value.links;
  const brOf = (fr: string) => [
    ...new Set(links.filter((l) => l.from === fr && l.to.startsWith('BR-')).map((l) => l.to)),
  ];
  return ok({ rows: codeTraceRows({ frs, tasks, mergeFiles, brOf, tests: tests.value }) });
}
