// Bộ sinh dữ liệu đo hiệu năng (TSK-031): đúng 5.000 mã, 20.000 liên kết, 60 tệp; tất định.
import { describe, expect, it } from 'vitest';

import { generate } from './gen-perf-repo.mjs';

describe('gen-perf-repo', () => {
  it('sinh đúng kích thước của NFR-10', () => {
    const { files, codes, links } = generate();
    expect([codes, links, Object.keys(files).length]).toEqual([5000, 20000, 60]);
  });

  it('cùng hạt giống cho cùng nội dung', () => {
    expect(generate().files).toEqual(generate().files);
  });
});
