/** Bản sửa đổi kế hoạch (TSK-122; FR-S5-21; mục 5.8 của DDD-05). */
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { gitText } from '@sdlc-studio/core/git';
import { afterEach, describe, expect, it } from 'vitest';

import {
  actor,
  APPROVED,
  cleanup,
  clock,
  code,
  MODEL,
  params,
  read,
  setup,
  step,
  task,
} from './__fixtures__/plan.js';
import type { RevisionDraft, Task } from './model.js';
import { approveWorkPlan, getWorkPlan, saveTasks, saveWorkPlan, without } from './plan.js';
import {
  applyRevision,
  cancelPlanRevision,
  cancelRevision,
  draftTasks,
  openPlanRevision,
  openRevision,
  pendingTasks,
  revisedPlan,
  revisePlan,
  reviseTasks,
} from './revision.js';
import { planPath, revisionPath, taskPath } from './store.js';

afterEach(cleanup);

const REASON = 'Tách màn hình danh sách thành hai bước';
const AT = '2026-12-02T03:04:05Z';
const strip = (t: Task) => without(t, ['code', 'status']);

const FILES: Task[] = [
  task({ code: 'TSK-001', status: 'accepted', mergeCommit: 'abc1234' }),
  task({ code: 'TSK-002', status: 'in_progress', branch: 'tsk/TSK-002', returnCount: 1 }),
  task({ code: 'TSK-003', status: 'ready', frCodes: ['FR-A-02'], designRefs: ['SCR-01'] }),
];
const REVISING = openRevision(APPROVED, REASON, 'Huy', AT);
if (!REVISING.ok) throw new Error('openRevision');
const { plan: OPEN, draft: EMPTY } = REVISING.value;

