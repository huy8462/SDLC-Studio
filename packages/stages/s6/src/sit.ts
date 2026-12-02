/**
 * Chạy đợt SIT và nhập kết quả thủ công (mục 5.3 của DDD-06; FR-S6-08, FR-S6-09, FR-S6-21; BR-S6-04;
 * TSK-135).
 *
 * `startTestRun(build, environment, testCases?)`:
 *
 * 1. Quyền người soạn (`document.edit`); phần SIT chưa mở (cổng 5 chưa Đã ký, BR-COR-25): ERR-GAT-01.
 *    Thiếu bản build hoặc bản build sai dạng, môi trường không có
 *    trong `environments.yaml`, không phải loại `sit` hoặc không có địa chỉ: ERR-S6-01.
 * 2. Gọi thử `GET /` của môi trường qua `http.callSut`; không kết nối được trong 30 giây: ERR-S6-07
 *    (mọi mã phản hồi đều là kết nối được).
 * 3. Với từng TC của bộ (hoặc của `testCases`, mã lạ là SYS-02), theo thứ tự trong tài liệu:
 *    - TC thủ công: `not_run`, người kiểm thử nhập sau qua `saveManualResult`.
 *    - TC tự động loại API (hoặc loại khác có `scripts/api/<TC>.yaml`): diễn giải kịch bản API.
 *    - TC tự động loại giao diện (hoặc loại khác chỉ có `scripts/ui/<TC>.spec.ts`): Playwright qua
 *      CMP-19 với `BASE_URL` là địa chỉ môi trường.
 *    - TC tự động chưa có kịch bản: `not_run`.
 *    Môi trường mất kết nối giữa chừng: đợt dừng, kết quả đã có được giữ (SRS-06 luồng 2b). Nút Dừng
 *    cũng dừng đợt như vậy.
 * 4. Một commit `s6.sit.run` ghi `runs/SIT-<nnn>.yaml` và bằng chứng ở `evidence/SIT-<nnn>/<TC>/`:
 *    `step-<n>.json` (yêu cầu và phản hồi đã che) của TC API, `screenshot-<k>.png` của TC giao diện.
 *
 * Mọi kết quả ghi bản build của đợt (BR-S6-04).
 */
import { Buffer } from 'node:buffer';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { runUiScript, type UiScriptOptions, type UiScriptRun } from '@sdlc-studio/core/browser';
import { commit, headCommit, listFiles, readBlobs, type CommitFile } from '@sdlc-studio/core/git';
import { gateView, missingPrerequisites, stageOpen } from '@sdlc-studio/core/gate';
import { callSut, credentialHeaders } from '@sdlc-studio/core/http';
import type { SecretStore } from '@sdlc-studio/core/install';
import { err, ok, timestamp, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  readEnvironments,
  type Actor,
  type Environment,
  type OpenedProject,
  type Project,
  type ProjectContext,
} from '@sdlc-studio/core/project';

import {
  apiScriptPath,
  parseApiScript,
  runApiScript,
  SCRIPTS_DIR,
  uiScriptPath,
} from './api-script.js';
import { BUILD_PATTERN, type TcResult, type TestRun } from './exec-model.js';
import {
  evidenceDir,
  formatTestRun,
  nextRunSeq,
  readS6Exec,
  runCode,
  runPath,
} from './exec-store.js';
import { evidenceListOf } from './evidence.js';
import { manualSteps, withManualResult } from './outcome.js';
import { scanTestData, TEST_DATA_DIR, type TestCase, type TestDataFinding } from './rules.js';
import { testCasesAt } from './routes.js';

type Ctx = Pick<ProjectContext, 'paths' | 'clock' | 'commitOptions'>;

export interface SitDeps {
  readonly secrets?: SecretStore;
  /** Chạy kịch bản giao diện; kiểm thử thay bằng bản giả. */
  readonly runUi?: (options: UiScriptOptions) => Promise<UiScriptRun>;
  /** Thời gian chờ của mỗi lời gọi API-10 (mặc định 30 giây). */
  readonly timeoutMs?: number;
}

