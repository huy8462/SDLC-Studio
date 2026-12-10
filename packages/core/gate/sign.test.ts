import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { gitText, readFileAt } from '../git/index.js';
import { createTempRepo, TEST_AUTHOR, type TempRepo } from '../git/temp-repo.js';
import { FakeClock } from '../kernel/index.js';
import { sampleProject } from '../project/__fixtures__/samples.js';
import { defaultGates, type Actor } from '../project/model.js';
import { COR_CHECKS } from './checks/cor.js';
import { DOMAIN, sampleFiles, srs } from './checks/cor-sample.js';
import { createRegistry } from './checks/registry.js';
import { listSignoffs } from './history.js';
import { gatePaths } from './model.js';
import { approveSubmission, resolveFlag, returnSubmission } from './sign.js';
import { gateView, recordReview, submitToGate, type GateEngine } from './submit.js';

const BUSINESS = 'Đơn vị nghiệp vụ';
const LEAD = 'Trưởng nhóm BA';
const PROJECT = sampleProject({
  currentPhase: 1,
  gates: defaultGates().map((g) => (g.gate === 1 ? { ...g, required: false, signRoles: [] } : g)),
});
const ENGINE: GateEngine = { registry: createRegistry(COR_CHECKS), domain: DOMAIN };
const person = (
  userId: string,
  signRoles: string[],
  email = `${userId}@example.invalid`,
): Actor => ({
  userId,
  displayName: userId,
  email,
  roles: ['author', 'signer'],
  signRoles,
});
const AN = person('an', [BUSINESS]);
const BINH = person('binh', [LEAD, BUSINESS], TEST_AUTHOR.email);

