import { parseDocument } from '@sdlc-studio/core/docstore';
import { describe, expect, it } from 'vitest';

import type { Claim, ClarifyQuestion, DataPoint, Source } from './model.js';
import {
  answerQuestion,
  canDecide,
  checkAttachment,
  checkIdea,
  dataAgeDays,
  decideOpenItem,
  decisionChangeText,
  resolveOpenItemMarkers,
  isStale,
  markSource,
  requireAnswered,
  reviewValid,
  sourceProblem,
  splitBrd,
} from './rules.js';
import { contentItems, dataRefs, declaredTables, paragraphs, unitNumbers } from './text.js';

const point = (id: number, sourceNo: number): DataPoint => ({
  id,
  value: String(id * 10),
  sourceNo,
  retrievedOn: '2026-11-28',
  excerpt: 'trích',
  needsFix: false,
});

describe('BR-S1-21 tuổi của số liệu (TSK-077)', () => {
  it('lấy ngày 28/11/2026: nộp 26/02/2027 là 90 ngày, không gắn cờ; nộp 27/02/2027 là 91 ngày, gắn cờ', () => {
    const a = dataAgeDays('2026-11-28', '2027-02-26T23:59:59Z');
    expect(a).toBe(90);
    expect(isStale(a, 90)).toBe(false);
    const b = dataAgeDays('2026-11-28', '2027-02-27T00:00:00Z');
    expect(b).toBe(91);
    expect(isStale(b, 90)).toBe(true);
    expect(dataAgeDays('2026-11-28', '2026-11-28')).toBe(0);
  });
});

describe('BR-S1-22 nguồn không phải đường dẫn, FR-S1-07 đánh dấu không dùng (TSK-077)', () => {
  const sources: Source[] = [
    { no: 1, kind: 'url', ref: 'https://example.com/a', status: 'used' },
    { no: 2, kind: 'upload', ref: 'khao-sat.pdf', status: 'used' },
    { no: 3, kind: 'owner', ref: 'Chủ sản phẩm', status: 'used' },
    { no: 4, kind: 'url', ref: 'https://example.com/b', status: 'used' },
  ];

  it('tên tài liệu phải có tệp tải lên; chủ sản phẩm kèm ngày thì đạt; nguồn không tồn tại', () => {
    expect(sourceProblem(point(1, 2), sources, [])).toBe(
      'nguồn "khao-sat.pdf" không có tệp tải lên tương ứng',
    );
    expect(
      sourceProblem(point(1, 2), sources, ['docs/BRD/_data/attachments/khao-sat.pdf']),
    ).toBeUndefined();
    expect(sourceProblem(point(1, 3), sources, [])).toBeUndefined();
    expect(sourceProblem(point(1, 1), sources, [])).toBeUndefined();
    expect(sourceProblem(point(1, 9), sources, [])).toContain('không có trong danh mục nguồn');
  });

  it('nguồn có 2 số liệu và 1 nhận định dựa vào: đánh dấu không dùng báo 3 mục cần sửa; dùng lại thì hết', () => {
    const claims: Claim[] = [
      { id: 1, content: 'Dựa vào nguồn 1', kind: 'derived', sourceNos: [1], needsFix: false },
      { id: 2, content: 'Có nguồn 1 và 4', kind: 'derived', sourceNos: [1, 4], needsFix: false },
      { id: 3, content: 'Chưa kiểm chứng', kind: 'unverified', needsFix: false },
    ];
    const set = { sources, dataPoints: [point(1, 1), point(2, 1), point(3, 4)], claims };
    const off = markSource(set, 1, 'unused');
    expect(off.ok && off.value.needsFix).toEqual({ dataPoints: [1, 2], claims: [1] });
    expect(off.ok && off.value.dataPoints.map((d) => d.needsFix)).toEqual([true, true, false]);
    expect(sourceProblem(point(1, 1), off.ok ? off.value.sources : [], [])).toBe(
      'nguồn số 1 đã đánh dấu không dùng',
    );
    if (!off.ok) return;
    const back = markSource(off.value, 1, 'used');
    expect(back.ok && back.value.needsFix).toEqual({ dataPoints: [], claims: [] });
    expect(back.ok && back.value.claims.map((c) => c.needsFix)).toEqual([false, false, false]);
    expect(markSource(set, 9, 'unused').ok).toBe(false);
  });

  it('BR-S1-23 và ERR-S1-05: bản ghi rà soát chỉ hiệu lực với đúng commit nội dung', () => {
    const r = { reviewer: 'huy', at: '2026-11-30T08:00:00Z', contentCommit: 'a'.repeat(40) };
    expect(reviewValid(r, 'a'.repeat(40))).toBe(true);
    expect(reviewValid(r, 'b'.repeat(40))).toBe(false);
    expect(reviewValid(undefined, 'a'.repeat(40))).toBe(false);
  });
});

