/**
 * Nhóm điểm cuối "Bộ đề đánh giá" (mục 6 của DDD-00; TSK-029, TSK-073): `listEvalRuns`,
 * `startEvalRun`, `getEvalRun`. Bỏ trống `suitePath` thì dùng bộ đề đi kèm bản cài đặt.
 * `startEvalRun` chạy cùng lõi với `sdlc eval` (API-05): sổ CHK của bản cài đặt, gói miền mặc
 * định, bộ nạp mã của gói giai đoạn; kết quả ghi `results/<runId>.yaml` của bộ đề.
 */
import { stat } from 'node:fs/promises';
import { join } from 'node:path';

import { bundledSuiteDir, getEvalRun, listEvalRuns, runEval } from '@sdlc-studio/core/eval';
import { err, ok } from '@sdlc-studio/core/kernel';
import { DEFAULT_DOMAIN_PACK } from '@sdlc-studio/core/project';

import { localUser } from '../actor.js';
import type { Call, RouteTable } from '../app.js';
import { gateEngine } from '../gate-engine.js';
import { stageSkillDirs } from '../skill-dirs.js';
import { CODE_LOADERS } from './projects.js';

/** Bộ đề đi kèm bản cài đặt (gốc repo, hoặc gốc gói npm đã đóng). */
export const DEFAULT_EVALS_DIR = bundledSuiteDir();

const suiteOf = (value: unknown): string =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : DEFAULT_EVALS_DIR;

/** Giai đoạn cần chạy: số nguyên 1..8; sai thì `undefined`. */
function stagesOf(value: unknown): number[] | undefined {
  if (value === undefined) return [];
  if (!Array.isArray(value)) return undefined;
  const out = value.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 8);
  return out.length === value.length ? [...new Set(out)].sort((a, b) => a - b) : undefined;
}

async function startEvalRun(call: Call) {
  const user = localUser(call);
  if (!user.ok) return user;
  const suite = suiteOf(call.body['suitePath']);
  const stages = stagesOf(call.body['stages']);
  if (stages === undefined) return err('SYS-02', { field: 'stages' });
  try {
    await stat(join(suite, 'suite.yaml'));
  } catch {
    return err('SYS-03', { file: join(suite, 'suite.yaml') });
  }
  const engine = await gateEngine(DEFAULT_DOMAIN_PACK);
  if (!engine.ok) return engine;
  const done = await runEval(suite, {
    clock: call.deps.clock,
    appVersion: call.deps.version,
    stages,
    skillDirs: stageSkillDirs(),
    loaders: CODE_LOADERS,
    engine: engine.value,
  });
  return done.ok ? ok({ status: 201, body: done.value.run }) : done;
}

export const evalRoutes: RouteTable = {
  listEvalRuns: async (call) => {
    const user = localUser(call);
    if (!user.ok) return user;
    const runs = await listEvalRuns(suiteOf(call.query['suitePath']));
    return runs.ok ? ok({ body: runs.value }) : runs;
  },
  startEvalRun,
  getEvalRun: async (call) => {
    const user = localUser(call);
    if (!user.ok) return user;
    const run = await getEvalRun(suiteOf(call.query['suitePath']), call.params['evalRunId'] ?? '');
    return run.ok ? ok({ body: run.value }) : run;
  },
};
