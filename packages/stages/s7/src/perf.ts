/**
 * Đo hiệu năng theo NFR (FR-S7-04, FR-S7-05, FR-S7-18; mục 5.2 của DDD-07; TSK-161).
 *
 * - `runPerfTest(build, environment, nfrs?)`: cần `document.edit` (Người soạn). Môi trường production bị
 *   từ chối với ERR-S7-06 trước khi gọi công cụ; công cụ tải chưa cấu hình (`load_test` trong
 *   `tools.yaml`) cũng ERR-S7-06. Mỗi kịch bản của `docs/RELEASE/perf/scenarios.yaml` (lọc theo `nfrs`)
 *   chạy qua `tools.runLoad` (API-11); `PerfResult` ghi bản build, môi trường, cấu hình môi trường lúc
 *   đo, chỉ số, phép so, ngưỡng, giá trị đo, đạt theo BR-S7-23. Kết quả và tệp tóm tắt thô
 *   (`.sdlc/stages/S7/perf/raw/`) ghi bằng một commit. Kịch bản không chạy được: các kết quả đo được
 *   vẫn ghi, lời gọi trả ERR-S7-06 kèm NFR, công cụ và lý do.
 * - `listPerfResults(build?)`: cần `project.read`; kết quả của mọi bản build hoặc một bản build.
 *
 * Tạo DEF từ NFR không đạt (FR-S7-17) đi qua `createDefect` của giai đoạn 6 với `source = performance`
 * và `requirement` là mã NFR (SCR-67 mở biểu mẫu đã điền).
 */
import { Buffer } from 'node:buffer';

import { commit, headCommit, listFiles, readBlobs } from '@sdlc-studio/core/git';
import { credentialHeaders } from '@sdlc-studio/core/http';
import type { SecretStore } from '@sdlc-studio/core/install';
import { err, ok, timestamp, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  readEnvironments,
  type Actor,
  type OpenedProject,
  type ProjectContext,
} from '@sdlc-studio/core/project';
import {
  meetsThreshold,
  parseToolsFile,
  runLoad,
  TOOLS_FILE,
  type LoadRun,
  type ToolConfig,
} from '@sdlc-studio/core/tools';

import { BUILD, type PerfResult, type PerfScenario } from './model.js';
import { formatS7, PERF_RAW_DIR, readS7Data, RELEASE_DIR, s7Path, s7Writes } from './store.js';

type Ctx = Pick<ProjectContext, 'clock' | 'commitOptions'>;

export interface PerfDeps {
  /** Thay `tools.runLoad` trong test. */
  readonly runLoad?: typeof runLoad;
  /** Kho bí mật: tiêu đề xác thực của môi trường theo `secretRef` (như đợt SIT, API-10). */
  readonly secrets?: SecretStore;
}

export interface RunPerfInput {
  readonly build?: unknown;
  readonly environment?: unknown;
  readonly nfrs?: unknown;
}

const BUILD_RE = new RegExp(BUILD);
const author = (actor: Actor) => ({ name: actor.displayName, email: actor.email });

/** Cấu hình công cụ tải của dự án tại `commit`; chưa có thì `undefined`. */
export async function loadToolConfig(
  opened: OpenedProject,
  commitRef: string,
): Promise<Result<ToolConfig | undefined>> {
  const listed = await listFiles(opened.repo, commitRef, [TOOLS_FILE]);
  if (!listed.ok) return listed;
  const entry = listed.value.find((f) => f.path === TOOLS_FILE);
  if (entry === undefined) return ok(undefined);
  const blobs = await readBlobs(opened.repo, [entry.blobHash]);
  if (!blobs.ok) return blobs;
  const parsed = parseToolsFile(Buffer.from(blobs.value[0] ?? []).toString('utf8'));
  if (!parsed.ok) return parsed;
  return ok(parsed.value.tools.find((t) => t.checkType === 'load_test'));
}

/** Tên tệp kết quả thô của một kịch bản: `<bản build>-<NFR>-<thời điểm>.json`. */
export const rawPath = (build: string, nfr: string, at: string): string =>
  `${PERF_RAW_DIR}/${build}-${nfr}-${at.replace(/[:.]/g, '')}.json`;

/** Kịch bản được chọn: mọi kịch bản, hoặc các kịch bản có NFR trong `nfrs`. */
export function chooseScenarios(
  all: readonly PerfScenario[],
  nfrs: unknown,
): Result<readonly PerfScenario[]> {
  if (nfrs === undefined) return all.length > 0 ? ok(all) : err('SYS-02', { field: 'nfrs' });
  if (!Array.isArray(nfrs) || nfrs.some((n) => typeof n !== 'string'))
    return err('SYS-02', { field: 'nfrs' });
  const wanted = new Set(nfrs as string[]);
  const missing = [...wanted].filter((n) => !all.some((s) => s.nfr === n));
  if (missing.length > 0) return err('SYS-02', { field: 'nfrs', value: missing.join(', ') });
  const chosen = all.filter((s) => wanted.has(s.nfr));
  return chosen.length > 0 ? ok(chosen) : err('SYS-02', { field: 'nfrs' });
}

