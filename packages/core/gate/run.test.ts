import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { gitText } from '../git/index.js';
import { FakeClock, ok } from '../kernel/index.js';
import { createFixtureRepo, fixtureFiles } from '../trace/fixture-repo.js';
import type { TempRepo } from '../git/temp-repo.js';
import { createRegistry, type CheckDefinition } from './checks/registry.js';
import { collectForGate, neededKinds } from './collect.js';
import { gateResult, NOT_COLLECTED, runGate, sortViolations } from './run.js';
import { buildGateSnapshot, collectedPath } from './snapshot.js';

const AUTHOR = { name: 'Huy', email: 'huy@example.invalid' };
const CTX = { gate: 2, currentPhase: 1, domain: {} };

const block = (code: string, run: CheckDefinition['run'], extra = {}): CheckDefinition => ({
  code,
  kind: () => 'block',
  gates: [2],
  run,
  ...extra,
});

const unsorted: CheckDefinition = block('CHK-T-02', () => ({
  violations: [
    { kind: 'rule', docId: 'SRS-02', line: 3, message: 'b' },
    { kind: 'rule', docId: 'SRS-01', line: 9, code: 'FR-X-02', message: 'a' },
    { kind: 'rule', docId: 'SRS-01', line: 9, code: 'FR-X-01', message: 'a' },
    { kind: 'rule', docId: 'SRS-01', line: 2, message: 'c' },
  ],
}));

const throwing: CheckDefinition = block('CHK-T-01', () => {
  throw new Error('hỏng');
});

const stat: CheckDefinition = {
  code: 'CHK-T-03',
  kind: () => 'stat',
  gates: 'all',
  run: (snap) => ({ violations: [], value: String(snap.docs.length) }),
};

const flag: CheckDefinition = {
  code: 'CHK-T-04',
  kind: (g) => (g === 2 ? 'flag' : 'block'),
  gates: [2, 3],
  run: () => ({ violations: [{ kind: 'rule', message: 'cảnh báo' }] }),
};

const measured: CheckDefinition = block(
  'CHK-T-05',
  (snap) => ({
    violations: [],
    value: String((snap.collected.get('links')?.result as { n: number }).n),
  }),
  { needs: ['links'] },
);

const other: CheckDefinition = { ...block('CHK-T-06', () => ({ violations: [] })), gates: [5] };

