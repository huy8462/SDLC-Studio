/**
 * Đọc và ghi bản ghi lần chạy tác tử trong repo (TSK-052; mục 5.6 của DDD-00).
 *
 * Mỗi lần ghi là một commit có `Sdlc-Action` (`agent.start` hoặc `agent.end`) và `Sdlc-Run`. Lúc
 * khởi động máy chủ, bản ghi còn `running` mà không có lần chạy nào đang chạy trong tiến trình là
 * bản ghi mồ côi (máy chủ tắt giữa chừng): đóng lại với `outcome = error`, `errorCode = SYS-01`.
 */
import { Buffer } from 'node:buffer';

import {
  commit,
  listFiles,
  readBlobs,
  type CommitAuthor,
  type CommitOptions,
  type Repo,
} from '../git/index.js';
import {
  ok,
  parseYamlValue,
  stringifyYaml,
  timestamp,
  type Clock,
  type Result,
} from '../kernel/index.js';
import { runPath, validateAgentRun, type AgentRun } from './model.js';

export const RUNS_DIR = '.sdlc/runs';

export type RunAction = 'agent.start' | 'agent.end';

/** Ghi bản ghi lần chạy trong một commit. */
export async function writeRun(
  repo: Repo,
  run: AgentRun,
  action: RunAction,
  author: CommitAuthor,
  options: CommitOptions = {},
): Promise<Result<{ commit: string }>> {
  const checked = validateAgentRun(run, { code: 'SYS-01', file: runPath(run.runId) });
  if (!checked.ok) return checked;
  const label = action === 'agent.start' ? 'Bắt đầu' : 'Kết thúc';
  const done = await commit(
    repo,
    {
      files: [{ path: runPath(run.runId), content: stringifyYaml(run) }],
      message: `${label} lần chạy ${run.runId} (${run.agentType}, giai đoạn ${run.stage})`,
      trailers: { 'Sdlc-Action': action, 'Sdlc-Run': run.runId },
      author,
    },
    options,
  );
  return done.ok ? ok({ commit: done.value.commit }) : done;
}

/** Mọi bản ghi lần chạy tại `commitRef`, mới nhất trước; lọc theo giai đoạn khi có. */
export async function listRuns(
  repo: Repo,
  commitRef = 'HEAD',
  filter: { readonly stage?: number } = {},
): Promise<Result<AgentRun[]>> {
  const listed = await listFiles(repo, commitRef, [RUNS_DIR]);
  if (!listed.ok) return listed;
  const files = listed.value.filter((f) => f.path.endsWith('.yaml'));
  const blobs = await readBlobs(
    repo,
    files.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  const runs: AgentRun[] = [];
  for (const [i, f] of files.entries()) {
    const value = parseYamlValue(Buffer.from(blobs.value[i] ?? []).toString('utf8'), f.path);
    if (!value.ok) return value;
    const run = validateAgentRun(value.value, { file: f.path });
    if (!run.ok) return run;
    if (filter.stage === undefined || run.value.stage === filter.stage) runs.push(run.value);
  }
  runs.sort((a, b) => (a.runId < b.runId ? 1 : a.runId > b.runId ? -1 : 0));
  return ok(runs);
}

/** Một bản ghi lần chạy; không có thì SYS-03. */
export async function readRun(
  repo: Repo,
  runId: string,
  commitRef = 'HEAD',
): Promise<Result<AgentRun | undefined>> {
  const all = await listRuns(repo, commitRef);
  return all.ok ? ok(all.value.find((r) => r.runId === runId)) : all;
}

/**
 * Đóng các bản ghi `running` mồ côi: lần chạy không có trong `active` (các lần chạy đang chạy
 * trong tiến trình này). Trả các mã lần chạy đã đóng.
 */
export async function closeOrphanRuns(
  repo: Repo,
  active: ReadonlySet<string>,
  author: CommitAuthor,
  clock: Clock,
  options: CommitOptions = {},
): Promise<Result<string[]>> {
  const runs = await listRuns(repo);
  if (!runs.ok) return runs;
  const closed: string[] = [];
  for (const r of runs.value) {
    if (r.outcome !== 'running' || active.has(r.runId)) continue;
    const done = await writeRun(
      repo,
      { ...r, outcome: 'error', errorCode: 'SYS-01', endedAt: timestamp(clock) },
      'agent.end',
      author,
      options,
    );
    if (!done.ok) return done;
    closed.push(r.runId);
  }
  return ok(closed);
}
