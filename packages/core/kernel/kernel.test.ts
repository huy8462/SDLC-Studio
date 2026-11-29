import { describe, expect, it } from 'vitest';

import { FakeClock, systemClock, timestamp, TIMESTAMP_PATTERN, toTimestamp } from './clock.js';
import { FakeIds, randomIds } from './ids.js';
import {
  andThen,
  appError,
  err,
  ERROR_CODE_PATTERN,
  isAppError,
  mapResult,
  ok,
  type Result,
} from './result.js';

describe('Result và AppError', () => {
  it('ok giữ giá trị, err giữ mã, tham số và nguyên nhân', () => {
    expect(ok(5)).toEqual({ ok: true, value: 5 });
    const cause = new Error('EACCES');
    const e = err('ERR-PRJ-04', { path: 'docs/a.md' }, cause);
    expect(e.ok).toBe(false);
    expect(e.error).toEqual({ code: 'ERR-PRJ-04', params: { path: 'docs/a.md' }, cause });
  });

  it('không có khóa cause khi không có nguyên nhân', () => {
    expect('cause' in appError('SYS-03')).toBe(false);
    expect(appError('SYS-03').params).toEqual({});
  });

  it('isAppError nhận biết đúng', () => {
    expect(isAppError(appError('SYS-01'))).toBe(true);
    expect(isAppError(new Error('x'))).toBe(false);
    expect(isAppError(null)).toBe(false);
  });

  it('mapResult và andThen chỉ chạy khi thành công', () => {
    const half = (n: number): Result<number> => (n % 2 === 0 ? ok(n / 2) : err('SYS-02', { n }));
    expect(mapResult(ok(2), (n) => n + 1)).toEqual(ok(3));
    expect(andThen(ok(4), half)).toEqual(ok(2));
    expect(andThen(ok(3), half)).toEqual(err('SYS-02', { n: 3 }));
    const failed: Result<number> = err('SYS-01');
    expect(mapResult(failed, (n: number) => n + 1)).toBe(failed);
  });

  it.each([
    ['ERR-GAT-04', true],
    ['SYS-03', true],
    ['ERR-S5-08', true],
    ['ERR-PRJ-4', false],
    ['SYS-1', false],
    ['FR-DOC-01', false],
  ])('mẫu mã lỗi: %s → %s', (code, valid) => {
    expect(ERROR_CODE_PATTERN.test(code)).toBe(valid);
  });
});

describe('Clock', () => {
  it('thời gian ở dạng RFC 3339 giờ UTC, làm tròn xuống tới giây', () => {
    expect(toTimestamp(new Date('2026-11-29T14:13:59.987+07:00'))).toBe('2026-11-29T07:13:59Z');
    expect(toTimestamp(new Date(Date.UTC(2026, 0, 1)))).toBe('2026-01-01T00:00:00Z');
  });

  it('đồng hồ thật cho chuỗi đúng mẫu', () => {
    expect(timestamp(systemClock)).toMatch(TIMESTAMP_PATTERN);
  });

  it('đồng hồ giả đứng yên, đặt lại và tiến thêm được', () => {
    const clock = new FakeClock('2026-11-29T00:00:00Z');
    expect(timestamp(clock)).toBe('2026-11-29T00:00:00Z');
    expect(timestamp(clock)).toBe('2026-11-29T00:00:00Z');
    clock.advance(1500);
    expect(timestamp(clock)).toBe('2026-11-29T00:00:01Z');
    clock.set('2027-01-01T00:00:00Z');
    expect(timestamp(clock)).toBe('2027-01-01T00:00:00Z');
  });

  it('báo lỗi với thời điểm không hợp lệ', () => {
    expect(() => toTimestamp(new Date('x'))).toThrow(RangeError);
    expect(() => new FakeClock('x')).toThrow(RangeError);
  });
});

describe('Ids', () => {
  it('bộ sinh thật cho khóa khác nhau, có tiền tố', () => {
    const a = randomIds.next('run');
    const b = randomIds.next('run');
    expect(a).not.toBe(b);
    expect(a).toMatch(/^run-[0-9a-f-]{36}$/);
  });

  it('bộ sinh giả cho thứ tự cố định và đặt lại được', () => {
    const ids = new FakeIds();
    expect(ids.next()).toBe('000001');
    expect(ids.next('run')).toBe('run-000002');
    ids.reset();
    expect(ids.next()).toBe('000001');
  });
});
