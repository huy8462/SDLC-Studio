import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { parseYamlValue } from '@sdlc-studio/core/kernel';
import { describe, expect, it } from 'vitest';

import { stepFileProblem, validateTask, validateWorkPlan, type Task } from './model.js';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const yamlOf = (p: string) => {
  const v = parseYamlValue(readFileSync(`${root}${p}`, 'utf8'), p);
  if (!v.ok) throw new Error(p);
  return v.value as Record<string, unknown>;
};
const TASKS = readdirSync(`${root}.sdlc/stages/S5/tasks`).map((f) => `.sdlc/stages/S5/tasks/${f}`);
const PLANS = readdirSync(`${root}.sdlc/stages/S5/plans`)
  .filter((f) => f.endsWith('.yaml') && !f.endsWith('.revision.yaml'))
  .map((f) => `.sdlc/stages/S5/plans/${f}`);

const reason = (r: { ok: boolean; error?: { params: Record<string, unknown> } }) =>
  r.ok ? 'đạt' : `${String(r.error?.params['path'])} ${String(r.error?.params['reason'])}`;

describe('mô hình giai đoạn 5 (TSK-119; mục 3.2 của DDD-05)', () => {
  it('lược đồ nhận mọi tệp TSK và kế hoạch đang có trong repo', () => {
    expect(TASKS.length).toBeGreaterThanOrEqual(141);
    for (const p of TASKS) expect(reason(validateTask(yamlOf(p), p)), p).toBe('đạt');
    expect(PLANS.length).toBeGreaterThanOrEqual(4);
    for (const p of PLANS) expect(reason(validateWorkPlan(yamlOf(p), p)), p).toBe('đạt');
  });

  it('BR-S5-25: lớp sai bị từ chối; bước thiếu cách kiểm tra, order không liên tục, tệp trong docs/ bị từ chối', () => {
    // TSK-118 ở trạng thái của kế hoạch đã duyệt (Sẵn sàng, chưa có commit gộp): sau `sdlc plan import
    // --accept P3=...` tệp trong repo có mergeCommit (test Windows Pha 3).
    const stored = Object.fromEntries(
      Object.entries(yamlOf('.sdlc/stages/S5/tasks/TSK-118.yaml')).filter(
        ([k]) => k !== 'mergeCommit',
      ),
    );
    const base = { ...stored, status: 'ready' } as unknown as Task;
    const f = 'tasks/TSK-118.yaml';
    expect(reason(validateTask({ ...base, layer: 'ui' }, f))).toMatch(/^\/layer /);
    const steps = base.steps ?? [];
    const noVerify = steps.map((s, i) =>
      i === 0 ? Object.fromEntries(Object.entries(s).filter(([k]) => k !== 'verify')) : s,
    );
    expect(reason(validateTask({ ...base, steps: noVerify }, f))).toMatch(/verify/);
    expect(reason(validateTask({ ...base, steps: steps.slice(1) }, f))).toBe(
      '/steps/0/order order phải liên tục từ 1 (cần 1)',
    );
    const inDocs = steps.map((s, i) => (i === 0 ? { ...s, files: ['docs/SRS/x.md'] } : s));
    expect(reason(validateTask({ ...base, steps: inDocs }, f))).toBe(
      '/steps/0/files/0 tệp dự kiến nằm ngoài docs/ và .sdlc/',
    );
    expect(reason(validateTask({ ...base, frCodes: [], defCodes: [] }, f))).toBe(
      '/frCodes TSK cần ít nhất một FR hoặc một DEF',
    );
    expect(reason(validateTask({ ...base, status: 'accepted' }, f))).toBe(
      '/mergeCommit TSK Đã nhận phải có commit gộp',
    );
    expect(reason(validateTask({ ...base, branch: 'tsk/TSK-001' }, f))).toBe(
      '/branch nhánh phải là tsk/TSK-118',
    );
    expect(stepFileProblem('../ngoai.ts')).toBe('đường dẫn phải tương đối và nằm trong repo');
    expect(stepFileProblem('packages/core/a.ts')).toBeUndefined();
  });

  it('kế hoạch: approach tối thiểu 50 ký tự, tối đa một bản sửa đổi chưa duyệt, Đang sửa đổi cần bản mở', () => {
    const plan = yamlOf('.sdlc/stages/S5/plans/P3.yaml');
    const f = 'plans/P3.yaml';
    expect(reason(validateWorkPlan({ ...plan, approach: 'ngắn' }, f))).toMatch(/^\/approach /);
    const rev = {
      number: 2,
      reason: 'Thêm TSK sửa lỗi phát sinh',
      openedBy: 'huy',
      openedAt: '2026-12-02T01:00:00Z',
      changedTasks: ['TSK-142'],
    };
    expect(reason(validateWorkPlan({ ...plan, revisions: [rev, { ...rev, number: 3 }] }, f))).toBe(
      '/revisions tối đa một bản sửa đổi chưa duyệt',
    );
    expect(reason(validateWorkPlan({ ...plan, status: 'revising' }, f))).toBe(
      '/status kế hoạch Đang sửa đổi phải có một bản sửa đổi chưa duyệt',
    );
    expect(reason(validateWorkPlan({ ...plan, status: 'revising', revisions: [rev] }, f))).toBe(
      'đạt',
    );
    expect(reason(validateWorkPlan({ ...plan, buildOrder: ['backend', 'backend'] }, f))).toMatch(
      /buildOrder/,
    );
  });
});
