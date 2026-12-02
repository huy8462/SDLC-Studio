import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { openRepo } from '@sdlc-studio/core/git';
import { parseYamlValue } from '@sdlc-studio/core/kernel';
import { describe, expect, it } from 'vitest';

import type { RevisionDraft, TaskCheckResult } from './model.js';
import {
  checkPath,
  formatCheckResult,
  formatPlan,
  formatRevision,
  formatTask,
  formatTools,
  readS5Data,
  revisionPath,
  s5DataFrom,
} from './store.js';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const dirFiles = (d: string) => readdirSync(`${root}${d}`).map((f) => `${d}/${f}`);
const texts = new Map(
  [...dirFiles('.sdlc/stages/S5/tasks'), ...dirFiles('.sdlc/stages/S5/plans')].map(
    (p) => [p, readFileSync(`${root}${p}`, 'utf8')] as const,
  ),
);
const value = (t: string) => {
  const v = parseYamlValue(t);
  if (!v.ok) throw new Error('yaml');
  return v.value;
};

describe('kho dữ liệu giai đoạn 5 (TSK-119)', () => {
  it('đọc nguyên trạng mọi TSK và kế hoạch trong repo; ghi lại giữ nguyên nội dung', () => {
    const data = s5DataFrom(texts);
    if (!data.ok) throw new Error(JSON.stringify(data.error));
    expect(data.value.tasks.size).toBe(dirFiles('.sdlc/stages/S5/tasks').length);
    expect([...data.value.plans.keys()]).toEqual(['P0', 'P1', 'P2', 'P3', 'P4']);
    expect([...data.value.tasks.keys()][0]).toBe('TSK-001');
    for (const [code, t] of data.value.tasks) {
      const original = value(texts.get(`.sdlc/stages/S5/tasks/${code}.yaml`) ?? '');
      const written = formatTask(t);
      expect(value(written), code).toEqual(original);
      expect(formatTask(value(written) as typeof t)).toBe(written);
    }
    for (const [batch, p] of data.value.plans) {
      expect(value(formatPlan(p)), batch).toEqual(
        value(texts.get(`.sdlc/stages/S5/plans/${batch}.yaml`) ?? ''),
      );
    }
  });

  it('kết quả kiểm tra, cấu hình công cụ, bản sửa đổi: ghi rồi đọc lại', () => {
    const result: TaskCheckResult = {
      task: 'TSK-118',
      commit: '4ee7488',
      checkType: 'lint',
      tool: 'eslint',
      outcome: 'fail',
      findings: [{ description: 'no-unused-vars: x', level: 'error', location: 'a.ts:3' }],
    };
    const draft: RevisionDraft = {
      batch: 'P3',
      number: 2,
      plan: { risks: 'Thêm rủi ro' },
      tasks: [],
      removed: ['TSK-140'],
    };
    const files = new Map([
      [checkPath('TSK-118', 1), formatCheckResult(result)],
      [checkPath('TSK-118', 10), formatCheckResult({ ...result, outcome: 'pass', findings: [] })],
      [checkPath('TSK-118', 2), formatCheckResult({ ...result, checkType: 'build' })],
      [revisionPath('P3'), formatRevision(draft)],
      [
        '.sdlc/project/tools.yaml',
        formatTools([
          {
            checkType: 'build',
            command: ['npm', 'run', 'build'],
            cwd: '.',
            timeoutSeconds: 900,
            resultMode: 'exit_code',
          },
        ]),
      ],
    ]);
    expect(files.get(checkPath('TSK-118', 1))).toContain(
      'findings:\n- level: error\n  location: a.ts:3\n  description: "no-unused-vars: x"\n',
    );
    const data = s5DataFrom(files);
    if (!data.ok) throw new Error(JSON.stringify(data.error));
    expect(data.value.checks.get('TSK-118')?.map((c) => [c.seq, c.checkType, c.outcome])).toEqual([
      [1, 'lint', 'fail'],
      [2, 'build', 'fail'],
      [10, 'lint', 'pass'],
    ]);
    expect(data.value.revisions.get('P3')).toEqual(draft);
    expect(data.value.tools.map((t) => t.command.join(' '))).toEqual(['npm run build']);
  });

  it('tệp sai lược đồ hoặc tên không khớp nội dung là ERR-TRC-01 kèm tên tệp', () => {
    const bad = s5DataFrom(new Map([['.sdlc/stages/S5/tasks/TSK-999.yaml', 'code: TSK-999\n']]));
    expect(bad.ok || [bad.error.code, bad.error.params['file']]).toEqual([
      'ERR-TRC-01',
      '.sdlc/stages/S5/tasks/TSK-999.yaml',
    ]);
    const t = texts.get('.sdlc/stages/S5/tasks/TSK-001.yaml') ?? '';
    const moved = s5DataFrom(new Map([['.sdlc/stages/S5/tasks/TSK-002.yaml', t]]));
    expect(moved.ok || moved.error.params['reason']).toBe('mã phải là TSK-002');
  });

  it('readS5Data đọc tại một commit của repo', async () => {
    const repo = await openRepo(root);
    if (!repo.ok) throw new Error('repo');
    const data = await readS5Data(repo.value, 'HEAD');
    if (!data.ok) throw new Error(JSON.stringify(data.error));
    expect(data.value.plans.get('P3')?.status).toBe('approved');
    expect(data.value.tasks.get('TSK-119')?.layer).toBe('database');
  });
});
