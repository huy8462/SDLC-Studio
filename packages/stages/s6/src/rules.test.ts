import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { declaredTables } from '@sdlc-studio/core/docstore';
import { describe, expect, it } from 'vitest';

import {
  apiCaseGaps,
  apiCases,
  boundaryValues,
  brMinimum,
  brMinimums,
  countExceptions,
  countThresholds,
  DEFAULT_PERSONAL_DATA_PATTERNS,
  exampleTcCells,
  expandCodes,
  hasResult,
  hasVariable,
  cardNumberIn,
  luhnValid,
  matchExample,
  minTestCases,
  normalizeNumber,
  readApiSpecs,
  readBrRules,
  readNumericExamples,
  readTcTables,
  readTestCases,
  ruleThresholds,
  scanTestData,
  sourceCodesIn,
  tcStructureProblems,
  whenClauses,
  type TestCase,
} from './rules.js';

const doc = (name: string) =>
  readFileSync(fileURLToPath(new URL(`../../../../docs/SRS/${name}`, import.meta.url)), 'utf8');
const SRS00 = doc('SRS-00-loi-va-nen-tang-web.vi.md');
const SRS01 = doc('SRS-01-nghien-cuu-thi-truong-va-brd.vi.md');
const SRS06 = doc('SRS-06-kiem-thu-sit-uat.vi.md');

