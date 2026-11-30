import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { readCounters } from '../docstore/index.js';
import { gitText, openRepo } from '../git/index.js';
import { FakeClock } from '../kernel/index.js';
import { createTempRepo, fixtureFiles, type TempRepo } from '../testing/index.js';
import { SAMPLE } from '../trace/sample-index.js';
import { createCr, editImpact } from './create.js';
import { impactOf, mergeImpact, previewImpact } from './impact.js';
import { impactKey, type ImpactLine } from './model.js';
import { formatCr, readCrs } from './store.js';

const ACTOR = { userId: 'huy', displayName: 'Huy', email: 'huy@example.invalid' };
const clock = new FakeClock('2026-11-30T05:00:00Z');

describe('previewImpact (FR-CHG-02; mục 5.10 của DDD-00)', () => {
  it('đi xuống hết, lên một bước tới mã cha; sắp theo giai đoạn, tài liệu, mã', () => {
    const lines = impactOf(SAMPLE, () => 2, ['FR-AA-01']);
    expect(
      lines.ok && lines.value.map((l) => [l.stage, l.docId, l.code, l.gate, l.source]),
    ).toEqual([
      [2, 'D', 'BR-AA-01', 2, 'system'],
      [2, 'D', 'BRQ-01', 2, 'system'],
      [2, 'D', 'FR-AA-01', 2, 'system'],
      [2, 'D', 'SCR-01', 2, 'system'],
    ]);
  });

  it('không có mã, mã không tồn tại hoặc Không áp dụng: ERR-CHG-01', () => {
    for (const codes of [[], ['FR-AA-99'], ['BRQ-03']]) {
      const r = impactOf(SAMPLE, () => 2, codes);
      expect(!r.ok && r.error.code).toBe('ERR-CHG-01');
    }
  });

  it('trên repo SDLC Studio: BO-01 đi xuống tới mọi mã phụ thuộc, không có dòng trùng', async () => {
    const repo = await openRepo(fileURLToPath(new URL('../../../', import.meta.url)));
    if (!repo.ok) throw new Error('repo');
    const r = await previewImpact({ repo: repo.value, commit: 'HEAD' }, ['BO-01']);
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    const lines = r.value;
    const codes = lines.map((l) => l.code);
    expect(codes).toContain('BO-01');
    // BRQ dưới BO-01, FR dưới BRQ đó: tác động lan qua BRD (giai đoạn 1) xuống SRS (giai đoạn 2).
    expect(lines.some((l) => l.stage === 1 && l.code?.startsWith('BRQ-'))).toBe(true);
    expect(lines.some((l) => l.stage === 2 && l.code?.startsWith('FR-'))).toBe(true);
    expect(new Set(lines.map(impactKey)).size).toBe(lines.length);
    expect(lines.map((l) => l.stage)).toEqual([...lines.map((l) => l.stage)].sort((a, b) => a - b));
    expect(lines.every((l) => l.gate === l.stage && l.source === 'system')).toBe(true);
  }, 60_000);
});

describe('dòng sửa tay (FR-CHG-03; ERR-CHG-02)', () => {
  const sys: ImpactLine[] = [
    { stage: 2, docId: 'SRS-01', sectionId: '1', code: 'FR-PRJ-01', gate: 2, source: 'system' },
    { stage: 2, docId: 'SRS-01', sectionId: '2', code: 'BR-PRJ-01', gate: 2, source: 'system' },
  ];
  const [fr, br] = sys as [ImpactLine, ImpactLine];
  const add: ImpactLine = { stage: 4, docId: 'UIUX-01', gate: 4, source: 'manual_add' };

  it('dòng thêm hoặc bớt thiếu lý do, hoặc dòng hệ thống bị bỏ mà không đánh dấu: ERR-CHG-02', () => {
    const noReason = mergeImpact(sys, [fr, br, add]);
    expect(!noReason.ok && noReason.error.code).toBe('ERR-CHG-02');
    const dropped = mergeImpact(sys, [fr]);
    expect(!dropped.ok && dropped.error.params['code']).toBe('BR-PRJ-01');
    const shortReason = mergeImpact(sys, [fr, { ...br, source: 'manual_remove', reason: 'abc' }]);
    expect(!shortReason.ok && shortReason.error.code).toBe('ERR-CHG-02');
  });

  it('dòng hệ thống giữ nguồn system; dòng thêm và dòng bớt có lý do được giữ', () => {
    const merged = mergeImpact(sys, [
      { ...fr, source: 'manual_add', reason: 'không cần' },
      { ...br, source: 'manual_remove', reason: 'Quy tắc không đổi' },
      { ...add, reason: 'Màn hình cần đổi nhãn' },
    ]);
    expect(merged.ok && merged.value.map((l) => [l.code ?? l.docId, l.source])).toEqual([
      ['BR-PRJ-01', 'manual_remove'],
      ['FR-PRJ-01', 'system'],
      ['UIUX-01', 'manual_add'],
    ]);
  });
});

