/**
 * Điểm cuối `listEvalRuns` (nhóm "Bộ đề đánh giá" ở mục 6 của DDD-00; TSK-029): các lần chạy bộ đề
 * đọc từ `results/` của bộ đề. Bỏ trống `suitePath` thì dùng bộ đề đi kèm bản cài đặt. Màn hình
 * SCR-23 và `startEvalRun` thuộc Pha 1.
 */
import { fileURLToPath } from 'node:url';

import { listEvalRuns } from '@sdlc-studio/core/eval';
import { ok } from '@sdlc-studio/core/kernel';

import { localUser } from '../actor.js';
import type { RouteTable } from '../app.js';

/** Bộ đề đi kèm bản cài đặt. */
export const DEFAULT_EVALS_DIR = fileURLToPath(new URL('../../../../evals/', import.meta.url));

export const evalRoutes: RouteTable = {
  listEvalRuns: async (call) => {
    const user = localUser(call);
    if (!user.ok) return user;
    const given = call.query['suitePath'];
    const suite = typeof given === 'string' && given !== '' ? given : DEFAULT_EVALS_DIR;
    const runs = await listEvalRuns(suite);
    return runs.ok ? ok({ body: runs.value }) : runs;
  },
};
