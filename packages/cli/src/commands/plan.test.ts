import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { formatPlan, formatTask, planPath, taskPath, type Task } from '@sdlc-studio/stage-s5';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createProgram } from '../program.js';
import { parseAccept, renderImport } from './plan.js';

async function sdlc(...args: string[]) {
  let out = '';
  let err = '';
  let code: number | undefined;
  const program = createProgram({
    version: '0.0.0',
    io: { out: (s) => (out += s), err: (s) => (err += s) },
    exit: (c) => (code = c),
  });
  await program.parseAsync(['node', 'sdlc', ...args]);
  return { code, out, err };
}

const TASK: Task = {
  code: 'TSK-001',
  batch: 'P0',
  description: 'Khung repo',
  layer: 'other',
  cmp: 'CMP-01',
  frCodes: ['FR-A-01'],
  doneCriteria: 'Xong',
  needsReview: false,
  status: 'ready',
  returnCount: 0,
};

describe('sdlc plan import (TSK-123)', () => {
  let t: TempRepo;
  let merge: string;
  beforeAll(async () => {
    t = await createTempRepo();
    await t.write({
      [planPath('P0')]: formatPlan({
        batch: 'P0',
        frCodes: ['FR-A-01'],
        version: 1,
        status: 'approved',
        approach: 'Làm khung repo trước, rồi các thành phần lõi, mỗi bước có test và CI.',
        buildOrder: ['other'],
        baselineCommit: 'abc1234',
        approvedBy: 'Huy',
        approvedAt: '2026-11-29T00:00:00Z',
      }),
      [taskPath('TSK-001')]: formatTask(TASK),
    });
    merge = await t.write({ 'src/a.ts': 'export {};\n' }, 'Pha 0: khung repo (#4)');
  });
  afterAll(() => t.dispose());

  it('--accept sai dạng: mã thoát 2', async () => {
    expect(parseAccept('P0=#4')).toEqual(['P0', '#4']);
    expect(parseAccept('P0')).toBeUndefined();
    const r = await sdlc('plan', 'import', t.repo.root, '--accept', 'P0');
    expect([r.code, r.err]).toEqual([
      2,
      'SYS-02: --accept có dạng <đợt>=<commit hoặc #số PR> (nhận được "P0")\n',
    ]);
  });

  it('chạy thử rồi nạp: bảng kết quả, commit', async () => {
    const dry = await sdlc('plan', 'import', t.repo.root, '--accept', 'P0=#4', '--dry-run');
    expect(dry.code).toBe(0);
    expect(dry.out).toContain('Chế độ --dry-run');
    expect(dry.out).toMatch(/P0\s+Đã duyệt\s+1\s+1\s+/);
    const r = await sdlc('plan', 'import', t.repo.root, '--accept', 'P0=#4');
    expect(r.code).toBe(0);
    expect(r.out).toContain(merge.slice(0, 7));
    expect(r.out).toContain('Đã ghi trong commit');
    const again = await sdlc('plan', 'import', t.repo.root, '--accept', `P0=${merge}`);
    expect(again.out).toContain('Không có gì thay đổi.');
    expect(renderImport([])).toContain('TỶ LỆ PHỦ');
  });
});
