/** Nạp kế hoạch đã làm ngoài sản phẩm (TSK-123; `sdlc plan import`). */
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { gitText } from '@sdlc-studio/core/git';
import { afterEach, describe, expect, it } from 'vitest';

import { APPROVED, cleanup, code, PLAN, read, setup, task } from './__fixtures__/plan.js';
import { acceptBatch, importPlans, mergeCommitOfPr } from './import.js';
import type { Task } from './model.js';
import { formatPlan, planPath, taskPath } from './store.js';

afterEach(cleanup);

const AUTHOR = { name: 'Huy', email: 'huy@example.invalid' };

describe('nạp kế hoạch: hàm thuần (TSK-123)', () => {
  it('TSK còn sống của đợt sang Đã nhận kèm commit gộp; TSK không áp dụng và đợt khác giữ nguyên', () => {
    const tasks: Task[] = [
      task({
        code: 'TSK-001',
        status: 'ready',
        needsReview: true,
        reviewCauses: ['CR-01: FR-A-01'],
      }),
      task({ code: 'TSK-002', status: 'not_applicable' }),
      task({ code: 'TSK-003', batch: 'P2', status: 'ready' }),
      task({ code: 'TSK-004', status: 'accepted', mergeCommit: 'abc1234' }),
      // Đã nhận trên sản phẩm: giữ commit gộp và nhánh (L12 của test Windows Pha 3).
      task({ code: 'TSK-005', status: 'accepted', mergeCommit: 'def5678', branch: 'tsk/TSK-005' }),
      task({
        code: 'TSK-006',
        status: 'accepted',
        mergeCommit: 'fed8765',
        branch: 'tsk/TSK-006',
        needsReview: true,
        reviewCauses: ['CR-01: FR-A-01'],
      }),
    ];
    const r = acceptBatch(tasks, 'P1', 'abc1234');
    expect(
      r.map((t) => [t.code, t.status, t.mergeCommit, t.branch, t.needsReview, t.reviewCauses]),
    ).toEqual([
      ['TSK-001', 'accepted', 'abc1234', undefined, false, undefined],
      ['TSK-006', 'accepted', 'fed8765', 'tsk/TSK-006', false, undefined],
    ]);
  });

  it('tìm commit gộp theo số PR: kiểu "Merge pull request" và kiểu squash "(#n)"', () => {
    const log = [
      'aaa\tPha 2: thiết kế (#6)',
      'bbb\tMerge pull request #5 from huy/pha-1',
      'ccc\tMerge pull request #45 from huy/khac',
      'ddd\tMerge pull request #4 from huy/pha-0',
    ].join('\n');
    expect([6, 5, 4, 3].map((n) => mergeCommitOfPr(log, n))).toEqual([
      'aaa',
      'bbb',
      'ddd',
      undefined,
    ]);
  });
});

describe('nạp kế hoạch: ghi trên repo (TSK-123)', () => {
  const READY = [
    task({ code: 'TSK-001', status: 'ready', designRefs: ['Item', 'getItem'] }),
    task({
      code: 'TSK-002',
      status: 'ready',
      frCodes: ['FR-A-02'],
      designRefs: ['SCR-01'],
      dependsOn: ['TSK-001'],
    }),
  ];

  it('đợt đã gộp sang Đã nhận theo PR; bản đọc sinh lại; chạy lại không đổi gì', async () => {
    const { t } = await setup(READY, APPROVED);
    const merge = await t.write(
      { 'src/a.ts': 'export {};\n' },
      'Merge pull request #4 from huy/p1',
    );
    expect(code(await importPlans(t.repo, { accept: { P1: '#9' }, author: AUTHOR }))).toBe(
      'SYS-03',
    );
    expect(code(await importPlans(t.repo, { accept: { P9: '#4' }, author: AUTHOR }))).toBe(
      'SYS-03',
    );
    const dry = await importPlans(t.repo, { accept: { P1: '#4' }, author: AUTHOR, dryRun: true });
    expect(dry.ok && [dry.value.commit, dry.value.plans]).toEqual([
      undefined,
      [
        {
          batch: 'P1',
          status: 'approved',
          tasks: 2,
          accepted: 2,
          mergeCommit: merge,
          coveragePercent: 100,
        },
      ],
    ]);
    expect(read(t, taskPath('TSK-001'))).toContain('status: ready');

    const r = await importPlans(t.repo, { accept: { P1: '#4' }, author: AUTHOR });
    expect(r.ok && r.value.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(read(t, taskPath('TSK-001'))).toContain(`mergeCommit: ${merge}`);
    expect(read(t, taskPath('TSK-002'))).toContain('status: accepted');
    expect(read(t, planPath('P1'))).toBe(formatPlan(APPROVED));
    expect(existsSync(join(t.repo.root, planPath('P1').replace(/yaml$/, 'md')))).toBe(true);
    const log = await gitText(t.repo.root, ['log', '-1', '--format=%B']);
    expect(log.ok && log.value).toContain('Sdlc-Action: s5.plan.import');
    const again = await importPlans(t.repo, { accept: { P1: merge }, author: AUTHOR });
    expect(again.ok && again.value.commit).toBeUndefined();
  });

  it('đợt chưa duyệt không nạp được (SYS-02)', async () => {
    const { t } = await setup(READY, PLAN);
    await t.write({ 'src/a.ts': 'export {};\n' }, 'Merge pull request #4 from huy/p1');
    expect(code(await importPlans(t.repo, { accept: { P1: '#4' }, author: AUTHOR }))).toBe(
      'SYS-02',
    );
  });
});
