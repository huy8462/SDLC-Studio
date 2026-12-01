import {
  buildGateSnapshot,
  collectForGate,
  COR_CHECKS,
  createRegistry,
  gateResult,
  NOT_COLLECTED,
  runGate,
  type CheckResult,
  type GateSnapshot,
} from '@sdlc-studio/core/gate';
import { FakeClock } from '@sdlc-studio/core/kernel';
import { createTempRepo, TEST_AUTHOR, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  approvalFlags,
  brReviewItems,
  expectedValues,
  formatDesignStats,
  isTranslationText,
  S6_CHECKS,
  s6DesignStats,
  TC_APPROVAL_KIND,
} from './checks.js';
import { coverageOf, coverageSummary, s6ViewOf } from './coverage.js';
import { S6_EXEC_KIND } from './exec-checks.js';
import { s6Pack } from './pack.js';
import { readTestCases } from './rules.js';
import { formatBrThresholds, formatTcApproval, S6_FILES } from './store.js';

const registry = createRegistry(S6_CHECKS);
const clock = new FakeClock('2026-12-01T08:00:00Z');

const head = (id: string, type: string, stage: number, title: string, extra = '') => `---
sdlc: 1
id: ${id}
type: ${type}
stage: ${stage}
title: ${title}
language: vi
version: "0.1"${extra}
---
# ${title}
`;

const SRS_PATH = 'docs/SRS/SRS-MAU.vi.md';
const TEST_PATH = 'docs/TEST/test-case-mau.vi.md';

const SRS = `${head('SRS-MAU', 'SRS', 2, 'SRS mẫu')}
## 1. Chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | Ưu tiên | Pha |
|---|---|---|---|
| FR-AB-01 | Hệ thống chặn giao dịch theo BR-AB-21 và tính phí theo BR-AB-23 | Bắt buộc | 1 |
| FR-AB-02 | Hệ thống xuất báo cáo theo BR-AB-22 | Nên có | 3 |

## 2. Quy tắc nghiệp vụ

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-AB-21 | Chặn giao dịch lớn | Phạm vi: mọi giao dịch. KHI số tiền lớn hơn 100 THÌ giao dịch bị chặn. NGOẠI LỆ: khách nội bộ | Ví dụ: 100 không chặn, 101 chặn |
| BR-AB-22 | Báo cáo | KHI người dùng bấm xuất THÌ tạo tệp | |
| BR-AB-23 | Phí | KHI tính phí THÌ phí = A × B | |

Ví dụ số:

\`\`\`sdlc-example
br: BR-AB-23
expression: A × B
variables: {A: 2, B: 3}
rounding: none
decimals: 0
result: "6"
\`\`\`

## 3. Màn hình

<!-- sdlc:table declares=SCR -->
| Mã | Tên | FR |
|---|---|---|
| SCR-01 | Giao dịch | FR-AB-01 |

## 4. API

<!-- sdlc:table declares=API -->
| Mã | Tên | FR |
|---|---|---|
| API-01 | Lưu giao dịch | FR-AB-01 |

### 4.1. API-01 Lưu giao dịch

| Mục | Nội dung |
|---|---|
| Đầu vào | Số tiền |
| Mã lỗi | ERR-AB-01 |

## 5. Mã lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện phát sinh | Thông báo |
|---|---|---|
| ERR-AB-01 | Số tiền trống | Chưa nhập số tiền |
`;

interface Row {
  code: string;
  src: string;
  data: string;
  expected: string;
  kind: string;
  run?: string;
}

