import {
  buildGateSnapshot,
  createRegistry,
  runGate,
  type CheckResult,
} from '@sdlc-studio/core/gate';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { S2_CHECKS } from './checks.js';
import type { NumericExample, OpenItem } from './model.js';
import { s2Pack } from './pack.js';
import { formatS2File, S2_FILES } from './store.js';

const registry = createRegistry(S2_CHECKS);

const head = (id: string, type: string, stage: number, title: string) => `---
sdlc: 1
id: ${id}
type: ${type}
stage: ${stage}
title: ${title}
language: vi
version: "0.1"
---
# ${title}

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |
`;

const BRD = `${head('BRD-MAU', 'BRD', 1, 'BRD mẫu')}
## 1. Yêu cầu

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | BO | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-AB-01 | Báo cáo tỷ lệ | | Bắt buộc | 1 |
| BRQ-AB-02 | Xuất tệp | | Bắt buộc | 1 |
| BRQ-AB-03 | Giao diện tối | | Nên có | 1 |
| BRQ-AB-04 | Ứng dụng di động | | Bắt buộc | 7 |
`;

interface Fixture {
  readonly frPhase?: string;
  readonly frPriority?: string;
  readonly frBrq?: string;
  readonly rule?: string;
  readonly brName?: string;
  readonly example?: string;
  readonly nfrTarget?: string;
  readonly scrFr?: string;
  readonly apiErr?: string;
  readonly fieldCheck?: string;
  readonly na?: string;
}

function srs(f: Fixture = {}): string {
  return `${head('SRS-MAU', 'SRS', 2, 'SRS mẫu')}
## 1. Phạm vi

| Pha | Chức năng |
|---|---|
| 0. Nền móng | Lõi |
| 1. Giai đoạn 1 | Báo cáo |

${f.na ?? 'BRQ-AB-02: Không áp dụng: chuyển sang dự án xuất tệp riêng.'}

## 2. Chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-AB-01 | Hệ thống tính tỷ lệ hoàn thành của dự án | ${f.frBrq ?? 'BRQ-AB-01'} | ${f.frPriority ?? 'Bắt buộc'} | ${f.frPhase ?? '1'} |

## 3. Quy tắc

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-AB-01 | ${f.brName ?? 'Tỷ lệ hoàn thành'} | ${f.rule ?? 'Phạm vi: FR-AB-01. KHI tính tỷ lệ THÌ R = A ÷ B × 100, cắt bỏ 1 chữ số'} | |

${
  f.example ??
  `\`\`\`sdlc-example
expression: A ÷ B × 100
variables: {A: 39, B: 41}
rounding: truncate
decimals: 1
result: "95,1"
\`\`\``
}

## 4. Yêu cầu phi chức năng

<!-- sdlc:table declares=NFR -->
| Mã | Yêu cầu | Chỉ tiêu đo | Cách kiểm chứng | Pha |
|---|---|---|---|---|
| NFR-AB-01 | Tính nhanh | ${f.nfrTarget ?? 'Tối đa 2 giây'} | Đo | 1 |

## 5. Mã lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện phát sinh | Thông báo |
|---|---|---|
| ERR-AB-01 | B bằng 0 | Không tính được |

## 6. Màn hình

<!-- sdlc:item code=SCR-01 -->
### SCR-01. Tỷ lệ hoàn thành

FR liên quan: ${f.scrFr ?? 'FR-AB-01'}. Lỗi: ERR-AB-01.

| Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|
| Dự án | Danh sách | Có | | ${f.fieldCheck ?? 'Dự án đang mở'} |

## 7. API

<!-- sdlc:item code=API-01 -->
### API-01. Lấy tỷ lệ

