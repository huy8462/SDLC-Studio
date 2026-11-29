/**
 * Đọc các lần chạy bộ đề đã lưu ở `<bộ đề>/results/<runId>.yaml` (điểm cuối `listEvalRuns`;
 * FR-EVL-03). Tệp không đọc được hoặc sai lược đồ bị bỏ qua: một tệp hỏng không làm mất cả lịch sử.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { compileSchema, err, ok, parseYamlValue, type Result } from '../kernel/index.js';
import type { EvalRun } from './model.js';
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
