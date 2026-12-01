/** Dấu cần rà lại của TSK (TSK-122; FR-S5-22; mục 5.8 của DDD-05). */
import { createCrEvents, type CrRecord } from '@sdlc-studio/core/change';
import { gitText, headCommit } from '@sdlc-studio/core/git';
import { stringifyYaml } from '@sdlc-studio/core/kernel';
import { afterEach, describe, expect, it } from 'vitest';

import {
  actor,
  APPROVED,
  cleanup,
  clock,
  code,
  read,
  setup,
  SRS,
  step,
  task,
} from './__fixtures__/plan.js';
import {
  checkDesignDrift,
  confirmTaskReview,
  crCauses,
  driftCauses,
  markTasks,
  registerS5Events,
} from './drift.js';
import type { Task } from './model.js';
import { formatPlan, planPath, taskPath } from './store.js';

afterEach(cleanup);

const cr = (over: Partial<CrRecord>): CrRecord => ({
  code: 'CR-01',
  title: 'Đổi yêu cầu',
  description: 'Đổi yêu cầu',
  changedCodes: [],
  createdBy: 'u',
  createdAt: '2026-12-01T00:00:00Z',
  impact: [],
  systemImpact: [],
  ...over,
});
const line = (c: string, source: 'system' | 'manual_remove' = 'system') => ({
  stage: 2,
  docId: 'SRS-MAU',
  code: c,
  gate: 2,
  source,
});

const TASKS: Task[] = [
  task({
    code: 'TSK-001',
    status: 'ready',
    designRefs: ['Item', 'getItem'],
    steps: [{ ...step(1), brCodes: ['BR-A-09'] }],
  }),
  task({ code: 'TSK-002', status: 'in_progress', frCodes: ['FR-A-02'], designRefs: ['SCR-01'] }),
  task({ code: 'TSK-003', status: 'accepted', frCodes: ['FR-A-02'] }),
];

describe('dấu cần rà lại: hàm thuần (TSK-122)', () => {
  it('CR được duyệt: FR, BR liên kết với FR, BR của bước, mã thiết kế trùng danh sách tác động', () => {
    const links = [{ from: 'BR-A-01', to: 'FR-A-02' }];
    const c = crCauses(
      TASKS,
      cr({
        changedCodes: ['FR-A-01'],
        impact: [line('SCR-01'), line('BR-A-01'), line('BR-A-09', 'manual_remove')],
      }),
      links,
    );
    expect([...c]).toEqual([
      ['TSK-001', ['CR-01: FR-A-01']],
      ['TSK-002', ['CR-01: BR-A-01', 'CR-01: SCR-01']],
    ]);
    // BR trong bước của TSK.
    expect([...crCauses(TASKS, cr({ code: 'CR-02', changedCodes: ['BR-A-09'] }), [])]).toEqual([
      ['TSK-001', ['CR-02: BR-A-09']],
    ]);
  });

  it('thiết kế đổi sau commit cơ sở; gắn dấu không lặp nguyên nhân', () => {
    const before = (r: string) => (r === 'Item' ? 'a' : r === 'SCR-01' ? undefined : r);
    const after = (r: string) => (r === 'Item' ? 'b' : r === 'SCR-01' ? 's' : r);
    const c = driftCauses(TASKS, before, after);
    expect([...c]).toEqual([
      ['TSK-001', ['Item: đổi sau commit cơ sở']],
      ['TSK-002', ['SCR-01: đổi sau commit cơ sở']],
    ]);
    const marked = markTasks(TASKS, c);
    expect(marked.map((t) => [t.code, t.needsReview, t.reviewCauses])).toEqual([
      ['TSK-001', true, ['Item: đổi sau commit cơ sở']],
      ['TSK-002', true, ['SCR-01: đổi sau commit cơ sở']],
    ]);
    expect(markTasks(marked, c)).toEqual([]);
  });
});

