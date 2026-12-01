import { describe, expect, it } from 'vitest';

import type { GatePart, GateStatus } from './model.js';
import { C1, C2, inputs, nth, ROLES, signoff, submission } from './sample-records.js';
import { gateStates, stageOpen, stagePart, upstreamGates } from './stage-open.js';
import {
  documentStatus,
  documentStatusResolver,
  gateStatus,
  openCrs,
  type ActiveCr,
  type GateInputs,
} from './state.js';
import { EMPTY_RECORDS } from './store.js';

const REVIEW = { runId: 'r1', flags: [] };
const RETURN = {
  gate: 2,
  submissionSeq: 1,
  by: 'huy',
  signRole: nth(ROLES, 0),
  at: '2026-11-30T01:10:00Z',
  reason: 'Thiếu ví dụ số ở mục 4',
};
const signed1 = ROLES.map((r) => signoff(1, C1, r));
const CR: ActiveCr = {
  code: 'CR-001',
  approvedAt: '2026-11-30T01:45:00Z',
  reopenedGates: [2],
  impactDocs: ['SRS-01'],
};

/** Hồ sơ của một lần nộp đạt, có review, đủ chữ ký trên C1. */
const signedAtC1 = {
  submissions: [submission(1, C1)],
  reviews: new Map([[1, REVIEW]]),
  signoffs: signed1,
};

describe('trạng thái tài liệu: 8 nhánh của mục 4.2 (TSK-043)', () => {
  const cases: [string, GateInputs, string, boolean, string][] = [
    ['1. Hết hiệu lực', inputs(signedAtC1, C1), 'SRS-01', true, 'retired'],
    [
      '2. CR mở lại, lần nộp mới đạt, có review: Chờ ký',
      inputs(
        {
          submissions: [submission(1, C1), submission(2, C2)],
          reviews: new Map([
            [1, REVIEW],
            [2, REVIEW],
          ]),
          signoffs: signed1,
        },
        C2,
        { activeCrs: [CR] },
      ),
      'SRS-01',
      false,
      'awaiting_sign',
    ],
    [
      '2. CR mở lại, chưa nộp lại: Cần cập nhật',
      inputs(signedAtC1, C2, { activeCrs: [CR] }),
      'SRS-01',
      false,
      'needs_update',
    ],
    ['3. Chưa có lần nộp', inputs({}, C1), 'SRS-01', false, 'draft'],
    ['3. Lần nộp không chứa tài liệu', inputs(signedAtC1, C1), 'SRS-02', false, 'draft'],
    [
      '2. CR mở lại, nội dung chưa đổi: Cần cập nhật',
      inputs(signedAtC1, C1, { activeCrs: [CR] }),
      'SRS-01',
      false,
      'needs_update',
    ],
    ['4. Tệp nguồn đổi sau lần nộp', inputs(signedAtC1, C2), 'SRS-01', false, 'draft'],
    [
      '5. Lần nộp không đạt',
      inputs({ submissions: [submission(1, C1, { result: 'fail' })] }, C1),
      'SRS-01',
      false,
      'draft',
    ],
    [
      '5. Bị trả lại',
      inputs(
        {
          submissions: [submission(1, C1)],
          reviews: new Map([[1, REVIEW]]),
          returns: new Map([[1, RETURN]]),
        },
        C1,
      ),
      'SRS-01',
      false,
      'draft',
    ],
    ['6. Đủ chữ ký', inputs(signedAtC1, C1), 'SRS-01', false, 'signed'],
    [
      '7. Có review, chưa đủ chữ ký',
      inputs({ ...signedAtC1, signoffs: signed1.slice(0, 1) }, C1),
      'SRS-01',
      false,
      'awaiting_sign',
    ],
    [
      '8. Đang chạy review',
      inputs({ submissions: [submission(1, C1)] }, C1),
      'SRS-01',
      false,
      'draft',
    ],
  ];
  it.each(cases)('%s', (_name, i, docId, retired, expected) => {
    expect(documentStatus(i, docId, retired)).toBe(expected);
  });

  it('CR không còn mở khi cổng đã được ký lại sau lúc duyệt CR', () => {
    const resigned = inputs(
      {
        submissions: [submission(1, C1), submission(2, C2)],
        reviews: new Map([[2, REVIEW]]),
        signoffs: [...signed1, ...ROLES.map((r) => signoff(2, C2, r))],
      },
      C2,
      { activeCrs: [CR, { ...CR, code: 'CR-002', reopenedGates: [3] }] },
    );
    expect(openCrs(resigned)).toEqual([]);
    expect(documentStatus(resigned, 'SRS-01')).toBe('signed');
    const resolve = documentStatusResolver([resigned], ['SRS-09']);
    expect(resolve({ id: 'SRS-01', stage: 2 })).toBe('signed');
    expect(resolve({ id: 'SRS-09', stage: 2 })).toBe('retired');
    expect(resolve({ id: 'BRD-01', stage: 1 })).toBe('draft');
  });
});