export interface StartTestRunInput {
  readonly build?: unknown;
  readonly environment?: unknown;
  readonly testCases?: unknown;
}

const author = (actor: Actor) => ({ name: actor.displayName, email: actor.email });
const BUILD = new RegExp(BUILD_PATTERN);

/**
 * Phần SIT và UAT của giai đoạn 6 đã mở: cổng 5 Đã ký hoặc không bắt buộc (BR-COR-25); chưa mở là
 * ERR-GAT-01.
 */
export async function executionOpen(
  opened: Pick<OpenedProject, 'repo'> & { readonly project: { readonly value: Project } },
  at = 'HEAD',
): Promise<Result<void>> {
  const view = await gateView(opened.repo, opened.project.value, undefined, at);
  if (!view.ok) return view;
  return stageOpen(6, 'execution', view.value.okOf)
    ? ok(undefined)
    : err('ERR-GAT-01', {
        gate: 6,
        missingGates: missingPrerequisites(6, 'execution', view.value.okOf).join(', '),
      });
}

/** Môi trường SIT dùng được để chạy (ERR-S6-01). */
export function sitEnvironment(
  environments: readonly Environment[],
  name: unknown,
): Result<Environment & { readonly address: string }> {
  const e = typeof name === 'string' ? environments.find((x) => x.name === name) : undefined;
  if (e === undefined || e.kind !== 'sit' || e.address === undefined)
    return err('ERR-S6-01', { field: 'environment' });
  return ok(e as Environment & { readonly address: string });
}

/** Bản build đã chuẩn hóa (ERR-S6-01 khi thiếu hoặc sai dạng). */
export function buildOf(raw: unknown): Result<string> {
  const b = typeof raw === 'string' ? raw.trim() : '';
  return BUILD.test(b) ? ok(b) : err('ERR-S6-01', { field: 'build' });
}

/** TC của đợt: mọi TC, hoặc các mã được chọn (giữ thứ tự tài liệu). Mã lạ: SYS-02. */
export function selectTestCases(all: readonly TestCase[], picked: unknown): Result<TestCase[]> {
  if (picked === undefined || picked === null) return ok([...all]);
  if (!Array.isArray(picked) || picked.some((c) => typeof c !== 'string'))
    return err('SYS-02', { field: 'testCases' });
  const want = new Set(picked as string[]);
  const unknown = [...want].filter((c) => !all.some((t) => t.code === c));
  if (unknown.length > 0) return err('SYS-02', { field: 'testCases', value: unknown.join(', ') });
  const chosen = all.filter((t) => want.has(t.code));
  return chosen.length > 0 ? ok(chosen) : err('SYS-02', { field: 'testCases' });
}

/** Cách chạy một TC theo loại, cách chạy và kịch bản có trong repo. Hàm thuần. */
export function scriptKind(
  tc: Pick<TestCase, 'code' | 'kind' | 'run'>,
  files: ReadonlySet<string>,
): 'manual' | 'api' | 'ui' | 'none' {
  if (tc.run !== 'auto') return 'manual';
  const api = files.has(apiScriptPath(tc.code));
  const ui = files.has(uiScriptPath(tc.code));
  if (tc.kind === 'api') return api ? 'api' : 'none';
  if (tc.kind === 'ui') return ui ? 'ui' : 'none';
  return api ? 'api' : ui ? 'ui' : 'none';
}

interface Executed {
  readonly result: TcResult;
  readonly files: CommitFile[];
  readonly stop?: boolean;
}