const ROWS: readonly Row[] = [
  {
    code: 'TC-AB-001',
    src: 'FR-AB-01, BR-AB-21',
    data: 'Số tiền 50',
    expected: 'Lưu được',
    kind: 'Thuận',
  },
  { code: 'TC-AB-002', src: 'BR-AB-21', data: 'Số tiền 100', expected: 'Không chặn', kind: 'Biên' },
  { code: 'TC-AB-003', src: 'BR-AB-21', data: 'Số tiền 101', expected: 'Bị chặn', kind: 'Biên' },
  {
    code: 'TC-AB-004',
    src: 'BR-AB-21',
    data: 'Khách nội bộ, 500',
    expected: 'Không chặn',
    kind: 'Ngoại lệ',
  },
  { code: 'TC-AB-005', src: 'BR-AB-23', data: 'A = 2, B = 3', expected: 'Phí 6', kind: 'Ví dụ số' },
  {
    code: 'TC-AB-006',
    src: 'SCR-01, API-01, BR-AB-22',
    data: 'Thiếu số tiền',
    expected: 'Báo ERR-AB-01',
    kind: 'API',
    run: 'Thủ công',
  },
];

function testDoc(rows: readonly Row[] = ROWS): string {
  return `${head('TEST-MAU', 'TEST', 6, 'Test case mẫu')}
## 1. Test case

<!-- sdlc:table declares=TC -->
| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |
|---|---|---|---|---|---|---|---|---|
${rows
  .map(
    (r) =>
      `| ${r.code} | ${r.src} | Đã đăng nhập | ${r.data} | Gửi giao dịch | ${r.expected} | ${r.kind} | ${r.run ?? 'Tự động'} | Bắt buộc |`,
  )
  .join('\n')}
`;
}

let t: TempRepo;

beforeEach(async () => {
  t = await createTempRepo();
});

afterEach(() => {
  t.dispose();
});

async function snapshotOf(content: Record<string, string>): Promise<GateSnapshot> {
  await t.write(content);
  const snap = await buildGateSnapshot(t.repo, 'HEAD', 6);
  if (!snap.ok) throw new Error(JSON.stringify(snap.error));
  return snap.value;
}

const run = (snap: GateSnapshot, currentPhase = 2) =>
  runGate(snap, { gate: 6, currentPhase, domain: {} }, registry);

const byCode = (rs: readonly CheckResult[]) => new Map(rs.map((r) => [r.check, r]));
const messages = (rs: readonly CheckResult[], code: string) =>
  byCode(rs)
    .get(code)
    ?.violations.map((x) => x.message) ?? [];

