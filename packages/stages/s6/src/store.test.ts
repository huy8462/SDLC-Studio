import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { parseYamlValue } from '@sdlc-studio/core/kernel';
import { createTempRepo } from '@sdlc-studio/core/testing';
import { describe, expect, it } from 'vitest';

import {
  BR_THRESHOLD_SCHEMA,
  EDIT_REASON_MAX,
  EDIT_REASON_MIN,
  EXPECTED_EDIT_CONTRACT_FIELDS,
  EXPECTED_EDIT_SCHEMA,
  FIELDS,
  TC_APPROVAL_SCHEMA,
  validateExpectedEdit,
  type BrThreshold,
  type ExpectedEdit,
  type TestCaseApproval,
} from './model.js';
import {
  appendExpectedEdit,
  EMPTY_S6_DATA,
  formatBrThresholds,
  formatTcApproval,
  readS6Data,
  S6_FILES,
  s6DataFrom,
  s6File,
  thresholdOf,
  upsertThreshold,
} from './store.js';

const spec = parseYamlValue(
  readFileSync(
    fileURLToPath(new URL('../../../../docs/DDD/api/openapi.yaml', import.meta.url)),
    'utf8',
  ),
);
const schemas = (spec.ok ? spec.value : {}) as {
  components: {
    schemas: Record<
      string,
      { properties: Record<string, { type?: string; pattern?: string }>; required?: string[] }
    >;
  };
};

const C1 = 'a'.repeat(40);
const C2 = 'b'.repeat(40);

const EDIT: ExpectedEdit = {
  tc: 'TC-S4-214',
  commit: C2,
  oldValue: 'Hiện «Cần nhập nhận xét»',
  newValue: 'Hiện «Cần nhập nội dung nhận xét»; không lưu',
  reason: 'Khớp bảng ERR của SRS-04',
  editedBy: 'u-thu-ha',
  editedAt: '2026-11-26T10:02:00Z',
};

const APPROVAL: TestCaseApproval = {
  approvedBy: 'u-minh-an',
  approvedAt: '2026-11-25T08:30:00Z',
  commit: C1,
  expectedEdits: [EDIT, { tc: 'TC-S1-003', commit: C2, oldValue: '', newValue: 'Gắn cờ: 91 ngày' }],
};

/** Ví dụ của BR-S6-21: BR-S1-21 có một ngưỡng (90 ngày), không có ngoại lệ. */
const THRESHOLDS: BrThreshold[] = [
  { br: 'BR-S1-21', G: 1, N: 0, note: 'Một ngưỡng 90 ngày' },
  { br: 'BR-COR-25', G: 0, N: 2 },
];

describe('lược đồ dữ liệu giai đoạn 6 khớp openapi.yaml (TSK-105)', () => {
  it('TestCaseApproval', () => {
    const theirs = schemas.components.schemas['TestCaseApproval'];
    const props = Object.keys(theirs?.properties ?? {});
    expect([...FIELDS.TestCaseApproval]).toEqual(props);
    expect(Object.keys(TC_APPROVAL_SCHEMA.properties)).toEqual(props);
    expect([...TC_APPROVAL_SCHEMA.required].sort()).toEqual([...(theirs?.required ?? [])].sort());
    expect(TC_APPROVAL_SCHEMA.properties.commit.pattern).toBe(
      theirs?.properties['commit']?.pattern,
    );
  });

  it('ExpectedEdit: bốn thuộc tính của hợp đồng đứng đầu, phần thêm không bắt buộc', () => {
    const theirs = schemas.components.schemas['ExpectedEdit'];
    const props = Object.keys(theirs?.properties ?? {});
    expect([...EXPECTED_EDIT_CONTRACT_FIELDS]).toEqual(props);
    expect(FIELDS.ExpectedEdit.slice(0, props.length)).toEqual(props);
    expect(Object.keys(EXPECTED_EDIT_SCHEMA.properties)).toEqual([...FIELDS.ExpectedEdit]);
    expect([...EXPECTED_EDIT_SCHEMA.required].sort()).toEqual([...(theirs?.required ?? [])].sort());
    // Mẫu mã TC của gói là con của mẫu mã chung trong hợp đồng.
    const contract = new RegExp(theirs?.properties['tc']?.pattern ?? '$^');
    for (const tc of ['TC-S6-001', 'TC-0213', 'TC-PRJ-12.1']) {
      expect(new RegExp(EXPECTED_EDIT_SCHEMA.properties.tc.pattern).test(tc), tc).toBe(true);
      expect(contract.test(tc), tc).toBe(true);
    }
    expect(Object.keys(BR_THRESHOLD_SCHEMA.properties)).toEqual([...FIELDS.BrThreshold]);
  });
});