async function runApiTc(
  opened: OpenedProject,
  env: Environment,
  tc: string,
  build: string,
  seq: number,
  blob: string,
  deps: SitDeps,
  signal: AbortSignal | undefined,
): Promise<Executed> {
  const fail = (message: string): Executed => ({
    result: {
      tc,
      build,
      outcome: 'fail',
      steps: [{ step: 1, outcome: 'fail', message }],
      manual: false,
    },
    files: [],
  });
  const bytes = await readBlobs(opened.repo, [blob]);
  if (!bytes.ok) return fail(`Không đọc được kịch bản: ${bytes.error.code}`);
  const script = parseApiScript(Buffer.from(bytes.value[0] ?? []).toString('utf8'), tc);
  if (!script.ok)
    return fail(
      `Kịch bản sai: ${script.error.code} ${JSON.stringify(script.error.params)}`.slice(0, 2000),
    );
  const ran = await runApiScript(env, script.value, {
    ...(deps.secrets ? { secrets: deps.secrets } : {}),
    ...(deps.timeoutMs !== undefined ? { timeoutMs: deps.timeoutMs } : {}),
    ...(signal ? { signal } : {}),
  });
  const dir = evidenceDir(seq, tc);
  const files: CommitFile[] = ran.evidence.map((e, i) => ({
    path: `${dir}/step-${i + 1}.json`,
    content: `${JSON.stringify(e, null, 2)}\n`,
  }));
  return {
    result: {
      tc,
      build,
      outcome: ran.outcome,
      steps: [...ran.steps],
      ...(files.length > 0 ? { evidence: files.map((f) => f.path) } : {}),
      manual: false,
    },
    files,
    ...(ran.unreachable ? { stop: true } : {}),
  };
}

async function runUiTc(
  opened: OpenedProject,
  env: Environment & { readonly address: string },
  tc: string,
  build: string,
  seq: number,
  work: string,
  deps: SitDeps,
  signal: AbortSignal | undefined,
): Promise<Executed> {
  // Thông tin xác thực của môi trường (cookie phiên...) gửi kèm mọi yêu cầu của trình duyệt; `Origin`
  // do trình duyệt tự đặt (L14 của test Windows Pha 3).
  const cred = await credentialHeaders(env, deps.secrets);
  if (!cred.ok) {
    const message = `Không lấy được thông tin xác thực của môi trường ${env.name} (${cred.error.code})`;
    return {
      result: {
        tc,
        build,
        outcome: 'fail',
        steps: [{ step: 1, outcome: 'fail', message }],
        manual: false,
      },
      files: [],
    };
  }
  const headers = Object.fromEntries(Object.entries(cred.value).filter(([k]) => k !== 'origin'));
  const ran = await (deps.runUi ?? runUiScript)({
    root: opened.repo.root,
    spec: uiScriptPath(tc),
    baseUrl: env.address,
    workDir: path.join(work, tc),
    ...(Object.keys(headers).length > 0 ? { headers } : {}),
    ...(signal ? { signal } : {}),
  });
  const dir = evidenceDir(seq, tc);
  const files: CommitFile[] = [];
  for (const [i, shot] of ran.screenshots.entries()) {
    try {
      files.push({ path: `${dir}/screenshot-${i + 1}.png`, content: await readFile(shot) });
    } catch {
      /* ảnh không còn: bỏ qua */
    }
  }
  const steps =
    ran.outcome === 'not_run'
      ? []
      : [
          ran.outcome === 'pass'
            ? ({ step: 1, outcome: 'pass' } as const)
            : ({ step: 1, outcome: 'fail', message: ran.message ?? 'Không đạt' } as const),
        ];
  return {
    result: {
      tc,
      build,
      outcome: ran.outcome,
      steps,
      ...(files.length > 0 ? { evidence: files.map((f) => f.path) } : {}),
      manual: false,
    },
    files,
  };
}