describe('CHK-S6 phần thiết kế test', () => {
  it('bộ TC đủ: CHK-S6-01, 02, 10 đạt; CHK-S6-11 thống kê; CHK-S6-08 cần thu thập', async () => {
    const snap = await snapshotOf({ [SRS_PATH]: SRS, [TEST_PATH]: testDoc() });
    const rs = run(snap);
    expect(rs.map((r) => r.check)).toEqual([
      'CHK-S6-01',
      'CHK-S6-02',
      'CHK-S6-03',
      'CHK-S6-04',
      'CHK-S6-05',
      'CHK-S6-06',
      'CHK-S6-07',
      'CHK-S6-08',
      'CHK-S6-09',
      'CHK-S6-10',
      'CHK-S6-11',
    ]);
    const r = byCode(rs);
    expect(r.get('CHK-S6-01')).toMatchObject({ kind: 'block', outcome: 'pass', violations: [] });
    expect(r.get('CHK-S6-02')).toMatchObject({ kind: 'block', outcome: 'pass', violations: [] });
    // BR của đợt 2: BR-AB-21, BR-AB-23 (FR-AB-01, pha 1); BR-AB-22 nối với FR-AB-02 (pha 3).
    expect(r.get('CHK-S6-10')).toMatchObject({ kind: 'flag', outcome: 'pass', value: '2' });
    expect(r.get('CHK-S6-11')).toMatchObject({
      kind: 'stat',
      outcome: 'stat',
      value:
        'TC 6; theo loại: thuận 1, biên 2, ngoại lệ 1, ví dụ số 1, API 1; theo cách chạy: tự động 5, thủ công 1; ' +
        'tỷ lệ đạt, số DEF theo mức và trạng thái, số lỗi lọt: chưa có đợt chạy SIT',
    });
    expect(messages(rs, 'CHK-S6-08')).toEqual([`${NOT_COLLECTED} (${TC_APPROVAL_KIND})`]);
    // CHK của phần SIT, UAT cần hàm thu thập `s6-exec` (exec-checks.test.ts).
    expect(messages(rs, 'CHK-S6-03')).toEqual([`${NOT_COLLECTED} (${S6_EXEC_KIND})`]);
    const design = ['CHK-S6-01', 'CHK-S6-02', 'CHK-S6-08', 'CHK-S6-10', 'CHK-S6-11'];
    expect(gateResult(rs.filter((x) => design.includes(x.check)))).toBe('pass');
  });

  it('CHK-S6-01: FR không có TC; BR dưới 1 + 2 × G + N; bảng thiếu cột Yêu cầu nguồn', async () => {
    const rows = ROWS.filter((r) => r.code !== 'TC-AB-004').map((r) =>
      r.code === 'TC-AB-001' ? { ...r, src: 'BR-AB-21' } : r,
    );
    const snap = await snapshotOf({ [SRS_PATH]: SRS, [TEST_PATH]: testDoc(rows) });
    const rs = run(snap);
    expect(byCode(rs).get('CHK-S6-01')?.violations).toEqual([
      expect.objectContaining({
        check: 'CHK-S6-01',
        code: 'FR-AB-01',
        docId: 'SRS-MAU',
        line: 17,
        message: 'FR-AB-01 chưa có TC nào liên kết lên (BR-S6-01)',
      }),
      expect.objectContaining({
        code: 'BR-AB-21',
        message: 'BR-AB-21 có 3 TC, cần tối thiểu 1 + 2 × 1 + 1 = 4 (BR-S6-21)',
      }),
    ]);
    expect(gateResult(rs)).toBe('fail');
    // Ở đợt 3, FR-AB-02 và BR-AB-22 (qua FR-AB-02) vào đợt; BR-AB-22 có TC-AB-006.
    const later = messages(run(snap, 3), 'CHK-S6-01');
    expect(later).toContain('FR-AB-02 chưa có TC nào liên kết lên (BR-S6-01)');
    expect(later.some((m) => m.startsWith('BR-AB-22'))).toBe(false);

    const noSource = testDoc().replace('| Mã | Yêu cầu nguồn |', '| Mã | Nguồn khác |');
    const snap2 = await snapshotOf({ [TEST_PATH]: noSource });
    // Vi phạm sắp theo tài liệu rồi dòng: SRS-MAU trước TEST-MAU.
    expect(messages(run(snap2), 'CHK-S6-01')).toEqual([
      'FR-AB-01 chưa có TC nào liên kết lên (BR-S6-01)',
      'BR-AB-21 chưa có TC nào liên kết lên; cần tối thiểu 1 + 2 × 1 + 1 = 4 (BR-S6-21)',
      'BR-AB-23 chưa có TC nào liên kết lên; cần tối thiểu 1 + 2 × 0 + 0 = 1 (BR-S6-21)',
      'Bảng TC thiếu cột "Yêu cầu nguồn": TC của bảng không liên kết lên FR, BR, SCR, API nào',
    ]);
  });

  it('CHK-S6-01 dùng G, N người soạn sửa trong br-thresholds.yaml; tệp sai lược đồ thì CHK không chạy được', async () => {
    const rows = ROWS.filter((r) => r.code !== 'TC-AB-004');
    const snap = await snapshotOf({
      [SRS_PATH]: SRS,
      [TEST_PATH]: testDoc(rows),
      [S6_FILES.thresholds]: formatBrThresholds([
        { br: 'BR-AB-21', G: 1, N: 0, note: 'Khách nội bộ không thuộc đợt' },
      ]),
    });
    expect(byCode(run(snap)).get('CHK-S6-01')?.outcome).toBe('pass');
    const snap2 = await snapshotOf({
      [S6_FILES.thresholds]: 'items:\n  - br: BR-AB-21\n    G: -1\n    N: 0\n',
    });
    expect(messages(run(snap2), 'CHK-S6-01')[0]).toMatch(
      /^CHK không chạy được: docs\/TEST\/_data\/br-thresholds\.yaml/,
    );
  });

  it('CHK-S6-02: ví dụ số chưa có TC chép đúng biến và kết quả', async () => {
    const rows = ROWS.map((r) => (r.code === 'TC-AB-005' ? { ...r, data: 'A = 2, B = 4' } : r));
    const snap = await snapshotOf({ [SRS_PATH]: SRS, [TEST_PATH]: testDoc(rows) });
    expect(byCode(run(snap)).get('CHK-S6-02')?.violations).toEqual([
      expect.objectContaining({
        code: 'BR-AB-23',
        docId: 'SRS-MAU',
        line: 31,
        message:
          'BR-AB-23, ví dụ A = 2, B = 3 cho kết quả 6: chưa có TC loại "ví dụ số" liên kết tới BR-AB-23 chép đúng biến và kết quả (TC-AB-005 thiếu B = 3)',
      }),
    ]);
    const asPositive = ROWS.map((r) => (r.code === 'TC-AB-005' ? { ...r, kind: 'Thuận' } : r));
    const snap2 = await snapshotOf({ [TEST_PATH]: testDoc(asPositive) });
    expect(messages(run(snap2), 'CHK-S6-02')).toHaveLength(1);
  });

  it('CHK-S6-10: BR có ngưỡng mà thiếu TC biên bị gắn cờ; đầu vào của tác tử review', async () => {
    const rows = ROWS.map((r) => (r.code === 'TC-AB-003' ? { ...r, kind: 'Thuận' } : r));
    const snap = await snapshotOf({ [SRS_PATH]: SRS, [TEST_PATH]: testDoc(rows) });
    const r = byCode(run(snap)).get('CHK-S6-10');
    expect(r).toMatchObject({ kind: 'flag', outcome: 'fail', value: '2' });
    expect(r?.violations.map((x) => x.message)).toEqual([
      'BR-AB-21 có 1 ngưỡng (lớn hơn 100) nhưng chỉ 1 TC loại biên; cần 2: mỗi ngưỡng một TC tại đúng giá trị ngưỡng và một TC tại giá trị kề ngưỡng',
    ]);
    const items = brReviewItems(snap, 2);
    expect(items.map((i) => [i.br, i.G, i.N, i.minimum, i.tcs.map((x) => x.code)])).toEqual([
      ['BR-AB-21', 1, 1, 4, ['TC-AB-001', 'TC-AB-002', 'TC-AB-003', 'TC-AB-004']],
      ['BR-AB-23', 0, 0, 1, ['TC-AB-005']],
    ]);
    expect(items[0]?.name).toBe('Chặn giao dịch lớn');
  });
});

