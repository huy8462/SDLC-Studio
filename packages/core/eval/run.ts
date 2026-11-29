/**
 * `runEval` của CMP-12 (mục 5.12 của DDD-00; API-05). Pha 0 chỉ chấm phần tất định của giai đoạn 0
 * (lỗi truy vết): với mỗi dự án mẫu, chép `repo/` vào một repo git tạm, chạy `checkTrace`; một lỗi
 * cài sẵn được tính là phát hiện khi có vi phạm trùng `check` (loại vi phạm hoặc mã CHK) và `docId`
 * và dòng lệch không quá 2. Chấm theo cổng (`runGate`) và CR mẫu (BR-COR-24) thuộc Pha 1: giai đoạn
 * 1 đến 8 có lỗi cài sẵn được ghi kèm ghi chú, không có tỷ lệ.
 */
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';

import { commit, git, normalizePath, openRepo } from '../git/index.js';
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
import type { EvalRun, EvalStageResult, SeededError } from './model.js';
import { loadSuite, RESULTS_DIR } from './suite.js';

/** Dòng lệch tối đa giữa vi phạm và đáp án. */
export const LINE_TOLERANCE = 2;
/** Ghi chú của giai đoạn chưa chấm được ở Pha 0. */
export const NOT_IN_PHASE0 =
  'Pha 0 chỉ chấm lỗi truy vết (giai đoạn 0); chấm theo cổng thuộc Pha 1';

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
): Promise<Result<{ dir: string; violations: (o: BuildOptions) => Promise<Result<Violation[]>> }>> {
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
  return ok({
    dir,
    violations: async (o) => {
      const report = await checkTrace({ repo: opened.value, commit: 'HEAD' }, o);
      return report.ok ? ok(report.value.violations as Violation[]) : report;
    },
  });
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
  const totals = new Map<number, { total: number; found: number }>([[0, { total: 0, found: 0 }]]);
  const base = options.tmpDir ?? tmpdir();
  for (const project of loaded.value.projects) {
    const seeded = project.expected.seeded.filter((s) => wanted(s.stage));
    const made = await materialize(project.repoDir, base);
    if (!made.ok) return made;
    try {
      const found = await made.value.violations(
        options.loaders ? { loaders: options.loaders } : {},
      );
      if (!found.ok) return found;
      for (const s of seeded) {
        const t = totals.get(s.stage) ?? { total: 0, found: 0 };
        t.total += 1;
        if (s.stage === 0 && found.value.some((v) => matches(s, v))) t.found += 1;
        totals.set(s.stage, t);
      }
    } finally {
      await rm(made.value.dir, { recursive: true, force: true, maxRetries: 5 });
    }
  }
  const stages: EvalStageResult[] = [...totals.entries()]
    .sort(([a], [b]) => a - b)
    .map(([stage, t]) => {
      if (stage !== 0) {
        return { stage, seededTotal: t.total, seededFound: 0, note: NOT_IN_PHASE0 };
      }
      const percent = truncate1(t.found, t.total);
      return {
        stage,
        seededTotal: t.total,
        seededFound: t.found,
        ...(percent !== null ? { detectionPercent: percent } : {}),
      };
    });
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