/** Phát hiện của `scanTestData` trên mọi tệp `docs/TEST/_data/test-data/<tên bộ>.yaml` tại `at`. */
export async function testDataProblems(
  opened: OpenedProject,
  at: string,
): Promise<Result<TestDataFinding[]>> {
  const listed = await listFiles(opened.repo, at, [TEST_DATA_DIR]);
  if (!listed.ok) return listed;
  const files = listed.value.filter((f) => {
    const rest = f.path.slice(TEST_DATA_DIR.length + 1);
    return f.path.startsWith(`${TEST_DATA_DIR}/`) && !rest.includes('/') && /\.ya?ml$/.test(rest);
  });
  if (files.length === 0) return ok([]);
  const blobs = await readBlobs(
    opened.repo,
    files.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  return ok(
    files.flatMap((f, i) =>
      scanTestData(f.path, Buffer.from(blobs.value[i] ?? []).toString('utf8')),
    ),
  );
}

/** `startTestRun` (FR-S6-08, FR-S6-21). */
export async function startTestRun(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  input: StartTestRunInput,
  deps: SitDeps = {},
  progress: (message: string) => void = () => {},
  signal?: AbortSignal,
): Promise<Result<TestRun>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const build = buildOf(input.build);
  if (!build.ok) return build;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const open = await executionOpen(opened, head.value);
  if (!open.ok) return open;
  const envs = await readEnvironments(opened.repo, head.value);
  if (!envs.ok) return envs;
  const env = sitEnvironment(envs.value, input.environment);
  if (!env.ok) return env;

  const probe = await callSut(
    env.value,
    { method: 'GET', path: '/' },
    {
      ...(deps.secrets ? { secrets: deps.secrets } : {}),
      ...(deps.timeoutMs !== undefined ? { timeoutMs: deps.timeoutMs } : {}),
    },
  );
  if (!probe.ok)
    return err('ERR-S6-07', { environment: env.value.name, address: env.value.address });

  const all = await testCasesAt(ctx, opened, head.value);
  if (!all.ok) return all;
  const chosen = selectTestCases(all.value, input.testCases);
  if (!chosen.ok) return chosen;
  const exec = await readS6Exec(opened.repo, head.value);
  if (!exec.ok) return exec;
  const scripts = await listFiles(opened.repo, head.value, [SCRIPTS_DIR]);
  if (!scripts.ok) return scripts;
  // DEF-P4-020 (FR-S6-05, NFR-02): kiểm dữ liệu kiểm thử trước đợt chạy, kể cả tệp sửa tay; có dữ liệu
  // thật, bí mật hay thiếu `sample: true` thì không chạy (SYS-02 kèm các phát hiện đã che giá trị).
  const data = await testDataProblems(opened, head.value);
  if (!data.ok) return data;
  if (data.value.length > 0)
    return err('SYS-02', {
      field: 'testData',
      reason: data.value
        .slice(0, 10)
        .map((f) => f.message)
        .join('; '),
    });
  const blobOf = new Map(scripts.value.map((f) => [f.path, f.blobHash]));
  const present = new Set(blobOf.keys());

  const seq = nextRunSeq(exec.value.data.runs);
  const startedAt = timestamp(ctx.clock);
  const results: TcResult[] = [];
  const files: CommitFile[] = [];
  let stoppedBy: string | undefined;
  const work = await mkdtemp(path.join(tmpdir(), 'sdlc-sit-'));
  try {
    for (const [i, tc] of chosen.value.entries()) {
      if (signal?.aborted) break;
      progress(`${runCode(seq)}: ${tc.code} (${i + 1}/${chosen.value.length})`);
      const kind = scriptKind(tc, present);
      if (kind === 'manual' || kind === 'none') {
        results.push({
          tc: tc.code,
          build: build.value,
          outcome: 'not_run',
          steps: [],
          manual: kind === 'manual',
        });
        continue;
      }
      const done =
        kind === 'api'
          ? await runApiTc(
              opened,
              env.value,
              tc.code,
              build.value,
              seq,
              blobOf.get(apiScriptPath(tc.code)) ?? '',
              deps,
              signal,
            )
          : await runUiTc(opened, env.value, tc.code, build.value, seq, work, deps, signal);
      results.push(done.result);
      files.push(...done.files);
      if (done.stop) {
        progress(`${runCode(seq)}: môi trường không kết nối được, dừng đợt chạy`);
        stoppedBy = 'ERR-S6-07';
        break;
      }
    }
  } finally {
    await rm(work, { recursive: true, force: true });
  }
  const run: TestRun = {
    seq,
    build: build.value,
    environment: env.value.name,
    runBy: actor.userId,
    startedAt,
    endedAt: timestamp(ctx.clock),
    // DEF-P4-019: đợt dừng vì môi trường mất kết nối ghi ERR-S6-07 để SCR-60 báo.
    ...(stoppedBy === undefined ? {} : { stoppedBy }),
    results,
  };
  const done = await commit(
    opened.repo,
    {
      files: [...files, { path: runPath(seq), content: formatTestRun(run) }],
      message: `Đợt chạy ${runCode(seq)} trên bản build ${build.value}`,
      trailers: { 'Sdlc-Action': 's6.sit.run' },
      author: author(actor),
    },
    ctx.commitOptions,
  );
  return done.ok ? ok(run) : done;
}

