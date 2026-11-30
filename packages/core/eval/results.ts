/**
 * Đọc các lần chạy bộ đề đã lưu ở `<bộ đề>/results/<runId>.yaml` (điểm cuối `listEvalRuns`;
 * FR-EVL-03). Tệp không đọc được hoặc sai lược đồ bị bỏ qua: một tệp hỏng không làm mất cả lịch sử.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { compileSchema, err, ok, parseYamlValue, type Result } from '../kernel/index.js';
import type { EvalRun, EvalStageResult } from './model.js';
import { RESULTS_DIR, SUITE_FILE } from './suite.js';

const STAGE_RESULT = {
  type: 'object',
  required: ['stage', 'seededTotal', 'seededFound'],
  properties: {
    stage: { type: 'integer', minimum: 0, maximum: 8 },
    seededTotal: { type: 'integer', minimum: 0 },
    seededFound: { type: 'integer', minimum: 0 },
  },
} as const;

const validateRun = compileSchema<EvalRun>({
  type: 'object',
  required: ['runId', 'at', 'suiteVersion', 'appVersion', 'skillVersions', 'stages'],
  properties: {
    runId: { type: 'string', minLength: 1 },
    at: { type: 'string' },
    suiteVersion: { type: 'string' },
    appVersion: { type: 'string' },
    skillVersions: { type: 'object', additionalProperties: { type: 'string' } },
    stages: { type: 'array', items: STAGE_RESULT },
  },
});

/** Các lần chạy của bộ đề, mới nhất trước. Không có `suite.yaml`: SYS-03. */
export async function listEvalRuns(suitePath: string): Promise<Result<EvalRun[]>> {
  const path = resolve(suitePath);
  try {
    await readFile(join(path, SUITE_FILE));
  } catch {
    return err('SYS-03', { file: join(path, SUITE_FILE) });
  }
  let names: string[];
  try {
    names = (await readdir(join(path, RESULTS_DIR))).filter((n) => n.endsWith('.yaml'));
  } catch {
    return ok([]);
  }
  const runs: EvalRun[] = [];
  for (const name of names) {
    const file = join(path, RESULTS_DIR, name);
    const text = await readFile(file, 'utf8').catch(() => undefined);
    if (text === undefined) continue;
    const parsed = parseYamlValue(text, file);
    if (!parsed.ok) continue;
    const run = validateRun(parsed.value);
    if (run.ok) runs.push(run.value);
  }
  return ok(runs.sort((a, b) => b.at.localeCompare(a.at) || b.runId.localeCompare(a.runId)));
}

/** Một lần chạy theo mã; không có: SYS-03. */
export async function getEvalRun(suitePath: string, runId: string): Promise<Result<EvalRun>> {
  const runs = await listEvalRuns(suitePath);
  if (!runs.ok) return runs;
  const run = runs.value.find((r) => r.runId === runId);
  return run === undefined ? err('SYS-03', { evalRunId: runId }) : ok(run);
}

/** Lần chạy ngay trước `run` trong danh sách (mới nhất trước); không có thì `undefined`. */
export function previousRun(runs: readonly EvalRun[], run: EvalRun): EvalRun | undefined {
  return runs.find(
    (r) => r.runId !== run.runId && (r.at < run.at || (r.at === run.at && r.runId < run.runId)),
  );
}

/** So kết quả từng giai đoạn của hai lần chạy (FR-EVL-03). */
export interface StageComparison {
  readonly stage: number;
  readonly current?: EvalStageResult;
  readonly previous?: EvalStageResult;
}

/** Ghép kết quả theo giai đoạn của lần chạy này và lần trước, tăng dần theo giai đoạn. */
export function compareRuns(current: EvalRun, previous: EvalRun): StageComparison[] {
  const stages = [...new Set([...current.stages, ...previous.stages].map((s) => s.stage))].sort(
    (a, b) => a - b,
  );
  return stages.map((stage) => {
    const cur = current.stages.find((s) => s.stage === stage);
    const prev = previous.stages.find((s) => s.stage === stage);
    return { stage, ...(cur ? { current: cur } : {}), ...(prev ? { previous: prev } : {}) };
  });
}
