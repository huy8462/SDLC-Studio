/** Chạy thử runbook và cảnh báo (TSK-170; mục 5.2, 5.3 của DDD-08; BR-S8-21). */
import type { TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import {
  OPS_DOC,
  OPS_PATH,
  TSD_DOC,
  author,
  business,
  ops,
  s8Fixture,
} from './__fixtures__/repo.js';
import { addAlert, listAlerts, saveAlert } from './alerts.js';
import { addTrialRun, listOpsItems, listTrialRuns, trialState } from './trials.js';

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

const run = { ops: 'OPS-01', environment: 'SIT', build: 'b1', date: '2026-12-01', passed: true };

describe('kết quả chạy thử (FR-S8-04, FR-S8-15)', () => {
  it('chạy thử đạt rồi sửa mục OPS thì kết quả mất hiệu lực, có cờ đã lệch mã băm (BR-S8-21)', async () => {
    const { ctx, opened, t } = await s8Fixture(repos, { [OPS_PATH]: OPS_DOC });
    const before = await listOpsItems(opened, author);
    expect(before.ok && before.value.map((i) => [i.code, i.trialState])).toEqual([
      ['OPS-01', 'not_run'],
      ['OPS-02', undefined],
    ]);
    const added = await addTrialRun(ctx, opened, ops, run);
    expect(added.ok && added.value).toMatchObject({
      seq: 1,
      runBy: 'vh',
      stale: false,
      passed: true,
    });
    const passed = await listOpsItems(opened, author);
    expect(passed.ok && passed.value[0]?.trialState).toBe('passed');

    await t.write({ [OPS_PATH]: OPS_DOC.replace('Sau khi cài đặt', 'Sau khi nâng cấp') });
    const list = await listTrialRuns(opened, author, 'OPS-01');
    expect(list.ok && list.value.map((x) => [x.seq, x.stale])).toEqual([[1, true]]);
    const after = await listOpsItems(opened, author);
    expect(after.ok && after.value[0]?.trialState).toBe('rerun_needed');
  });

  it('production bị từ chối (ERR-S8-02); không đạt cần ghi chú; chỉ vai trò Vận hành ghi', async () => {
    const { ctx, opened } = await s8Fixture(repos, { [OPS_PATH]: OPS_DOC });
    const prod = await addTrialRun(ctx, opened, ops, { ...run, environment: 'Production' });
    expect(!prod.ok && prod.error.code).toBe('ERR-S8-02');
    const noNote = await addTrialRun(ctx, opened, ops, { ...run, passed: false });
    expect(!noNote.ok && noNote.error.params).toMatchObject({ field: 'note' });
    const ref = await addTrialRun(ctx, opened, ops, { ...run, ops: 'OPS-02' });
    expect(!ref.ok && ref.error.params).toMatchObject({ field: 'ops' });
    const denied = await addTrialRun(ctx, opened, business, run);
    expect(!denied.ok && denied.error.code).toBe('ERR-PRJ-05');
    const failed = await addTrialRun(ctx, opened, ops, { ...run, passed: false, note: 'Lỗi cổng' });
    expect(failed.ok && failed.value.seq).toBe(1);
  });

  it('trạng thái theo bản ghi mới nhất: ngày lớn nhất, cùng ngày thì số lớn nhất', () => {
    const t = (seq: number, date: string, passed: boolean, contentHash = 'h') => ({
      ...run,
      seq,
      date,
      passed,
      contentHash,
      runBy: 'vh',
    });
    expect(trialState([], 'OPS-01', 'h')).toBe('not_run');
    expect(trialState([t(1, '2026-12-02', false), t(2, '2026-12-01', true)], 'OPS-01', 'h')).toBe(
      'failed',
    );
    expect(trialState([t(1, '2026-12-01', false), t(2, '2026-12-01', true)], 'OPS-01', 'h')).toBe(
      'passed',
    );
    expect(trialState([t(1, '2026-12-01', true, 'cũ')], 'OPS-01', 'h')).toBe('rerun_needed');
  });
});

describe('cảnh báo (FR-S8-03)', () => {
  it('tên trùng sau chuẩn hóa báo ERR-S8-01; ops, cmp phải tồn tại; sửa theo tên hiện tại', async () => {
    const { ctx, opened } = await s8Fixture(repos, {
      [OPS_PATH]: OPS_DOC,
      'docs/TSD/TSD.vi.md': TSD_DOC,
    });
    const a = {
      name: 'Máy chủ dừng',
      meaning: 'Máy chủ không trả lời',
      level: 'critical',
      emitter: 'Giám sát',
    };
    const added = await addAlert(ctx, opened, ops, { ...a, cmp: 'CMP-02', ops: 'OPS-01' });
    expect(added.ok && added.value).toMatchObject({ name: 'Máy chủ dừng', ops: 'OPS-01' });
    const dup = await addAlert(ctx, opened, ops, { ...a, name: '  máy chủ   DỪNG ' });
    expect(!dup.ok && dup.error.code).toBe('ERR-S8-01');
    const badOps = await addAlert(ctx, opened, ops, { ...a, name: 'Khác', ops: 'OPS-09' });
    expect(!badOps.ok && badOps.error.params).toMatchObject({ field: 'ops' });
    const badCmp = await addAlert(ctx, opened, ops, { ...a, name: 'Khác', cmp: 'CMP-99' });
    expect(!badCmp.ok && badCmp.error.params).toMatchObject({ field: 'cmp' });
    const badLevel = await addAlert(ctx, opened, ops, { ...a, name: 'Khác', level: 'fatal' });
    expect(!badLevel.ok && badLevel.error.params).toMatchObject({ field: 'level' });

    const saved = await saveAlert(ctx, opened, ops, 'Máy chủ dừng', {
      ...a,
      level: 'warning',
      ops: 'OPS-01',
    });
    expect(saved.ok && saved.value.level).toBe('warning');
    const missing = await saveAlert(ctx, opened, ops, 'Không có', a);
    expect(!missing.ok && missing.error.code).toBe('SYS-03');
    const list = await listAlerts(opened, author);
    expect(list.ok && list.value).toEqual([
      {
        name: 'Máy chủ dừng',
        meaning: 'Máy chủ không trả lời',
        level: 'warning',
        emitter: 'Giám sát',
        ops: 'OPS-01',
      },
    ]);
  });
});
