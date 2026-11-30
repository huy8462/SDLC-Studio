import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { listAudit } from '../audit/index.js';
import { gitText } from '../git/index.js';
import { createTempRepo, TEST_AUTHOR, type TempRepo } from '../git/temp-repo.js';
import { COR_CHECKS } from '../gate/checks/cor.js';
import { DOMAIN, sampleFiles, srs } from '../gate/checks/cor-sample.js';
import { createRegistry } from '../gate/checks/registry.js';
import {
  approveSubmission,
  documentStatus,
  gateView,
  recordReview,
  submitToGate,
  type GateEngine,
} from '../gate/index.js';
import { FakeClock } from '../kernel/index.js';
import { sampleProject } from '../project/__fixtures__/samples.js';
import { defaultGates, type Actor } from '../project/model.js';
import { loadCrCodes } from './codes.js';
import { createCr } from './create.js';
import { approveCr, listCrViews, rejectCr } from './flow.js';
import { previewImpact } from './impact.js';

const BUSINESS = 'Đơn vị nghiệp vụ';
const LEAD = 'Trưởng nhóm BA';
const PROJECT = sampleProject({
  currentPhase: 1,
  gates: defaultGates().map((g) => (g.gate === 1 ? { ...g, required: false, signRoles: [] } : g)),
});
// Dòng bảng ghi nhận thay đổi ghi "Thực hiện CR-01": chỉ mục cần bộ nạp mã CR như máy chủ.
const ENGINE: GateEngine = {
  registry: createRegistry(COR_CHECKS),
  domain: DOMAIN,
  trace: { loaders: [loadCrCodes] },
};
const person = (
  userId: string,
  signRoles: string[],
  roles: Actor['roles'] = ['author', 'signer'],
): Actor => ({
  userId,
  displayName: userId,
  email: `${userId}@example.invalid`,
  roles,
  signRoles,
});
const AN = person('an', [BUSINESS]);
const BINH = person('binh', [LEAD]);
const ARCHITECT = person('cuong', ['Kiến trúc sư trưởng']);
const AUTHOR = person('dung', [], ['author']);