FR liên quan: FR-AB-01. Mã lỗi: ${f.apiErr ?? 'ERR-AB-01'}.
`;
}

const OPEN: OpenItem[] = [
  {
    no: 1,
    content: 'Ngưỡng thời gian',
    options: ['2 giây', '5 giây'],
    recommendation: '2 giây',
    blocking: 'none',
  },
];

let t: TempRepo;
beforeEach(async () => {
  t = await createTempRepo();
});
afterEach(() => t.dispose());

async function gate(f: Fixture = {}, examples: NumericExample[] = []) {
  await t.write({
    'docs/BRD/brd-mau.vi.md': BRD,
    'docs/SRS/srs-mau.vi.md': srs(f),
    [S2_FILES.openItems]: formatS2File('openItems', OPEN),
    ...(examples.length > 0 ? { [S2_FILES.examples]: formatS2File('examples', examples) } : {}),
  });
  const snap = await buildGateSnapshot(t.repo, 'HEAD', 2);
  if (!snap.ok) throw new Error(JSON.stringify(snap.error));
  return runGate(snap.value, { gate: 2, currentPhase: 1, domain: {} }, registry);
}

const failing = (rs: CheckResult[]) =>
  Object.fromEntries(
    rs
      .filter((r) => r.outcome === 'fail')
      .map((r) => [r.check, r.violations.map((v) => v.message)]),
  );

describe('11 CHK-S2 của cổng 2 (TSK-083)', () => {
  it('SRS mẫu đạt mọi CHK chặn; CHK-S2-09, 10 đếm, CHK-S2-11 thống kê', async () => {
    const rs = await gate();
    expect(rs.map((r) => r.check)).toEqual(S2_CHECKS.map((c) => c.code));
    expect(failing(rs)).toEqual({});
    expect(rs.find((r) => r.check === 'CHK-S2-09')).toMatchObject({ kind: 'flag', value: '1' });
    expect(rs.find((r) => r.check === 'CHK-S2-10')).toMatchObject({ kind: 'flag', value: '1' });
    expect(rs.find((r) => r.check === 'CHK-S2-11')).toMatchObject({
      outcome: 'stat',
      value:
        'FR 1; BR 1; NFR 1; UC 0; SCR 1; API 1; ERR 1; FR theo pha: pha 1: 1; điểm mở còn mở 1',
    });
  });

  it('CHK-S2-01: BRQ Bắt buộc trong phạm vi không có FR, không có dòng Không áp dụng', async () => {
    expect(failing(await gate({ na: '' }))).toEqual({
      'CHK-S2-01': [
        'BRQ-AB-02 (Bắt buộc, pha 1) chưa có FR liên kết, cũng không có dòng "Không áp dụng: <lý do>"',
      ],
    });
  });

  it('CHK-S2-02: BRQ nguồn không tồn tại, pha ngoài phạm vi, ưu tiên sai', async () => {
    const rs = await gate({ frBrq: 'BRQ-AB-01, BRQ-XY-09', frPhase: '5', frPriority: 'Cao' });
    expect(failing(rs)['CHK-S2-02']).toEqual([
      'FR-AB-01: pha "5" không thuộc bảng phạm vi (0, 1); ưu tiên "Cao" không thuộc Bắt buộc, Nên có, Tùy chọn',
    ]);
    expect(failing(await gate({ frBrq: 'BRQ-XY-09' }))['CHK-S2-02']).toEqual([
      'FR-AB-01: BRQ nguồn BRQ-XY-09 không tồn tại',
    ]);
  });

  it('CHK-S2-03: SCR không tham chiếu FR nào', async () => {
    expect(failing(await gate({ scrFr: '(chưa có)' }))).toEqual({
      'CHK-S2-03': ['SCR-01 không tham chiếu tới FR nào tồn tại'],
    });
  });

  it('CHK-S2-04: chỉ tiêu không đo được; chờ xác nhận với Open item tồn tại thì đạt', async () => {
    expect(failing(await gate({ nfrTarget: 'Nhanh' }))).toEqual({
      'CHK-S2-04': ['NFR-AB-01: chỉ tiêu không có số kèm đơn vị đo, cũng không chờ xác nhận'],
    });
    expect(failing(await gate({ nfrTarget: 'Nhanh (chờ xác nhận, Open item 1)' }))).toEqual({});
  });

  it('CHK-S2-05: kết quả 95,2 lệch (DEF-P4-066: số viết dấu phẩy); ví dụ thiếu phần; BR có công thức không có ví dụ', async () => {
    const lech =
      '```sdlc-example\nexpression: A ÷ B × 100\nvariables: {A: 39, B: 41}\nrounding: truncate\nresult: "95,2"\n```';
    expect(failing(await gate({ example: lech }))).toEqual({
      'CHK-S2-05': ['BR-AB-01: A ÷ B × 100 tính lại được 95,1, khai báo 95,2'],
    });
    const thieu = '```sdlc-example\nexpression: A ÷ B × 100\nvariables: {A: 39}\n```';
    expect(failing(await gate({ example: thieu }))).toEqual({
      'CHK-S2-05': ['BR-AB-01: ví dụ số chưa đủ (thiếu rounding, result)'],
    });
    expect(failing(await gate({ example: '' }))).toEqual({
      'CHK-S2-05': ['BR-AB-01 có công thức nhưng chưa có ví dụ số'],
    });
  });

  it('CHK-S2-05: ví dụ của examples.yaml được tính lại; biến thiếu nêu rõ biến', async () => {
    const rs = await gate({ example: '' }, [
      {
        br: 'BR-AB-01',
        expression: 'A / B * 100',
        variables: { A: 39 },
        rounding: 'truncate',
        decimals: 1,
        result: '95.1',
      },
    ]);
    expect(failing(rs)).toEqual({
      'CHK-S2-05': ['BR-AB-01: ví dụ không tính được (biến B không có giá trị)'],
    });
  });

  it('CHK-S2-06: thiếu nhãn Phạm vi; BR "(làm rõ)" được miễn', async () => {
    expect(failing(await gate({ rule: 'KHI B bằng 0 THÌ báo ERR-AB-01', example: '' }))).toEqual({
      'CHK-S2-06': ['BR-AB-01: thiếu nhãn Phạm vi'],
    });
    expect(
      failing(await gate({ rule: 'Giữ nguyên từ BRD', brName: 'Tỷ lệ (làm rõ)', example: '' })),
    ).toEqual({});
  });

  it('CHK-S2-07: API dùng mã lỗi chưa khai báo', async () => {
    const rs = await gate({ apiErr: 'ERR-AB-09' });
    expect(failing(rs)['CHK-S2-07']).toEqual([
      'API-01 dùng ERR-AB-09 chưa khai báo trong bảng ERR',
    ]);
  });

  it('CHK-S2-08: cột Kiểm tra trống', async () => {
    expect(failing(await gate({ fieldCheck: '' }))).toEqual({
      'CHK-S2-08': ['Trường "Dự án": cột Kiểm tra trống'],
    });
  });

  it('gói giai đoạn 2: loại tài liệu SRS, tầng FR, NFR, BR, UC, SCR, API, 11 CHK', () => {
    const p = s2Pack();
    expect(p).toMatchObject({
      stage: 2,
      docTypes: ['SRS'],
      layers: ['FR', 'NFR', 'BR', 'UC', 'SCR', 'API'],
      collectors: {},
    });
    expect(p.checks).toHaveLength(11);
    expect(p.checks.every((c) => c.gates !== 'all' && c.gates.includes(2))).toBe(true);
  });
});
