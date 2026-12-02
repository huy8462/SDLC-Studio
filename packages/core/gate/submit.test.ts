import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { gitText, readFileAt } from '../git/index.js';
import { createTempRepo, type TempRepo } from '../git/temp-repo.js';
import { FakeClock } from '../kernel/index.js';
import { sampleProject } from '../project/__fixtures__/samples.js';
import { defaultGates, type Actor, type GateConfig } from '../project/model.js';
import { COR_CHECKS } from './checks/cor.js';
import { DOMAIN, sampleFiles, srs } from './checks/cor-sample.js';
import { createRegistry } from './checks/registry.js';
import { gatePaths } from './model.js';
import { signoff } from './sample-records.js';
import { readGateRecords, writeGateRecords } from './store.js';
import { recordReview, submitToGate, type GateEngine } from './submit.js';

const ROLES = ['Đơn vị nghiệp vụ', 'Trưởng nhóm BA'];
const ACTOR: Actor = {
  userId: 'huy',
  displayName: 'Huy',
  email: 'huy@example.invalid',
  roles: ['author', 'signer'],
  signRoles: ROLES,
};
const AUTHOR = { name: 'Huy', email: 'huy@example.invalid' };
const ENGINE: GateEngine = { registry: createRegistry(COR_CHECKS), domain: DOMAIN };

const gates = (patch: (g: GateConfig) => Partial<GateConfig>): GateConfig[] =>
  defaultGates().map((g) => ({ ...g, ...patch(g) }));
/** Cổng 1 không bắt buộc nên giai đoạn 2 mở ngay. */
const PROJECT = sampleProject({
  currentPhase: 1,
  gates: gates((g) => (g.gate === 1 ? { required: false, signRoles: [] } : {})),
});