describe('BR-S6-21: đếm G, N và số TC tối thiểu', () => {
  it('ví dụ đếm ngưỡng của SRS-06: khối sdlc-example của BR-S6-21 và BR-S1-21 cho 3 TC', () => {
    // Khối máy kiểm tính lại được của SRS-06: 1 + 2 × G + N với G = 1, N = 0 cho "3".
    const [ex] = readNumericExamples(SRS06).filter((e) => e.br === 'BR-S6-21');
    expect(ex?.expression).toBe('1 + 2 × G + N');
    const G = Number(ex?.variables['G']);
    const N = Number(ex?.variables['N']);
    expect(String(minTestCases(G, N))).toBe(ex?.result);
    // Ví dụ trong lời của BR-S6-21: BR-S1-21 có một ngưỡng N = 90, không có ngoại lệ.
    const rule = readBrRules(SRS01).find((r) => r.code === 'BR-S1-21');
    expect(rule).toBeDefined();
    const m = brMinimum('BR-S1-21', rule?.condition);
    expect({ G: m.G, N: m.N, minimum: m.minimum }).toEqual({ G, N, minimum: 3 });
    expect(m.thresholds).toEqual([{ op: '>', operand: 'N', text: 'lớn hơn N' }]);
    // Hai TC biên: tuổi 90 ngày (không gắn cờ) và tuổi 91 ngày (gắn cờ).
    const [t] = m.thresholds;
    expect(t && boundaryValues(t, { N: 90 })).toEqual({ at: '90', beside: '91' });
  });

  it('G, N và số TC tối thiểu của mọi BR khai báo trong SRS-00', () => {
    const rules = readBrRules(SRS00);
    const declared = declaredTables(SRS00)
      .filter((t) => t.kind === 'BR')
      .flatMap((t) => t.rows.map((r) => r.cells[0]));
    expect(rules.map((r) => r.code)).toEqual(declared);
    const table = Object.fromEntries(brMinimums(rules).map((m) => [m.br, [m.G, m.N, m.minimum]]));
    expect(table).toEqual({
      // KHI B = 0 THÌ "Không áp dụng": một ngưỡng, hai TC biên B = 0 và B = 1.
      'BR-COR-21': [1, 0, 3],
      'BR-COR-22': [0, 0, 1],
      'BR-COR-23': [0, 0, 1],
      'BR-COR-24': [0, 0, 1],
      // Bốn điều kiện KHI không có phép so với số; một NGOẠI LỆ.
      'BR-COR-25': [0, 1, 2],
      'BR-COR-26': [0, 0, 1],
      'BR-COR-27': [0, 0, 1],
    });
    const b21 = brMinimums(rules).find((m) => m.br === 'BR-COR-21');
    const [t] = b21?.thresholds ?? [];
    expect(t && boundaryValues(t)).toEqual({ at: '0', beside: '1' });
  });

  it('người soạn sửa G, N trong br-thresholds.yaml thì số tối thiểu theo số đã sửa', () => {
    const rules = readBrRules(SRS00);
    const m = brMinimums(rules, [{ br: 'BR-COR-22', G: 1, N: 1, note: 'đơn giá trống' }]);
    const b22 = m.find((x) => x.br === 'BR-COR-22');
    expect(b22).toMatchObject({ G: 1, N: 1, minimum: 4, auto: { G: 0, N: 0 }, overridden: true });
    expect(m.find((x) => x.br === 'BR-COR-21')?.overridden).toBe(false);
  });

  it('chỉ đếm trong đoạn KHI ... THÌ; cụm dài là một phép so; "từ ... đến" là hai ngưỡng', () => {
    expect(whenClauses('Tuổi = số ngày. KHI tuổi lớn hơn N THÌ gắn cờ')).toEqual([
      'tuổi lớn hơn N',
    ]);
    expect(countThresholds('Tỷ lệ = A ÷ B × 100. KHI B = 0 THÌ hiển thị "Không áp dụng"')).toBe(1);
    expect(countThresholds('KHI số tiền lớn hơn hoặc bằng 5.000.000 THÌ chặn')).toBe(1);
    expect(ruleThresholds('KHI số tiền lớn hơn hoặc bằng 5.000.000 THÌ chặn')[0]?.op).toBe('≥');
    expect(countThresholds('KHI lý do dài từ 10 đến 2.000 ký tự THÌ lưu')).toBe(2);
    expect(countThresholds('KHI độ dài từ 10 ký tự đến 2.000 ký tự THÌ lưu')).toBe(2);
    expect(countThresholds('KHI x > 3 THÌ a. KHI y ≤ 7,5 THÌ b. KHI z >= 1 và t < 0 THÌ c')).toBe(
      4,
    );
    // "bằng" theo nghĩa "dùng" không phải phép so; so giữa hai biến chữ thường không đếm.
    expect(
      countThresholds('KHI kết quả tính lại bằng bộ tính tất định khác kết quả THÌ chặn'),
    ).toBe(0);
    expect(countThresholds('KHI t nhỏ hơn hoặc bằng thời điểm kết thúc THÌ cho phép')).toBe(0);
    // "từ" không có "đến" không phải khoảng; chữ thường "khi" không phải điều kiện KHI.
    expect(countThresholds('KHI lý do từ 10 ký tự THÌ lưu')).toBe(0);
    expect(countThresholds('khi tuổi lớn hơn 90 thì gắn cờ')).toBe(0);
    expect(countThresholds('WHEN the age is greater than N THEN flag')).toBe(1);
    expect(countThresholds('KHI tỷ lệ phủ nhỏ hơn 100,0 % THÌ chặn')).toBe(1);
  });

  it('N đếm cụm "NGOẠI LỆ:", không đếm câu nhắc tới khái niệm', () => {
    expect(countExceptions('KHI a THÌ b. NGOẠI LỆ: c. NGOẠI LỆ : d')).toBe(2);
    expect(countExceptions('N là số NGOẠI LỆ. Với mỗi ngưỡng ...')).toBe(0);
    expect(countExceptions('làm rõ NGOẠI LỆ của BR-S5-01: commit chỉ đổi tệp')).toBe(0);
    expect(countExceptions('WHEN a THEN b. EXCEPTION: c')).toBe(1);
    expect(minTestCases(2, 3)).toBe(8);
  });

  it('giá trị biên ở phía làm đổi kết quả, theo chữ số cuối của ngưỡng', () => {
    const at = (op: '>' | '<' | '≥' | '≤' | '=', operand: string) =>
      boundaryValues({ op, operand, text: '' });
    expect(at('>', '90')).toEqual({ at: '90', beside: '91' });
    expect(at('≤', '90')).toEqual({ at: '90', beside: '91' });
    expect(at('<', '100,0 %')).toEqual({ at: '100.0', beside: '99.9' });
    expect(at('≥', '5.000.000')).toEqual({ at: '5000000', beside: '4999999' });
    expect(at('=', '0')).toEqual({ at: '0', beside: '1' });
    expect(at('>', 'N')).toBeUndefined();
  });
});

