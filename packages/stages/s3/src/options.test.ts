import { describe, expect, it } from 'vitest';

import { checkConstraints, forbiddenNames } from './constraints.js';
import type { ArchOption } from './model.js';
import {
  adrFromChoice,
  adrReplacing,
  choiceAdrs,
  choose,
  decisionsOutOfRange,
  findOption,
  insertAdr,
  missingRatings,
  optionRefs,
  setAdrStatus,
  withRatings,
} from './options.js';
import { readAdrDetails, readAdrRows } from './tsd.js';

const A: ArchOption = {
  decisionKey: 'style',
  name: 'Một khối',
  description: 'Lõi là thư viện.',
  pros: 'Một ngôn ngữ',
  cons: 'Khó mở rộng',
  ratings: [
    { nfr: 'NFR-01', level: 'meets', reason: 'Một bộ nối' },
    { nfr: 'NFR-02', level: 'fails', reason: 'Không quét' },
  ],
  chosen: false,
};
const B: ArchOption = { ...A, name: 'Nhiều dịch vụ', cons: 'Phải cài container', ratings: [] };
const C: ArchOption = { ...A, decisionKey: 'storage', name: 'Git' };

const ADR_DOC = [
  '# Sổ ADR',
  '',
  '<!-- sdlc:table declares=ADR -->',
  '| Mã | Tiêu đề | Trạng thái | NFR liên quan | ADR thay thế |',
  '|---|---|---|---|---|',
  '| ADR-001 | Kiểu kiến trúc | Đã chọn | NFR-01 | |',
  '',
  '## ADR-001. Kiểu kiến trúc',
  '',
  '| Mục | Nội dung |',
  '|---|---|',
  '| Trạng thái | Đã chọn |',
  '| Bối cảnh | Một người dùng |',
  '| Quyết định | Một khối |',
  '| Phương án đã loại | Nhiều dịch vụ |',
  '| Hệ quả | Đơn giản |',
  '| NFR liên quan | NFR-01 |',
  '',
].join('\n');

describe('ràng buộc kỹ thuật (TSK-091, FR-S3-01)', () => {
  it('chuẩn hóa và nhận danh sách hợp lệ, danh sách rỗng là hợp lệ', () => {
    const r = checkConstraints([{ kind: 'must_use', name: '  Git   cục bộ ', version: '' }]);
    expect(r).toEqual({ ok: true, value: [{ kind: 'must_use', name: 'Git cục bộ' }] });
    expect(checkConstraints([])).toEqual({ ok: true, value: [] });
  });

  it('một tên vừa bắt buộc dùng vừa không được dùng là ERR-S3-02 kèm tên (BR-S3-06)', () => {
    const r = checkConstraints([
      { kind: 'must_use', name: 'PostgreSQL', version: '16' },
      { kind: 'must_not_use', name: 'postgresql ' },
    ]);
    expect(!r.ok && [r.error.code, r.error.params['name']]).toEqual(['ERR-S3-02', 'postgresql']);
  });

  it('sai lược đồ là SYS-02', () => {
    const r = checkConstraints([{ kind: 'must_use', name: 'x'.repeat(101) }]);
    expect(!r.ok && r.error.code).toBe('SYS-02');
    expect(checkConstraints('x').ok).toBe(false);
  });

  it('tên công nghệ thuộc danh sách không được dùng', () => {
    expect(
      forbiddenNames([{ kind: 'must_not_use', name: 'Docker' }], ['docker', 'Node.js']),
    ).toEqual(['docker']);
  });
});

