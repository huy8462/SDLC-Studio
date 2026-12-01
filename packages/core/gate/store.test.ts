import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { gitText, readFileAt } from '../git/index.js';
import { createTempRepo, type TempRepo } from '../git/temp-repo.js';
import { stringifyYaml } from '../kernel/index.js';
import { gatePaths, type Review, type Signoff, type Submission } from './model.js';
import { flagsOf, lastSubmission, readGateRecords, writeGateRecords } from './store.js';

const AUTHOR = { name: 'Huy', email: 'huy@example.invalid' };

function sampleSubmission(seq: number, commit: string, gate = 2): Submission {
  return {
    gate,
    seq,
    commit,
    submittedBy: 'huy',
    submittedAt: '2026-11-30T05:00:00Z',
    documents: [{ docId: 'SRS-01', version: '0.2' }],
    result: 'pass',
    checks: [{ check: 'CHK-COR-01', kind: 'block', outcome: 'pass', violations: [] }],
  };
}

describe('đọc ghi hồ sơ cổng (TSK-041)', () => {
  let t: TempRepo;
  let head: string;
  beforeEach(async () => {
    t = await createTempRepo();
    head = await t.write({ 'docs/SRS/a.vi.md': 'x\n' });
  });
  afterEach(() => t.dispose());

  it('ghi rồi đọc lại đúng từng byte; ghi đè hồ sơ đã có là lỗi lập trình', async () => {
    const sub = sampleSubmission(1, head);
    const review: Review = {
      runId: 'run-1',
      flags: [{ id: 1, check: 'CHK-COR-10', docId: 'SRS-01', content: 'Từ không dùng' }],
    };
    const w = await writeGateRecords(t.repo, {
      records: [
        { path: gatePaths.submission(2, 1), value: sub },
        { path: gatePaths.review(2, 1), value: review },
      ],
      message: 'Nộp',
      action: 'gate.submit',
      author: AUTHOR,
    });
    expect(w.ok).toBe(true);
    const file = await readFileAt(t.repo, 'HEAD', gatePaths.submission(2, 1));
    expect(file.ok && file.value.content).toBe(stringifyYaml(sub));
    const msg = await gitText(t.repo.root, ['log', '-1', '--format=%B']);
    expect(msg.ok && msg.value).toContain('Sdlc-Action: gate.submit');
    await expect(
      writeGateRecords(t.repo, {
        records: [{ path: gatePaths.submission(2, 1), value: sub }],
        message: 'Ghi đè',
        action: 'gate.submit',
        author: AUTHOR,
      }),
    ).rejects.toThrow(TypeError);

    // Cách xử lý ghi lại được; dòng sau cùng của một điểm là cách xử lý hiện tại.
    for (const resolution of ['accepted', 'fixed'] as const) {
      const prev = await readGateRecords(t.repo, 'HEAD', 2);
      if (!prev.ok) throw new Error('đọc');
      await writeGateRecords(t.repo, {
        records: [
          {
            path: gatePaths.resolutions(2, 1),
            replace: true,
            value: {
              resolutions: [
                ...(prev.value.resolutions.get(1) ?? []),
                { flagId: 1, resolution, resolvedBy: 'huy', at: '2026-11-30T06:00:00Z' },
              ],
            },
          },
        ],
        message: 'Xử lý',
        action: 'gate.resolve',
        author: AUTHOR,
      });
    }
    const signoff: Signoff = {
      gate: 2,
      submissionSeq: 1,
      signer: 'huy',
      signRole: 'Chủ sản phẩm',
      signedAt: '2026-11-30T07:00:00Z',
      commit: head,
      documents: sub.documents,
      checks: sub.checks,
      flags: [],
      authorIsSigner: true,
    };
    await writeGateRecords(t.repo, {
      records: [{ path: gatePaths.signoff(2, 1, 'Chủ sản phẩm'), value: signoff }],
      message: 'Ký',
      action: 'gate.sign',
      author: AUTHOR,
    });
    const r = await readGateRecords(t.repo, 'HEAD', 2);
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    expect(lastSubmission(r.value)).toEqual(sub);
    expect(flagsOf(r.value, 1)).toEqual([
      { ...review.flags[0], resolution: 'fixed', resolvedBy: 'huy' },
    ]);
    expect(r.value.signoffs).toEqual([signoff]);
    expect(gatePaths.signoff(2, 1, 'Chủ sản phẩm')).toBe('.sdlc/signoffs/G2/1-chu-san-pham.yaml');
  });

  it('cổng chưa có hồ sơ: danh sách rỗng; tệp sai lược đồ là ERR-TRC-01', async () => {
    const empty = await readGateRecords(t.repo, 'HEAD', 3);
    expect(empty.ok && empty.value.submissions).toEqual([]);
    await t.write({ [gatePaths.submission(3, 1)]: 'gate: 3\n' });
    const bad = await readGateRecords(t.repo, 'HEAD', 3);
    expect(bad.ok ? 'ok' : bad.error.code).toBe('ERR-TRC-01');
  });
});