const TC_DOC = `---
sdlc: 1
id: TEST-MAU
type: TEST
stage: 6
title: Test case mẫu
language: vi
version: "0.1"
---
# Test case mẫu

<!-- sdlc:table declares=TC -->
| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |
|---|---|---|---|---|---|---|---|---|
| TC-COR-001 | BR-COR-21, FR-PRJ-05 | Có 41 BRQ | A = 39, B = 41 | Mở tổng quan dự án | Tỷ lệ phủ 95,1 % | Ví dụ số | Tự động | Bắt buộc |
| TC-COR-002 | BR-COR-21 | Có 0 BRQ | B = 0 | Mở tổng quan | Hiển thị "Không áp dụng" | Biên | Thủ công | Nên có |
| TC-COR-003 | API-01 | Khóa API sai | Khóa \`sk-xxx\` | Kiểm tra kết nối | Báo ERR-AIC-01 | Lạ | Bằng tay | P9 |
| (ghi chú) | | | | | | | | |
`;

describe('bảng TC 9 cột (FR-S6-01)', () => {
  it('đọc mã, mã nguồn, các cột và phân loại; bỏ dòng không có mã TC', () => {
    const [table] = readTcTables(TC_DOC);
    expect(table?.missingColumns).toEqual([]);
    expect(table?.cases.map((c) => c.code)).toEqual(['TC-COR-001', 'TC-COR-002', 'TC-COR-003']);
    expect(table?.cases[0]).toMatchObject({
      sources: ['BR-COR-21', 'FR-PRJ-05'],
      precondition: 'Có 41 BRQ',
      data: 'A = 39, B = 41',
      steps: 'Mở tổng quan dự án',
      expected: 'Tỷ lệ phủ 95,1 %',
      kind: 'example',
      run: 'auto',
      priority: 'must',
      line: 15,
    });
    expect(table?.cases[1]).toMatchObject({ kind: 'boundary', run: 'manual', priority: 'should' });
    expect(tcStructureProblems(table?.cases[0] as TestCase)).toEqual([]);
    expect(tcStructureProblems(table?.cases[2] as TestCase)).toEqual([
      'loại "Lạ" không thuộc: thuận, biên, ngoại lệ, ví dụ số, API, giao diện',
      'cách chạy "Bằng tay" không thuộc: tự động, thủ công',
      'ưu tiên "P9" không thuộc: Bắt buộc, Nên có, Có thể có',
    ]);
  });

  it('báo cột còn thiếu; tiêu đề tiếng Anh cũng đọc được', () => {
    const text = `<!-- sdlc:table declares=TC -->
| Code | Preconditions | Test data | Steps | Expected result | Type | Execution | Priority |
|---|---|---|---|---|---|---|---|
| TC-AB-001 | x | y | z | ok | Positive | Manual | Must |
`;
    const [t] = readTcTables(text);
    expect(t?.missingColumns).toEqual(['sources']);
    expect(t?.cases[0]).toMatchObject({ sources: [], kind: 'positive', run: 'manual' });
    expect(tcStructureProblems(t?.cases[0] as TestCase)).toEqual([
      'cột Yêu cầu nguồn không có mã FR, BR, SCR hoặc API',
    ]);
  });

  it('mã nguồn và khoảng mã', () => {
    expect(sourceCodesIn('FR-S6-01, BR-S6-21; SCR-58 và API-10, NFR-02, CHK-S6-01')).toEqual([
      'FR-S6-01',
      'BR-S6-21',
      'SCR-58',
      'API-10',
    ]);
    expect(expandCodes('ERR-AIC-01 đến ERR-AIC-03, ERR-PRJ-05', 'ERR')).toEqual([
      'ERR-AIC-01',
      'ERR-AIC-02',
      'ERR-AIC-03',
      'ERR-PRJ-05',
    ]);
    expect(expandCodes('FR-TRC-01 đến 04', 'FR')).toEqual([
      'FR-TRC-01',
      'FR-TRC-02',
      'FR-TRC-03',
      'FR-TRC-04',
    ]);
  });
});

