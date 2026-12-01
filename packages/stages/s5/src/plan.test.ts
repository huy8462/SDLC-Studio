/** Kế hoạch triển khai: duyệt, sửa, gộp, tách TSK (TSK-121; mục 5.1 của DDD-05). */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { gitText } from '@sdlc-studio/core/git';
import { FakeClock, stringifyYaml } from '@sdlc-studio/core/kernel';
import type { Actor, OpenedProject } from '@sdlc-studio/core/project';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import type { Index } from '@sdlc-studio/core/trace';
import { afterEach, describe, expect, it } from 'vitest';

import { designModel } from './coverage.js';
import type { Task, WorkPlan } from './model.js';
import {
  applyPlanEdit,
  applyTaskEdits,
  approvalProblem,
  approveWorkPlan,
  getWorkPlan,
  saveTasks,
  saveWorkPlan,
  techLeadSignRoles,
  topoOrder,
} from './plan.js';
import { planProgress } from './progress.js';
import { renderPlan } from './render.js';
import { formatPlan, formatTask, planPath, taskPath } from './store.js';

// ---------------------------------------------------------------- mô hình nhỏ

const entry = (code: string, type: string, phase?: number) => ({
  code,
  type,
  docId: 'SRS-01',
  language: 'vi' as const,
  sectionId: '1',
  line: 1,
  status: 'active' as const,
  ...(phase === undefined ? {} : { phase }),
});
const INDEX: Index = {
  commit: 'c',
  sourceLanguage: 'vi',
  codes: [entry('FR-A-01', 'FR', 1), entry('FR-A-02', 'FR', 1), entry('SCR-01', 'SCR', 1)],
  refs: [],
  links: [],
};
const MODEL = designModel(
  INDEX,
  { entities: [{ name: 'Item', fields: [] }] },
  { endpoints: [{ operation: 'getItem', fr: 'FR-A-01', output: 'Item' }] },
);
const CMPS = new Set(['CMP-01']);

const APPROACH = 'Làm từ dữ liệu ra giao diện: thực thể, điểm cuối rồi màn hình, mỗi bước có test.';
const PLAN: WorkPlan = {
  batch: 'P1',
  frCodes: ['FR-A-01', 'FR-A-02'],
  version: 1,
  status: 'draft',
  approach: APPROACH,
  buildOrder: ['backend', 'frontend'],
  milestones: ['M1. Dữ liệu', 'M2. Giao diện'],
  baselineCommit: 'abc1234',
};
const step = (order: number) => ({
  order,
  action: 'Viết mã nguồn của bước',
  files: ['src/a.ts'],
  verify: 'Test đạt',
});
const task = (over: Partial<Task> & Pick<Task, 'code'>): Task => ({
  batch: 'P1',
  description: 'Việc',
  layer: 'backend',
  milestone: 'M1. Dữ liệu',
  cmp: 'CMP-01',
  frCodes: ['FR-A-01'],
  steps: [step(1)],
  doneCriteria: 'Test đạt',
  needsReview: false,
  status: 'new',
  returnCount: 0,
  ...over,
});
const TASKS: Task[] = [
  task({ code: 'TSK-001', designRefs: ['Item', 'getItem'] }),
  task({
    code: 'TSK-002',
    layer: 'frontend',
    milestone: 'M2. Giao diện',
    frCodes: ['FR-A-02'],
    designRefs: ['SCR-01'],
    dependsOn: ['TSK-001'],
  }),
];

const code = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? 'ok' : r.error?.code);
const params = (r: { ok: boolean; error?: { params: Record<string, unknown> } }) =>
  r.ok ? {} : r.error?.params;

