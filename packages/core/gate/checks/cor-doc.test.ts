import { describe, expect, it } from 'vitest';

import { stringifyYaml } from '../../kernel/index.js';
import { runCor, srs } from './cor-sample.js';
import { domainDataFrom } from './domain.js';
import { statementPart, wordPattern } from './cor-words.js';

describe('CHK-COR-06 đến 11 (TSK-044)', () => {
  it('CHK-COR-06: thiếu bản ngôn ngữ, lệch phiên bản, mã chỉ có ở một bản (BR-COR-08)', async () => {
    const noEn = await runCor({ 'docs/SRS/srs-01.en.md': '' });
    expect(noEn.get('CHK-COR-06')?.violations.map((v) => v.message)).toEqual([
      'Thiếu bản ngôn ngữ en',
    ]);
    const viOnly = await runCor({ 'docs/SRS/srs-01.en.md': '' }, 2, { languages: ['vi'] });
    expect(viOnly.get('CHK-COR-06')?.outcome).toBe('pass');
    const drift = await runCor({
      'docs/SRS/srs-01.en.md': srs({
        language: 'en',
        version: '0.3',
        extraFr: '| FR-PRJ-04 | Chỉ ở bản en | BRQ-COR-01 |\n',
      }),
    });
    const v = drift.get('CHK-COR-06')?.violations ?? [];
    expect(v.map((x) => x.message)).toEqual([
      'Hai bản khác phiên bản: vi 0.2, en 0.3',
      'Mã FR-PRJ-04 chỉ có ở bản en',
    ]);
    expect(v[1]?.code).toBe('FR-PRJ-04');
  });

  it('CHK-COR-07: Open item không có trong tệp điểm mở; tệp sai lược đồ cũng không đạt', async () => {
    const body = 'Hạn (chờ xác nhận, Open item 1) và mức phí (chờ xác nhận, Open item 4).';
    const r = await runCor({
      'docs/SRS/srs-01.vi.md': srs({ body }),
      'docs/SRS/srs-01.en.md': srs({ language: 'en', body: 'Fee (to be confirmed, Open item 1).' }),
    });
    const v = r.get('CHK-COR-07')?.violations ?? [];
    expect(v.map((x) => x.message)).toEqual([
      'Open item 4 không có trong SRS/_data/open-items.yaml',
    ]);
    const bad = await runCor({
      'docs/SRS/_data/open-items.yaml': stringifyYaml({ items: [{ no: 1 }] }),
    });
    expect(bad.get('CHK-COR-07')?.outcome).toBe('fail');
    const none = await runCor({ 'docs/SRS/_data/open-items.yaml': '' });
    expect(none.get('CHK-COR-07')?.violations).toHaveLength(2);
    expect(none.get('CHK-COR-11')?.value).toBe('0');
  });

  it('CHK-COR-08: dòng cuối của bảng ghi nhận thay đổi phải ghi phiên bản hiện tại', async () => {
    const r = await runCor({ 'docs/SRS/srs-01.vi.md': srs({ changelogVersion: '0.1' }) });
    expect(r.get('CHK-COR-08')?.violations.map((v) => v.message)).toEqual([
      'Dòng cuối của bảng ghi nhận thay đổi ghi phiên bản 0.1, phiên bản hiện tại là 0.2',
    ]);
  });

  it('CHK-COR-09 là Chặn ở cổng 2, Gắn cờ ở cổng khác; chỉ xét vùng khai báo của FR, BR, NFR', async () => {
    const files = {
      'docs/SRS/srs-01.vi.md': srs({
        fr: 'Tạo dự án NHANH',
        body: 'Phần mở đầu nhanh gọn không phải yêu cầu (chờ xác nhận, Open item 1).',
      }),
    };
    const g2 = await runCor(files, 2);
    expect(g2.get('CHK-COR-09')).toMatchObject({ kind: 'block', outcome: 'fail' });
    expect(g2.get('CHK-COR-09')?.violations).toEqual([
      expect.objectContaining({
        code: 'FR-PRJ-01',
        docId: 'SRS-01',
        message: 'Từ mơ hồ "nhanh"; gợi ý: Nêu độ trễ tối đa',
      }),
    ]);
    const g3 = await runCor(files, 3);
    expect(g3.get('CHK-COR-09')?.kind).toBe('flag');
    // Không khớp trong từ dài hơn; "v.v." có dấu chấm vẫn khớp đúng.
    expect('nhanhchóng'.match(wordPattern('nhanh'))).toBeNull();
    expect('A, B v.v. và'.match(wordPattern('v.v.'))).not.toBeNull();
    expect('AxvXv.'.match(wordPattern('v.v.'))).toBeNull();
  });

  it('CHK-COR-09 bỏ phần trong ngoặc kép và phần trích BRD (BR-S2-23)', async () => {
    expect(statementPart('Hệ thống "phản hồi nhanh" ngay. Trích BRD: nhanh')).toBe(
      'Hệ thống   ngay. ',
    );
    expect(statementPart('Ghi “nhanh” theo BRD')).toBe('Ghi   theo BRD');
    const r = await runCor(
      { 'docs/SRS/srs-01.vi.md': srs({ fr: 'Tạo dự án. Trích BRD: tạo nhanh' }) },
      2,
    );
    expect(r.get('CHK-COR-09')?.outcome).toBe('pass');
  });

  it('CHK-COR-10: từ không dùng của bảng thuật ngữ là Gắn cờ, bỏ qua khối mã', async () => {
    const body = 'Ghi vấn đề tồn đọng (chờ xác nhận, Open item 1).\n\n```\nvấn đề tồn đọng\n```';
    const r = await runCor({ 'docs/SRS/srs-01.vi.md': srs({ body }) });
    expect(r.get('CHK-COR-10')).toMatchObject({ kind: 'flag', outcome: 'fail' });
    expect(r.get('CHK-COR-10')?.violations.map((v) => v.message)).toEqual([
      'Từ không dùng "vấn đề tồn đọng"; dùng "điểm mở"',
    ]);
  });

  it('đọc dữ liệu gói miền bỏ qua mục sai dạng', () => {
    const d = domainDataFrom({
      vagueWords: { vi: [{ word: '' }, 'nhanh', 3], en: 'x' },
      glossary: { terms: [{ vi: 'a', avoid: ['b', ''] }, { en: 'c', avoidEn: ['d'] }, 'z'] },
    });
    expect(d.vagueWords).toEqual({ vi: [{ word: 'nhanh' }] });
    expect(d.avoidWords).toEqual([
      { word: 'b', language: 'vi', use: 'a' },
      { word: 'd', language: 'en', use: 'c' },
    ]);
  });
});
