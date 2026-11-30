/**
 * `runEval` của CMP-12 (mục 5.12 của DDD-00; API-05; TSK-029, TSK-073). Với mỗi dự án mẫu, chép
 * `repo/` vào một repo git tạm trong đúng một commit, rồi:
 *
 * - giai đoạn 0 (lõi): `checkTrace`;
 * - giai đoạn 1 đến 8 có lỗi cài sẵn: `runGate` của cổng đó với sổ CHK được truyền (`engine`);
 * - mỗi CR mẫu: `previewImpact`, chấm theo BR-COR-24 (`scoreImpact`).
 *
 * Một lỗi cài sẵn được tính là phát hiện khi có vi phạm trùng `check` (loại vi phạm hoặc mã CHK) và
 * `docId` và dòng lệch không quá 2. Kết quả ghi ở `results/<runId>.yaml`; `compareRuns` so với lần
 * chạy trước. Phần cần tác tử (chất lượng skill) chưa có đáp án nên bộ đề chỉ chạy phần tất định.
 */
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';

import { previewImpact } from '../change/impact.js';
import type { CheckContext, CheckRegistry, DomainData } from '../gate/checks/registry.js';
import { checksFor } from '../gate/checks/registry.js';
import { runGate } from '../gate/run.js';
import { buildGateSnapshot } from '../gate/snapshot.js';
import { commit, git, normalizePath, openRepo, type Repo } from '../git/index.js';
import {
  err,
  ok,
  randomIds,
  stringifyYaml,
  timestamp,
  writeFileAtomic,
  type Clock,
  type Ids,
  type Result,
} from '../kernel/index.js';
import { checkTrace, truncate1, type BuildOptions, type Violation } from '../trace/index.js';
import { scoreImpact } from './impact.js';
import type { EvalRun, EvalStageResult, SeededError } from './model.js';
import { loadSuite, RESULTS_DIR, type LoadedSuite } from './suite.js';

/** Dòng lệch tối đa giữa vi phạm và đáp án. */
export const LINE_TOLERANCE = 2;
/** Ghi chú của giai đoạn có lỗi cài sẵn mà không chấm được theo cổng. */
export const NO_ENGINE = 'Không có sổ CHK: lỗi cài sẵn của giai đoạn này chưa được chấm';
export const NO_CHECKS = 'Cổng của giai đoạn này chưa có CHK';

/** Phần bộ máy cổng dùng để chấm (sổ CHK, dữ liệu gói miền), như của máy chủ và dòng lệnh. */
export interface EvalEngine {
  readonly registry: CheckRegistry;
  readonly domain: DomainData;
  readonly context?: (gate: number) => Partial<Omit<CheckContext, 'gate' | 'domain'>>;
}

export const EVAL_AUTHOR = { name: 'SDLC Studio eval', email: 'eval@localhost' } as const;

export interface RunEvalOptions {
  readonly clock: Clock;
  readonly ids?: Ids;
  /** Phiên bản của bản cài đặt (FR-EVL-03). */
  readonly appVersion: string;
  /** Giai đoạn cần chạy (1..8); bỏ trống là tất cả. Giai đoạn 0 (lõi) luôn chạy. */
  readonly stages?: readonly number[];
  /** Thư mục skill theo tên, để ghi mã băm vào `skillVersions`. */
  readonly skillDirs?: Readonly<Record<string, string>>;
  readonly loaders?: BuildOptions['loaders'];
  /** Sổ CHK để chấm giai đoạn 1 đến 8; không có thì chỉ đếm lỗi cài sẵn kèm ghi chú. */
  readonly engine?: EvalEngine;
  /** Pha hiện tại trong bối cảnh CHK; mặc định 1. */
  readonly currentPhase?: number;
  readonly tmpDir?: string;
  /** Không ghi `results/<runId>.yaml` (kiểm thử). */
  readonly dryRun?: boolean;
}

export interface EvalOutcome {
  readonly run: EvalRun;
  /** Tệp kết quả đã ghi. */
  readonly file?: string;
}

/** Vi phạm có khớp với lỗi cài sẵn không. */
export function matches(seeded: SeededError, v: Violation): boolean {
  if (v.kind !== seeded.check && v.check !== seeded.check) return false;
  if (v.docId !== seeded.docId) return false;
  if (seeded.line === undefined) return true;
  return v.line !== undefined && Math.abs(v.line - seeded.line) <= LINE_TOLERANCE;
}

