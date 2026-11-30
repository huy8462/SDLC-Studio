import { describe, expect, it } from 'vitest';

import {
  checkExample,
  evaluate,
  ExampleError,
  hasFormula,
  normalizeNumber,
  readExamples,
  requireComplete,
  roundTo,
} from './examples.js';
import type { NumericExample } from './model.js';
import {
  coveredBrqs,
  DEFAULT_SCOPE_PHASES,
  fieldTableProblems,
  hasMeasuredTarget,
  isClarifyBr,
  nfrTargetProblem,
  notApplicableLine,
  readBrqRows,
  readSpecTables,
  ruleLabelProblems,
  scopePhases,
} from './rules.js';

const ex = (over: Partial<NumericExample> = {}): NumericExample => ({
  br: 'BR-S2-21',
  expression: 'A ÷ B × 100',
  variables: { A: 39, B: 41 },
  rounding: 'truncate',
  decimals: 1,
  result: '95,1',
  ...over,
});

describe('bộ tính tất định cho ví dụ số (BR-S2-21)', () => {
  it('ví dụ của BR-S2-21: A ÷ B × 100, A = 39, B = 41, cắt bỏ 1 chữ số; 95,1 khớp, 95,2 không khớp', () => {
    expect(checkExample(ex())).toMatchObject({ computed: '95.1', matches: true });
    expect(checkExample(ex({ result: '95,2' }))).toMatchObject({
      computed: '95.1',
      matches: false,
    });
  });

  it('half_up làm tròn nửa lên, none giữ nguyên, truncate cắt về phía 0 cả với số âm', () => {
    expect(checkExample(ex({ rounding: 'half_up', result: '95.1' })).matches).toBe(true);
    expect(checkExample(ex({ rounding: 'half_up', decimals: 2, result: '95.12' })).matches).toBe(
      true,
    );
    expect(roundTo(evaluate('0 - 2.55', {}), 'truncate', 1).toFixed()).toBe('-2.5');
    expect(roundTo(evaluate('2.45', {}), 'half_up', 1).toFixed()).toBe('2.5');
    expect(roundTo(evaluate('1 / 4', {}), 'none', 0).toFixed()).toBe('0.25');
  });

  it('số thập phân không lệch như dấu phẩy động: 0,1 + 0,2 = 0,3', () => {
    expect(
      checkExample(
        ex({
          expression: 'a + b',
          variables: { a: '0,1', b: 0.2 },
          rounding: 'none',
          result: '0.3',
        }),
      ).matches,
    ).toBe(true);
  });

  it('thứ tự phép tính, ngoặc, dấu âm và hàm min, max, floor, ceil, abs', () => {
    expect(evaluate('2 + 3 * 4', {}).toFixed()).toBe('14');
    expect(evaluate('(2 + 3) * 4', {}).toFixed()).toBe('20');
    expect(evaluate('-x + 1', { x: 3 }).toFixed()).toBe('-2');
    expect(evaluate('max(1, min(5, x), 2)', { x: 4 }).toFixed()).toBe('4');
    expect(evaluate('floor(2.7) + ceil(2.1) + abs(-1)', {}).toFixed()).toBe('6');
    expect(evaluate('Số_dư * 2', { Số_dư: '1.234.567' }).toFixed()).toBe('2469134');
  });

  it('biến không có giá trị, chia cho 0, sai cú pháp nêu rõ lý do; không dùng eval', () => {
    expect(checkExample(ex({ variables: { A: 39 } }))).toMatchObject({
      matches: false,
      problem: 'biến B không có giá trị',
    });
    expect(checkExample(ex({ variables: { A: 39, B: 0 } })).problem).toBe('chia cho 0');
    expect(() => evaluate('1 +', {})).toThrow(ExampleError);
    expect(() => evaluate('(1 + 2', {})).toThrow('thiếu dấu ngoặc đóng');
    expect(() => evaluate('process.exit(1)', {})).toThrow(ExampleError);
    expect(() => evaluate('1 ^ 2', {})).toThrow('ký tự "^" không hợp lệ');
  });

  it('chuẩn hóa số: bỏ dấu ngăn nghìn, dấu phẩy thập phân thành dấu chấm', () => {
    expect(normalizeNumber('1.234,5')).toBe('1234.5');
    expect(normalizeNumber('1,234.5')).toBe('1234.5');
    expect(normalizeNumber('95,1')).toBe('95.1');
    expect(normalizeNumber('1,234,567')).toBe('1234567');
    expect(normalizeNumber('1.234.567')).toBe('1234567');
    expect(normalizeNumber('1 000')).toBe('1000');
    expect(normalizeNumber(12.5)).toBe('12.5');
  });
});

