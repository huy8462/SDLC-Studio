import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { appError } from '../kernel/result.js';
import { fillParams, formatError, formatMessage, LANGUAGES, loadMessages } from './messages.js';

/** Đọc bảng mã lỗi của một SRS (mục 9 của SRS-00): mã → cột "Thông báo cho người dùng". */
function srsMessages(file: string): Map<string, string> {
  const text = readFileSync(new URL(`../../../docs/SRS/${file}`, import.meta.url), 'utf8');
  const lines = text.split(/\r?\n/);
  const header = lines.findIndex((l) =>
    /^\| Mã \| Điều kiện phát sinh \| Thông báo cho người dùng \|/.test(l),
  );
  expect(header).toBeGreaterThan(0);
  const map = new Map<string, string>();
  for (const line of lines.slice(header + 2)) {
    if (!line.startsWith('|')) break;
    const cells = line.split('|').map((c) => c.trim());
    const [code, , message] = cells.slice(1);
    if (code && message) map.set(code, message);
  }
  return map;
}

const PHASE0_GROUPS = /^ERR-(PRJ|DOC|TRC|AIC)-\d{2}$/;
const SYS_CODES = Array.from({ length: 8 }, (_, i) => `SYS-0${i + 1}`);
const placeholders = (s: string): string[] =>
  [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? '').sort();

describe('bảng thông báo của mã lỗi', () => {
  const srs = srsMessages('SRS-00-loi-va-nen-tang-web.vi.md');
  const srs01 = srsMessages('SRS-01-nghien-cuu-thi-truong-va-brd.vi.md');
  const srs02 = srsMessages('SRS-02-phan-tich-nghiep-vu-va-srs.vi.md');
  const srs03 = srsMessages('SRS-03-danh-gia-ky-thuat-tsd-ddd.vi.md');
  const srs04 = srsMessages('SRS-04-thiet-ke-ui-ux-va-prototype.vi.md');
  const srs05 = srsMessages('SRS-05-lap-trinh.vi.md');
  const srs06 = srsMessages('SRS-06-kiem-thu-sit-uat.vi.md');
  const srs07 = srsMessages('SRS-07-ha-tang-performance-pentest-go-live.vi.md');
  const srs08 = srsMessages('SRS-08-tai-lieu-van-hanh-va-huong-dan-su-dung.vi.md');
  const vi = loadMessages('vi');
  const en = loadMessages('en');

  it('hai tệp ngôn ngữ có cùng tập khóa và cùng ô tham số', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(vi).sort());
    for (const code of Object.keys(vi)) {
      expect(placeholders(en[code] ?? ''), code).toEqual(placeholders(vi[code] ?? ''));
    }
  });

  it('không có thông báo rỗng', () => {
    for (const lang of LANGUAGES) {
      for (const [code, msg] of Object.entries(loadMessages(lang))) {
        expect(msg.trim(), `${lang} ${code}`).not.toBe('');
      }
    }
  });

  it('mỗi mã ERR-PRJ, ERR-DOC, ERR-TRC, ERR-AIC của SRS-00 có thông báo', () => {
    const phase0 = [...srs.keys()].filter((c) => PHASE0_GROUPS.test(c));
    expect(phase0.length).toBe(17);
    for (const code of phase0) expect(vi, code).toHaveProperty([code]);
  });

  it('thông báo tiếng Việt của mã ERR trùng SRS-00 đến SRS-08 sau khi bỏ đuôi ", kèm …"', () => {
    for (const [code, msg] of Object.entries(vi)) {
      if (!code.startsWith('ERR-')) continue;
      const expected = (
        srs.get(code) ??
        srs01.get(code) ??
        srs02.get(code) ??
        srs03.get(code) ??
        srs04.get(code) ??
        srs05.get(code) ??
        srs06.get(code) ??
        srs07.get(code) ??
        srs08.get(code)
      )?.replace(/, kèm .*$/, '');
      expect(msg, code).toBe(expected);
    }
  });

  it('DEF-P4-001: đủ mọi mã ERR-S5-xx của SRS-05 và ERR-S6-xx của SRS-06', () => {
    const codes = [...srs05.keys(), ...srs06.keys()].filter((c) => /^ERR-S[56]-\d{2}$/.test(c));
    expect(codes.length).toBe(17);
    for (const code of codes) {
      expect(vi, code).toHaveProperty([code]);
      expect(en, code).toHaveProperty([code]);
    }
    expect(formatMessage('ERR-S6-07')).toBe('Không kết nối được môi trường kiểm thử');
  });

  it('đủ 8 mã ERR-S8-xx của SRS-08 ở hai ngôn ngữ (TSK-169)', () => {
    const codes = [...srs08.keys()].filter((c) => /^ERR-S8-\d{2}$/.test(c));
    expect(codes.length).toBe(8);
    for (const code of codes) {
      expect(vi, code).toHaveProperty([code]);
      expect(en, code).toHaveProperty([code]);
    }
  });

  it('đủ 8 mã SYS của DDD tổng quan mục 4.2', () => {
    for (const lang of LANGUAGES) {
      for (const code of SYS_CODES)
        expect(loadMessages(lang), `${lang} ${code}`).toHaveProperty([code]);
    }
  });

  it('formatMessage theo ngôn ngữ; mặc định tiếng Việt', () => {
    expect(formatMessage('ERR-PRJ-01')).toBe('Mã dự án đã được dùng');
    expect(formatMessage('ERR-PRJ-01', {}, 'en')).toBe('The project code is already in use');
    expect(formatError(appError('ERR-TRC-01', { file: 'a.md' }), 'en')).toBe(
      'Could not read the source file',
    );
  });

  it('mã lạ dùng thông báo của SYS-01 kèm mã', () => {
    expect(formatMessage('ERR-XYZ-99', {}, 'en')).toBe(`${en['SYS-01']} (ERR-XYZ-99)`);
  });

  it('điền tham số vào ô {tên}, giữ ô thiếu tham số', () => {
    expect(fillParams('Cổng {gate}, CR {cr}', { gate: 3 })).toBe('Cổng 3, CR {cr}');
  });
});