/** `runPerfTest` (FR-S7-04, FR-S7-05; API-11). Trả các `PerfResult` vừa ghi. */
export async function runPerfTest(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  input: RunPerfInput,
  deps: PerfDeps = {},
  progress: (message: string) => void = () => {},
  signal?: AbortSignal,
): Promise<Result<readonly PerfResult[]>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const build = typeof input.build === 'string' ? input.build.trim() : '';
  if (!BUILD_RE.test(build)) return err('SYS-02', { field: 'build' });
  const envName = typeof input.environment === 'string' ? input.environment : '';
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const envs = await readEnvironments(opened.repo, head.value);
  if (!envs.ok) return envs;
  const env = envs.value.find((e) => e.name === envName);
  if (env === undefined) return err('SYS-02', { field: 'environment', value: envName });
  // Từ chối production trước khi đọc kịch bản hay gọi công cụ (mục 5.2, mục 9 của DDD-07).
  if (env.isProduction || env.kind === 'production')
    return err('ERR-S7-06', { environment: env.name, reason: 'production' });
  if (env.address === undefined)
    return err('SYS-02', { field: 'environment', reason: 'môi trường chưa có địa chỉ' });
  const tool = await loadToolConfig(opened, head.value);
  if (!tool.ok) return tool;
  if (tool.value === undefined)
    return err('ERR-S7-06', { tool: 'load_test', reason: 'chưa cấu hình công cụ tải' });
  const config = tool.value;
  const headers = await credentialHeaders(env, deps.secrets);
  if (!headers.ok) return headers;
  const read = await readS7Data(opened.repo, head.value);
  if (!read.ok) return read;
  const chosen = chooseScenarios(read.value.data.scenarios, input.nfrs);
  if (!chosen.ok) return chosen;

  const results: PerfResult[] = [];
  const raws: { path: string; content: string }[] = [];
  const failed: { nfr: string; run: LoadRun }[] = [];
  const run = deps.runLoad ?? runLoad;
  for (const [i, s] of chosen.value.entries()) {
    if (signal?.aborted) break;
    progress(`${s.nfr} (${i + 1}/${chosen.value.length})`);
    const scenario = `${RELEASE_DIR}/perf/${s.script}`;
    const r = await run(
      config,
      {
        script: scenario,
        baseUrl: env.address,
        vus: s.targetLoad,
        durationSeconds: s.durationSeconds,
        metric: s.metric,
        ...(Object.keys(headers.value).length > 0 ? { headers: headers.value } : {}),
      },
      { root: opened.repo.root, ...(signal ? { signal } : {}) },
    );
    const at = timestamp(ctx.clock);
    if (r.summary !== undefined) raws.push({ path: rawPath(build, s.nfr, at), content: r.summary });
    if (r.outcome !== 'measured' || r.measured === undefined) {
      failed.push({ nfr: s.nfr, run: r });
      continue;
    }
    results.push({
      nfr: s.nfr,
      scenario,
      build,
      environment: env.name,
      sizing: env.sizing ?? '',
      metric: s.metric,
      comparator: s.comparator,
      threshold: s.threshold,
      measured: r.measured,
      passed: meetsThreshold(r.measured, s.comparator, s.threshold),
      at,
    });
  }

  if (results.length > 0 || raws.length > 0) {
    const before = read.value.data.perf.filter((p) => p.build === build);
    const files = s7Writes(
      read.value,
      results.length > 0
        ? [{ path: s7Path.perf(build), content: formatS7.perf([...before, ...results]) }]
        : [],
    );
    if (!files.ok) return files;
    const done = await commit(
      opened.repo,
      {
        // Tệp thô không có điều kiện: lần đo trong cùng một giây ghi đè tệp thô cùng tên.
        files: [...files.value, ...raws],
        message: `Đo hiệu năng bản build ${build}: ${results.map((r) => `${r.nfr} ${r.passed ? 'đạt' : 'không đạt'}`).join(', ') || 'không đo được'}`,
        trailers: { 'Sdlc-Action': 's7.perf.run' },
        author: author(actor),
      },
      ctx.commitOptions,
    );
    if (!done.ok) return done;
  }
  const first = failed[0];
  if (first !== undefined)
    return err('ERR-S7-06', {
      tool: first.run.tool,
      nfr: failed.map((f) => f.nfr).join(', '),
      reason: first.run.reason ?? '',
      saved: results.length,
    });
  return ok(results);
}

/** `listPerfResults` (FR-S7-05, FR-S7-18): kết quả tại đầu nhánh, lọc theo bản build. */
export async function listPerfResults(
  opened: OpenedProject,
  actor: Actor,
  build?: string,
): Promise<Result<readonly PerfResult[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS7Data(opened.repo, head.value);
  if (!read.ok) return read;
  const all = read.value.data.perf;
  return ok(build === undefined || build === '' ? all : all.filter((p) => p.build === build));
}

/** Kịch bản tải tại đầu nhánh (SCR-67 hiện bảng NFR, ngưỡng kể cả NFR chưa đo). */
export async function listPerfScenarios(
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<readonly PerfScenario[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS7Data(opened.repo, head.value);
  return read.ok ? ok(read.value.data.scenarios) : read;
}