const BR_TEXT = `# SRS

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-01 | Tỷ lệ | Phạm vi: báo cáo. KHI tính THÌ R = A ÷ B × 100 | |

\`\`\`sdlc-example
expression: A / B * 100
variables: {A: 39, B: 41}
rounding: truncate
result: "95.1"
\`\`\`

\`\`\`sdlc-example
br: BR-09
expression: A + 1
variables: {A: 1}
\`\`\`

\`\`\`sdlc-example
expression: A
variables: {A: 1}
rounding: tròn
result: 1
\`\`\`
`;

describe('khối sdlc-example', () => {
  const blocks = readExamples(BR_TEXT, (line) => (line > 4 ? 'BR-01' : undefined));

  it('đọc đủ 4 phần, decimals vắng thì lấy theo kết quả', () => {
    expect(blocks[0]).toMatchObject({
      br: 'BR-01',
      line: 8,
      example: {
        expression: 'A / B * 100',
        variables: { A: 39, B: 41 },
        decimals: 1,
        result: '95.1',
      },
    });
    expect(checkExample(blocks[0]?.example as NumericExample).matches).toBe(true);
  });

  it('thiếu phần là ERR-S2-02 kèm mã BR và phần thiếu; khóa br của khối thắng vị trí', () => {
    expect(blocks[1]).toMatchObject({ br: 'BR-09', missing: ['rounding', 'result'] });
    const r = requireComplete(blocks[1] as never);
    expect(r.ok ? undefined : r.error).toMatchObject({
      code: 'ERR-S2-02',
      params: { br: 'BR-09', missing: 'rounding, result' },
    });
    expect(blocks[2]).toMatchObject({ invalid: 'quy tắc làm tròn "tròn" không hợp lệ' });
  });

  it('khối nằm ngoài mọi BR bị bỏ qua', () => {
    expect(readExamples(BR_TEXT, () => undefined)).toHaveLength(1);
  });

  it('BR có công thức: dấu = và toán tử giữa hai toán hạng; lời văn có dấu + không tính', () => {
    expect(hasFormula('KHI tính THÌ R = A ÷ B × 100')).toBe(true);
    expect(hasFormula('Phí = 0,5% × số tiền')).toBe(false);
    expect(hasFormula('Phí = (S - 10) * 2')).toBe(true);
    expect(hasFormula('Tập = mục được chọn + mọi mục có tham chiếu')).toBe(false);
    expect(hasFormula('A + B lớn hơn hạn mức')).toBe(false);
    expect(hasFormula('Tuổi = số ngày. KHI tuổi > N THÌ gắn cờ (CHK-S1-08), N = 90')).toBe(false);
    expect(hasFormula('Số TC = 1 + 2 × G + N')).toBe(true);
  });
});

const SPEC = `# SRS

| Pha | Chức năng | Giai đoạn |
|---|---|---|
| 0. Nền móng | Lõi | |
| 1. Giai đoạn 1, 2 | BRD, SRS | |

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-A-01 | Lập báo cáo | BRQ-A-01, BRQ-A-02 | Bắt buộc | 1 |

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | Pha |
|---|---|---|
| FR-A-02 | Xuất | 2 |

<!-- sdlc:table declares=BR -->
| Mã | Tên | Quy tắc | Kết quả |
|---|---|---|---|
| BR-A-01 | Hạn mức | Phạm vi: FR-A-01. KHI số dư thấp THÌ chặn. NGOẠI LỆ: không | Chặn |

<!-- sdlc:table declares=NFR -->
| Mã | Yêu cầu | Chỉ tiêu đo | Cách kiểm chứng | Pha |
|---|---|---|---|---|
| NFR-01 | Nhanh | P95 tối đa 2 giây | Đo | 0 |

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện |
|---|---|
| ERR-A-01 | Sai |

Dòng BRQ-A-09: Không áp dụng: ngoài phạm vi pha này.
`;

