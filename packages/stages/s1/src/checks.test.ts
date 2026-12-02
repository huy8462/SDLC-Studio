import {
  buildGateSnapshot,
  collectForGate,
  createRegistry,
  NOT_COLLECTED,
  runGate,
  type CheckResult,
} from '@sdlc-studio/core/gate';
import { FakeClock } from '@sdlc-studio/core/kernel';
import { createTempRepo, TEST_AUTHOR, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { S1_CHECKS } from './checks.js';
import type { DataPoint, IdeaBrief, Source } from './model.js';
import { LINK_CHECK_CONCURRENCY, mapLimit, s1Pack } from './pack.js';
import { formatS1File, S1_FILES } from './store.js';

const clock = new FakeClock('2026-11-30T08:00:00Z');
const TODAY = new Date().toISOString().slice(0, 10);
const registry = createRegistry(S1_CHECKS);

interface Fixture {
  readonly boMetric?: string;
  readonly brq3Bo?: string;
  readonly market?: string;
  readonly phase?: string;
  readonly outScope?: string;
}

function brd(f: Fixture = {}): string {
  return `---
sdlc: 1
id: BRD-MAU
type: BRD
stage: 1
title: BRD mẫu
language: vi
version: "0.1"
---
# BRD mẫu

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |

## 1. Mục tiêu kinh doanh

Thị phần hiện tại [[SL-1]].

<!-- sdlc:table declares=BO -->
| Mã | Mục tiêu | Chỉ số đo | Ngưỡng |
|---|---|---|---|
| BO-01 | Phủ 8 giai đoạn | Số giai đoạn qua cổng | 8 |
| BO-02 | Tài liệu đạt chuẩn | ${f.boMetric ?? 'Tỷ lệ qua cổng lần đầu'} | Đặt sau pha 1 |

## 2. Phạm vi

### 2.1. Trong phạm vi

1. Tám gói giai đoạn.

### 2.2. Ngoài phạm vi

${f.outScope ?? '- Tự xây mô hình AI.'}

## 3. Yêu cầu nghiệp vụ

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | BO | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-COR-01 | Hệ mã thống nhất | BO-01 | Bắt buộc | 0 |
| BRQ-COR-02 | Tài liệu theo template | BO-02 | Nên có | ${f.phase ?? '1'} |
| BRQ-COR-03 | Xuất tài liệu | ${f.brq3Bo ?? 'BO-01, BO-02'} | Tùy chọn | 1 |
`;
}

const detail = `---
sdlc: 1
id: BRD-01
type: BRD
stage: 1
title: BRD chi tiết
language: vi
version: "0.1"
parent: BRD-MAU
---
# BRD-01. BRD chi tiết

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |

## 1. Yêu cầu

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | Cha | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-S1-21 | Phiếu ý tưởng | BRQ-COR-01 | Bắt buộc | 1 |
`;

const market = (body: string) => `---
sdlc: 1
id: MKT-MAU
type: BRD
stage: 1
title: Báo cáo thị trường
language: vi
version: "0.1"
template: mkt@1
---
# Báo cáo thị trường

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |

## 1. Quy mô thị trường

${body}
`;

const IDEA: IdeaBrief = {
  problem: 'Quy trình SDLC rời rạc',
  users: 'Một người làm sản phẩm',
  outcome: 'Tài liệu ký theo cổng',
  constraints: 'Chỉ dùng Claude',
  attachments: ['docs/BRD/_data/attachments/khao-sat.pdf'],
};
const SOURCES: Source[] = [
  { no: 1, kind: 'url', ref: 'https://example.com/a', status: 'used' },
  { no: 2, kind: 'upload', ref: 'khao-sat.pdf', status: 'used' },
  { no: 3, kind: 'url', ref: 'https://example.com/cu', status: 'unused' },
];
const POINTS: DataPoint[] = [
  {
    id: 1,
    value: '42',
    unit: '%',
    sourceNo: 1,
    retrievedOn: TODAY,
    excerpt: '42 %',
    needsFix: false,
  },
  { id: 2, value: '7', sourceNo: 2, retrievedOn: TODAY, excerpt: '7 nhóm', needsFix: false },
];

function files(f: Fixture = {}, data: Partial<Record<keyof typeof S1_FILES, unknown>> = {}) {
  return {
    'docs/BRD/brd-mau.vi.md': brd(f),
    'docs/BRD/brd-01-chi-tiet.vi.md': detail,
    'docs/BRD/bao-cao-thi-truong.vi.md': market(
      f.market ?? 'Thị phần [[SL-1]] với [[SL-2]] nhóm khảo sát. [[ND-1]]',
    ),
    [S1_FILES.idea]: formatS1File('idea', IDEA),
    [S1_FILES.sources]: formatS1File('sources', (data.sources as Source[]) ?? SOURCES),
    [S1_FILES.dataPoints]: formatS1File('dataPoints', (data.dataPoints as DataPoint[]) ?? POINTS),
    [S1_FILES.claims]: formatS1File('claims', [
      { id: 1, content: 'Thị trường tăng', kind: 'derived', sourceNos: [1], needsFix: false },
    ]),
    [S1_FILES.openItems]: formatS1File('openItems', (data.openItems as never) ?? []),
  };
}

let t: TempRepo;
beforeEach(async () => {
  t = await createTempRepo();
});
afterEach(() => t.dispose());

const pack = (status: (url: string) => number) =>
  s1Pack({
    clock,
    checkLink: async (url) => {
      const s = status(url);
      return {
        url,
        checkedAt: '2026-11-30T08:00:00Z',
        finalStatus: s,
        pass: s >= 200 && s <= 299,
        redirects: 0,
      };
    },
  });

async function gate(collect = true, status: (url: string) => number = () => 200) {
  if (collect) {
    const p = pack(status);
    const c = await collectForGate(t.repo, 1, registry, p.collectors, TEST_AUTHOR, { clock });
    if (!c.ok) throw new Error(JSON.stringify(c.error));
  }
  const snap = await buildGateSnapshot(t.repo, 'HEAD', 1);
  if (!snap.ok) throw new Error(JSON.stringify(snap.error));
  return runGate(snap.value, { gate: 1, currentPhase: 1, domain: {} }, registry);
}

const failing = (rs: CheckResult[]) =>
  Object.fromEntries(
    rs
      .filter((r) => r.outcome === 'fail')
      .map((r) => [r.check, r.violations.map((v) => v.message)]),
  );

describe('10 CHK-S1 của cổng 1 (TSK-077)', () => {
  it('dự án mẫu đạt mọi CHK chặn; CHK-S1-10 thống kê', async () => {
    await t.write(files());
    const rs = await gate();
    expect(rs.map((r) => r.check)).toEqual(S1_CHECKS.map((c) => c.code));
    expect(failing(rs)).toEqual({});
    expect(rs.find((r) => r.check === 'CHK-S1-09')?.value).toBe('1');
    expect(rs.find((r) => r.check === 'CHK-S1-10')).toMatchObject({
      outcome: 'stat',
      value:
        'nguồn dùng 2, không dùng 1; số liệu 2; nhận định suy từ nguồn 1, chưa kiểm chứng 0; ' +
        'đoạn chưa phân loại 0; điểm mở còn mở 0; chuỗi chờ xác nhận của điểm mở đã quyết định 0',
    });
  });

  it('DEF-P4-037: tiêu chí 2 của SRS-01: 1 số liệu không nguồn, 1 BO không có chỉ số đo, 1 BRQ không ghi BO là đúng 3 vi phạm', async () => {
    await t.write(
      files({
        boMetric: '',
        brq3Bo: '',
        market: 'Thị phần [[SL-1]] với [[SL-2]] nhóm khảo sát, doanh thu 15 triệu USD. [[ND-1]]',
      }),
    );
    expect(failing(await gate())).toEqual({
      'CHK-S1-01': [
        'Số liệu "15 triệu" thiếu nguồn và ngày lấy; ghi vào danh mục số liệu và viết [[SL-n]]',
      ],
      'CHK-S1-03': ['BO-02 thiếu chỉ số đo'],
      'CHK-S1-04': ['BRQ-COR-03 không ghi BO nào tồn tại, kể cả qua BRQ cha'],
    });
  });

  it('tiêu chí 3: đường dẫn nguồn trả 404 làm CHK-S1-02 không đạt; nguồn không dùng không được kiểm', async () => {
    await t.write(files());
    const seen: string[] = [];
    const rs = await gate(true, (url) => {
      seen.push(url);
      return url.endsWith('/a') ? 404 : 200;
    });
    expect(seen).toEqual(['https://example.com/a']);
    expect(failing(rs)).toEqual({
      'CHK-S1-02': ['Nguồn số 1 (https://example.com/a) không đạt: mã phản hồi 404'],
    });
  });

  it('BR-S1-23: kết quả kiểm tra của commit nội dung trước không dùng cho lần nộp sau', async () => {
    await t.write(files());
    await gate();
    await t.write({ 'docs/BRD/brd-mau.vi.md': `${brd()}\nThêm một dòng.\n` });
    const rs = await gate(false);
    expect(failing(rs)['CHK-S1-02']).toEqual([`${NOT_COLLECTED} (link-check)`]);
  });

  it('CHK-S1-01: tham chiếu treo, nguồn không dùng, tên tài liệu không có tệp', async () => {
    await t.write(
      files(
        { market: 'Thị phần [[SL-1]], [[SL-2]], [[SL-9]]. [[ND-5]]' },
        {
          sources: [
            { ...SOURCES[0], status: 'unused' },
            { ...SOURCES[1], ref: 'khong-co.pdf' },
            SOURCES[2],
          ],
        },
      ),
    );
    expect(failing(await gate())['CHK-S1-01']).toEqual([
      '[[SL-1]]: nguồn số 1 đã đánh dấu không dùng',
      '[[ND-5]] không có trong danh mục nhận định',
      '[[SL-1]]: nguồn số 1 đã đánh dấu không dùng',
      '[[SL-2]]: nguồn "khong-co.pdf" không có tệp tải lên tương ứng',
      '[[SL-9]] không có trong danh mục số liệu',
    ]);
  });

  it('CHK-S1-05, 06, 07, 08', async () => {
    await t.write(
      files(
        { phase: '1 (cho BRD)', outScope: 'Chưa có.' },
        {
          dataPoints: [{ ...POINTS[0], retrievedOn: '2000-01-01' }, POINTS[1]],
          openItems: [
            { no: 1, content: 'Đa ngôn ngữ', options: ['Có', 'Không'], blocking: 'blocks_srs' },
            { no: 2, content: 'Tên', options: ['A', 'B'], blocking: 'blocks_srs', decision: 'A' },
          ],
        },
      ),
    );
    const rs = await gate();
    const f = failing(rs);
    expect(f['CHK-S1-05']).toEqual(['BRQ-COR-02 có pha "1 (cho BRD)" không phải số nguyên']);
    expect(f['CHK-S1-06']).toEqual(['Điểm mở số 1 chặn SRS chưa có quyết định']);
    expect(f['CHK-S1-07']).toEqual(['Phần ngoài phạm vi chưa có dòng nào']);
    expect(f['CHK-S1-08']?.[0]).toMatch(
      /^\[\[SL-1\]\] lấy ngày 2000-01-01, tuổi \d+ ngày, quá 90 ngày$/,
    );
    expect(rs.find((r) => r.check === 'CHK-S1-08')?.kind).toBe('flag');
  });

  it('dữ liệu sai lược đồ: CHK báo không chạy được thay vì ném lỗi', async () => {
    await t.write({ ...files(), [S1_FILES.sources]: 'items:\n  - no: 1\n' });
    const rs = await gate(false);
    expect(rs.find((r) => r.check === 'CHK-S1-01')?.violations[0]?.message).toMatch(
      /^CHK không chạy được: docs\/BRD\/_data\/sources.yaml/,
    );
  });
});

describe('thu thập link-check (mục 9 của DDD-01)', () => {
  it('tối đa 4 lời gọi đồng thời, giữ thứ tự', async () => {
    let live = 0;
    let peak = 0;
    const out = await mapLimit([1, 2, 3, 4, 5, 6, 7, 8, 9], LINK_CHECK_CONCURRENCY, async (n) => {
      live += 1;
      peak = Math.max(peak, live);
      await new Promise((r) => setTimeout(r, 5));
      live -= 1;
      return n * 2;
    });
    expect(peak).toBe(4);
    expect(out).toEqual([2, 4, 6, 8, 10, 12, 14, 16, 18]);
  });
});