async function listFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== '.git') out.push(...(await listFiles(p)));
    } else if (e.isFile()) {
      out.push(p);
    }
  }
  return out.sort();
}

/** Mã băm SHA-256 (12 ký tự đầu) của một thư mục: đường dẫn tương đối và nội dung từng tệp. */
export async function hashDir(dir: string): Promise<string> {
  const h = createHash('sha256');
  for (const file of await listFiles(dir)) {
    h.update(relative(dir, file).replaceAll('\\', '/'));
    h.update('\0');
    h.update(await readFile(file));
    h.update('\0');
  }
  return h.digest('hex').slice(0, 12);
}

/** Chép các tệp của repo mẫu vào một repo git tạm, trong đúng một commit. */
async function materialize(
  repoDir: string,
  base: string,
): Promise<Result<{ dir: string; repo: Repo }>> {
  const files = await listFiles(repoDir);
  const dir = normalizePath(await mkdtemp(join(base, 'sdlc-eval-'))) ?? '';
  const init = await git(dir, ['init', '-q', '-b', 'main']);
  if (!init.ok) return init;
  const opened = await openRepo(dir);
  if (!opened.ok) return opened;
  const content = await Promise.all(
    files.map(async (f) => ({
      path: relative(repoDir, f).replaceAll('\\', '/'),
      content: (await readFile(f, 'utf8')).replaceAll('\r\n', '\n'),
    })),
  );
  const done = await commit(opened.value, {
    files: content,
    message: 'Dự án mẫu của bộ đề',
    author: EVAL_AUTHOR,
    trailers: { 'Sdlc-Action': 'eval.prepare' },
  });
  if (!done.ok) return done;
  return ok({ dir, repo: opened.value });
}

/** Tổng của một giai đoạn qua mọi dự án mẫu. */
interface StageTotal {
  total: number;
  found: number;
  /** Có chấm lỗi cài sẵn được không (giai đoạn 0, hoặc cổng có CHK). */
  scored: boolean;
  note?: string;
  impact?: { expected: number; matched: number; extra: number };
  gateNotes: string[];
}

/** Vi phạm mà cổng `gate` báo trên repo mẫu. */
async function gateViolations(
  repo: Repo,
  gate: number,
  engine: EvalEngine,
  options: RunEvalOptions,
): Promise<Result<Violation[]>> {
  const snap = await buildGateSnapshot(
    repo,
    'HEAD',
    gate,
    options.loaders ? { loaders: options.loaders } : {},
  );
  if (!snap.ok) return snap;
  const ctx: CheckContext = {
    gate,
    currentPhase: options.currentPhase ?? 1,
    domain: engine.domain,
    ...engine.context?.(gate),
  };
  return ok(runGate(snap.value, ctx, engine.registry).flatMap((r) => r.violations));
}

/** Chấm một dự án mẫu, cộng vào `totals`. */
async function scoreProject(
  project: LoadedSuite['projects'][number],
  repo: Repo,
  wanted: (stage: number) => boolean,
  totals: Map<number, StageTotal>,
  options: RunEvalOptions,
): Promise<Result<void>> {
  const totalOf = (stage: number): StageTotal => {
    let t = totals.get(stage);
    if (t === undefined)
      totals.set(stage, (t = { total: 0, found: 0, scored: false, gateNotes: [] }));
    return t;
  };
  const traceOptions = options.loaders ? { loaders: options.loaders } : {};
  const seeded = project.expected.seeded.filter((s) => wanted(s.stage));
  const byStage = new Map<number, SeededError[]>();
  for (const s of seeded) byStage.set(s.stage, [...(byStage.get(s.stage) ?? []), s]);
  totalOf(0).scored = true;
  for (const [stage, list] of [...byStage.entries()].sort(([a], [b]) => a - b)) {
    const t = totalOf(stage);
    t.total += list.length;
    let found: Violation[] | undefined;
    if (stage === 0) {
      const report = await checkTrace({ repo, commit: 'HEAD' }, traceOptions);
      if (!report.ok) return report;
      found = report.value.violations as Violation[];
    } else if (options.engine === undefined) {
      t.note = NO_ENGINE;
    } else if (checksFor(options.engine.registry, stage).length === 0) {
      t.note = NO_CHECKS;
    } else {
      const v = await gateViolations(repo, stage, options.engine, options);
      if (!v.ok) return v;
      found = v.value;
    }
    if (found === undefined) continue;
    t.scored = true;
    const vs = found;
    t.found += list.filter((s) => vs.some((v) => matches(s, v))).length;
  }
  for (const cr of (project.expected.crs ?? []).filter((c) => wanted(c.stage))) {
    const system = await previewImpact({ repo, commit: 'HEAD' }, cr.changedCodes, traceOptions);
    if (!system.ok) return system;
    const score = scoreImpact(cr.impact, system.value);
    const t = totalOf(cr.stage);
    const prev = t.impact ?? { expected: 0, matched: 0, extra: 0 };
    t.impact = {
      expected: prev.expected + score.expected,
      matched: prev.matched + score.matched,
      extra: prev.extra + score.extra,
    };
    if (cr.gates !== undefined) {
      const gates = [...new Set(system.value.map((l) => l.gate))].sort((a, b) => a - b);
      const want = [...cr.gates].sort((a, b) => a - b);
      if (gates.join(',') !== want.join(',')) {
        t.gateNotes.push(
          `${project.name}/${cr.id}: cổng tác động ${gates.join(', ') || '(không có)'}, đáp án ${want.join(', ')}`,
        );
      }
    }
  }
  return ok(undefined);
}