/** Danh sách đợt chạy tại đầu nhánh, mới nhất trước. */
export async function listTestRuns(
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<TestRun[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const exec = await readS6Exec(opened.repo, head.value);
  if (!exec.ok) return exec;
  return ok([...exec.value.data.runs].reverse());
}

/** Một đợt chạy theo số thứ tự (SYS-03 khi không có). */
export async function getTestRun(
  opened: OpenedProject,
  actor: Actor,
  seq: number,
): Promise<Result<TestRun>> {
  const runs = await listTestRuns(opened, actor);
  if (!runs.ok) return runs;
  const run = runs.value.find((r) => r.seq === seq);
  return run ? ok(run) : err('SYS-03', { sitRunId: seq });
}

/** Kết quả TC mang danh sách bằng chứng mới (rỗng thì bỏ trường). Hàm thuần. */
function withEvidence(
  v: { run: TestRun; result: TcResult },
  evidence: readonly string[],
): { run: TestRun; result: TcResult } {
  const rest: TcResult = { ...v.result };
  delete (rest as { evidence?: readonly string[] }).evidence;
  const result: TcResult = evidence.length === 0 ? rest : { ...rest, evidence: [...evidence] };
  return {
    run: { ...v.run, results: v.run.results.map((r) => (r.tc === result.tc ? result : r)) },
    result,
  };
}

/** `saveManualResult` (FR-S6-09, ERR-S6-06): ghi kết quả từng bước của một TC trong đợt. */
export async function saveManualResult(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  seq: number,
  tc: string,
  stepsInput: unknown,
  evidenceInput?: unknown,
): Promise<Result<TcResult>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const steps = manualSteps(stepsInput);
  if (!steps.ok) return steps;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const open = await executionOpen(opened, head.value);
  if (!open.ok) return open;
  const exec = await readS6Exec(opened.repo, head.value);
  if (!exec.ok) return exec;
  const run = exec.value.data.runs.find((r) => r.seq === seq);
  if (run === undefined) return err('SYS-03', { sitRunId: seq });
  const ev = await evidenceListOf(opened.repo, head.value, evidenceInput);
  if (!ev.ok) return ev;
  const manual = withManualResult(run, tc, steps.value);
  if (!manual.ok) return manual;
  const next = ev.value === undefined ? manual : ok(withEvidence(manual.value, ev.value));
  const file = runPath(seq);
  const base = exec.value.blobs.get(file);
  const done = await commit(
    opened.repo,
    {
      files: [
        {
          path: file,
          content: formatTestRun(next.value.run),
          ...(base === undefined ? {} : { baseBlobHash: base }),
        },
      ],
      message: `Kết quả thủ công ${tc} trong ${runCode(seq)}`,
      trailers: { 'Sdlc-Action': 's6.sit.manual' },
      author: author(actor),
    },
    ctx.commitOptions,
  );
  return done.ok ? ok(next.value.result) : done;
}