describe('ký duyệt và trả lại (TSK-046)', () => {
  let t: TempRepo;
  const clock = new FakeClock('2026-11-30T05:00:00Z');
  const opts = { clock };
  const status = async () => {
    const v = await gateView(t.repo, PROJECT);
    if (!v.ok) throw new Error(v.error.code);
    return v.value.statusOf(2);
  };
  /** Nộp SRS-01 vào cổng 2 rồi ghi review với một điểm gắn cờ của tác tử. */
  async function submitted(flags = 1) {
    const s = await submitToGate(
      t.repo,
      PROJECT,
      AN,
      { gate: 2, docIds: ['SRS-01'] },
      ENGINE,
      opts,
    );
    if (!s.ok) throw new Error(`${s.error.code} ${JSON.stringify(s.error.params)}`);
    const agent = Array.from({ length: flags }, (_, k) => ({
      check: 'review',
      docId: 'SRS-01',
      line: 20 + k,
      content: `Thiếu ví dụ số ${k + 1}`,
    }));
    const r = await recordReview(t.repo, 2, s.value.submission.seq, 'run', agent, TEST_AUTHOR);
    if (!r.ok) throw new Error(r.error.code);
    return s.value.submission.seq;
  }

  beforeEach(async () => {
    t = await createTempRepo();
    await t.write(sampleFiles());
  });
  afterEach(() => t.dispose());

  it('thiếu vai trò ký thì cổng chưa Đã ký; đủ thì Đã ký; ký lại cùng vai trò trả hồ sơ cũ (BR-COR-26); DEF-P4-027: commit gate.bump không tính người nộp là người soạn', async () => {
    const seq = await submitted();
    expect(await status()).toBe('awaiting_sign');
    const sign = (a: Actor, signRole: string, note?: string) =>
      approveSubmission(
        t.repo,
        PROJECT,
        a,
        { gate: 2, seq, signRole, ...(note ? { note } : {}) },
        opts,
      );
    expect(await sign(AN, BUSINESS)).toMatchObject({
      ok: false,
      error: { code: 'ERR-GAT-04', params: { count: 1 } },
    });
    const resolved = await resolveFlag(
      t.repo,
      PROJECT,
      AN,
      { gate: 2, seq, flagId: 1, resolution: 'accepted' },
      opts,
    );
    expect(resolved.ok && resolved.value.flag).toMatchObject({
      id: 1,
      resolution: 'accepted',
      resolvedBy: 'an',
    });
    const first = await sign(AN, BUSINESS, 'Đồng ý');
    if (!first.ok) throw new Error(first.error.code);
    expect(first.value.created).toBe(true);
    expect(first.value.signoff).toMatchObject({
      gate: 2,
      submissionSeq: seq,
      signer: 'an',
      signRole: BUSINESS,
      signedAt: '2026-11-30T05:00:00Z',
      // DEF-P4-027: nộp lần đầu đã tăng 0.2 lên 0.3.
      documents: [{ docId: 'SRS-01', version: '0.3', previousVersion: '0.2' }],
      authorIsSigner: false,
      note: 'Đồng ý',
    });
    expect(first.value.signoff.flags).toEqual([
      expect.objectContaining({ id: 1, resolution: 'accepted', resolvedBy: 'an' }),
    ]);
    expect(first.value.signoff.checks).toHaveLength(11);
    const file = await readFileAt(t.repo, 'HEAD', gatePaths.signoff(2, seq, BUSINESS));
    expect(file.ok).toBe(true);
    const audit = await gitText(t.repo.root, ['show', '--format=', 'HEAD', '--', '.sdlc/audit']);
    expect(audit.ok && audit.value).toContain('"action":"sign"');
    expect(await status()).toBe('awaiting_sign');
    // Ký lại cùng vai trò (kể cả người khác giữ vai trò) trả hồ sơ cũ, không ghi thêm.
    const again = await sign(BINH, BUSINESS);
    expect(again.ok && again.value).toEqual({ signoff: first.value.signoff, created: false });
    // Người không giữ vai trò ký.
    expect(await sign(AN, LEAD)).toMatchObject({ ok: false, error: { code: 'ERR-GAT-05' } });
    expect(await sign({ ...AN, roles: ['author'] }, BUSINESS)).toMatchObject({
      ok: false,
      error: { code: 'ERR-PRJ-05' },
    });
    const last = await sign(BINH, LEAD);
    expect(last.ok && last.value.signoff.authorIsSigner).toBe(true);
    expect(await status()).toBe('signed');
    // Đã đủ chữ ký thì không trả lại được.
    expect(
      await returnSubmission(
        t.repo,
        PROJECT,
        BINH,
        { gate: 2, seq, signRole: LEAD, reason: 'Thiếu ví dụ số' },
        opts,
      ),
    ).toMatchObject({ ok: false, error: { code: 'ERR-DOC-01' } });
  });

  it('flagApplies: cờ chưa xử lý ngoài phần việc của vai trò không chặn vai trò đó; hồ sơ vẫn ghi cờ (CR-016)', async () => {
    const seq = await submitted();
    const onlyLead = { ...opts, flagApplies: (_f: unknown, role: string) => role === LEAD };
    const r = await approveSubmission(
      t.repo,
      PROJECT,
      AN,
      { gate: 2, seq, signRole: BUSINESS },
      onlyLead,
    );
    if (!r.ok) throw new Error(r.error.code);
    expect(r.value.signoff.flags).toEqual([expect.objectContaining({ id: 1 })]);
    expect(
      await approveSubmission(t.repo, PROJECT, BINH, { gate: 2, seq, signRole: LEAD }, onlyLead),
    ).toMatchObject({ ok: false, error: { code: 'ERR-GAT-04' } });
  });

  it('điều kiện trước của ký: lần nộp cũ, nội dung đổi, chưa có review', async () => {
    const s = await submitToGate(
      t.repo,
      PROJECT,
      AN,
      { gate: 2, docIds: ['SRS-01'] },
      ENGINE,
      opts,
    );
    if (!s.ok) throw new Error(s.error.code);
    const approve = (seq: number) =>
      approveSubmission(t.repo, PROJECT, AN, { gate: 2, seq, signRole: BUSINESS }, opts);
    expect(await approve(1)).toMatchObject({ ok: false, error: { code: 'ERR-GAT-02' } });
    expect(await approve(9)).toMatchObject({ ok: false, error: { code: 'SYS-03' } });
    await recordReview(t.repo, 2, 1, 'run', [], TEST_AUTHOR);
    await t.write({ 'docs/SRS/srs-01.vi.md': srs({ body: 'Đổi (chờ xác nhận, Open item 1).' }) });
    expect(await approve(1)).toMatchObject({ ok: false, error: { code: 'ERR-GAT-07' } });
  });

  it('trả lại: lý do 10 đến 2.000 ký tự (ERR-GAT-03); cổng về Đang soạn; không duyệt được nữa', async () => {
    const seq = await submitted(0);
    const back = (reason: string) =>
      returnSubmission(t.repo, PROJECT, AN, { gate: 2, seq, signRole: BUSINESS, reason }, opts);
    expect(await back('  ngắn  ')).toMatchObject({ ok: false, error: { code: 'ERR-GAT-03' } });
    expect(await back('x'.repeat(2001))).toMatchObject({
      ok: false,
      error: { code: 'ERR-GAT-03' },
    });
    const r = await back('Thiếu ví dụ số ở mục 1');
    if (!r.ok) throw new Error(r.error.code);
    expect(r.value.record).toEqual({
      gate: 2,
      submissionSeq: seq,
      by: 'an',
      signRole: BUSINESS,
      at: '2026-11-30T05:00:00Z',
      reason: 'Thiếu ví dụ số ở mục 1',
    });
    const audit = await gitText(t.repo.root, ['show', '--format=', 'HEAD', '--', '.sdlc/audit']);
    expect(audit.ok && audit.value).toContain('"action":"return"');
    expect(await status()).toBe('drafting');
    expect(await back('Trả lại lần hai')).toMatchObject({
      ok: false,
      error: { code: 'ERR-DOC-01' },
    });
    expect(
      await approveSubmission(t.repo, PROJECT, AN, { gate: 2, seq, signRole: BUSINESS }, opts),
    ).toMatchObject({ ok: false, error: { code: 'ERR-DOC-01' } });
  });

  it('sửa tệp nguồn sau khi ký làm hồ sơ hết hiệu lực; lần nộp mới đủ chữ ký làm hồ sơ cũ bị thay thế (BR-COR-04)', async () => {
    const signAll = async (seq: number) => {
      for (const [a, role] of [
        [AN, BUSINESS],
        [BINH, LEAD],
      ] as const) {
        const r = await approveSubmission(
          t.repo,
          PROJECT,
          a,
          { gate: 2, seq, signRole: role },
          opts,
        );
        if (!r.ok) throw new Error(r.error.code);
      }
    };
    const seq1 = await submitted(0);
    await signAll(seq1);
    const valid = await listSignoffs(t.repo, PROJECT, 2);
    expect(valid.ok && valid.value.map((x) => x.validity)).toEqual(['valid', 'valid']);
    const body = 'Sửa sau khi ký (chờ xác nhận, Open item 1).';
    await t.write({
      'docs/SRS/srs-01.vi.md': srs({ body, version: '0.3' }),
      'docs/SRS/srs-01.en.md': srs({ language: 'en', body, version: '0.3' }),
    });
    const invalid = await listSignoffs(t.repo, PROJECT, 2);
    expect(invalid.ok && invalid.value.map((x) => x.validity)).toEqual(['invalid', 'invalid']);
    expect(await status()).toBe('drafting');
    const seq2 = await submitted(0);
    await signAll(seq2);
    const history = await listSignoffs(t.repo, PROJECT, 2);
    if (!history.ok) throw new Error(history.error.code);
    expect(history.value.map((x) => [x.submissionSeq, x.validity])).toEqual([
      [2, 'valid'],
      [2, 'valid'],
      [1, 'superseded'],
      [1, 'superseded'],
    ]);
    expect(history.value[0]?.documents).toEqual([
      { docId: 'SRS-01', version: '0.4', previousVersion: '0.3' },
    ]);
    expect(await listSignoffs(t.repo, PROJECT, 9)).toMatchObject({
      ok: false,
      error: { code: 'SYS-02' },
    });
  });
});