describe('TC từ ví dụ số (FR-S6-03)', () => {
  const examples = readNumericExamples(SRS00);
  const tcs = readTestCases(TC_DOC);

  it('đọc 3 khối sdlc-example của SRS-00', () => {
    expect(examples.map((e) => [e.br, e.result])).toEqual([
      ['BR-COR-21', '95,1'],
      ['BR-COR-23', '75,0'],
      ['BR-COR-24', '91,6'],
    ]);
  });

  it('TC loại "ví dụ số" chép đúng biến và kết quả thì đạt; sai thì nêu chỗ thiếu', () => {
    const ex = examples[0];
    if (!ex) throw new Error('thiếu ví dụ');
    expect(matchExample(ex, tcs)).toEqual({ example: ex, tc: 'TC-COR-001', near: [] });
    const wrong = tcs.map((t) =>
      t.code === 'TC-COR-001' ? { ...t, data: 'A: 39; B: 40', expected: 'Tỷ lệ 95,12' } : t,
    );
    expect(matchExample(ex, wrong)).toEqual({
      example: ex,
      near: [{ tc: 'TC-COR-001', missing: ['B = 41', 'kết quả 95,1'] }],
    });
    // TC loại khác của cùng BR không được tính.
    const other = tcs.map((t) => ({ ...t, kind: 'boundary' as const }));
    expect(matchExample(ex, other).near).toEqual([]);
    expect(exampleTcCells(ex)).toEqual({ data: 'A = 39, B = 41', expected: '95,1' });
  });

  it('so biến và kết quả theo số', () => {
    expect(hasVariable('A = 1.000.000; B: 2', 'A', 1000000)).toBe(true);
    expect(hasVariable('AB = 3', 'B', 3)).toBe(false);
    expect(hasVariable('tên: "Lan"', 'tên', 'Lan')).toBe(true);
    expect(hasResult('Hiển thị 75,0 %', '75,0')).toBe(true);
    expect(hasResult('Hiển thị 750 %', '75,0')).toBe(false);
    expect(normalizeNumber('1.999')).toBe('1999');
    expect(normalizeNumber('99,95')).toBe('99.95');
  });
});

describe('TC từ API (FR-S6-04)', () => {
  it('đặc tả API của SRS-00: mã lỗi mở rộng khoảng, đầu vào bỏ phần trong ngoặc', () => {
    const apis = readApiSpecs([SRS00]);
    const api01 = apis.find((a) => a.code === 'API-01');
    expect(api01?.errors).toEqual([
      'ERR-AIC-01',
      'ERR-AIC-02',
      'ERR-AIC-03',
      'ERR-AIC-04',
      'ERR-AIC-05',
    ]);
    expect(api01?.inputs).toContain('thông tin xác thực');
    expect(apis.find((a) => a.code === 'API-04')?.frs).toEqual(['FR-GAT-15']);
    expect(apis.find((a) => a.code === 'API-03')?.frs).toEqual([
      'FR-TRC-01',
      'FR-TRC-02',
      'FR-TRC-03',
      'FR-TRC-04',
    ]);
  });

  it('một TC luồng đúng, một TC cho mỗi trường bắt buộc thiếu, một TC cho mỗi mã lỗi', () => {
    const text = `### 8.1. API-20 Tạo đơn

| Mục | Nội dung |
|---|---|
| Đầu vào | Mã khách; số tiền; ghi chú |
| Mã lỗi | ERR-AB-01, ERR-AB-02 |

| Trường | Kiểu | Bắt buộc |
|---|---|---|
| Mã khách | Chuỗi | M |
| Số tiền | Số | M |
| Ghi chú | Chuỗi | O |
`;
    const [api] = readApiSpecs([text]);
    expect(api).toEqual({
      code: 'API-20',
      frs: [],
      inputs: ['Mã khách', 'số tiền', 'ghi chú'],
      requiredInputs: ['Mã khách', 'Số tiền'],
      errors: ['ERR-AB-01', 'ERR-AB-02'],
    });
    if (!api) throw new Error('thiếu API');
    expect(apiCases(api)).toHaveLength(5);
    const tc = (
      code: string,
      kind: TestCase['kind'],
      data: string,
      expected: string,
    ): TestCase => ({
      code,
      sources: ['API-20'],
      precondition: '',
      data,
      steps: 'Gọi API',
      expected,
      ...(kind ? { kind } : {}),
      kindText: '',
      runText: '',
      priorityText: '',
      line: 1,
    });
    const gaps = apiCaseGaps(api, [
      tc('TC-AB-001', 'positive', 'Mã khách K1, số tiền 10', 'Tạo đơn'),
      tc('TC-AB-002', 'exception', 'Thiếu mã khách', 'Báo ERR-AB-01'),
    ]);
    expect(gaps).toEqual([
      { kind: 'missing_field', field: 'Số tiền' },
      { kind: 'error', code: 'ERR-AB-02' },
    ]);
    // TC luồng đúng nhắc "số tiền" không phủ trường hợp thiếu "Số tiền".
    expect(apiCaseGaps(api, [])).toHaveLength(5);
  });
});