describe('bản sửa đổi: hàm thuần (TSK-122)', () => {
  it('mở: kế hoạch đã duyệt và lý do 10 đến 5.000 ký tự, nếu không ERR-S5-10', () => {
    expect(OPEN.status).toBe('revising');
    expect(OPEN.revisions).toEqual([
      { number: 2, reason: REASON, openedBy: 'Huy', openedAt: AT, changedTasks: [] },
    ]);
    expect(EMPTY).toEqual({ batch: 'P1', number: 2, tasks: [], removed: [] });
    expect(code(openRevision(APPROVED, ' ngắn ', 'Huy', AT))).toBe('ERR-S5-10');
    expect(code(openRevision(APPROVED, 'x'.repeat(5001), 'Huy', AT))).toBe('ERR-S5-10');
    expect(code(openRevision(APPROVED, undefined, 'Huy', AT))).toBe('ERR-S5-10');
    expect(params(openRevision(OPEN, REASON, 'Huy', AT))).toMatchObject({
      reason: 'kế hoạch đã có bản sửa đổi chưa duyệt',
    });
    expect(code(openRevision({ ...APPROVED, status: 'draft' }, REASON, 'Huy', AT))).toBe(
      'ERR-S5-10',
    );
  });

  it('sửa theo trạng thái: Đã nhận không sửa, không bỏ; Đang làm chỉ sửa bước', () => {
    const [t1, t2, t3] = FILES as [Task, Task, Task];
    const edit = (input: unknown[]) => reviseTasks(OPEN, FILES, EMPTY, input, 3);
    expect(code(edit([{ ...t1, description: 'Đổi' }, t2, t3]))).toBe('ERR-S5-10');
    expect(code(edit([t2, t3]))).toBe('ERR-S5-10');
    expect(code(edit([t1, { ...t2, description: 'Đổi' }, t3]))).toBe('ERR-S5-10');
    expect(code(edit([t1, t3]))).toBe('ERR-S5-10');
    const steps = edit([t1, { ...t2, steps: [step(1), step(2)] }, t3]);
    expect(steps.ok && steps.value.tasks.map((t) => [t.code, t.steps?.length])).toEqual([
      ['TSK-002', 2],
    ]);
    // Không đổi gì: tệp nháp rỗng.
    expect(edit([t1, t2, t3])).toEqual({ ok: true, value: EMPTY });
  });

  it('thêm TSK mang mã tạm, bỏ TSK Sẵn sàng; lưu lại giữ mã tạm và phụ thuộc vào nó', () => {
    const [t1, t2, t3] = FILES as [Task, Task, Task];
    const added = { ...strip(t3), description: 'Màn hình chi tiết' };
    const r = reviseTasks(OPEN, FILES, EMPTY, [t1, t2, added], 3);
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    expect(r.value.tasks.map((t) => [t.code, t.status])).toEqual([['TSK-004', 'new']]);
    expect(r.value.removed).toEqual(['TSK-003']);
    expect(pendingTasks(r.value)).toEqual(['TSK-003', 'TSK-004']);
    expect(draftTasks(FILES, r.value).map((t) => [t.code, t.status])).toEqual([
      ['TSK-001', 'accepted'],
      ['TSK-002', 'in_progress'],
      ['TSK-003', 'not_applicable'],
      ['TSK-004', 'new'],
    ]);
    // Lưu lần hai: mã tạm giữ nguyên, TSK mới khác phụ thuộc vào nó; giữ lại TSK-003.
    const t4 = r.value.tasks[0] as Task;
    const second = reviseTasks(
      OPEN,
      FILES,
      r.value,
      [t1, t2, t3, t4, { ...strip(t3), description: 'Bước sau', dependsOn: ['TSK-004'] }],
      3,
    );
    if (!second.ok) throw new Error(JSON.stringify(second.error));
    expect(second.value.tasks.map((t) => [t.code, t.dependsOn ?? []])).toEqual([
      ['TSK-004', []],
      ['TSK-005', ['TSK-004']],
    ]);
    expect(second.value.removed).toEqual([]);
    // Bỏ TSK mới chưa duyệt: biến mất khỏi tệp nháp.
    const third = reviseTasks(OPEN, FILES, second.value, [t1, t2, t3, t4], 3);
    expect(third.ok && third.value.tasks.map((t) => t.code)).toEqual(['TSK-004']);
  });

  it('phần tổng quan: tệp nháp giữ bản mới, kế hoạch tệp không đổi', () => {
    const edit = {
      approach: APPROVED.approach,
      buildOrder: ['backend', 'frontend'],
      risks: 'Rủi ro mới',
    };
    const r = revisePlan(OPEN, EMPTY, edit, MODEL);
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    expect(r.value.plan).toEqual(edit);
    const p = revisedPlan(OPEN, r.value);
    expect([p.risks, p.milestones, p.status, p.version]).toEqual([
      'Rủi ro mới',
      undefined,
      'revising',
      1,
    ]);
    expect(code(revisePlan(OPEN, EMPTY, { ...edit, approach: 'ngắn' }, MODEL))).toBe('ERR-S5-08');
  });

  it('duyệt: cấp mã chính thức, đổi mã tạm trong phụ thuộc, giữ trạng thái tệp, gỡ dấu, tăng số bản', () => {
    const files = FILES.map((t) =>
      t.code === 'TSK-002' ? { ...t, needsReview: true, reviewCauses: ['CR-01: FR-A-01'] } : t,
    );
    const draft: RevisionDraft = {
      batch: 'P1',
      number: 2,
      tasks: [
        { ...(files[1] as Task), steps: [step(1), step(2)] },
        task({ code: 'TSK-004', description: 'Mới A' }),
        task({ code: 'TSK-005', description: 'Mới B', dependsOn: ['TSK-004', 'TSK-002'] }),
      ],
      removed: ['TSK-003'],
    };
    const r = applyRevision(OPEN, files, draft, 20, 'Lan', AT);
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    expect([...r.value.created]).toEqual([
      ['TSK-004', 'TSK-021'],
      ['TSK-005', 'TSK-022'],
    ]);
    expect(r.value.lastNumber).toBe(22);
    expect(
      r.value.changed.map((t) => [t.code, t.status, t.needsReview, t.dependsOn ?? [], t.branch]),
    ).toEqual([
      ['TSK-002', 'in_progress', false, [], 'tsk/TSK-002'],
      ['TSK-003', 'not_applicable', false, [], undefined],
      ['TSK-021', 'ready', false, [], undefined],
      ['TSK-022', 'ready', false, ['TSK-021', 'TSK-002'], undefined],
    ]);
    expect(r.value.changed[0]).not.toHaveProperty('reviewCauses');
    expect(r.value.plan).toMatchObject({ status: 'approved', version: 2, approvedBy: 'Lan' });
    expect(r.value.plan.revisions).toEqual([
      {
        number: 2,
        reason: REASON,
        openedBy: 'Huy',
        openedAt: AT,
        approvedBy: 'Lan',
        approvedAt: AT,
        changedTasks: ['TSK-002', 'TSK-003', 'TSK-021', 'TSK-022'],
      },
    ]);
    expect(r.value.all).toHaveLength(5);
    // TSK đã sang Đã nhận sau khi sửa nháp: không áp được.
    const later = files.map((t) =>
      t.code === 'TSK-002' ? { ...t, status: 'accepted' as const } : t,
    );
    expect(code(applyRevision(OPEN, later, draft, 20, 'Lan', AT))).toBe('ERR-S5-10');
    expect(code(applyRevision(APPROVED, files, draft, 20, 'Lan', AT))).toBe('ERR-S5-10');
  });

  it('hủy: bỏ bản sửa đổi chưa duyệt, số bản giữ nguyên', () => {
    const r = cancelRevision(OPEN);
    expect(r.ok && [r.value.status, r.value.version, r.value.revisions]).toEqual([
      'approved',
      1,
      undefined,
    ]);
    expect(code(cancelRevision(APPROVED))).toBe('ERR-S5-10');
  });
});