describe('phiếu ý tưởng và tệp đính kèm (ERR-S1-01, ERR-S1-04)', () => {
  const idea = {
    problem: '  Quy trình rời rạc  ',
    users: 'Một người làm',
    outcome: 'Tài liệu ký theo cổng',
    constraints: 'Không có ràng buộc',
  };
  it('4 trường 10 đến 5.000 ký tự sau khi bỏ khoảng trắng', () => {
    expect(checkIdea(idea)).toMatchObject({ ok: true, value: { problem: 'Quy trình rời rạc' } });
    const short = checkIdea({ ...idea, users: '   ngắn    ' });
    expect(!short.ok && [short.error.code, short.error.params['field']]).toEqual([
      'ERR-S1-01',
      'users',
    ]);
    expect(checkIdea({ ...idea, outcome: 'x'.repeat(5001) }).ok).toBe(false);
    // DEF-P4-033: Ràng buộc đã biết = "Không có" (bản en "None") hợp lệ dù ngắn hơn 10 ký tự.
    expect(checkIdea({ ...idea, constraints: '  Không có ' })).toMatchObject({
      ok: true,
      value: { constraints: 'Không có' },
    });
    expect(checkIdea({ ...idea, constraints: 'None' }).ok).toBe(true);
    expect(checkIdea({ ...idea, constraints: 'Không' }).ok).toBe(false);
    expect(checkIdea({ ...idea, users: 'Không có' }).ok).toBe(false);
  });
  it('DEF-P4-061: lỗi ERR-S1-04 kèm định dạng viết hoa như SRS-01', () => {
    const r = checkAttachment('chay.exe', new Uint8Array([77, 90]));
    expect(!r.ok && r.error.params['extensions']).toMatch(/^PDF, DOCX, XLSX, MD, TXT/);
  });

  it('kiểm đuôi, cỡ và chữ ký đầu tệp', () => {
    const pdf = new TextEncoder().encode('%PDF-1.7\n');
    expect(checkAttachment('Khảo sát.pdf', pdf)).toEqual({
      ok: true,
      value: { path: 'docs/BRD/_data/attachments/Khảo sát.pdf' },
    });
    expect(
      checkAttachment('../../x/ghi-chu.md', new TextEncoder().encode('# Ghi chú')),
    ).toMatchObject({
      ok: true,
      value: { path: 'docs/BRD/_data/attachments/ghi-chu.md' },
    });
    const reason = (r: ReturnType<typeof checkAttachment>) => !r.ok && r.error.params['reason'];
    expect(reason(checkAttachment('gia.pdf', new TextEncoder().encode('MZ...')))).toBe('signature');
    expect(reason(checkAttachment('chay.exe', pdf))).toBe('type');
    expect(reason(checkAttachment('lon.pdf', new Uint8Array(20 * 1024 * 1024 + 1)))).toBe('size');
    expect(reason(checkAttachment('nhi-phan.txt', new Uint8Array([0x41, 0, 0x42])))).toBe(
      'signature',
    );
  });
});