describe('luồng CR đầy đủ (TSK-070; FR-CHG-04 đến 09; mục 4.5 của DDD-00)', () => {
  let t: TempRepo;
  const clock = new FakeClock('2026-11-30T05:00:00Z');
  const opts = { clock };
  const later = () => clock.set(new Date(clock.now().getTime() + 60_000));

  /** Nộp cổng 2, ghi review rỗng, đủ hai chữ ký. */
  async function signGate2(): Promise<number> {
    later();
    const s = await submitToGate(
      t.repo,
      PROJECT,
      AN,
      { gate: 2, docIds: ['SRS-01'] },
      ENGINE,
      opts,
    );
    if (!s.ok) throw new Error(`${s.error.code} ${JSON.stringify(s.error.params)}`);
    const seq = s.value.submission.seq;
    const r = await recordReview(t.repo, 2, seq, 'run', [], TEST_AUTHOR);
    if (!r.ok) throw new Error(r.error.code);
    for (const [a, role] of [
      [AN, BUSINESS],
      [BINH, LEAD],
    ] as const) {
      later();
      const signed = await approveSubmission(
        t.repo,
        PROJECT,
        a,
        { gate: 2, seq, signRole: role },
        opts,
      );
      if (!signed.ok) throw new Error(signed.error.code);
    }
    return seq;
  }
  const state = async () => {
    const v = await gateView(t.repo, PROJECT);
    if (!v.ok) throw new Error(v.error.code);
    return { gate: v.value.statusOf(2), doc: documentStatus(v.value.input(2), 'SRS-01') };
  };
  const statusOf = async (code: string) => {
    const crs = await listCrViews(t.repo, 'HEAD', PROJECT);
    if (!crs.ok) throw new Error(crs.error.code);
    return crs.value.find((c) => c.code === code)?.status;
  };
  async function newCr(): Promise<string> {
    const impact = await previewImpact({ repo: t.repo, commit: 'HEAD' }, ['FR-PRJ-01']);
    if (!impact.ok) throw new Error(impact.error.code);
    const cr = await createCr(
      t.repo,
      AN,
      {
        title: 'Đổi quy tắc tạo dự án',
        description: 'Mã dự án cho phép dấu gạch dưới.',
        changedCodes: ['FR-PRJ-01'],
        impact: impact.value,
      },
      opts,
    );
    if (!cr.ok) throw new Error(cr.error.code);
    return cr.value.cr.code;
  }

  beforeEach(async () => {
    t = await createTempRepo();
    await t.write(sampleFiles());
  });
  afterEach(() => t.dispose());

  it('tạo, duyệt: cổng Mở lại, tài liệu Cần cập nhật; sửa: Đang thực hiện; ký lại: CR Đã đóng', async () => {
    await signGate2();
    expect(await state()).toEqual({ gate: 'signed', doc: 'signed' });
    const code = await newCr();
    expect(await statusOf(code)).toBe('new');

    later();
    const approved = await approveCr(t.repo, PROJECT, AN, code, opts);
    if (!approved.ok) throw new Error(approved.error.code);
    // Cổng 1 không bắt buộc, không có vai trò ký nên không ở Đã ký: chỉ cổng 2 bị mở lại.
    expect(approved.value.cr.decision).toMatchObject({
      by: 'an',
      approved: true,
      reopenedGates: [2],
    });
    expect(await state()).toEqual({ gate: 'reopened', doc: 'needs_update' });
    expect(await statusOf(code)).toBe('approved');
    const audit = await listAudit(t.repo, {});
    expect(audit.ok && audit.value.map((a) => [a.action, a.target])).toContainEqual([
      'cr_approve',
      code,
    ]);

    // Nộp cổng 3 khi cổng 2 Mở lại: ERR-GAT-06.
    const blocked = await submitToGate(
      t.repo,
      PROJECT,
      AN,
      { gate: 3, docIds: ['TSD-01'] },
      ENGINE,
      opts,
    );
    expect(!blocked.ok && blocked.error).toMatchObject({ code: 'ERR-GAT-06', params: { gate: 2 } });

    later();
    await t.write({
      'docs/SRS/srs-01.vi.md': srs({ version: '0.2' }).replace('# SRS-01', '# SRS-01 '),
    });
    expect(await statusOf(code)).toBe('in_progress');

    const seq = await signGate2();
    const sub = await gitText(t.repo.root, ['show', `HEAD:.sdlc/gates/G2/submissions/${seq}.yaml`]);
    expect(sub.ok && sub.value).toContain(`- ${code}`);
    expect(await state()).toEqual({ gate: 'signed', doc: 'signed' });
    expect(await statusOf(code)).toBe('closed');
  });

  it('từ chối cần lý do 10 đến 2.000 ký tự; người không giữ vai trò ký của cổng gốc bị từ chối', async () => {
    const code = await newCr();
    expect(await approveCr(t.repo, PROJECT, ARCHITECT, code, opts)).toMatchObject({
      ok: false,
      error: { code: 'ERR-GAT-05' },
    });
    expect(await approveCr(t.repo, PROJECT, AUTHOR, code, opts)).toMatchObject({
      ok: false,
      error: { code: 'ERR-PRJ-05' },
    });
    expect(await rejectCr(t.repo, PROJECT, BINH, code, ' ngắn ', opts)).toMatchObject({
      ok: false,
      error: { code: 'ERR-CHG-03' },
    });
    const rejected = await rejectCr(t.repo, PROJECT, BINH, code, 'Chưa cần đổi ở pha này', opts);
    expect(rejected.ok && rejected.value.cr.decision).toMatchObject({
      by: 'binh',
      approved: false,
      reason: 'Chưa cần đổi ở pha này',
    });
    expect(await statusOf(code)).toBe('rejected');
    // CR đã có quyết định thì không duyệt lại được.
    expect(await approveCr(t.repo, PROJECT, AN, code, opts)).toMatchObject({
      ok: false,
      error: { code: 'SYS-02', params: { reason: 'decided' } },
    });
  });

  it('CR chỉ tác động tài liệu chưa ký thì không mở lại cổng nào và Đã đóng ngay', async () => {
    const code = await newCr();
    const approved = await approveCr(t.repo, PROJECT, AN, code, opts);
    expect(approved.ok && approved.value.cr.decision?.reopenedGates).toEqual([]);
    expect(await statusOf(code)).toBe('closed');
  });
});