describe('đọc ghi dữ liệu giai đoạn 6 (TSK-105)', () => {
  it('chưa có tệp nào: chưa duyệt, bảng ngưỡng rỗng', () => {
    expect(s6DataFrom(new Map())).toEqual({ ok: true, value: EMPTY_S6_DATA });
  });

  it('ghi rồi đọc lại tại commit giữ nguyên dữ liệu và văn bản', async () => {
    const t = await createTempRepo();
    try {
      const approvalText = formatTcApproval(APPROVAL);
      const thresholdsText = formatBrThresholds(THRESHOLDS);
      const head = await t.write({
        [S6_FILES.approval]: approvalText,
        [S6_FILES.thresholds]: thresholdsText,
        'docs/TEST/_data/test-data/khach-hang.yaml': 'sample: true\n',
        '.sdlc/stages/S6/runs/RUN-001.yaml': 'x: 1\n',
      });
      const read = await readS6Data(t.repo, head);
      if (!read.ok) throw new Error(JSON.stringify(read.error));
      expect(read.value.data).toEqual({ approval: APPROVAL, thresholds: THRESHOLDS });
      expect(Object.keys(read.value.blobs).sort()).toEqual(['approval', 'thresholds']);
      // Đọc rồi ghi lại cho đúng văn bản đã ghi.
      expect(formatTcApproval(read.value.data.approval ?? APPROVAL)).toBe(approvalText);
      expect(formatBrThresholds(read.value.data.thresholds)).toBe(thresholdsText);
      expect(thresholdsText).toBe(
        'items:\n' +
          '- br: BR-S1-21\n  G: 1\n  N: 0\n  note: Một ngưỡng 90 ngày\n' +
          '- br: BR-COR-25\n  G: 0\n  N: 2\n',
      );
    } finally {
      t.dispose();
    }
  });

  it('commit chưa có bản ghi duyệt: approval là undefined, blob chỉ của tệp có mặt', async () => {
    const t = await createTempRepo();
    try {
      const head = await t.write({ [S6_FILES.thresholds]: formatBrThresholds(THRESHOLDS) });
      const read = await readS6Data(t.repo, head);
      if (!read.ok) throw new Error(JSON.stringify(read.error));
      expect(read.value.data.approval).toBeUndefined();
      expect(Object.keys(read.value.blobs)).toEqual(['thresholds']);
      const bad = await t.write({ [S6_FILES.approval]: 'approvedBy: [\n' });
      const r2 = await readS6Data(t.repo, bad);
      expect(!r2.ok && [r2.error.code, r2.error.params['file']]).toEqual([
        'ERR-TRC-01',
        S6_FILES.approval,
      ]);
    } finally {
      t.dispose();
    }
  });

  it('sai lược đồ là ERR-TRC-01 kèm tên tệp', () => {
    const cases: [string, unknown][] = [
      [S6_FILES.approval, { ...APPROVAL, commit: 'abc' }],
      [S6_FILES.approval, { ...APPROVAL, approvedAt: '25/11/2026' }],
      [S6_FILES.approval, { approvedBy: 'u', approvedAt: APPROVAL.approvedAt, commit: C1 }],
      [S6_FILES.approval, { ...APPROVAL, expectedEdits: [{ ...EDIT, tc: 'FR-S6-01' }] }],
      [S6_FILES.approval, { ...APPROVAL, expectedEdits: [{ ...EDIT, extra: 1 }] }],
      [S6_FILES.thresholds, { items: [{ br: 'BR-S1-21', G: -1, N: 0 }] }],
      [S6_FILES.thresholds, { items: [{ br: 'BR-S1-21', G: 1.5, N: 0 }] }],
      [S6_FILES.thresholds, { items: [{ br: 'FR-S1-21', G: 1, N: 0 }] }],
      [S6_FILES.thresholds, { items: [{ br: 'BR-S1-21', g: 1, n: 0 }] }],
      [S6_FILES.thresholds, [{ br: 'BR-S1-21', G: 1, N: 0 }]],
    ];
    for (const [file, value] of cases) {
      const r = s6DataFrom(new Map([[file, value]]));
      expect(!r.ok && [r.error.code, r.error.params['file']], JSON.stringify(value)).toEqual([
        'ERR-TRC-01',
        file,
      ]);
    }
  });

  it('một BR có hai dòng ngưỡng là ERR-TRC-01', () => {
    const r = s6DataFrom(
      new Map([[S6_FILES.thresholds, { items: [THRESHOLDS[0], { br: 'BR-S1-21', G: 2, N: 0 }] }]]),
    );
    expect(!r.ok && r.error.params['reason']).toMatch(/BR-S1-21 lặp lại/);
  });

  it(`lý do sửa kết quả mong đợi từ ${EDIT_REASON_MIN} đến ${EDIT_REASON_MAX} ký tự`, () => {
    const at = (n: number) => validateExpectedEdit({ ...EDIT, reason: 'ă'.repeat(n) }).ok;
    expect([at(EDIT_REASON_MIN - 1), at(EDIT_REASON_MIN)]).toEqual([false, true]);
    expect([at(EDIT_REASON_MAX), at(EDIT_REASON_MAX + 1)]).toEqual([true, false]);
  });

  it('thêm lần sửa vào cuối lịch sử, không đổi bản ghi cũ', () => {
    const next = appendExpectedEdit(APPROVAL, { ...EDIT, newValue: 'Mới' });
    expect(next.expectedEdits.map((e) => e.newValue)).toEqual([
      EDIT.newValue,
      'Gắn cờ: 91 ngày',
      'Mới',
    ]);
    expect(APPROVAL.expectedEdits).toHaveLength(2);
    expect({ ...next, expectedEdits: [] }).toEqual({ ...APPROVAL, expectedEdits: [] });
  });

  it('đặt ngưỡng: thay tại chỗ hoặc thêm vào cuối', () => {
    const replaced = upsertThreshold(THRESHOLDS, { br: 'BR-S1-21', G: 2, N: 1 });
    expect(replaced.map((x) => x.br)).toEqual(['BR-S1-21', 'BR-COR-25']);
    expect(thresholdOf(replaced, 'BR-S1-21')).toEqual({ br: 'BR-S1-21', G: 2, N: 1 });
    const added = upsertThreshold(THRESHOLDS, { br: 'BR-S6-21', G: 1, N: 0 });
    expect(added.map((x) => x.br)).toEqual(['BR-S1-21', 'BR-COR-25', 'BR-S6-21']);
    expect(thresholdOf(THRESHOLDS, 'BR-S6-21')).toBeUndefined();
  });

  it('tệp cho lời gọi commit', () => {
    expect(s6File('approval', 'x')).toEqual({ path: S6_FILES.approval, content: 'x' });
    expect(s6File('thresholds', 'y', 'f'.repeat(40))).toEqual({
      path: 'docs/TEST/_data/br-thresholds.yaml',
      content: 'y',
      baseBlobHash: 'f'.repeat(40),
    });
    expect(S6_FILES.approval).toBe('.sdlc/stages/S6/tc-approval.yaml');
  });
});
