/** Lược đồ và phép so BR-S7-23 của mô hình giai đoạn 7 (TSK-159). */
import { describe, expect, it } from 'vitest';

import {
  compareDecimal,
  decimalOf,
  meetsThreshold,
  validatePermit,
  validateRelease,
  validateScenarios,
} from './model.js';

describe('so trên số thập phân (BR-S7-23)', () => {
  it('ví dụ của SRS với NFR-09: 1,8 và 2,0 giây đạt, 2,1 giây không đạt', () => {
    expect(meetsThreshold('1.8', 'lte', '2')).toBe(true);
    expect(meetsThreshold('2.0', 'lte', '2')).toBe(true);
    expect(meetsThreshold('2.1', 'lte', '2')).toBe(false);
    expect(meetsThreshold('1800', 'lte', '2000')).toBe(true);
    expect(meetsThreshold('2001', 'lte', '2000')).toBe(false);
    expect(meetsThreshold('2000', 'lt', '2000')).toBe(false);
    expect(meetsThreshold('99.95', 'gte', '99.9')).toBe(true);
    expect(meetsThreshold('99.9', 'gt', '99.9')).toBe(false);
  });

  it('không lệch do số thực; số âm', () => {
    expect(compareDecimal('0.3', '0.30000000000000004')).toBe(-1);
    expect(compareDecimal('-1.5', '-1.25')).toBe(-1);
    expect(compareDecimal('10', '9.999')).toBe(1);
    expect(decimalOf(0.1 + 0.2)).toBe('0.3');
    expect(decimalOf(1800)).toBe('1800');
    expect(decimalOf(-0)).toBe('0');
  });
});

describe('lược đồ (DDD-07 mục 3.2)', () => {
  it('văn bản cho phép cần ít nhất một địa chỉ; REL theo mẫu REL-x.y.z', () => {
    const permit = {
      id: 1,
      targetSystem: 'SDLC-STUDIO',
      addresses: ['127.0.0.1'],
      includesProduction: false,
      startsAt: '2026-12-01T01:00:00Z',
      endsAt: '2026-12-05T11:00:00Z',
      grantedBy: 'Huy',
      file: '.sdlc/stages/S7/permits/001-van-ban.pdf',
    };
    expect(validatePermit(permit).ok).toBe(true);
    expect(validatePermit({ ...permit, addresses: [] }).ok).toBe(false);
    const rel = { code: 'REL-0.1.0', build: 'd114372', frCodes: ['FR-S7-01'], status: 'planned' };
    expect(validateRelease(rel).ok).toBe(true);
    expect(validateRelease({ ...rel, code: 'REL-0.1' }).ok).toBe(false);
    expect(validateRelease({ ...rel, status: 'live' }).ok).toBe(false);
  });

  it('kịch bản tải ghi đúng một mã NFR', () => {
    const s = {
      nfr: 'NFR-09',
      script: 'NFR-09.js',
      targetLoad: 20,
      durationSeconds: 60,
      metric: 'http_req_duration.p(95)',
      comparator: 'lte',
      threshold: '2000',
      unit: 'ms',
    };
    expect(validateScenarios({ scenarios: [s] }).ok).toBe(true);
    expect(validateScenarios({ scenarios: [{ ...s, nfr: ['NFR-09', 'NFR-10'] }] }).ok).toBe(false);
    expect(validateScenarios({ scenarios: [{ ...s, threshold: '2,0' }] }).ok).toBe(false);
  });
});
