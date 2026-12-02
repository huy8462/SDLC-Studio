import { describe, expect, it } from 'vitest';

import { nth } from '../sample-records.js';
import { runCor, srs } from './cor-sample.js';
import { sectionKey, templateSpecFromText } from './cor-template.js';
import { TEMPLATE } from './cor-sample.js';

const failing = (r: Map<string, { outcome: string }>) =>
  [...r].filter(([, x]) => x.outcome === 'fail').map(([k]) => k);

describe('CHK-COR-01 đến 05 (TSK-044)', () => {
  it('dự án mẫu đạt cả 11 CHK-COR; CHK-COR-11 đếm điểm mở chưa quyết định', async () => {
    const r = await runCor();
    expect([...r.keys()]).toHaveLength(11);
    expect(failing(r)).toEqual([]);
    expect(r.get('CHK-COR-11')).toMatchObject({ kind: 'stat', outcome: 'stat', value: '1' });
  });

  it('CHK-COR-01: mã sai định dạng của loại khai báo', async () => {
    const extraFr = '| FR-prj-9 | Sai định dạng | BRQ-COR-01 |\n';
    const r = await runCor({
      'docs/SRS/srs-01.vi.md': srs({ extraFr }),
      'docs/SRS/srs-01.en.md': srs({ language: 'en', extraFr }),
    });
    expect(failing(r)).toContain('CHK-COR-01');
    expect(r.get('CHK-COR-01')?.violations[0]).toMatchObject({ code: 'FR-prj-9', docId: 'SRS-01' });
  });

  it('CHK-COR-02: một mã khai báo hai lần trong cùng ngôn ngữ', async () => {
    const extraFr = '| FR-PRJ-01 | Trùng | BRQ-COR-01 |\n';
    const r = await runCor({ 'docs/SRS/srs-01.vi.md': srs({ extraFr }) });
    expect(r.get('CHK-COR-02')?.outcome).toBe('fail');
    expect(r.get('CHK-COR-02')?.violations.map((v) => v.code)).toEqual(['FR-PRJ-01']);
  });

  it('CHK-COR-03: tham chiếu tới mã không có khai báo', async () => {
    const fr = 'Tạo dự án theo BR-PRJ-77';
    const r = await runCor({
      'docs/SRS/srs-01.vi.md': srs({ fr }),
      'docs/SRS/srs-01.en.md': srs({ language: 'en', fr }),
    });
    expect(r.get('CHK-COR-03')?.violations.map((v) => v.code)).toEqual(['BR-PRJ-77', 'BR-PRJ-77']);
  });

  it('CHK-COR-04: mã mồ côi của tầng thuộc giai đoạn; loại ngoài `layers` thì bỏ qua', async () => {
    const extraFr = '| FR-PRJ-04 | Không có nguồn | |\n';
    const files = {
      'docs/SRS/srs-01.vi.md': srs({ extraFr }),
      'docs/SRS/srs-01.en.md': srs({ language: 'en', extraFr }),
    };
    const r = await runCor(files);
    expect(r.get('CHK-COR-04')?.violations.map((v) => v.code)).toEqual(['FR-PRJ-04']);
    const other = await runCor(files, 2, { layers: ['BR'] });
    expect(other.get('CHK-COR-04')?.outcome).toBe('pass');
  });

  it('CHK-COR-05: mục bắt buộc thiếu, mục trống, chữ mẫu và chỗ trống của template', async () => {
    const text = srs({
      body: '> Hướng dẫn: liệt kê FR.\n\nGiá trị {{điền}}.',
      brSection: '',
    }).replace('## 1. Yêu cầu chức năng', '## 1. Chức năng');
    const r = await runCor({ 'docs/SRS/srs-01.vi.md': text });
    const msgs = r.get('CHK-COR-05')?.violations.map((v) => v.message) ?? [];
    expect(msgs).toEqual([
      'Thiếu mục bắt buộc "Yêu cầu chức năng" của template srs-mini@1',
      'Còn dòng hướng dẫn của template',
      'Còn chỗ trống của template: Giá trị {{điền}}.',
      'Mục "Quy tắc nghiệp vụ" chưa có nội dung',
    ]);
    const missing = await runCor({
      'docs/SRS/srs-01.vi.md': srs().replace('srs-mini@1', 'khong-co@1'),
    });
    expect(nth(missing.get('CHK-COR-05')?.violations ?? [], 0).message).toContain('khong-co@1');
    // Bản dịch (có translationOf) không bị so với template của bản gốc.
    const en = srs({ language: 'en' })
      .replace('language: en', 'language: en\ntranslationOf: SRS-01')
      .replace('## 1. Yêu cầu chức năng', '## 1. Functional requirements');
    const translated = await runCor({
      'docs/SRS/srs-01.vi.md': srs(),
      'docs/SRS/srs-01.en.md': en,
    });
    expect(translated.get('CHK-COR-05')?.violations).toEqual([]);
  });

  it('đọc template: mục cấp 2 bỏ số thứ tự, dòng hướng dẫn, bỏ qua khối mã', () => {
    const spec = templateSpecFromText('t', `${TEMPLATE}\n\`\`\`\n## Không phải mục\n\`\`\`\n`);
    expect(spec.sections).toEqual([
      'Bảng ghi nhận thay đổi',
      'Yêu cầu chức năng',
      'Quy tắc nghiệp vụ',
    ]);
    expect(spec.samples).toEqual(['> Hướng dẫn: liệt kê FR.']);
    expect(sectionKey('3.1. Use Case')).toBe(sectionKey('use case'));
  });
});
