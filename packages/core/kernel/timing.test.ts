import { describe, expect, it } from 'vitest';

import { serverTimingHeader, timed, withTimings } from './timing.js';

describe('đo thời gian theo phần của yêu cầu (TSK-114)', () => {
  it('cộng thời gian, đếm số lần theo tên phần; ngoài withTimings thì không ghi', async () => {
    expect(await timed('parse', async () => 1)).toBe(1);
    const { value, timings } = await withTimings(async () => {
      await timed('parse', async () => {});
      await timed('parse', async () => {});
      await timed('git', () => Promise.resolve());
      return 'xong';
    });
    expect(value).toBe('xong');
    expect([...timings.keys()]).toEqual(['parse', 'git']);
    expect(timings.get('parse')?.count).toBe(2);
    const header = serverTimingHeader(timings);
    expect(header).toMatch(/^parse;dur=\d+\.\d;desc="x2", git;dur=\d+\.\d$/);
  });

  it('lỗi trong phần vẫn được ghi thời gian', async () => {
    const run = withTimings(() => timed('view', () => Promise.reject(new Error('x'))));
    await expect(run).rejects.toThrow('x');
  });
});