describe('ma trận độ phủ (FR-S6-06)', () => {
  it('mỗi FR, BR, SCR, API của đợt: số TC, số tối thiểu, mã chưa có TC', async () => {
    const rows = ROWS.filter((r) => r.code !== 'TC-AB-006');
    const snap = await snapshotOf({ [SRS_PATH]: SRS, [TEST_PATH]: testDoc(rows) });
    const cov = coverageOf(snap, 2);
    if (!cov.ok) throw new Error(cov.error.code);
    expect(cov.value.map((r) => [r.code, r.kind, r.tcCount, r.minimum ?? null, r.missing])).toEqual(
      [
        ['FR-AB-01', 'FR', 1, null, false],
        ['BR-AB-21', 'BR', 4, 4, false],
        ['BR-AB-23', 'BR', 1, 1, false],
        ['SCR-01', 'SCR', 0, null, true],
        ['API-01', 'API', 0, 2, true],
      ],
    );
    expect(cov.value[1]).toMatchObject({
      tcs: ['TC-AB-001', 'TC-AB-002', 'TC-AB-003', 'TC-AB-004'],
      docId: 'SRS-MAU',
      phase: 1,
      belowMinimum: false,
    });
    expect(cov.value[0]?.lastResult).toBeUndefined();
    expect(coverageSummary(cov.value)).toEqual({
      FR: { covered: 1, total: 1 },
      BR: { covered: 2, total: 2 },
      SCR: { covered: 0, total: 1 },
      API: { covered: 0, total: 1 },
    });
    const all = coverageOf(snap, 3);
    expect(all.ok && all.value.map((r) => r.code)).toContain('BR-AB-22');
  });
});