describe('bộ đọc bảng đặc tả (readSpecTables)', () => {
  const spec = readSpecTables(SPEC);

  it('dòng FR có BRQ nguồn, ưu tiên, pha; bảng thiếu cột ghi tên cột thiếu', () => {
    expect(spec.fr[0]).toMatchObject({
      code: 'FR-A-01',
      line: 11,
      tableLine: 9,
      brqs: ['BRQ-A-01', 'BRQ-A-02'],
      priority: 'Bắt buộc',
      phase: '1',
      missingColumns: [],
    });
    expect(spec.fr[1]?.missingColumns).toEqual(['BRQ nguồn', 'Ưu tiên']);
  });

  it('BR: cột "Quy tắc" là quy tắc khi bảng có cột Tên; là tên khi bảng có cột điều kiện', () => {
    expect(spec.br[0]).toMatchObject({ code: 'BR-A-01', name: 'Hạn mức', result: 'Chặn' });
    expect(spec.br[0]?.rule).toMatch(/^Phạm vi/);
    expect(readSpecTables(BR_TEXT).br[0]).toMatchObject({
      name: 'Tỷ lệ',
      rule: 'Phạm vi: báo cáo. KHI tính THÌ R = A ÷ B × 100',
    });
  });

  it('NFR, ERR, BRQ', () => {
    expect(spec.nfr[0]).toMatchObject({ code: 'NFR-01', target: 'P95 tối đa 2 giây', phase: '0' });
    expect(spec.err).toEqual([{ code: 'ERR-A-01', line: 31 }]);
    expect(
      readBrqRows(`<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | Cha | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-A-01 | X | | Bắt buộc | 1 |`),
    ).toEqual([{ code: 'BRQ-A-01', line: 4, priority: 'Bắt buộc', phase: '1', parents: [] }]);
  });

  it('BRQ cha được phủ khi một BRQ con cháu có FR liên kết', () => {
    const row = (code: string, parents: string[]) => ({
      code,
      line: 1,
      priority: '',
      phase: '',
      parents,
    });
    const rows = [
      row('BRQ-A-01', []),
      row('BRQ-A-11', ['BRQ-A-01']),
      row('BRQ-A-21', ['BRQ-A-11']),
    ];
    expect([...coveredBrqs(rows, new Set(['BRQ-A-21']))].sort()).toEqual([
      'BRQ-A-01',
      'BRQ-A-11',
      'BRQ-A-21',
    ]);
    expect([...coveredBrqs(rows, new Set(['BRQ-A-01']))]).toEqual(['BRQ-A-01']);
  });

  it('bảng phạm vi theo pha; không có bảng thì Pha 0 đến 4', () => {
    expect(scopePhases([SPEC])).toEqual([0, 1]);
    expect(scopePhases(['# trống'])).toEqual([...DEFAULT_SCOPE_PHASES]);
  });

  it('dòng "Không áp dụng: <lý do>" ghi mã BRQ', () => {
    expect(notApplicableLine(SPEC, 'BRQ-A-09')).toBe(33);
    expect(notApplicableLine(SPEC, 'BRQ-A-01')).toBeUndefined();
    expect(notApplicableLine('BRQ-A-01 Không áp dụng:', 'BRQ-A-01')).toBeUndefined();
  });
});

describe('nhãn của BR, chỉ tiêu NFR, bảng trường', () => {
  it('Phạm vi, KHI, THÌ đủ và phần sau không trống', () => {
    expect(ruleLabelProblems('Phạm vi: FR-01. KHI A THÌ B. NGOẠI LỆ: C')).toEqual([]);
    expect(ruleLabelProblems('KHI A THÌ B')).toEqual(['thiếu nhãn Phạm vi']);
    expect(ruleLabelProblems('Phạm vi: . KHI THÌ B')).toEqual([
      'phần sau nhãn Phạm vi trống',
      'phần sau nhãn KHI trống',
    ]);
    expect(ruleLabelProblems('Scope: x. WHEN a THEN b')).toEqual([]);
    expect(ruleLabelProblems('Phạm vi: x. Khi a thì b')).toEqual([
      'thiếu nhãn KHI',
      'thiếu nhãn THÌ',
    ]);
    expect(isClarifyBr('Hạn mức (làm rõ)')).toBe(true);
  });

  it('chỉ tiêu có số kèm đơn vị, hoặc chờ xác nhận với Open item tồn tại', () => {
    expect(hasMeasuredTarget('P95 tối đa 2 giây')).toBe(true);
    expect(hasMeasuredTarget('Tối đa 30 giây với 5.000 mã')).toBe(true);
    expect(hasMeasuredTarget('95%')).toBe(true);
    expect(hasMeasuredTarget('Nhanh')).toBe(false);
    expect(hasMeasuredTarget('Phiên bản 2')).toBe(false);
    expect(hasMeasuredTarget('Hai lần chạy cho 0 khác biệt')).toBe(true);
    const items = new Set([25]);
    expect(nfrTargetProblem('Nhanh (chờ xác nhận, Open item 25)', items)).toBeUndefined();
    expect(nfrTargetProblem('Nhanh (chờ xác nhận, Open item 7)', items)).toBe(
      'Open item 7 không có trong danh sách điểm mở của SRS',
    );
    expect(nfrTargetProblem('Nhanh', items)).toMatch(/không có số kèm đơn vị/);
  });

  it('bảng trường: cột Loại, Kiểm tra trống là vấn đề; dòng nhóm bỏ qua', () => {
    const text = `| Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|
| **Nhóm** | | | | |
| Tên | Ô chữ | Có | | 1 đến 150 ký tự |
| Ngày | | Có | | |`;
    expect(fieldTableProblems(text)).toEqual([
      { line: 5, field: 'Ngày', missing: ['Loại', 'Kiểm tra'] },
    ]);
  });
});
