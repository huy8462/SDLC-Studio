import { afterEach, describe, expect, it } from 'vitest';

import { createTempRepo, type TempRepo } from '../git/temp-repo.js';
import { C1, inputs, ROLES, signoff, submission } from '../gate/sample-records.js';
import { gatePaths, writeGateRecords } from '../gate/index.js';
import { sampleProject } from '../project/__fixtures__/samples.js';
import { activeStageOf } from '../project/update.js';
import { firstPassRate, gateReport } from './gates.js';
import { getProjectOverview } from './overview.js';

const RETURN = {
  gate: 2,
  submissionSeq: 2,
  by: 'huy',
  signRole: 'Chủ sản phẩm',
  at: '2026-11-30T03:00:00Z',
  reason: 'Thiếu ví dụ số',
};
const doc = (docId: string) => ({ docId, version: '0.1' });

let t: TempRepo | undefined;
afterEach(() => t?.dispose());

describe('báo cáo cổng (TSK-047; BR-COR-23)', () => {
  it('8 tài liệu đã nộp, 6 qua ngay lần đầu: 75.0; lần nộp sau của cùng tài liệu không tính', () => {
    const subs = [
      submission(1, C1, { documents: ['A', 'B', 'C'].map(doc) }),
      submission(2, C1, { documents: ['D', 'E'].map(doc) }),
      submission(3, C1, { documents: ['F', 'G'].map(doc), result: 'fail' }),
      submission(4, C1, { documents: ['F', 'G', 'H'].map(doc) }),
    ];
    // D, E bị trả lại và F, G không đạt ở lần nộp đầu; A, B, C, H, X, Y qua ngay: 6 trên 10.
    const other = [submission(1, C1, { gate: 3, documents: ['X', 'Y'].map(doc) })];
    const r = firstPassRate([
      { submissions: subs, returns: new Map([[2, RETURN]]) },
      { submissions: other, returns: new Map() },
    ]);
    expect(r).toEqual({ documents: 10, firstPass: 6, rate: '60.0' });
    const eight = firstPassRate([
      { submissions: subs.slice(0, 2).concat(subs.slice(3)), returns: new Map() },
    ]);
    // Bỏ lần nộp không đạt và bản ghi trả lại: cả 8 tài liệu qua ngay lần đầu.
    expect(eight).toEqual({ documents: 8, firstPass: 8, rate: '100.0' });
    const six = firstPassRate([
      {
        submissions: [
          submission(1, C1, { documents: ['A', 'B', 'C', 'D', 'E', 'F'].map(doc) }),
          submission(2, C1, { documents: ['G', 'H'].map(doc), result: 'fail' }),
        ],
        returns: new Map(),
      },
    ]);
    expect(six).toEqual({ documents: 8, firstPass: 6, rate: '75.0' });
    expect(firstPassRate([])).toEqual({ documents: 0, firstPass: 0, rate: null });
  });

  it('dự án mới có cổng 1 Đang soạn, cổng 2 đến 8 Chưa mở; báo cáo đếm lần nộp, trả lại, chờ ký', async () => {
    t = await createTempRepo();
    await t.write({ 'README.md': 'x\n' });
    const project = sampleProject({ currentPhase: 1 });
    const overview = await getProjectOverview(t.repo, project);
    expect(overview.ok && overview.value.gates.map((g) => g.status)).toEqual([
      'drafting',
      ...Array<string>(7).fill('not_open'),
    ]);
    expect(overview.ok && activeStageOf(overview.value.gates)).toEqual({
      activeStage: 1,
      gateStatus: 'drafting',
    });
    await writeGateRecords(t.repo, {
      records: [
        { path: gatePaths.submission(1, 1), value: { ...submission(1, C1), gate: 1 } },
        { path: gatePaths.submission(1, 2), value: { ...submission(2, C1), gate: 1 } },
        { path: gatePaths.return(1, 1), value: { ...RETURN, gate: 1, submissionSeq: 1 } },
        {
          path: gatePaths.signoff(1, 2, 'Chủ sản phẩm'),
          value: { ...signoff(2, C1, 'Chủ sản phẩm'), gate: 1 },
        },
      ],
      message: 'Hồ sơ mẫu',
      action: 'gate.submit',
      author: { name: 'Huy', email: 'huy@example.invalid' },
    });
    const report = await gateReport(t.repo, project);
    if (!report.ok) throw new Error(report.error.code);
    expect(report.value.rows).toHaveLength(9);
    expect(report.value.rows[0]).toEqual({
      gate: 1,
      submissions: 2,
      failed: 0,
      returned: 1,
      signed: 1,
      documents: 1,
      firstPass: 0,
      rate: '0.0',
      avgWaitMinutes: 30,
    });
    expect(report.value.rows[8]).toMatchObject({ submissions: 2, signed: 1 });
    expect(report.value.rows[8]?.gate).toBeUndefined();
  });

  it('chọn giai đoạn đang làm', () => {
    const st = (status: string, gate: number) => ({ gate, status, part: 'whole' }) as const;
    expect(
      activeStageOf([st('signed', 1), st('awaiting_sign', 2), st('not_open', 3)] as never),
    ).toEqual({
      activeStage: 2,
      gateStatus: 'awaiting_sign',
    });
    expect(activeStageOf([st('signed', 1), st('signed', 2)] as never)).toEqual({
      activeStage: 2,
      gateStatus: 'signed',
    });
    expect(inputs({}, C1).config?.signRoles).toEqual(ROLES);
  });
});