describe('phương án kiến trúc và ADR (TSK-091, FR-S3-02, FR-S3-03)', () => {
  it('mã phương án theo quyết định', () => {
    expect(optionRefs([A, B, C]).map((r) => r.id)).toEqual(['style.1', 'style.2', 'storage.1']);
    expect(findOption([A, B, C], 'storage.1')?.option.name).toBe('Git');
    expect(findOption([A], 'style.2')).toBeUndefined();
    expect(decisionsOutOfRange([A, A, A, A, C])).toEqual(['style']);
  });

  it('tiêu chí 5 của SRS-03: chỉ có 1 phương án thì ERR-S3-01', () => {
    const r = choose([A, C], 'storage.1', ['NFR-01']);
    expect(!r.ok && r.error.code).toBe('ERR-S3-01');
  });

  it('phương án còn ô trống trong bảng so sánh là ERR-S3-04 kèm NFR (BR-S3-23)', () => {
    expect(missingRatings(B, ['NFR-01'])).toEqual(['NFR-01']);
    const r = choose([A, B], 'style.2', ['NFR-01', 'NFR-02']);
    expect(!r.ok && [r.error.code, r.error.params['nfrs']]).toEqual([
      'ERR-S3-04',
      'NFR-01, NFR-02',
    ]);
  });

  it('chọn đặt chosen cho đúng một phương án của quyết định', () => {
    const r = choose([{ ...B, chosen: true }, A, C], 'style.2', ['NFR-01', 'NFR-02']);
    if (!r.ok) throw new Error(r.error.code);
    expect(r.value.options.map((o) => o.chosen)).toEqual([false, true, false]);
    expect(r.value.others.map((o) => o.name)).toEqual(['Nhiều dịch vụ']);
  });

  it('sửa mức đáp ứng: lược đồ, NFR lặp lại', () => {
    const r = withRatings([A, B], 'style.2', [
      { nfr: 'NFR-01', level: 'partial', reason: 'Một phần' },
    ]);
    expect(r.ok && r.value[1]?.ratings).toEqual([
      { nfr: 'NFR-01', level: 'partial', reason: 'Một phần' },
    ]);
    expect(withRatings([A], 'style.1', [{ nfr: 'NFR-01', level: 'x', reason: 'a' }]).ok).toBe(
      false,
    );
    const dup = { nfr: 'NFR-01', level: 'meets', reason: 'a' };
    expect(withRatings([A], 'style.1', [dup, dup]).ok).toBe(false);
    expect(withRatings([A], 'none.1', []).ok).toBe(false);
  });

  it('ADR lập từ lựa chọn: NFR liên quan bỏ mức Không đáp ứng; thêm dòng bảng và mục chi tiết', () => {
    const content = adrFromChoice(
      { key: 'style', title: 'Kiểu kiến trúc', context: 'Một người, tự cài' },
      'style',
      A,
      [B],
      'Đáp ứng đủ NFR',
      'vi',
    );
    expect(content.nfrs).toEqual(['NFR-01']);
    expect(content.rejected).toBe('Nhiều dịch vụ: Phải cài container');
    const out = insertAdr(ADR_DOC, 'ADR-002', content, 'vi');
    if (!out.ok) throw new Error(out.error.code);
    const rows = readAdrRows(out.value);
    expect(rows.map((r) => [r.code, r.status])).toEqual([
      ['ADR-001', 'chosen'],
      ['ADR-002', 'chosen'],
    ]);
    const d = readAdrDetails(out.value).find((x) => x.code === 'ADR-002');
    expect(d).toMatchObject({ context: 'Một người, tự cài', nfrs: 'NFR-01' });
    expect(d?.decision).toMatch(/Lý do chọn: Đáp ứng đủ NFR$/);
    expect(insertAdr(out.value, 'ADR-002', content, 'vi').ok).toBe(false);
    // TSD chưa có sổ ADR (dự án mới, test Windows Pha 2): thêm mục sổ ADR rồi ghi ADR đầu tiên.
    const fresh = insertAdr(
      '# TSD\n\n## 1. Kiến trúc hiện trạng\n\nChưa có.\n',
      'ADR-001',
      content,
      'vi',
    );
    if (!fresh.ok) throw new Error(fresh.error.code);
    expect(fresh.value).toContain('## Sổ ADR\n\n<!-- sdlc:table declares=ADR -->');
    expect(readAdrRows(fresh.value).map((r) => [r.code, r.status])).toEqual([
      ['ADR-001', 'chosen'],
    ]);
  });

  it('thay ADR (BR-S3-22): ADR mới Đã chọn, ADR cũ Bị thay thế, ghi mã thay', () => {
    const neu = adrReplacing(
      { code: 'ADR-001', title: 'Kiểu kiến trúc', nfrs: ['NFR-01'] },
      'Đổi',
      'vi',
    );
    const added = insertAdr(ADR_DOC, 'ADR-002', neu, 'vi');
    if (!added.ok) throw new Error(added.error.code);
    const done = setAdrStatus(added.value, 'ADR-001', 'superseded', 'vi', 'ADR-002');
    if (!done.ok) throw new Error(done.error.code);
    const old = readAdrRows(done.value).find((r) => r.code === 'ADR-001');
    expect(old).toMatchObject({ status: 'superseded', replacedBy: 'ADR-002' });
    expect(readAdrDetails(done.value).find((x) => x.code === 'ADR-001')?.status).toBe(
      'Bị thay thế bởi ADR-002',
    );
    expect(setAdrStatus(ADR_DOC, 'ADR-009', 'chosen', 'vi').ok).toBe(false);
  });

  it('đổi trạng thái giữ nguyên ô có dấu |: thoát lại khi viết dòng', () => {
    const doc = ADR_DOC.replace(
      '| ADR-001 | Kiểu kiến trúc |',
      '| ADR-001 | Redis \\| Memcached |',
    );
    expect(readAdrRows(doc)[0]?.title).toBe('Redis | Memcached');
    const out = setAdrStatus(doc, 'ADR-001', 'superseded', 'vi', 'ADR-002');
    if (!out.ok) throw new Error(out.error.code);
    expect(out.value).toContain(
      '| ADR-001 | Redis \\| Memcached | Bị thay thế bởi ADR-002 | NFR-01 | ADR-002 |',
    );
    expect(readAdrRows(out.value)[0]).toMatchObject({
      title: 'Redis | Memcached',
      status: 'superseded',
      nfrs: ['NFR-01'],
      replacedBy: 'ADR-002',
    });
  });

  it('lý do có CR đơn lẻ, U+2028 hay ký tự điều khiển không làm vỡ bảng ADR', () => {
    const reason = 'Lý do hợp lệ\r| Trạng thái | Đã chọn |\u2028x\u0007y';
    const out = insertAdr(
      ADR_DOC,
      'ADR-002',
      adrReplacing({ code: 'ADR-001', title: 'Kiểu kiến trúc', nfrs: ['NFR-01'] }, reason, 'vi'),
      'vi',
    );
    if (!out.ok) throw new Error(out.error.code);
    for (const ch of ['\r', '\u2028', '\u0007']) expect(out.value).not.toContain(ch);
    expect(out.value).toContain('| Quyết định | Lý do hợp lệ \\| Trạng thái \\| Đã chọn \\| xy |');
  });

  it('ADR của lựa chọn trước trong cùng quyết định nhận theo tiêu đề; bối cảnh ghi mã bị thay', () => {
    const first = adrFromChoice(
      { key: 'style', title: 'Kiểu' },
      'style',
      A,
      [B],
      'Đủ NFR của pha',
      'vi',
    );
    const doc = insertAdr(ADR_DOC, 'ADR-002', first, 'vi');
    if (!doc.ok) throw new Error(doc.error.code);
    expect(choiceAdrs(doc.value, { key: 'style', title: 'Kiểu' }, 'style', A)).toEqual(['ADR-002']);
    expect(choiceAdrs(doc.value, { key: 'style', title: 'Kiểu' }, 'style', B)).toEqual([]);
    const next = adrFromChoice(
      { key: 'style', title: 'Kiểu' },
      'style',
      B,
      [A],
      'Đổi theo NFR mới',
      'vi',
      ['ADR-002'],
    );
    expect(next.context).toBe('Thay ADR-002. Kiểu');
  });
});
