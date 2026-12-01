import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
  actor,
  agentFixture,
  BRD,
  RESULT,
  say,
  writeIn,
  type AgentFixture,
} from '../agent/__fixtures__/run-sample.js';
import { gitText } from '../git/index.js';
import { gatePaths, type CheckResult } from './model.js';
import {
  parseReviewTarget,
  readAgentFlags,
  REVIEW_DEFINITION,
  reviewTarget,
  runReview,
} from './review.js';
import { submission } from './sample-records.js';
import { readGateRecords, writeGateRecords } from './store.js';

const fixtures: AgentFixture[] = [];
afterEach(() => {
  for (const f of fixtures.splice(0)) f.dispose();
});

const FLAG_CHECK: CheckResult = {
  check: 'CHK-COR-07',
  kind: 'flag',
  outcome: 'fail',
  violations: [{ kind: 'rule', message: 'Từ mơ hồ "nhanh"', docId: 'BRD-01', line: 12 }],
};

const AGENT_FLAG = {
  check: 'CHK-COR-07',
  docId: 'BRD-01',
  sectionId: 'muc-tieu',
  content: 'Mục tiêu chưa có số đo.',
};

/** Repo tạm có lần nộp cổng 1 số `seq` tại đầu nhánh, kết quả `result`. */
async function withSubmission(result: 'pass' | 'fail' = 'pass', seq = 1) {
  const f = await agentFixture();
  fixtures.push(f);
  const head = await gitText(f.t.repo.root, ['rev-parse', 'HEAD']);
  if (!head.ok) throw new Error(head.error.code);
  const w = await writeGateRecords(f.t.repo, {
    records: [
      {
        path: gatePaths.submission(1, seq),
        value: {
          ...submission(seq, head.value.trim(), { result, checks: [FLAG_CHECK] }),
          gate: 1,
          documents: [{ docId: 'BRD-01', version: '0.1' }],
        },
      },
    ],
    message: 'Nộp',
    action: 'gate.submit',
    author: { name: 'Huy', email: 'huy@example.invalid' },
  });
  if (!w.ok) throw new Error(w.error.code);
  return { f, commit: head.value.trim() };
}

const input = { gate: 1, seq: 1, flagChecks: ['CHK-COR-07'] };