describe('CHK-S6-08: sửa kết quả mong đợi sau khi duyệt (BR-S6-05)', () => {
  const pack = s6Pack();
  const gateWithCollect = async () => {
    const c = await collectForGate(t.repo, 6, registry, pack.collectors, TEST_AUTHOR, { clock });
    if (!c.ok) throw new Error(JSON.stringify(c.error));
    const snap = await buildGateSnapshot(t.repo, 'HEAD', 6);
    if (!snap.ok) throw new Error(JSON.stringify(snap.error));
    return byCode(run(snap.value)).get('CHK-S6-08');
  };

  it('chưa duyệt: một điểm gắn cờ', async () => {
    await t.write({ [SRS_PATH]: SRS, [TEST_PATH]: testDoc() });
    expect(await gateWithCollect()).toMatchObject({
      kind: 'flag',
      outcome: 'fail',
      violations: [expect.objectContaining({ message: 'Bộ test case chưa được duyệt (FR-S6-19)' })],
    });
  });

  it('đã duyệt, không sửa: đạt; sửa có ghi lịch sử và sửa bằng đường khác đều bị gắn cờ', async () => {
    const approved = await t.write({ [SRS_PATH]: SRS, [TEST_PATH]: testDoc() });
    const approval = {
      approvedBy: 'lan',
      approvedAt: '2026-12-01T08:00:00Z',
      commit: approved,
      expectedEdits: [],
    };
    await t.write({ [S6_FILES.approval]: formatTcApproval(approval) });
    expect(await gateWithCollect()).toMatchObject({ outcome: 'pass', violations: [] });

    // TC-AB-002 sửa qua editExpectedResult (có lịch sử); TC-AB-003 sửa thẳng tệp.
    const rows = ROWS.map((r) =>
      r.code === 'TC-AB-002'
        ? { ...r, expected: 'Bị chặn' }
        : r.code === 'TC-AB-003'
          ? { ...r, expected: 'Không chặn' }
          : r,
    );
    const edited = await t.write({ [TEST_PATH]: testDoc(rows) });
    await t.write({
      [S6_FILES.approval]: formatTcApproval({
        ...approval,
        expectedEdits: [
          {
            tc: 'TC-AB-002',
            commit: edited,
            oldValue: 'Không chặn',
            newValue: 'Bị chặn',
            reason: 'Sửa theo ngưỡng mới của BR',
          },
        ],
      }),
    });
    const r = await gateWithCollect();
    expect(r?.violations.map((x) => [x.code, x.message])).toEqual([
      [
        'TC-AB-002',
        'TC-AB-002: kết quả mong đợi sửa sau khi duyệt (BR-S6-05): cũ "Không chặn", mới "Bị chặn"; BR nguồn: BR-AB-21 (Chặn giao dịch lớn); lý do: Sửa theo ngưỡng mới của BR',
      ],
      [
        'TC-AB-003',
        `TC-AB-003: kết quả mong đợi khác giá trị lúc duyệt (commit ${approved.slice(0, 12)}) mà không có lần sửa nào ghi lý do: lúc duyệt "Bị chặn", hiện tại "Không chặn"; BR nguồn: BR-AB-21 (Chặn giao dịch lớn)`,
      ],
    ]);
    expect(r?.violations[0]).toMatchObject({ docId: 'TEST-MAU', line: 18 });
  });

  it('commit duyệt không đọc được: gắn cờ kèm lý do, bước thu thập không lỗi', async () => {
    await t.write({ [SRS_PATH]: SRS, [TEST_PATH]: testDoc() });
    await t.write({
      [S6_FILES.approval]: formatTcApproval({
        approvedBy: 'lan',
        approvedAt: '2026-12-01T08:00:00Z',
        commit: 'a'.repeat(40),
        expectedEdits: [],
      }),
    });
    const r = await gateWithCollect();
    expect(r?.violations).toHaveLength(1);
    expect(r?.violations[0]?.message).toMatch(
      /^Không đọc được bộ test case tại commit duyệt aaaaaaaaaaaa: /,
    );
  });

  it('hàm thuần: bản dịch không được đọc; TC thêm sau khi duyệt không bị gắn cờ', async () => {
    const translated = testDoc().replace(
      'version: "0.1"',
      'version: "0.1"\ntranslationOf: TEST-MAU',
    );
    expect(isTranslationText(translated)).toBe(true);
    expect(isTranslationText(testDoc())).toBe(false);
    expect(
      expectedValues([
        { path: 'docs/TEST/b.en.md', text: translated },
        { path: TEST_PATH, text: testDoc() },
      ]).map((e) => e.tc),
    ).toEqual(ROWS.map((r) => r.code));
    const snap = await snapshotOf({ [SRS_PATH]: SRS, [TEST_PATH]: testDoc() });
    const flags = approvalFlags(s6ViewOf(snap), {
      approval: {
        approvedBy: 'lan',
        approvedAt: '2026-12-01T08:00:00Z',
        commit: 'b'.repeat(40),
        expectedEdits: [],
      },
      expected: [{ tc: 'TC-AB-001', value: 'Lưu được' }],
    });
    expect(flags).toEqual([]);
  });
});

