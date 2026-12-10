import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFixtureRepo, fixtureFiles } from '../trace/fixture-repo.js';
import type { TempRepo } from '../git/temp-repo.js';
import { defaultGates, type GateConfig } from '../project/model.js';
import { gatePaths } from './model.js';
import { C1, C2, inputs, nth, ROLES, signoff, submission } from './sample-records.js';
import { gateStates, readGateInputs } from './stage-open.js';
import { fullySigned, missingSignRoles, signoffValidity, type GateInputs } from './state.js';
import { EMPTY_RECORDS, writeGateRecords } from './store.js';

const AUTHOR = { name: 'Huy', email: 'huy@example.invalid' };
describe('đủ chữ ký và hiệu lực hồ sơ ký (TSK-043; BR-COR-26, BR-COR-04)', () => {
  it('đủ chữ ký khi mỗi vai trò có hồ sơ cùng commit với lần nộp; một người hai vai trò ký hai hồ sơ', () => {
    const one = inputs(
      { submissions: [submission(1, C1)], signoffs: [signoff(1, C1, nth(ROLES, 0))] },
      C1,
    );
    expect(fullySigned(one, 1)).toBe(false);
    expect(missingSignRoles(one, 1)).toEqual(['Kiến trúc sư']);
    const wrongCommit = inputs(
      {
        submissions: [submission(1, C1)],
        signoffs: ROLES.map((r, k) => signoff(1, k === 0 ? C1 : C2, r)),
      },
      C1,
    );
    expect(fullySigned(wrongCommit, 1)).toBe(false);
    const both = inputs(
      { submissions: [submission(1, C1)], signoffs: ROLES.map((r) => signoff(1, C1, r)) },
      C1,
    );
    expect(fullySigned(both, 1)).toBe(true);
    expect(fullySigned(both, 2)).toBe(false);
    expect(fullySigned({ ...both, config: { gate: 2, required: false, signRoles: [] } }, 1)).toBe(
      false,
    );
  });

  it('cổng 8: một vai trò ký thì vẫn Chờ ký; đủ Vận hành và Đơn vị nghiệp vụ thì Đã ký (TSK-169)', () => {
    const gate8 = defaultGates().find((g) => g.gate === 8);
    if (gate8 === undefined) throw new Error('cổng 8');
    expect(gate8.signRoles).toEqual(['Vận hành', 'Đơn vị nghiệp vụ']);
    const sub = { ...submission(1, C1), gate: 8 };
    const sign = (role: string) => ({ ...signoff(1, C1, role), gate: 8 });
    const one = inputs({ submissions: [sub], signoffs: [sign('Vận hành')] }, C1, {
      gate: 8,
      config: gate8,
    });
    expect(fullySigned(one, 1)).toBe(false);
    expect(missingSignRoles(one, 1)).toEqual(['Đơn vị nghiệp vụ']);
    const two = inputs(
      { submissions: [sub], signoffs: [sign('Vận hành'), sign('Đơn vị nghiệp vụ')] },
      C1,
      { gate: 8, config: gate8 },
    );
    expect(fullySigned(two, 1)).toBe(true);
  });

  it('hồ sơ ký có hiệu lực, hết hiệu lực khi nội dung đổi, bị thay thế khi lần nộp mới đủ chữ ký', () => {
    const subs = [submission(1, C1), submission(2, C2)];
    const first = ROLES.map((r) => signoff(1, C1, r));
    const atC1 = inputs({ submissions: subs.slice(0, 1), signoffs: first }, C1);
    expect(signoffValidity(atC1, nth(first, 0))).toBe('valid');
    expect(signoffValidity({ ...atC1, contentCommit: C2 }, nth(first, 0))).toBe('invalid');
    // Sửa theo CR Đã duyệt mở lại cổng: hồ sơ giữ hiệu lực (FR-GAT-16, câu cuối).
    const underCr = {
      ...atC1,
      contentCommit: C2,
      activeCrs: [
        {
          code: 'CR-01',
          approvedAt: '2099-01-01T00:00:00Z',
          reopenedGates: [atC1.gate],
          impactDocs: [],
        },
      ],
    };
    expect(signoffValidity(underCr, nth(first, 0))).toBe('valid');
    const second = ROLES.map((r) => signoff(2, C2, r));
    const atC2 = inputs({ submissions: subs, signoffs: [...first, ...second] }, C2);
    expect(signoffValidity(atC2, nth(first, 0))).toBe('superseded');
    expect(signoffValidity(atC2, nth(second, 1))).toBe('valid');
    // Lần nộp mới chưa đủ chữ ký thì hồ sơ cũ chỉ hết hiệu lực.
    const half = inputs({ submissions: subs, signoffs: [...first, nth(second, 0)] }, C2);
    expect(signoffValidity(half, nth(first, 0))).toBe('invalid');
  });
});