describe('kế hoạch triển khai: hàm thuần (TSK-121)', () => {
  it('thứ tự tô-pô Kahn ổn định; vòng trả các TSK còn lại', () => {
    const order = topoOrder([...TASKS].reverse());
    expect(order.order.map((t) => t.code)).toEqual(['TSK-001', 'TSK-002']);
    const cyc = topoOrder([
      task({ code: 'TSK-001', dependsOn: ['TSK-002'] }),
      task({ code: 'TSK-002', dependsOn: ['TSK-001'] }),
      task({ code: 'TSK-003' }),
    ]);
    expect([cyc.order.map((t) => t.code), cyc.cycle]).toEqual([
      ['TSK-003'],
      ['TSK-001', 'TSK-002'],
    ]);
  });

  it('duyệt: nhóm 1 (ERR-S5-07) trước nhóm 2 (ERR-S5-08); đạt thì trả bảng phủ', () => {
    expect(code(approvalProblem(PLAN, TASKS, MODEL, CMPS))).toBe('ok');
    // Ví dụ của SRS-05: FR chưa có TSK.
    const noFr = approvalProblem(PLAN, [TASKS[0] as Task], MODEL, CMPS);
    expect([code(noFr), params(noFr)]).toEqual(['ERR-S5-07', { frs: 'FR-A-02' }]);
    const badCmp = approvalProblem(
      PLAN,
      [TASKS[0] as Task, { ...(TASKS[1] as Task), cmp: 'CMP-99' }],
      MODEL,
      CMPS,
    );
    expect(params(badCmp)).toEqual({ tasks: 'TSK-002' });
    // Ví dụ của SRS-05: phụ thuộc vòng.
    const cycle = [{ ...(TASKS[0] as Task), dependsOn: ['TSK-002'] }, TASKS[1] as Task];
    expect(params(approvalProblem(PLAN, cycle, MODEL, CMPS))).toEqual({
      cycle: 'TSK-001, TSK-002',
    });
    // Ví dụ của SRS-05: mục thiết kế chưa phủ.
    const uncovered = [TASKS[0] as Task, { ...(TASKS[1] as Task), designRefs: [] }];
    const u = approvalProblem(PLAN, uncovered, MODEL, CMPS);
    expect([code(u), params(u)]).toEqual(['ERR-S5-08', { items: 'SCR-01', coveragePercent: 66.7 }]);
    // Để lại kèm lý do thì phủ.
    const deferred = {
      ...PLAN,
      deferred: [{ ref: 'SCR-01', reason: 'Làm ở đợt sau cùng màn hình khác' }],
    };
    expect(code(approvalProblem(deferred, uncovered, MODEL, CMPS))).toBe('ok');
    const noSteps = [TASKS[0] as Task, { ...(TASKS[1] as Task), steps: [] }];
    expect(params(approvalProblem(PLAN, noSteps, MODEL, CMPS))).toEqual({ tasks: 'TSK-002' });
    const layer = { ...PLAN, buildOrder: ['backend' as const] };
    expect(params(approvalProblem(layer, TASKS, MODEL, CMPS))).toEqual({
      fields: 'buildOrder: frontend',
    });
    const short = { ...PLAN, approach: 'Ngắn' };
    expect(params(approvalProblem(short, TASKS, MODEL, CMPS))).toEqual({ fields: 'approach' });
    // TSK không áp dụng không tính.
    const merged = [
      ...TASKS,
      task({ code: 'TSK-003', frCodes: [], defCodes: [], status: 'not_applicable', cmp: 'CMP-99' }),
    ];
    expect(code(approvalProblem(PLAN, merged, MODEL, CMPS))).toBe('ok');
  });

  it('sửa phần tổng quan: độ dài, mục để lại phải là mục thiết kế', () => {
    const edit = { approach: APPROACH, buildOrder: ['frontend', 'backend'], risks: 'Không rõ' };
    const r = applyPlanEdit(PLAN, edit, MODEL);
    expect(r.ok && [r.value.buildOrder, r.value.risks, r.value.milestones]).toEqual([
      ['frontend', 'backend'],
      'Không rõ',
      undefined,
    ]);
    expect(params(applyPlanEdit(PLAN, { ...edit, approach: 'x' }, MODEL))).toMatchObject({
      fields: 'approach',
    });
    expect(
      params(
        applyPlanEdit(
          PLAN,
          { ...edit, deferred: [{ ref: 'KhongCo', reason: 'Lý do đủ dài' }] },
          MODEL,
        ),
      ),
    ).toEqual({ items: 'KhongCo' });
  });

  it('gộp, tách, bỏ TSK: cấp mã mới không tái sử dụng, TSK vắng mặt không áp dụng', () => {
    const others = [
      task({ code: 'TSK-007', batch: 'P0', status: 'accepted', mergeCommit: 'abc1234' }),
    ];
    const all = [...others, ...TASKS];
    const one = Object.fromEntries(
      Object.entries(TASKS[0] as Task).filter(([k]) => k !== 'code' && k !== 'status'),
    ) as Omit<Task, 'code' | 'status'>;
    // Gộp TSK-002 vào TSK-001 (hợp FR, nối bước), tách thêm một TSK mới.
    const input = [
      {
        ...one,
        code: 'TSK-001',
        frCodes: ['FR-A-01', 'FR-A-02'],
        designRefs: ['Item', 'getItem', 'SCR-01'],
        steps: [step(1), step(2)],
      },
      { ...one, description: 'Phần tách ra', frCodes: ['FR-A-02'], dependsOn: ['TSK-001'] },
    ];
    const r = applyTaskEdits(PLAN, all, input, 5);
    expect(r.ok && r.value.created).toEqual(['TSK-008']);
    expect(r.ok && r.value.lastNumber).toBe(8);
    expect(r.ok && r.value.tasks.map((t) => [t.code, t.status, t.batch])).toEqual([
      ['TSK-001', 'new', 'P1'],
      ['TSK-002', 'not_applicable', 'P1'],
      ['TSK-008', 'new', 'P1'],
    ]);
    // Bộ đếm lớn hơn mọi mã: dùng bộ đếm.
    const r2 = applyTaskEdits(PLAN, all, [...input.slice(0, 1), input[1]], 20);
    expect(r2.ok && r2.value.created).toEqual(['TSK-021']);
    // Thuộc tính hệ thống không lấy từ đầu vào.
    const r3 = applyTaskEdits(PLAN, all, [
      { ...one, code: 'TSK-001', status: 'accepted', needsReview: true },
      { ...(TASKS[1] as Task) },
    ]);
    expect(r3.ok && r3.value.tasks[0]).toMatchObject({ status: 'new', needsReview: false });
  });

  it('saveTasks từ chối: dạng sai, mã của đợt khác, phụ thuộc không có, vòng, TSK không áp dụng trở lại', () => {
    const all = [...TASKS, task({ code: 'TSK-009', batch: 'P0' })];
    const t1 = TASKS[0] as Task;
    const t2 = TASKS[1] as Task;
    expect(params(applyTaskEdits(PLAN, all, 'x'))).toEqual({ field: 'tasks' });
    expect(params(applyTaskEdits(PLAN, all, [{ ...t1, layer: 'khac' }, t2]))).toMatchObject({
      field: 'tasks/0/layer',
    });
    expect(params(applyTaskEdits(PLAN, all, [{ ...t1, steps: [step(2)] }, t2]))).toMatchObject({
      field: 'tasks/0/steps/0/order',
    });
    expect(params(applyTaskEdits(PLAN, all, [t1, t2, { ...t1, code: 'TSK-009' }]))).toMatchObject({
      field: 'tasks/2/code',
    });
    expect(
      params(applyTaskEdits(PLAN, all, [t1, { ...t2, dependsOn: ['TSK-404'] }])),
    ).toMatchObject({
      field: 'tasks/1/dependsOn',
    });
    const cycle = applyTaskEdits(PLAN, all, [{ ...t1, dependsOn: ['TSK-002'] }, t2]);
    expect([code(cycle), params(cycle)]).toEqual(['ERR-S5-07', { cycle: 'TSK-001, TSK-002' }]);
    const na = [t1, { ...t2, status: 'not_applicable' as const }];
    expect(code(applyTaskEdits(PLAN, na, [t1, t2]))).toBe('ERR-DOC-01');
  });

  it('tiến độ theo lớp và mốc: Sẵn sàng chờ phụ thuộc, cần rà lại', () => {
    const tasks: Task[] = [
      task({ code: 'TSK-001', status: 'accepted', mergeCommit: 'abc1234' }),
      task({ code: 'TSK-002', status: 'ready', dependsOn: ['TSK-001'] }),
      task({
        code: 'TSK-003',
        status: 'ready',
        dependsOn: ['TSK-002'],
        needsReview: true,
        reviewCauses: ['CR-01: FR-A-01'],
      }),
      task({
        code: 'TSK-004',
        layer: 'frontend',
        milestone: 'M2. Giao diện',
        status: 'in_progress',
      }),
      task({ code: 'TSK-005', layer: 'frontend', milestone: 'M2. Giao diện', status: 'new' }),
      task({
        code: 'TSK-006',
        layer: 'frontend',
        milestone: 'M2. Giao diện',
        status: 'not_applicable',
      }),
      task({ code: 'TSK-099', batch: 'P0', status: 'accepted', mergeCommit: 'abc1234' }),
    ];
    const rows = planProgress(PLAN, tasks);
    expect(
      rows.map((r) => [
        r.group,
        r.key,
        r.total,
        r.byStatus.accepted,
        r.byStatus.ready,
        r.waiting,
        r.needsReview,
      ]),
    ).toEqual([
      ['layer', 'backend', 3, 1, 2, 1, 1],
      ['layer', 'frontend', 3, 0, 0, 0, 0],
      ['milestone', 'M1. Dữ liệu', 3, 1, 2, 1, 1],
      ['milestone', 'M2. Giao diện', 3, 0, 0, 0, 0],
    ]);
    expect(rows[1]?.byStatus).toMatchObject({ in_progress: 1, new: 1, not_applicable: 1 });
  });

  it('bản đọc có đủ chín mục, TSK theo thứ tự tô-pô', () => {
    const md = renderPlan(PLAN, [...TASKS].reverse(), MODEL);
    for (const h of [
      '## 1. Phạm vi của đợt',
      '## 2. Cách tiếp cận',
      '## 3. Thứ tự xây và các mốc',
      '## 4. Bảng TSK',
      '## 5. Bước thực hiện',
      '## 6. Bảng phủ thiết kế',
      '## 7. Mục thiết kế để lại',
      '## 8. Rủi ro và giả định',
      '## 9. Lịch sử bản sửa đổi',
    ])
      expect(md).toContain(h);
    expect(md.indexOf('| TSK-001 |')).toBeLessThan(md.indexOf('| TSK-002 |'));
    expect(md).toContain('tỷ lệ phủ 100,0 %');
    expect(renderPlan(PLAN, TASKS, MODEL)).toBe(md);
  });

  it('vai trò duyệt: Trưởng nhóm kỹ thuật của cổng 5, không có thì mọi vai trò ký của cổng 5', () => {
    const gates = (roles: string[]) => ({ gates: [{ gate: 5, required: true, signRoles: roles }] });
    expect(techLeadSignRoles(gates(['Trưởng nhóm kỹ thuật', 'Lập trình viên']))).toEqual([
      'Trưởng nhóm kỹ thuật',
    ]);
    expect(techLeadSignRoles(gates(['Lập trình viên']))).toEqual(['Lập trình viên']);
  });
});