describe('bản sửa đổi: ghi trên repo (TSK-122)', () => {
  const READY: Task[] = [
    task({ code: 'TSK-001', status: 'ready', designRefs: ['Item', 'getItem'] }),
    task({
      code: 'TSK-002',
      status: 'ready',
      layer: 'frontend',
      milestone: 'M2. Giao diện',
      frCodes: ['FR-A-02'],
      designRefs: ['SCR-01'],
      dependsOn: ['TSK-001'],
    }),
  ];
  const lastFiles = async (root: string) => {
    const r = await gitText(root, ['show', '--name-only', '--format=', 'HEAD']);
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    return r.value.trim().split('\n');
  };

  it('mở, sửa chỉ ghi tệp nháp, xem, duyệt một commit; mở lại rồi hủy', async () => {
    const { t, ctx, opened } = await setup(READY, APPROVED);
    const author = actor(['author']);
    const lead = actor(['author', 'signer'], ['Trưởng nhóm kỹ thuật']);
    expect(code(await saveTasks(ctx, opened, author, 'P1', READY))).toBe('ERR-S5-10');
    expect(code(await openPlanRevision(ctx, opened, author, 'P1', 'ngắn', clock))).toBe(
      'ERR-S5-10',
    );
    const opening = await openPlanRevision(ctx, opened, author, 'P1', REASON, clock);
    expect(opening.ok && opening.value.status).toBe('revising');
    expect(existsSync(join(t.repo.root, revisionPath('P1')))).toBe(true);

    const planBefore = read(t, planPath('P1'));
    const tasksBefore = read(t, taskPath('TSK-002'));
    const added = { ...strip(READY[1] as Task), description: 'Màn hình chi tiết' };
    const saved = await saveTasks(ctx, opened, author, 'P1', [...READY, added]);
    expect(saved.ok && saved.value.created).toEqual(['TSK-003']);
    expect(await lastFiles(t.repo.root)).toEqual([revisionPath('P1')]);
    const plan = await saveWorkPlan(ctx, opened, author, 'P1', {
      approach: APPROVED.approach,
      buildOrder: APPROVED.buildOrder,
      milestones: APPROVED.milestones,
      risks: 'Màn hình chi tiết cần thêm điểm cuối',
    });
    expect(plan.ok && plan.value.risks).toBe('Màn hình chi tiết cần thêm điểm cuối');
    expect(await lastFiles(t.repo.root)).toEqual([revisionPath('P1')]);
    expect(read(t, planPath('P1'))).toBe(planBefore);
    expect(read(t, taskPath('TSK-002'))).toBe(tasksBefore);

    const view = await getWorkPlan(ctx, opened, author, 'P1');
    expect(view.ok && view.value.revision).toEqual({
      number: 2,
      reason: REASON,
      changedTasks: ['TSK-003'],
    });
    expect(view.ok && view.value.plan.risks).toBe('Màn hình chi tiết cần thêm điểm cuối');

    const approved = await approveWorkPlan(ctx, opened, lead, 'P1', clock);
    if (!approved.ok) throw new Error(JSON.stringify(approved.error));
    expect([approved.value.version, approved.value.status]).toEqual([2, 'approved']);
    expect((await lastFiles(t.repo.root)).sort()).toEqual(
      [
        '.sdlc/counters.yaml',
        planPath('P1'),
        planPath('P1').replace(/yaml$/, 'md'),
        revisionPath('P1'),
        taskPath('TSK-003'),
      ].sort(),
    );
    expect(existsSync(join(t.repo.root, revisionPath('P1')))).toBe(false);
    expect(read(t, taskPath('TSK-003'))).toContain('status: ready');
    expect(read(t, '.sdlc/counters.yaml')).toContain('TSK: 3');
    expect(read(t, planPath('P1').replace(/yaml$/, 'md'))).toContain('| 2 | Tách màn hình');

    // Mở lại rồi hủy: số bản giữ nguyên, tệp nháp bị xóa.
    expect(code(await cancelPlanRevision(ctx, opened, author, 'P1'))).toBe('ERR-S5-10');
    await openPlanRevision(ctx, opened, author, 'P1', 'Đổi thứ tự xây theo lớp', clock);
    const cancelled = await cancelPlanRevision(ctx, opened, author, 'P1');
    expect(cancelled.ok && [cancelled.value.version, cancelled.value.status]).toEqual([
      2,
      'approved',
    ]);
    expect(cancelled.ok && cancelled.value.revisions?.map((r) => r.number)).toEqual([2]);
    expect(existsSync(join(t.repo.root, revisionPath('P1')))).toBe(false);
  });
});