describe('tác tử review của cổng (TSK-057)', () => {
  it('target và review.json: đọc đúng lược đồ, sai thì SYS-01', () => {
    expect(reviewTarget(2, 13)).toBe('G2#13');
    expect(parseReviewTarget('G2#13')).toEqual({ gate: 2, seq: 13 });
    expect(parseReviewTarget('G9#1')).toBeUndefined();
    expect(REVIEW_DEFINITION).toMatchObject({ stages: 'any', compose: false, writeDirs: [] });
  });

  it('phiên riêng từ commit lần nộp, chỉ đọc docs(g); điểm gắn cờ ghi vào <seq>.review.yaml', async () => {
    const { f, commit } = await withSubmission();
    let prompt = '';
    let startedAt = '';
    const deps = f.deps(
      (cwd, _n, command) => {
        prompt = command.input;
        startedAt = readFileSync(join(cwd, 'docs/BRD/brd-01.vi.md'), 'utf8');
        writeIn(cwd, { 'review.json': JSON.stringify([AGENT_FLAG]) });
        return { lines: [say('Xong review'), RESULT()] };
      },
      { registry: [REVIEW_DEFINITION] },
    );
    const started = await runReview(deps, f.project, actor, input);
    if (!started.ok) throw new Error(started.error.code);
    expect(started.value.run).toMatchObject({ agentType: 'review', stage: 1, target: 'G1#1' });
    const final = await started.value.done;
    expect(final.outcome).toBe('completed');
    expect(final.units).toEqual([]);
    expect(startedAt).toBe(BRD);
    expect(prompt).toContain('- docs/BRD/brd-01.vi.md');
    expect(prompt).toContain('CHK loại Gắn cờ: CHK-COR-07.');
    expect(prompt).toContain('- review.json');

    const rec = await readGateRecords(f.t.repo, 'HEAD', 1);
    if (!rec.ok) throw new Error(rec.error.code);
    const review = rec.value.reviews.get(1);
    expect(review?.runId).toBe(final.runId);
    // Vi phạm của CHK loại Gắn cờ trước, điểm của tác tử sau, đánh số từ 1.
    expect(review?.flags).toEqual([
      { id: 1, check: 'CHK-COR-07', docId: 'BRD-01', line: 12, content: 'Từ mơ hồ "nhanh"' },
      { id: 2, ...AGENT_FLAG },
    ]);
    const log = await gitText(f.t.repo.root, ['log', '-1', '--format=%s%n%(trailers:only)']);
    expect(log.ok && log.value).toContain('Sdlc-Action: agent.end');
    const all = await gitText(f.t.repo.root, ['log', '--format=%(trailers:key=Sdlc-Action)']);
    expect(all.ok && all.value).toContain('Sdlc-Action: gate.review');
    expect(all.ok && all.value).not.toContain('agent.unit');
    // review.json không sang nhánh chính.
    const tree = await gitText(f.t.repo.root, ['ls-tree', '-r', '--name-only', 'HEAD']);
    expect(tree.ok && tree.value).not.toContain('review.json');
    expect(commit).toMatch(/^[0-9a-f]{40}$/);

    // Đã có review: chạy lại bị từ chối.
    const again = await runReview(deps, f.project, actor, input);
    expect(again.ok ? '' : again.error.code).toBe('ERR-GAT-02');
  });

  it('ghi tệp khác review.json thì đơn vị bị loại, tài liệu không đổi; review vẫn được ghi', async () => {
    const { f } = await withSubmission();
    const deps = f.deps(
      (cwd) => {
        writeIn(cwd, {
          'docs/BRD/brd-01.vi.md': BRD.replace('Rút ngắn', 'Sửa trộm'),
          'review.json': '[]',
        });
        return { lines: [RESULT()] };
      },
      { registry: [REVIEW_DEFINITION] },
    );
    const started = await runReview(deps, f.project, actor, input);
    if (!started.ok) throw new Error(started.error.code);
    const final = await started.value.done;
    expect(final.outcome).toBe('completed');
    expect(final.units).toMatchObject([
      {
        name: 'G1#1',
        status: 'rejected',
        files: ['docs/BRD/brd-01.vi.md'],
        rejectReason: 'ERR-PRJ-05',
      },
    ]);
    expect(readFileSync(join(f.t.repo.root, 'docs/BRD/brd-01.vi.md'), 'utf8')).toBe(BRD);
    const rec = await readGateRecords(f.t.repo, 'HEAD', 1);
    expect(rec.ok && rec.value.reviews.get(1)?.flags.length).toBe(1);
  });

  it('review.json sai lược đồ: lần chạy lỗi, không có tệp review, chạy lại được', async () => {
    const { f } = await withSubmission();
    const deps = f.deps(
      (cwd, n) => {
        writeIn(cwd, {
          'review.json': n === 0 ? JSON.stringify([{ check: 'X' }]) : JSON.stringify([]),
        });
        return { lines: [RESULT()] };
      },
      { registry: [REVIEW_DEFINITION] },
    );
    const first = await runReview(deps, f.project, actor, input);
    if (!first.ok) throw new Error(first.error.code);
    expect(await first.value.done).toMatchObject({ outcome: 'error', errorCode: 'SYS-01' });
    const rec = await readGateRecords(f.t.repo, 'HEAD', 1);
    expect(rec.ok && rec.value.reviews.has(1)).toBe(false);

    const second = await runReview(deps, f.project, actor, input);
    if (!second.ok) throw new Error(second.error.code);
    expect((await second.value.done).outcome).toBe('completed');
    const rec2 = await readGateRecords(f.t.repo, 'HEAD', 1);
    expect(rec2.ok && rec2.value.reviews.get(1)?.flags.map((x) => x.id)).toEqual([1]);
  });

  it('lần nộp không đạt: ERR-GAT-02; không có lần nộp: SYS-03; thiếu tệp: SYS-01', async () => {
    const { f } = await withSubmission('fail');
    const deps = f.deps(() => ({ lines: [RESULT()] }), { registry: [REVIEW_DEFINITION] });
    const failed = await runReview(deps, f.project, actor, input);
    expect(failed.ok ? '' : failed.error.code).toBe('ERR-GAT-02');
    const missing = await runReview(deps, f.project, actor, { ...input, seq: 9 });
    expect(missing.ok ? '' : missing.error.code).toBe('SYS-03');
    expect(readAgentFlags(f.t.repo.root)).toMatchObject({ ok: false, error: { code: 'SYS-01' } });
  });

  it('review.json có id, resolution do tác tử chép theo Flag: bỏ qua; trường lạ khác: SYS-01', () => {
    const dir = mkdtempSync(join(tmpdir(), 'review-'));
    try {
      const flag = { check: 'CHK-COR-09', docId: 'SRS-00', line: 3, content: 'Từ mơ hồ' };
      writeFileSync(
        join(dir, 'review.json'),
        JSON.stringify([
          { id: 1, ...flag },
          { ...flag, id: 2, resolution: null },
        ]),
      );
      expect(readAgentFlags(dir)).toEqual({ ok: true, value: [flag, flag] });
      writeFileSync(join(dir, 'review.json'), JSON.stringify([{ ...flag, severity: 'cao' }]));
      expect(readAgentFlags(dir)).toMatchObject({ ok: false, error: { code: 'SYS-01' } });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('đang có tác tử review chạy trên cổng: lần thứ hai ERR-AIC-06; dừng thì không có tệp review', async () => {
    const { f } = await withSubmission();
    const deps = f.deps(() => ({ lines: [say('Đang đọc')], hang: true }), {
      registry: [REVIEW_DEFINITION],
    });
    const first = await runReview(deps, f.project, actor, input);
    if (!first.ok) throw new Error(first.error.code);
    const second = await runReview(deps, f.project, actor, input);
    expect(second.ok ? '' : second.error.code).toBe('ERR-AIC-06');
    expect(f.manager.stop(first.value.run.runId)).toBe(true);
    expect((await first.value.done).outcome).toBe('stopped');
    const rec = await readGateRecords(f.t.repo, 'HEAD', 1);
    expect(rec.ok && rec.value.reviews.has(1)).toBe(false);
  });
});