describe('trạng thái cổng: 5 nhánh của mục 4.3 (TSK-043)', () => {
  const cases: [string, GateInputs, boolean, GateStatus][] = [
    ['1. Chưa mở', inputs(signedAtC1, C1), false, 'not_open'],
    ['2. Đã ký', inputs(signedAtC1, C1), true, 'signed'],
    ['2. Chờ ký', inputs({ ...signedAtC1, signoffs: [] }, C1), true, 'awaiting_sign'],
    [
      '2. Mở lại rồi nộp đạt có review: Chờ ký',
      inputs(
        {
          submissions: [submission(1, C1), submission(2, C2)],
          reviews: new Map([[2, REVIEW]]),
          signoffs: signed1,
        },
        C2,
        { activeCrs: [CR] },
      ),
      true,
      'awaiting_sign',
    ],
    ['3. Mở lại', inputs(signedAtC1, C2, { activeCrs: [CR] }), true, 'reopened'],
    [
      '3. Mở lại dù nội dung chưa đổi',
      inputs(signedAtC1, C1, { activeCrs: [CR] }),
      true,
      'reopened',
    ],
    [
      '4. Máy kiểm không đạt',
      inputs({ submissions: [submission(1, C1, { result: 'fail' })] }, C1),
      true,
      'check_failed',
    ],
    [
      '5. Đang soạn: lần nộp không đạt nhưng nội dung đã đổi',
      inputs({ submissions: [submission(1, C1, { result: 'fail' })] }, C2),
      true,
      'drafting',
    ],
    [
      '5. Đang soạn: bị trả lại',
      inputs({ ...signedAtC1, returns: new Map([[1, RETURN]]) }, C1),
      true,
      'drafting',
    ],
    ['5. Đang soạn: chưa nộp', inputs({}, C1), true, 'drafting'],
  ];
  it.each(cases)('%s', (_name, i, open, expected) => {
    expect(gateStatus(i, open)).toBe(expected);
  });
});

describe('mở giai đoạn: 9 dòng của mục 4.7 (TSK-043; BR-COR-01, BR-COR-25)', () => {
  const rows: [number, GatePart, number[]][] = [
    [1, 'whole', []],
    [2, 'whole', [1]],
    [3, 'whole', [2]],
    [4, 'whole', [2]],
    [5, 'whole', [3, 4]],
    [6, 'design', [2]],
    [6, 'execution', [5]],
    [7, 'whole', [6]],
    [8, 'whole', [6]],
  ];
  it.each(rows)(
    'giai đoạn %i phần %s mở khi cổng %j đã ký hoặc không bắt buộc',
    (stage, part, pre) => {
      expect(stageOpen(stage, part, () => true)).toBe(true);
      expect(stageOpen(stage, part, () => false)).toBe(pre.length === 0);
      for (const g of pre) {
        expect(stageOpen(stage, part, (x) => x !== g)).toBe(false);
      }
    },
  );

  it('phần không có và chuỗi phía trước', () => {
    expect(() => stageOpen(2, 'design', () => true)).toThrow(TypeError);
    expect(upstreamGates(1)).toEqual([]);
    expect(upstreamGates(5)).toEqual([1, 2, 3, 4]);
    expect(upstreamGates(7)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(stagePart(6, (g) => g !== 5)).toBe('design');
    expect(stagePart(6, () => true)).toBe('execution');
    expect(stagePart(3, () => true)).toBe('whole');
  });

  it('trạng thái 8 cổng: cổng không bắt buộc không chặn giai đoạn sau', () => {
    const blank = (gate: number, required = true): GateInputs => ({
      gate,
      records: EMPTY_RECORDS(gate),
      contentCommit: C1,
      config: { gate, required, signRoles: required ? ['Chủ sản phẩm'] : [] },
    });
    const g2 = { ...inputs({ ...signedAtC1, signoffs: [] }, C1), gate: 2 };
    const states = gateStates([
      blank(1),
      g2,
      blank(3),
      blank(4, false),
      blank(5),
      blank(6),
      blank(7),
      blank(8),
    ]);
    expect(states.map((s) => s.status)).toEqual([
      'drafting',
      'not_open',
      'not_open',
      'not_open',
      'not_open',
      'not_open',
      'not_open',
      'not_open',
    ]);
    // Cổng 1 không bắt buộc: giai đoạn 2 mở; giai đoạn 3, 4 chờ cổng 2 ký.
    const opened = gateStates([blank(1, false), g2, blank(3), blank(4, false), blank(5)]);
    expect(opened.map((s) => s.status)).toEqual([
      'drafting',
      'awaiting_sign',
      'not_open',
      'not_open',
      'not_open',
    ]);
    // Cổng 2 ký; cổng 4 không bắt buộc nhưng giai đoạn 5 còn chờ cổng 3.
    const g2Signed = inputs(signedAtC1, C1);
    const later = gateStates([blank(1, false), g2Signed, blank(3), blank(4, false), blank(5)]);
    expect(later.map((s) => s.status)).toEqual([
      'drafting',
      'signed',
      'drafting',
      'drafting',
      'not_open',
    ]);
    const g3Signed = { ...inputs(signedAtC1, C1), gate: 3 };
    const five = gateStates([blank(1, false), g2Signed, g3Signed, blank(4, false), blank(5)]);
    expect(nth(five, 4).status).toBe('drafting');
    expect(nth(opened, 1)).toEqual({
      gate: 2,
      status: 'awaiting_sign',
      lastSubmission: 1,
      missingSignRoles: ROLES,
      part: 'whole',
    });
    const reopened = gateStates([blank(1, false), inputs(signedAtC1, C1, { activeCrs: [CR] })]);
    expect(nth(reopened, 1)).toMatchObject({ status: 'reopened', reopenedBy: ['CR-001'] });
  });
});