// ---------------------------------------------------------------- đọc và ghi trên repo tạm

const head = (id: string, type: string, stage: number) => `---
sdlc: 1
id: ${id}
type: ${type}
stage: ${stage}
title: ${id}
language: vi
version: "0.1"
---
# ${id}

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 01/12/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |
`;
const SRS = `${head('SRS-MAU', 'SRS', 2)}
## 1. Chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | Ưu tiên | Pha |
|---|---|---|---|
| FR-A-01 | Hệ thống lưu mục | Bắt buộc | 1 |
| FR-A-02 | Hệ thống hiện danh sách mục | Bắt buộc | 1 |

## 2. Màn hình

<!-- sdlc:table declares=SCR -->
| Mã | Tên | FR | Pha |
|---|---|---|---|
| SCR-01 | Danh sách mục | FR-A-02 | 1 |
`;
const TSD = `${head('TSD-MAU', 'TSD', 3)}
## 1. Thành phần

<!-- sdlc:table declares=CMP -->
| Mã | Tên | FR |
|---|---|---|
| CMP-01 | Lõi | FR-A-01, FR-A-02 |
`;

const dirs: string[] = [];
const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const actor = (roles: Actor['roles'], signRoles: string[] = []): Actor => ({
  userId: 'u',
  displayName: 'Huy',
  email: 'huy@example.invalid',
  roles,
  signRoles,
});