describe('commit nội dung trên repo thật (TSK-043)', () => {
  let t: TempRepo & { readonly head: string };
  beforeEach(async () => {
    t = await createFixtureRepo('clean');
  });
  afterEach(() => t.dispose());

  const project = { gates: [{ gate: 2, required: true, signRoles: ['Chủ sản phẩm'] }] };

  it('commit chỉ thêm hồ sơ ký không làm chữ ký hết hiệu lực; sửa tệp nguồn thì hết hiệu lực', async () => {
    const sign = signoff(1, t.head, 'Chủ sản phẩm');
    await writeGateRecords(t.repo, {
      records: [
        { path: gatePaths.submission(2, 1), value: submission(1, t.head) },
        { path: gatePaths.review(2, 1), value: { runId: 'r1', flags: [] } },
        { path: gatePaths.signoff(2, 1, 'Chủ sản phẩm'), value: sign },
      ],
      message: 'Nộp và ký',
      action: 'gate.sign',
      author: AUTHOR,
    });
    const after = await readGateInputs(t.repo, 'HEAD', project);
    if (!after.ok) throw new Error(after.error.code);
    const g2 = nth(after.value, 1);
    expect(g2.contentCommit).toBe(t.head);
    expect(g2.records.signoffs).toHaveLength(1);
    expect(signoffValidity(g2, sign)).toBe('valid');
    // Tệp của giai đoạn khác đổi: cổng 2 không bị ảnh hưởng.
    const brd = 'docs/BRD/brd-01.vi.md';
    await t.write({ [brd]: `${fixtureFiles('clean')[brd]}\nThêm.\n` });
    const other = await readGateInputs(t.repo, 'HEAD', project);
    expect(other.ok && signoffValidity(nth(other.value, 1), sign)).toBe('valid');
    const srs = 'docs/SRS/srs-01.vi.md';
    await t.write({ [srs]: `${fixtureFiles('clean')[srs]}\nThêm.\n` });
    const edited = await readGateInputs(t.repo, 'HEAD', project);
    if (!edited.ok) throw new Error(edited.error.code);
    expect(nth(edited.value, 1).contentCommit).not.toBe(t.head);
    expect(signoffValidity(nth(edited.value, 1), sign)).toBe('invalid');
    expect(nth(edited.value, 1).config?.signRoles).toEqual(['Chủ sản phẩm']);
    expect(nth(edited.value, 0).config).toBeUndefined();
  });
});

describe('mức rủi ro quyết định cổng bắt buộc (TSK-158; FR-PRJ-10, BR-COR-01)', () => {
  const blankAt = (config: GateConfig): GateInputs => ({
    gate: config.gate,
    records: EMPTY_RECORDS(config.gate),
    contentCommit: C1,
    config,
  });
  const signedGate2 = (config: GateConfig): GateInputs => ({
    gate: 2,
    records: {
      ...EMPTY_RECORDS(2),
      submissions: [submission(1, C1)],
      reviews: new Map([[1, { runId: 'r1', flags: [] }]]),
      signoffs: config.signRoles.map((r) => signoff(1, C1, r)),
    },
    contentCommit: C1,
    config,
  });

  it('mức Thấp: cổng 1 không bắt buộc, giai đoạn 3 mở khi cổng 2 Đã ký và cổng 3, 4 không chặn giai đoạn 5', () => {
    const gates = defaultGates('low');
    expect(gates.filter((g) => g.required).map((g) => g.gate)).toEqual([2, 5, 6]);
    const before = gateStates(gates.map(blankAt));
    expect(before.map((s) => s.status).slice(0, 3)).toEqual(['drafting', 'drafting', 'not_open']);
    const after = gateStates(gates.map((g) => (g.gate === 2 ? signedGate2(g) : blankAt(g))));
    expect(after.map((s) => s.status)).toEqual([
      'drafting',
      'signed',
      'drafting',
      'drafting',
      'drafting',
      'drafting',
      'not_open',
      'not_open',
    ]);
  });

  it('mức Cao: cổng 1 chưa ký thì giai đoạn 2 chưa mở; mức Trung bình gộp vai trò ký cổng 7', () => {
    const high = defaultGates('high');
    expect(high.every((g) => g.required)).toBe(true);
    const states = gateStates(high.map(blankAt));
    expect(states.map((s) => s.status).slice(0, 3)).toEqual(['drafting', 'not_open', 'not_open']);
    expect(high.find((g) => g.gate === 7)?.signRoles).toEqual(['Vận hành', 'An toàn thông tin']);
    expect(defaultGates('medium').find((g) => g.gate === 7)?.signRoles).toEqual(['Vận hành']);
    expect(defaultGates('medium').every((g) => g.required)).toBe(true);
  });
});