describe('hỏi đáp và điểm mở (mục 4, 5.1, 5.3 của DDD-01)', () => {
  const questions: ClarifyQuestion[] = [
    { id: 1, content: 'Ai dùng?', status: 'unanswered' },
    { id: 2, content: 'Có cần tiếng Anh?', status: 'unanswered' },
  ];

  it('còn câu chưa trả lời thì ERR-S1-02 kèm số câu', () => {
    const r = requireAnswered(questions);
    expect(!r.ok && [r.error.code, r.error.params['n']]).toEqual(['ERR-S1-02', 2]);
  });

  it('"chưa quyết định" tạo điểm mở không chặn; quyết định điểm mở thì câu hỏi thành đã trả lời', () => {
    const a = answerQuestion(questions, [], 1, { status: 'answered', answer: ' Huy ' }, 1);
    expect(a.ok && a.value.question).toEqual({
      id: 1,
      content: 'Ai dùng?',
      status: 'answered',
      answer: 'Huy',
    });
    expect(!answerQuestion(questions, [], 1, { status: 'answered', answer: ' ' }, 1).ok).toBe(true);
    const u = answerQuestion(questions, [], 2, { status: 'undecided' }, 7);
    if (!u.ok) throw new Error('undecided');
    expect(u.value.created).toMatchObject({
      no: 7,
      content: 'Có cần tiếng Anh?',
      blocking: 'none',
    });
    expect(u.value.question).toMatchObject({ status: 'undecided', openItem: 7 });
    // Đánh dấu lại không tạo điểm mở thứ hai.
    const again = answerQuestion(
      u.value.questions,
      u.value.openItems,
      2,
      { status: 'undecided' },
      8,
    );
    expect(again.ok && again.value.openItems.length).toBe(1);

    const d1 = decideOpenItem(u.value.openItems, u.value.questions, 7, 'Có', '2026-11-30');
    if (!d1.ok) throw new Error('decide');
    expect(d1.value.item).toMatchObject({ decision: 'Có', decidedOn: '2026-11-30' });
    expect(d1.value.item.history).toBeUndefined();
    expect(d1.value.questions[1]).toMatchObject({ status: 'answered', answer: 'Có', openItem: 7 });
    const d2 = decideOpenItem(d1.value.openItems, d1.value.questions, 7, 'Không', '2026-12-01');
    expect(d2.ok && d2.value.item.history).toEqual(['Có (2026-11-30)']);
    expect(!decideOpenItem(d1.value.openItems, [], 9, 'x', '2026-12-01').ok).toBe(true);
  });

  it('BRD đã ký: chọn phương án cần CR đã duyệt (ERR-S1-03)', () => {
    expect(canDecide(false, false).ok).toBe(true);
    expect(canDecide(true, true).ok).toBe(true);
    const r = canDecide(true, false);
    expect(!r.ok && r.error.code).toBe('ERR-S1-03');
  });
});

const OVERVIEW = `---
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

## 1. Mục tiêu

<!-- sdlc:table declares=BO -->
| Mã | Mục tiêu | Chỉ số đo | Ngưỡng |
|---|---|---|---|
| BO-01 | Phủ 8 giai đoạn | Số giai đoạn | 8 |

## 2. Yêu cầu

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | BO | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-COR-01 | Hệ mã thống nhất | BO-01 | Bắt buộc | 0 |

## 3. Phạm vi

Nội dung.
`;

describe('tách BRD (mục 5.4 của DDD-01)', () => {
  it('chuyển nguyên văn mục 2, để lại tiêu đề và liên kết; mỗi mã ở đúng một tệp', () => {
    const parsed = parseDocument('docs/BRD/brd-mau.vi.md', new TextEncoder().encode(OVERVIEW));
    if (!parsed.ok || !parsed.value.meta) throw new Error('parse');
    const out = splitBrd(
      {
        path: 'docs/BRD/brd-mau.vi.md',
        text: OVERVIEW,
        meta: parsed.value.meta,
        sections: parsed.value.sections,
      },
      [{ id: 'BRD-01', fileName: 'brd-01-yeu-cau', title: 'Yêu cầu', sectionIds: ['2'] }],
      '30/11/2026',
    );
    if (!out.ok) throw new Error(JSON.stringify(out.error));
    const [detail] = out.value.details;
    expect(detail?.path).toBe('docs/BRD/brd-01-yeu-cau.vi.md');
    expect(out.value.overview.text).toContain(
      '## 2. Yêu cầu\n\nNội dung chuyển sang [BRD-01](brd-01-yeu-cau.vi.md).\n\n## 3. Phạm vi',
    );
    expect(out.value.overview.text).not.toContain('BRQ-COR-01');
    const d = parseDocument(detail?.path ?? '', new TextEncoder().encode(detail?.text ?? ''));
    if (!d.ok) throw new Error(JSON.stringify(d.error));
    expect(d.value.meta).toMatchObject({
      id: 'BRD-01',
      parent: 'BRD-MAU',
      template: 'brd-detail@1',
    });
    expect(d.value.declarations.map((x) => x.code)).toEqual(['BRQ-COR-01']);
    const o = parseDocument(
      'docs/BRD/brd-mau.vi.md',
      new TextEncoder().encode(out.value.overview.text),
    );
    expect(o.ok && o.value.declarations.map((x) => x.code)).toEqual(['BO-01']);
    expect(d.value.changelog).toHaveLength(1);
  });

  it('mục không phải cấp 2, mục thuộc hai phần, tên tệp sai thì SYS-02', () => {
    const parsed = parseDocument('docs/BRD/brd-mau.vi.md', new TextEncoder().encode(OVERVIEW));
    if (!parsed.ok || !parsed.value.meta) throw new Error('parse');
    const src = {
      path: 'docs/BRD/brd-mau.vi.md',
      text: OVERVIEW,
      meta: parsed.value.meta,
      sections: parsed.value.sections,
    };
    const part = { id: 'BRD-01', fileName: 'brd-01-a', title: 'A', sectionIds: ['2'] };
    expect(splitBrd(src, [{ ...part, sectionIds: ['9'] }], 'x').ok).toBe(false);
    expect(splitBrd(src, [part, { ...part, id: 'BRD-02', fileName: 'brd-02-b' }], 'x').ok).toBe(
      false,
    );
    expect(splitBrd(src, [{ ...part, fileName: 'Sai Ten' }], 'x').ok).toBe(false);
    expect(splitBrd(src, [], 'x').ok).toBe(false);
  });
});