describe('dữ liệu giả (FR-S6-05)', () => {
  const realCard = '4539 1488 0343 6467';

  it('tệp đạt: có sample: true, số thẻ thử công khai, thư điện tử tên miền dành riêng', () => {
    const text = `sample: true
khach:
  - ten: Nguyễn Văn Mẫu
    the: 4111 1111 1111 1111
    thu: mau@example.com
    so_khong_luhn: 4539 1488 0343 6468
    dien_thoai: "0900000000"
`;
    expect(scanTestData('docs/TEST/_data/test-data/khach.yaml', text)).toEqual([]);
  });

  it('loại tệp có số thẻ thật, số định danh, thư điện tử tên miền thật, khóa riêng; thiếu sample', () => {
    expect(luhnValid(realCard)).toBe(true);
    const path = 'docs/TEST/_data/test-data/that.yaml';
    const text = `khach:
  - the: ${realCard}
    cccd: "001203004567"
    thu: an.nguyen@gmail.com
khoa: "-----BEGIN RSA PRIVATE KEY-----"
`;
    const found = scanTestData(path, text);
    expect(found.map((f) => [f.kind, f.pattern ?? '', f.line ?? 0])).toEqual([
      ['not_sample', '', 0],
      ['personal_data', 'card-number', 2],
      ['personal_data', 'national-id', 3],
      ['personal_data', 'email', 4],
      ['secret', 'private-key', 5],
    ]);
    // Giá trị bị che trong thông báo.
    expect(found[1]?.message).not.toContain('4539 1488');
    expect(found[1]?.message).toContain('6467');
  });

  it('số thẻ thật viết kèm hạn dùng hoặc CVV vẫn bị phát hiện', () => {
    const path = 'docs/TEST/_data/test-data/a.yaml';
    for (const line of [
      'card: "4532 0151 1283 0366 12/27"',
      'card: "4532015112830366 123"',
      'card: "4532 0151 1283 0366 05 2028"',
      'card: "123 4532 0151 1283 0366"',
    ])
      expect(scanTestData(path, `sample: true\n${line}\n`)).toMatchObject([
        { kind: 'personal_data', pattern: 'card-number', line: 2 },
      ]);
    expect(scanTestData(path, 'sample: true\ncard: "4111 1111 1111 1111 12/27"\n')).toEqual([]);
    expect(cardNumberIn('4532 0151 1283 0366 12')).toBe('4532015112830366');
    expect(cardNumberIn('4539 1488 0343 6468')).toBeUndefined();
  });

  it('YAML không đọc được; mẫu của gói miền thay mẫu mặc định', () => {
    expect(scanTestData('x.yaml', 'a: [1, 2')[0]?.kind).toBe('unreadable');
    const patterns = [
      ...DEFAULT_PERSONAL_DATA_PATTERNS,
      { id: 'account', label: 'số tài khoản', kind: 'personal_data' as const, regex: 'TK\\d{10}' },
    ];
    expect(scanTestData('x.yaml', 'sample: true\ntk: TK0123456789\n', patterns)).toMatchObject([
      { kind: 'personal_data', pattern: 'account', line: 2 },
    ]);
  });
});