describe('sdlc gate 6 chạy CHK của phần thiết kế', () => {
  it('sổ CHK như máy chủ (CHK-COR và gói giai đoạn 6): CHK Chặn và Thống kê của cổng 6', async () => {
    const pack = s6Pack();
    expect(pack).toMatchObject({ stage: 6, docTypes: ['TEST'], layers: ['TC', 'DEF'] });
    expect(Object.keys(pack.collectors)).toEqual([TC_APPROVAL_KIND, S6_EXEC_KIND]);
    const full = createRegistry(COR_CHECKS, pack.checks);
    const rows = ROWS.filter((r) => r.code !== 'TC-AB-004');
    const snap = await snapshotOf({ [SRS_PATH]: SRS, [TEST_PATH]: testDoc(rows) });
    // Như `sdlc gate 6`: bỏ CHK loại Gắn cờ.
    const rs = runGate(
      snap,
      { gate: 6, currentPhase: 2, domain: {}, layers: pack.layers },
      full,
    ).filter((c) => c.kind !== 'flag');
    const codes = rs.map((r) => r.check);
    expect(codes.filter((c) => c.startsWith('CHK-S6'))).toEqual([
      'CHK-S6-01',
      'CHK-S6-02',
      'CHK-S6-03',
      'CHK-S6-04',
      'CHK-S6-05',
      'CHK-S6-06',
      'CHK-S6-07',
      'CHK-S6-11',
    ]);
    expect(codes.filter((c) => c.startsWith('CHK-COR')).length).toBeGreaterThan(0);
    expect(byCode(rs).get('CHK-S6-01')?.outcome).toBe('fail');
    expect(gateResult(rs)).toBe('fail');
    // CHK-S6 không chạy ở cổng khác.
    expect(runGate(snap, { gate: 3, currentPhase: 2, domain: {} }, registry)).toEqual([]);
  });
});

describe('thống kê CHK-S6-11', () => {
  it('đếm loại lạ là "không rõ"', () => {
    const tcs = readTestCases(testDoc([{ ...ROWS[0], kind: 'Khác', run: 'Lúc nào đó' } as Row]));
    expect(formatDesignStats(s6DesignStats(tcs))).toBe(
      'TC 1; theo loại: không rõ 1; theo cách chạy: không rõ 1; tỷ lệ đạt, số DEF theo mức và trạng thái, số lỗi lọt: chưa có đợt chạy SIT',
    );
  });
});