describe('nộp vào cổng (TSK-045)', () => {
  let t: TempRepo;
  const clock = new FakeClock('2026-11-30T05:00:00Z');
  const opts = { clock };
  const submit = (docIds = ['SRS-01'], project = PROJECT, extra = {}) =>
    submitToGate(t.repo, project, ACTOR, { gate: 2, docIds, ...extra }, ENGINE, opts);
  /** Ghi review và hồ sơ ký đủ hai vai trò cho lần nộp `seq`. */
  async function signAll(seq: number) {
    const r = await recordReview(t.repo, 2, seq, `run-${seq}`, [], AUTHOR);
    if (!r.ok) throw new Error(r.error.code);
    const rec = await readGateRecords(t.repo, 'HEAD', 2);
    if (!rec.ok) throw new Error(rec.error.code);
    const commit = rec.value.submissions.find((s) => s.seq === seq)?.commit ?? '';
    await writeGateRecords(t.repo, {
      records: ROLES.map((role) => ({
        path: gatePaths.signoff(2, seq, role),
        value: { ...signoff(seq, commit, role), signer: 'huy' },
      })),
      message: 'Ký',
      action: 'gate.sign',
      author: AUTHOR,
    });
  }

  beforeEach(async () => {
    t = await createTempRepo();
    await t.write(sampleFiles());
  });
  afterEach(() => t.dispose());

  it('DEF-P4-027: lần nộp đạt ghi kết quả 11 CHK, commit gate.submit, nộp lần đầu tăng phiên bản (FR-DOC-07)', async () => {
    const head = (await gitText(t.repo.root, ['rev-parse', 'HEAD'])).ok;
    expect(head).toBe(true);
    const r = await submit();
    if (!r.ok) throw new Error(`${r.error.code} ${JSON.stringify(r.error.params)}`);
    const s = r.value.submission;
    expect(s).toMatchObject({ gate: 2, seq: 1, result: 'pass', submittedBy: 'huy' });
    expect(s.submittedAt).toBe('2026-11-30T05:00:00Z');
    expect(s.documents).toEqual([{ docId: 'SRS-01', version: '0.3', previousVersion: '0.2' }]);
    expect(s.checks).toHaveLength(11);
    expect(r.value.bumped).toEqual({ 'SRS-01': { from: '0.2', to: '0.3' } });
    const msg = await gitText(t.repo.root, ['log', '-1', '--format=%B']);
    expect(msg.ok && msg.value).toContain('Sdlc-Action: gate.submit');
    expect(msg.ok && msg.value).toContain('Sdlc-Gate: 2');
    const rec = await readGateRecords(t.repo, 'HEAD', 2);
    expect(rec.ok && rec.value.submissions).toEqual([s]);
    // Lần nộp đạt nhưng chưa có review: tài liệu chưa ở Chờ ký nên nộp lại được.
    const again = await submit();
    expect(again.ok && again.value.submission.seq).toBe(2);
    // Lần nộp trước chưa đủ chữ ký: nộp lại không tăng thêm.
    expect(again.ok && again.value.bumped).toEqual({});
    expect(again.ok && again.value.submission.documents[0]?.version).toBe('0.3');
  });

  it('DEF-P4-027: lần nộp có CHK Chặn không đạt ghi result: fail; nộp lại không tăng thêm', async () => {
    await t.write({ 'docs/SRS/srs-01.vi.md': srs({ fr: 'Tạo dự án nhanh' }) });
    const r = await submit();
    if (!r.ok) throw new Error(r.error.code);
    expect(r.value.submission.result).toBe('fail');
    expect(r.value.submission.checks.find((c) => c.check === 'CHK-COR-09')).toMatchObject({
      kind: 'block',
      outcome: 'fail',
    });
    expect(await recordReview(t.repo, 2, 1, 'run', [], AUTHOR)).toMatchObject({
      ok: false,
      error: { code: 'ERR-GAT-02' },
    });
    expect(r.value.bumped).toEqual({ 'SRS-01': { from: '0.2', to: '0.3' } });
    await t.write({ 'docs/SRS/srs-01.vi.md': srs({ version: '0.3' }) });
    const fixed = await submit();
    if (!fixed.ok) throw new Error(fixed.error.code);
    expect(fixed.value.submission).toMatchObject({ seq: 2, result: 'pass' });
    expect(fixed.value.bumped).toEqual({});
    expect(fixed.value.submission.documents[0]?.version).toBe('0.3');
  });

  it('DEF-P4-027: tài liệu Đã ký nộp lại không có CR trả ERR-DOC-01; sửa nội dung thì nộp được và tăng phiên bản', async () => {
    const first = await submit();
    if (!first.ok) throw new Error(first.error.code);
    await signAll(1);
    const signed = await submit();
    expect(!signed.ok && signed.error).toEqual({
      code: 'ERR-DOC-01',
      params: { docId: 'SRS-01', status: 'signed' },
    });
    const body = 'Thêm câu (chờ xác nhận, Open item 1).';
    await t.write({
      'docs/SRS/srs-01.vi.md': srs({ body, version: '0.3' }),
      'docs/SRS/srs-01.en.md': srs({ language: 'en', body, version: '0.3' }),
    });
    const r = await submit();
    if (!r.ok) throw new Error(`${r.error.code} ${JSON.stringify(r.error.params)}`);
    expect(r.value.bumped).toEqual({ 'SRS-01': { from: '0.3', to: '0.4' } });
    expect(r.value.submission.documents).toEqual([
      { docId: 'SRS-01', version: '0.4', previousVersion: '0.3' },
    ]);
    expect(r.value.submission.result).toBe('pass');
    for (const lang of ['vi', 'en']) {
      const f = await readFileAt(t.repo, 'HEAD', `docs/SRS/srs-01.${lang}.md`);
      expect(f.ok && f.value.content).toContain('version: "0.4"');
      expect(f.ok && f.value.content).toMatch(
        /\| 0\.3 \| 30\/11\/2026 \| Toàn bộ tài liệu \| Nộp vào cổng 2 \|.*\| 0\.4 \|/,
      );
    }
    const log = await gitText(t.repo.root, [
      'log',
      '-3',
      '--format=%(trailers:key=Sdlc-Action,valueonly)',
    ]);
    expect(log.ok && log.value.split('\n').filter(Boolean)).toEqual([
      'gate.submit',
      'gate.bump',
      'test.write',
    ]);
  });

  it('DEF-P4-027: nộp lại sau khi bị trả lại không tăng thêm phiên bản (FR-DOC-07, TC-DOC-017)', async () => {
    await submit();
    await recordReview(t.repo, 2, 1, 'run-1', [], AUTHOR);
    expect(await submit()).toMatchObject({
      ok: false,
      error: { code: 'ERR-DOC-01', params: { status: 'awaiting_sign' } },
    });
    await writeGateRecords(t.repo, {
      records: [
        {
          path: gatePaths.return(2, 1),
          value: {
            gate: 2,
            submissionSeq: 1,
            by: 'huy',
            signRole: 'Trưởng nhóm BA',
            at: '2026-11-30T06:00:00Z',
            reason: 'Thiếu ví dụ số ở mục 1',
          },
        },
      ],
      message: 'Trả lại',
      action: 'gate.return',
      author: AUTHOR,
    });
    const r = await submit();
    if (!r.ok) throw new Error(r.error.code);
    expect(r.value.bumped).toEqual({});
    expect(r.value.submission.documents).toEqual([{ docId: 'SRS-01', version: '0.3' }]);
  });

  it('DEF-P4-027: nộp lần đầu chọn "Bản chính" tăng phần M', async () => {
    const r = await submit(['SRS-01'], PROJECT, { major: true });
    if (!r.ok) throw new Error(r.error.code);
    expect(r.value.bumped).toEqual({ 'SRS-01': { from: '0.2', to: '1.0' } });
  });

  it('điều kiện trước: quyền, giai đoạn chưa mở, cổng 8 trước cổng 7, tài liệu không thuộc cổng', async () => {
    const viewer = { ...ACTOR, roles: ['viewer' as const] };
    expect(
      await submitToGate(t.repo, PROJECT, viewer, { gate: 2, docIds: ['SRS-01'] }, ENGINE, opts),
    ).toMatchObject({ ok: false, error: { code: 'ERR-PRJ-05' } });
    expect(await submit(['SRS-01'], sampleProject())).toMatchObject({
      ok: false,
      error: { code: 'ERR-GAT-01', params: { gate: 2, missingGates: '1' } },
    });
    const only8 = sampleProject({
      gates: gates((g) => (g.gate === 8 ? {} : { required: false, signRoles: [] })),
    });
    expect(
      await submitToGate(t.repo, only8, ACTOR, { gate: 7, docIds: ['X'] }, ENGINE, opts),
    ).toMatchObject({ ok: false, error: { code: 'ERR-S7-10' } });
    expect(await submit(['BRD-01'])).toMatchObject({ ok: false, error: { code: 'SYS-03' } });
    expect(await submit([])).toMatchObject({ ok: false, error: { code: 'SYS-02' } });
  });

  it('cổng 5 (giai đoạn không có tài liệu) nộp không kèm tài liệu (TSK-141)', async () => {
    // Cổng 1 đến 4 không bắt buộc nên giai đoạn 5 mở.
    const open5 = sampleProject({
      currentPhase: 4,
      gates: gates((g) => (g.gate < 5 ? { required: false, signRoles: [] } : {})),
    });
    const r = await submitToGate(t.repo, open5, ACTOR, { gate: 5, docIds: [] }, ENGINE, opts);
    if (!r.ok) throw new Error(`${r.error.code} ${JSON.stringify(r.error.params)}`);
    expect(r.value.submission.documents).toEqual([]);
    const rec = await readGateRecords(t.repo, 'HEAD', 5);
    if (!rec.ok) throw new Error(rec.error.code);
    expect(rec.value.submissions.map((s) => [s.seq, s.documents])).toEqual([[1, []]]);
    // Cổng có tài liệu vẫn phải có ít nhất một tài liệu.
    expect(await submit([])).toMatchObject({ ok: false, error: { code: 'SYS-02' } });
  });

  it('DEF-P4-002: cổng phía trước Mở lại chặn nộp với ERR-GAT-06 kèm cổng và mã CR', async () => {
    // Cổng 2 ký xong rồi bị CR mở lại; giai đoạn 3 vẫn mở nhưng nộp cổng 3 bị chặn.
    await submit();
    await signAll(1);
    const engine: GateEngine = {
      ...ENGINE,
      activeCrs: [
        {
          code: 'CR-001',
          approvedAt: '2026-11-30T07:00:00Z',
          reopenedGates: [2],
          impactDocs: ['SRS-01'],
        },
      ],
    };
    const r = await submitToGate(
      t.repo,
      PROJECT,
      ACTOR,
      { gate: 3, docIds: ['TSD-01'] },
      engine,
      opts,
    );
    expect(r).toMatchObject({
      ok: false,
      error: { code: 'ERR-GAT-06', params: { gate: 2, crs: 'CR-001' } },
    });
  });
});
