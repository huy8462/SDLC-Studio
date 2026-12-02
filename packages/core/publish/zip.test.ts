/** Tệp nén xác định (TSK-165). */
import { strFromU8, strToU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';

import { zipFiles } from './zip.js';

describe('zipFiles', () => {
  it('cùng tệp thì cùng byte, không phụ thuộc thứ tự; đọc lại đúng nội dung', () => {
    const a = { path: 'scope/REL-0.1.0.yaml', data: strToU8('code: REL-0.1.0\n') };
    const b = { path: 'manifest.yaml', data: strToU8('rel: REL-0.1.0\n') };
    const z1 = zipFiles([a, b]);
    expect(zipFiles([b, a])).toEqual(z1);
    const back = unzipSync(z1);
    expect(Object.keys(back)).toEqual(['manifest.yaml', 'scope/REL-0.1.0.yaml']);
    expect(strFromU8(back['scope/REL-0.1.0.yaml'] ?? new Uint8Array())).toBe('code: REL-0.1.0\n');
  });

  it('từ chối đường dẫn thoát ra ngoài hoặc trùng', () => {
    expect(() => zipFiles([{ path: '../x', data: new Uint8Array() }])).toThrow(RangeError);
    expect(() => zipFiles([{ path: '/x', data: new Uint8Array() }])).toThrow(RangeError);
    const e = { path: 'x', data: new Uint8Array() };
    expect(() => zipFiles([e, e])).toThrow(RangeError);
  });
});
