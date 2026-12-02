/** Tác tử review của TSK (TSK-129 bước 1; CHK-S5-10, CHK-S5-11). */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { headCommit } from '@sdlc-studio/core/git';
import { afterEach, describe, expect, it } from 'vitest';

import { cleanup, code, setup, step, task } from './__fixtures__/plan.js';
import {
  formatTaskReview,
  readTaskFlags,
  reviewPath,
  storedTaskReview,
  taskBrief,
  TASK_REVIEW_DEFINITION,
  TASK_REVIEW_FILE,
} from './review.js';

const dirs: string[] = [];
afterEach(() => {
  cleanup();
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe('review.json của TSK', () => {
  it('không có, không phải JSON, mã CHK sai là SYS-01; đúng thì đọc được', () => {
    const dir = mkdtempSync(join(tmpdir(), 'sdlc review '));
    dirs.push(dir);
    expect(code(readTaskFlags(dir))).toBe('SYS-01');
    writeFileSync(join(dir, TASK_REVIEW_FILE), '[');
    expect(code(readTaskFlags(dir))).toBe('SYS-01');
    writeFileSync(
      join(dir, TASK_REVIEW_FILE),
      JSON.stringify([{ check: 'CHK-S4-01', content: 'x' }]),
    );
    expect(code(readTaskFlags(dir))).toBe('SYS-01');
    const flags = [{ check: 'CHK-S5-10', file: 'src/a.test.ts', line: 3, content: 'Bỏ qua test' }];
    writeFileSync(join(dir, TASK_REVIEW_FILE), JSON.stringify(flags));
    expect(readTaskFlags(dir)).toEqual({ ok: true, value: flags });
  });

  it('ghi rồi đọc lại TaskReview ở commit', async () => {
    const s = await setup();
    const review = {
      task: 'TSK-001',
      commit: 'a'.repeat(40),
      runId: 'r1',
      flags: [{ check: 'CHK-S5-11', content: 'Ngoài phạm vi' }],
    };
    await s.t.write({ [reviewPath('TSK-001')]: formatTaskReview(review) });
    const head = await headCommit(s.t.repo);
    expect(await storedTaskReview(s.t.repo, head.ok ? head.value : '', 'TSK-001')).toEqual({
      ok: true,
      value: review,
    });
    expect(await storedTaskReview(s.t.repo, head.ok ? head.value : '', 'TSK-002')).toEqual({
      ok: true,
      value: undefined,
    });
  });

  it('mô tả TSK cho review có bước theo thứ tự; định nghĩa chỉ ghi review.json', () => {
    const brief = taskBrief(task({ code: 'TSK-001', steps: [step(2), step(1)] }));
    expect(brief.indexOf('1. ')).toBeLessThan(brief.indexOf('2. '));
    expect(TASK_REVIEW_DEFINITION).toMatchObject({
      agentType: 'task-review',
      compose: false,
      writeDirs: [],
      writeFiles: ['review.json'],
      keepOut: ['review.json'],
    });
  });
});
