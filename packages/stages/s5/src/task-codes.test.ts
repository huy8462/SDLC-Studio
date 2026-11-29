import { createTempRepo, fixtureFiles } from '@sdlc-studio/core/testing';
import { checkTrace } from '@sdlc-studio/core/trace';
import { describe, expect, it } from 'vitest';

import { loadTaskCodes, taskCodes } from './task-codes.js';

const TASK = `# Task mẫu
code: TSK-001
batch: P0
cmp: CMP-01
frCodes:
- FR-PRJ-01
- FR-PRJ-03
status: ready
`;

describe('bộ chuyển nạp mã TSK (CR-007, mục 5.3 của DDD-00)', () => {
  it('đọc mã, tham chiếu tới CMP và FR kèm dòng trong tệp YAML', () => {
    const path = '.sdlc/stages/S5/tasks/TSK-001.yaml';
    const loaded = taskCodes(path, TASK);
    expect(loaded).toEqual({
      ok: true,
      value: {
        codes: [
          { code: 'TSK-001', type: 'TSK', docId: path, sectionId: '', line: 2, status: 'active' },
        ],
        refs: [
          { from: 'TSK-001', to: 'CMP-01', docId: path, sectionId: '', line: 4 },
          { from: 'TSK-001', to: 'FR-PRJ-01', docId: path, sectionId: '', line: 6 },
          { from: 'TSK-001', to: 'FR-PRJ-03', docId: path, sectionId: '', line: 7 },
        ],
      },
    });
  });

  it('tệp thiếu `code` hoặc `frCodes` sai kiểu trả ERR-TRC-01 kèm tên tệp', () => {
    for (const text of ['batch: P0\n', 'code: TSK-001\nfrCodes: FR-PRJ-01\n']) {
      const loaded = taskCodes('.sdlc/stages/S5/tasks/x.yaml', text);
      expect(loaded.ok).toBe(false);
      if (!loaded.ok) {
        expect(loaded.error.code).toBe('ERR-TRC-01');
        expect(loaded.error.params['file']).toBe('.sdlc/stages/S5/tasks/x.yaml');
      }
    }
  });

  it('kiểm tra truy vết thấy mã TSK: tham chiếu trong tài liệu không còn hỏng, TSK thiếu CMP là mồ côi', async () => {
    const t = await createTempRepo();
    try {
      const files = fixtureFiles('clean');
      const srs = 'docs/SRS/srs-01.vi.md';
      const head = await t.write({
        ...files,
        [srs]: `${files[srs] ?? ''}\nFR-PRJ-01 do TSK-001 thực hiện.\n`,
        '.sdlc/stages/S5/tasks/TSK-001.yaml': TASK,
      });
      const without = await checkTrace({ repo: t.repo, commit: head });
      expect(without.ok && without.value.violations.map((v) => [v.kind, v.code])).toEqual([
        ['dangling', 'TSK-001'],
      ]);
      const report = await checkTrace({ repo: t.repo, commit: head }, { loaders: [loadTaskCodes] });
      // CMP-01 không có khai báo trong dự án mẫu: tham chiếu hỏng từ tệp YAML, và TSK thiếu CMP.
      expect(report.ok && report.value.violations.map((v) => [v.kind, v.code, v.line])).toEqual([
        ['dangling', 'CMP-01', 4],
        ['orphan', 'TSK-001', 2],
      ]);
    } finally {
      t.dispose();
    }
  });

  it('dự án không có thư mục task thì không nạp mã nào', async () => {
    const t = await createTempRepo();
    try {
      const head = await t.write(fixtureFiles('clean'));
      expect(await loadTaskCodes({ repo: t.repo, commit: head })).toEqual({
        ok: true,
        value: { codes: [], refs: [] },
      });
    } finally {
      t.dispose();
    }
  });
});