async function setup(tasks: Task[] = TASKS) {
  const t = await createTempRepo();
  repos.push(t);
  await t.write({
    'docs/SRS/srs-mau.vi.md': SRS,
    'docs/TSD/tsd-mau.vi.md': TSD,
    'docs/DDD/_data/entities.yaml': stringifyYaml({ entities: [{ name: 'Item', fields: [] }] }),
    'docs/DDD/_data/endpoints.yaml': stringifyYaml({
      endpoints: [{ operation: 'getItem', fr: 'FR-A-01', output: 'Item' }],
    }),
    [planPath('P1')]: formatPlan(PLAN),
    ...Object.fromEntries(tasks.map((x) => [taskPath(x.code), formatTask(x)])),
  });
  const cacheDir = mkdtempSync(join(tmpdir(), 'sdlc-s5-'));
  dirs.push(cacheDir);
  const ctx = { paths: { cacheDir }, commitOptions: {} } as never;
  const opened = {
    ref: { code: 'MAU' },
    repo: t.repo,
    project: {
      value: { gates: [{ gate: 5, required: true, signRoles: ['Trưởng nhóm kỹ thuật'] }] },
    },
  } as unknown as OpenedProject;
  return { t, ctx, opened };
}

const read = (t: TempRepo, p: string) => readFileSync(join(t.repo.root, p), 'utf8');
const clock = new FakeClock(new Date('2026-12-02T03:04:05Z'));