/** Kết quả của một giai đoạn từ tổng. */
function stageResult(stage: number, t: StageTotal): EvalStageResult {
  const detection = t.scored ? truncate1(t.found, t.total) : null;
  const impact = t.impact;
  const impactPercent = impact ? truncate1(impact.matched, impact.expected) : null;
  const notes = [...(t.note ? [t.note] : []), ...t.gateNotes];
  return {
    stage,
    seededTotal: t.total,
    seededFound: t.scored ? t.found : 0,
    ...(detection !== null ? { detectionPercent: detection } : {}),
    ...(impact
      ? {
          impactExpected: impact.expected,
          impactMatched: impact.matched,
          ...(impactPercent !== null ? { impactPercent } : {}),
          extraLines: impact.extra,
        }
      : {}),
    ...(notes.length > 0 ? { note: notes.join('; ') } : {}),
  };
}

/** Mã lần chạy: thời điểm dạng gọn và 6 ký tự ngẫu nhiên, ví dụ `20261129T100000Z-3f9a1c`. */
function runIdOf(at: string, ids: Ids): string {
  return `${at.replaceAll(/[-:]/g, '')}-${ids.next().replaceAll('-', '').slice(-6)}`;
}

/** Chạy bộ đề ở `suitePath`; ghi `results/<runId>.yaml` trừ khi `dryRun`. */
export async function runEval(
  suitePath: string,
  options: RunEvalOptions,
): Promise<Result<EvalOutcome>> {
  const loaded = await loadSuite(suitePath);
  if (!loaded.ok) return loaded;
  const wanted = (stage: number): boolean =>
    stage === 0 || options.stages === undefined || options.stages.length === 0
      ? true
      : options.stages.includes(stage);
  const totals = new Map<number, StageTotal>([
    [0, { total: 0, found: 0, scored: true, gateNotes: [] }],
  ]);
  const base = options.tmpDir ?? tmpdir();
  for (const project of loaded.value.projects) {
    const made = await materialize(project.repoDir, base);
    if (!made.ok) return made;
    try {
      const scored = await scoreProject(project, made.value.repo, wanted, totals, options);
      if (!scored.ok) return scored;
    } finally {
      await rm(made.value.dir, { recursive: true, force: true, maxRetries: 5 });
    }
  }
  const stages = [...totals.entries()]
    .sort(([a], [b]) => a - b)
    .map(([stage, t]) => stageResult(stage, t));
  const skillVersions: Record<string, string> = {};
  for (const [name, dir] of Object.entries(options.skillDirs ?? {}).sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    skillVersions[name] = await hashDir(dir);
  }
  const at = timestamp(options.clock);
  const run: EvalRun = {
    runId: runIdOf(at, options.ids ?? randomIds),
    at,
    suiteVersion: loaded.value.suite.version,
    appVersion: options.appVersion,
    skillVersions,
    stages,
  };
  if (options.dryRun) return ok({ run });
  const dir = join(loaded.value.path, RESULTS_DIR);
  const file = join(dir, `${run.runId}.yaml`);
  try {
    await mkdir(dir, { recursive: true });
    await writeFileAtomic(file, stringifyYaml(run));
  } catch (e) {
    return err('SYS-01', { file, reason: 'write' }, e);
  }
  return ok({ run, file });
}