describe('đọc văn bản (mục 3.3 của DDD-01)', () => {
  it('bảng khai báo có số dòng của cả tệp; tham chiếu; đoạn; số có đơn vị', () => {
    const t = declaredTables(OVERVIEW);
    expect(t.map((x) => [x.kind, x.rows[0]?.cells[0], x.rows[0]?.line])).toEqual([
      ['BO', 'BO-01', 24],
      ['BRQ', 'BRQ-COR-01', 31],
    ]);
    const text = [
      '---',
      'id: X',
      '---',
      'Thị trường đạt [[SL-1]] năm nay, 42 % nhóm dùng ba công cụ. [[ND-2]]',
      '',
      'Đoạn không có tham chiếu, BO-01 ở Pha 1, giá 1.200 USD.',
      '',
      '`50 %` trong mã không tính.',
      '',
      '| Cột | 15 triệu |',
      '',
      'Tỷ lệ trễ hạn là 40 phần trăm.',
    ].join('\n');
    expect(dataRefs(text)).toEqual([
      { kind: 'SL', n: 1, line: 4 },
      { kind: 'ND', n: 2, line: 4 },
    ]);
    expect(unitNumbers(text).map((u) => [u.line, u.text])).toEqual([
      [4, '42 %'],
      [6, '1.200 USD'],
      [10, '15 triệu'],
      [12, '40 phần trăm'],
    ]);
    expect(paragraphs(text).map((p) => p.line)).toEqual([4, 6, 8, 12]);
    expect(contentItems('- a\n\n| h |\n|---|\n| r |\n', 1, 5)).toBe(2);
    expect(contentItems('Văn bản\n', 1, 1)).toBe(0);
  });
});

describe('ghi quyết định điểm mở cập nhật BRD', () => {
  it('DEF-P4-036: đổi quyết định ghi giá trị cũ vào bảng thay đổi', () => {
    expect(decisionChangeText(undefined, 'Phương án C', 'vi')).toBe('Chọn phương án: Phương án C');
    expect(decisionChangeText('Phương án C', 'Phương án D', 'vi')).toBe(
      'Đổi phương án: Phương án C thành Phương án D',
    );
    expect(decisionChangeText('Option C', 'Option D', 'en')).toBe(
      'Option changed: Option C to Option D',
    );
  });

  it('DEF-P4-035: đoạn "(chờ xác nhận, Open item n)" được cập nhật theo quyết định', () => {
    const text = 'Hạn mức 5 triệu (chờ xác nhận, Open item 1). Phí (chờ xác nhận, Open item 12).';
    expect(resolveOpenItemMarkers(text, 1, 'Hạn mức\n10 triệu', 'vi')).toBe(
      'Hạn mức 5 triệu (đã quyết định, Open item 1: Hạn mức 10 triệu). Phí (chờ xác nhận, Open item 12).',
    );
    expect(resolveOpenItemMarkers('Fee (to be confirmed, Open item 2).', 2, 'None', 'en')).toBe(
      'Fee (decided, Open item 2: None).',
    );
  });
});