describe('dấu cần rà lại: ghi trên repo (TSK-122)', () => {
  const READY = TASKS.slice(0, 2).map((t) => ({ ...t, status: 'ready' as const }));
  const ROLES = ['Trưởng nhóm kỹ thuật', 'Lập trình viên'];
  const lastCommit = async (root: string) => {
    const r = await gitText(root, ['show', '--name-only', '--format=%B', 'HEAD']);
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    return r.value;
  };
  const count = async (root: string) => {
    const r = await gitText(root, ['rev-list', '--count', 'HEAD']);
    return r.ok ? Number(r.value.trim()) : -1;
  };

  it('đối chiếu với commit cơ sở, dời commit cơ sở khi gắn dấu; xác nhận đã rà có lưu vết', async () => {
    const { t, ctx, opened } = await setup(READY, APPROVED, ROLES);
    const reader = actor(['viewer']);
    const h0 = await headCommit(t.repo);
    if (!h0.ok) throw new Error('head');
    await t.write({
      [planPath('P1')]: formatPlan({ ...APPROVED, baselineCommit: h0.value }),
    });
    const n = await count(t.repo.root);
    const none = await checkDesignDrift(ctx, opened, reader, 'P1');
    expect(none).toEqual({ ok: true, value: { marked: [], baselineCommit: h0.value } });
    expect(await count(t.repo.root)).toBe(n);

    // Đổi thực thể Item (không qua CR).
    const h2 = await t.write({
      'docs/DDD/_data/entities.yaml': stringifyYaml({
        entities: [{ name: 'Item', fields: [{ name: 'name', type: 'string' }] }],
      }),
    });
    const drift = await checkDesignDrift(ctx, opened, reader, 'P1');
    expect(drift.ok && drift.value.marked).toEqual(['TSK-001']);
    expect(read(t, taskPath('TSK-001'))).toContain('Item: đổi sau commit cơ sở');
    expect(read(t, planPath('P1'))).toContain(`baselineCommit: ${h2}`);
    expect(await lastCommit(t.repo.root)).toContain('Sdlc-Action: s5.tasks.drift');
    const again = await checkDesignDrift(ctx, opened, reader, 'P1');
    expect(again.ok && again.value.marked).toEqual([]);

    // Đổi bảng FR: mục khai báo đổi mã băm, cả hai TSK mang dấu.
    await t.write({ 'docs/SRS/srs-mau.vi.md': SRS.replace('lưu mục', 'lưu và sửa mục') });
    const fr = await checkDesignDrift(ctx, opened, reader, 'P1');
    expect(fr.ok && fr.value.marked).toEqual(['TSK-001', 'TSK-002']);
    expect(read(t, taskPath('TSK-002'))).toContain('FR-A-02: đổi sau commit cơ sở');

    // Xác nhận đã rà.
    expect(code(await confirmTaskReview(ctx, opened, reader, 'TSK-001', clock))).toBe('ERR-PRJ-05');
    const dev = actor(['author', 'signer'], ['Lập trình viên']);
    expect(code(await confirmTaskReview(ctx, opened, dev, 'TSK-404', clock))).toBe('SYS-03');
    const ok = await confirmTaskReview(ctx, opened, dev, 'TSK-001', clock);
    expect(ok.ok && [ok.value.needsReview, ok.value.reviewCauses]).toEqual([false, undefined]);
    const msg = await lastCommit(t.repo.root);
    expect(msg).toContain('Sdlc-Task: TSK-001');
    expect(msg).toMatch(/\.sdlc\/audit\/[^\n]+\.jsonl/);
    expect(read(t, taskPath('TSK-001'))).not.toContain('reviewCauses');
    const m = await count(t.repo.root);
    await confirmTaskReview(ctx, opened, dev, 'TSK-001', clock);
    expect(await count(t.repo.root)).toBe(m);
  });

  it('bộ nghe cr.approved gắn dấu trong một commit với Sdlc-Cr; lỗi của bộ nghe không chặn bộ khác', async () => {
    const { t, ctx, opened } = await setup(READY, APPROVED, ROLES);
    const events = createCrEvents();
    const seen: string[] = [];
    events.onCrApproved(() => {
      throw new Error('hỏng');
    });
    const off = registerS5Events(events);
    events.onCrApproved((e) => seen.push(e.cr.code));
    const lead = actor(['author', 'signer'], ['Trưởng nhóm kỹ thuật']);
    const errors = await events.emitCrApproved({
      ctx: { ...(ctx as object), clock } as never,
      opened,
      actor: lead,
      cr: cr({ changedCodes: ['FR-A-02'] }),
      commit: 'x',
    });
    expect(errors).toHaveLength(1);
    expect(seen).toEqual(['CR-01']);
    expect(read(t, taskPath('TSK-002'))).toContain('CR-01: FR-A-02');
    expect(read(t, taskPath('TSK-001'))).not.toContain('needsReview: true');
    expect(await lastCommit(t.repo.root)).toContain('Sdlc-Cr: CR-01');
    off();
  });
});