describe('createCr, editImpact (FR-CHG-01 đến 03; BR-COR-24 tính trên systemImpact)', () => {
  let t: TempRepo;
  beforeEach(async () => {
    t = await createTempRepo();
    await t.write(fixtureFiles('clean'));
  });
  afterEach(() => t.dispose());

  it('cấp CR-01 rồi CR-02 qua counters.yaml; systemImpact là danh sách hệ thống, không đổi khi sửa', async () => {
    const preview = await previewImpact({ repo: t.repo, commit: 'HEAD' }, ['FR-PRJ-01']);
    if (!preview.ok) throw new Error('preview');
    const input = {
      title: 'Cho phép dấu gạch dưới trong mã dự án',
      description: 'Mã dự án nhận thêm ký tự gạch dưới.',
      changedCodes: ['FR-PRJ-01'],
      impact: preview.value,
    };
    const first = await createCr(t.repo, ACTOR, input, { clock });
    if (!first.ok) throw new Error(JSON.stringify(first.error));
    expect(first.value.cr.code).toBe('CR-01');
    expect(first.value.cr.systemImpact).toEqual(preview.value);
    expect(first.value.cr.impact).toEqual(preview.value);
    const msg = await gitText(t.repo.root, ['log', '-1', '--format=%B']);
    expect(msg.ok && msg.value).toContain('Sdlc-Action: cr.create');
    const second = await createCr(t.repo, ACTOR, input, { clock });
    expect(second.ok && second.value.cr.code).toBe('CR-02');
    const counters = await readCounters(t.repo, 'HEAD');
    expect(counters.ok && counters.value.counters['CR']).toBe(2);

    const extra: ImpactLine = {
      stage: 4,
      docId: 'UIUX-01',
      gate: 4,
      source: 'manual_add',
      reason: 'Nhãn trên màn hình đổi theo',
    };
    const edited = await editImpact(t.repo, ACTOR, 'CR-01', [...preview.value, extra]);
    if (!edited.ok) throw new Error(JSON.stringify(edited.error));
    const crs = await readCrs(t.repo, 'HEAD');
    const cr1 = crs.ok ? crs.value.find((c) => c.record.code === 'CR-01')?.record : undefined;
    expect(cr1?.impact.at(-1)).toEqual(extra);
    expect(cr1?.systemImpact).toEqual(preview.value);
  });

  it('mã không tồn tại: ERR-CHG-01; CR không có: SYS-03; CR đã có quyết định: không sửa được', async () => {
    const bad = await createCr(
      t.repo,
      ACTOR,
      { title: 'x', description: 'Mô tả đủ dài.', changedCodes: ['FR-PRJ-99'], impact: [] },
      { clock },
    );
    expect(!bad.ok && bad.error.code).toBe('ERR-CHG-01');
    const missing = await editImpact(t.repo, ACTOR, 'CR-09', []);
    expect(!missing.ok && missing.error.code).toBe('SYS-03');
    await t.write({
      '.sdlc/cr/CR-01.yaml': formatCr({
        code: 'CR-01',
        title: 'Đã từ chối',
        description: 'Một CR đã có quyết định.',
        changedCodes: ['FR-PRJ-01'],
        createdBy: 'huy',
        createdAt: '2026-11-30T05:00:00Z',
        impact: [],
        systemImpact: [],
        decision: {
          by: 'huy',
          at: '2026-11-30T06:00:00Z',
          approved: false,
          reason: 'Không cần thay đổi lúc này',
        },
      }),
    });
    const decided = await editImpact(t.repo, ACTOR, 'CR-01', []);
    expect(!decided.ok && decided.error.params['reason']).toBe('decided');
  });
});
