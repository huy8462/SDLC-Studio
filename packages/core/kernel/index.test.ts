import { describe, expect, it } from 'vitest';

import { PRODUCT_NAME } from './index.js';

describe('kernel', () => {
  it('xuất tên sản phẩm', () => {
    expect(PRODUCT_NAME).toBe('SDLC Studio');
  });
});
