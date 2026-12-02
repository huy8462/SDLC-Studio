/** Diễn tập rollback (TSK-165; mục 5.5 của DDD-07; FR-S7-11). */
import type { TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { author, ops, s7Fixture, viewer } from './__fixtures__/repo.js';
import { addRollbackDrill, listRollbackDrills } from './drills.js';

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

const DRILL = {
  build: 'b1',
  environment: 'SIT',
  performedBy: 'Vận',
  date: '2026-12-03',
  actualMinutes: 12,
  passed: true,
};

describe('addRollbackDrill (FR-S7-11)', () => {
  it('ghi và liệt kê; môi trường production bị từ chối với SYS-02 trường environment', async () => {
    const { ctx, opened } = await s7Fixture(repos);
    const r = await addRollbackDrill(ctx, opened, ops, DRILL);
    expect(r.ok && r.value).toEqual(DRILL);
    const prod = await addRollbackDrill(ctx, opened, ops, { ...DRILL, environment: 'Production' });
    expect(!prod.ok && prod.error).toMatchObject({
      code: 'SYS-02',
      params: { field: 'environment' },
    });
    const unknown = await addRollbackDrill(ctx, opened, ops, { ...DRILL, environment: 'X' });
    expect(!unknown.ok && unknown.error.params['field']).toBe('environment');
    const zero = await addRollbackDrill(ctx, opened, ops, { ...DRILL, actualMinutes: 0 });
    expect(!zero.ok && zero.error.params['field']).toBe('actualMinutes');
    const denied = await addRollbackDrill(ctx, opened, author, DRILL);
    expect(!denied.ok && denied.error.code).toBe('ERR-PRJ-05');
    await addRollbackDrill(ctx, opened, ops, { ...DRILL, passed: false, build: 'b2' });
    const list = await listRollbackDrills(opened, viewer);
    expect(list.ok && list.value.map((d) => [d.build, d.passed])).toEqual([
      ['b1', true],
      ['b2', false],
    ]);
  });
});