describe('kế hoạch triển khai: ghi trên repo (TSK-121)', () => {
  it('xem kế hoạch; tách TSK cấp mã và bộ đếm trong một commit; duyệt; sửa sau khi duyệt bị từ chối', async () => {
    const { t, ctx, opened } = await setup([TASKS[0] as Task]);
    const author = actor(['author']);
    const view = await getWorkPlan(ctx, opened, author, 'P1');
    expect(view.ok && [view.value.coveragePercent, view.value.coverage.map((r) => r.ref)]).toEqual([
      66.7,
      ['Item', 'getItem', 'SCR-01'],
    ]);
    expect(view.ok && view.value.progress.map((r) => r.key)).toEqual([
      'backend',
      'frontend',
      'M1. Dữ liệu',
      'M2. Giao diện',
    ]);
    // Duyệt khi FR-A-02 chưa có TSK: ERR-S5-07; người soạn không duyệt được.
    const lead = actor(['signer'], ['Trưởng nhóm kỹ thuật']);
    expect(code(await approveWorkPlan(ctx, opened, author, 'P1', clock))).toBe('ERR-PRJ-05');
    expect(code(await approveWorkPlan(ctx, opened, lead, 'P1', clock))).toBe('ERR-S5-07');
    // Tách: thêm TSK cho FR-A-02 và SCR-01.
    const one = Object.fromEntries(
      Object.entries(TASKS[1] as Task).filter(([k]) => k !== 'code' && k !== 'status'),
    ) as Omit<Task, 'code' | 'status'>;
    const before = await gitText(t.repo.root, ['rev-list', '--count', 'HEAD']);
    const saved = await saveTasks(ctx, opened, author, 'P1', [TASKS[0], one]);
    expect(saved.ok && saved.value.created).toEqual(['TSK-002']);
    const after = await gitText(t.repo.root, ['rev-list', '--count', 'HEAD']);
    expect(Number(after.ok && after.value) - Number(before.ok && before.value)).toBe(1);
    expect(read(t, '.sdlc/counters.yaml')).toContain('TSK: 2');
    expect(read(t, taskPath('TSK-002'))).toContain('code: TSK-002');
    // Sửa phần tổng quan khi còn Chưa duyệt.
    const plan = await saveWorkPlan(ctx, opened, author, 'P1', {
      approach: APPROACH,
      buildOrder: ['backend', 'frontend'],
      milestones: PLAN.milestones,
      risks: 'Thiếu dữ liệu mẫu',
    });
    expect(plan.ok && plan.value.risks).toBe('Thiếu dữ liệu mẫu');
    // Duyệt: một commit, TSK new sang ready, bản đọc.
    const approved = await approveWorkPlan(ctx, opened, lead, 'P1', clock);
    expect(
      approved.ok && [approved.value.status, approved.value.approvedBy, approved.value.approvedAt],
    ).toEqual(['approved', 'Huy', '2026-12-02T03:04:05Z']);
    expect(read(t, taskPath('TSK-001'))).toContain('status: ready');
    expect(read(t, taskPath('TSK-002'))).toContain('status: ready');
    const md = read(t, '.sdlc/stages/S5/plans/P1.md');
    expect(md).toContain('tỷ lệ phủ 100,0 %');
    const msg = await gitText(t.repo.root, ['log', '-1', '--format=%B']);
    expect(msg.ok && msg.value).toContain('Sdlc-Action: s5.plan.approve');
    // Đã duyệt: sửa, duyệt lại bị từ chối.
    expect(code(await saveTasks(ctx, opened, author, 'P1', [TASKS[0]]))).toBe('ERR-S5-10');
    expect(
      code(
        await saveWorkPlan(ctx, opened, author, 'P1', {
          approach: APPROACH,
          buildOrder: ['backend'],
        }),
      ),
    ).toBe('ERR-S5-10');
    expect(code(await approveWorkPlan(ctx, opened, lead, 'P1', clock))).toBe('ERR-S5-10');
    expect(code(await getWorkPlan(ctx, opened, author, 'P9'))).toBe('SYS-03');
  }, 60_000);
});