describe('khung CHK (TSK-042)', () => {
  let t: TempRepo & { readonly head: string };
  beforeEach(async () => {
    t = await createFixtureRepo('clean');
  });
  afterEach(() => t.dispose());

  it('sổ đăng ký sắp theo mã, trùng mã là lỗi lập trình, lọc theo cổng', () => {
    const reg = createRegistry([unsorted, other], [throwing, stat]);
    expect(reg.checks.map((c) => c.code)).toEqual(['CHK-T-01', 'CHK-T-02', 'CHK-T-03', 'CHK-T-06']);
    expect(() => createRegistry([stat], [stat])).toThrow(TypeError);
    expect(neededKinds(createRegistry([measured, stat]), 2)).toEqual(['links']);
    expect(neededKinds(createRegistry([measured]), 5)).toEqual([]);
  });

  it('CHK ném ngoại lệ thành vi phạm "CHK không chạy được"; vi phạm sắp theo check, docId, line, code', async () => {
    const snap = await buildGateSnapshot(t.repo, 'HEAD', 2);
    if (!snap.ok) throw new Error(snap.error.code);
    expect(snap.value.docs.map((d) => d.path)).toEqual(['docs/SRS/srs-01.vi.md']);
    const reg = createRegistry([unsorted, throwing, stat, flag, other]);
    const results = runGate(snap.value, CTX, reg);
    expect(results.map((r) => r.check)).toEqual(['CHK-T-01', 'CHK-T-02', 'CHK-T-03', 'CHK-T-04']);
    const [thrown, sorted, counted, flagged] = results;
    expect(thrown).toMatchObject({ kind: 'block', outcome: 'fail' });
    expect(thrown?.violations[0]?.message).toBe('CHK không chạy được: hỏng');
    expect(sorted?.violations.map((v) => [v.docId, v.line, v.code ?? ''])).toEqual([
      ['SRS-01', 2, ''],
      ['SRS-01', 9, 'FR-X-01'],
      ['SRS-01', 9, 'FR-X-02'],
      ['SRS-02', 3, ''],
    ]);
    expect(sorted?.violations.every((v) => v.check === 'CHK-T-02')).toBe(true);
    expect(counted).toEqual({
      check: 'CHK-T-03',
      kind: 'stat',
      outcome: 'stat',
      value: '1',
      violations: [],
    });
    expect(flagged).toMatchObject({ kind: 'flag', outcome: 'fail' });
    expect(gateResult(results)).toBe('fail');
    expect(gateResult(results.slice(2))).toBe('pass');
    // Hai lần chạy trên cùng commit cho kết quả giống từng byte (NFR-11).
    expect(JSON.stringify(runGate(snap.value, CTX, reg))).toBe(JSON.stringify(results));
    expect(sortViolations([])).toEqual([]);
  });

  it('kết quả đo của commit cũ không được dùng cho commit mới', async () => {
    const reg = createRegistry([measured]);
    const before = await buildGateSnapshot(t.repo, 'HEAD', 2);
    if (!before.ok) throw new Error(before.error.code);
    expect(runGate(before.value, CTX, reg)[0]?.violations[0]?.message).toBe(
      `${NOT_COLLECTED} (links)`,
    );

    const clock = new FakeClock('2026-11-30T05:00:00Z');
    const missing = await collectForGate(t.repo, 2, reg, {}, AUTHOR, { clock });
    expect(!missing.ok && missing.error.code).toBe('SYS-07');

    let calls = 0;
    const collectors = {
      links: () => {
        calls += 1;
        return Promise.resolve(ok({ n: calls }));
      },
    };
    const collected = await collectForGate(t.repo, 2, reg, collectors, AUTHOR, { clock });
    if (!collected.ok) throw new Error(collected.error.code);
    expect(collected.value.kinds).toEqual(['links']);
    const msg = await gitText(t.repo.root, ['log', '-1', '--format=%B']);
    expect(msg.ok && msg.value).toContain('Sdlc-Action: gate.collect');
    const after = await buildGateSnapshot(t.repo, 'HEAD', 2);
    if (!after.ok) throw new Error(after.error.code);
    // Commit thu thập chỉ chạm `.sdlc`, nên commit nội dung vẫn là commit đầu.
    expect(after.value.contentCommit).toBe(t.head);
    expect(after.value.collected.get('links')?.commit).toBe(t.head);
    expect(runGate(after.value, CTX, reg)[0]).toMatchObject({ outcome: 'pass', value: '1' });

    // Sửa tài liệu của giai đoạn: kết quả cũ không còn dùng được.
    const srs = 'docs/SRS/srs-01.vi.md';
    await t.write({ [srs]: `${fixtureFiles('clean')[srs]}\nThêm một dòng.\n` });
    const changed = await buildGateSnapshot(t.repo, 'HEAD', 2);
    if (!changed.ok) throw new Error(changed.error.code);
    expect(changed.value.contentCommit).not.toBe(t.head);
    const stale = runGate(changed.value, CTX, reg)[0];
    expect(stale).toMatchObject({ kind: 'block', outcome: 'fail' });
    expect(stale?.violations[0]?.message).toContain(NOT_COLLECTED);

    // Sửa tài liệu giai đoạn khác không đổi commit nội dung của cổng 2.
    await collectForGate(t.repo, 2, reg, collectors, AUTHOR, { clock });
    const brdPath = 'docs/BRD/brd-01.vi.md';
    await t.write({ [brdPath]: `${fixtureFiles('clean')[brdPath]}\nThêm một dòng.\n` });
    const brd = await buildGateSnapshot(t.repo, 'HEAD', 2);
    if (!brd.ok) throw new Error(brd.error.code);
    expect(runGate(brd.value, CTX, reg)[0]).toMatchObject({ outcome: 'pass', value: '2' });
    expect(collectedPath(2, 'links')).toBe('.sdlc/stages/S2/collected/links.yaml');
  });
});
