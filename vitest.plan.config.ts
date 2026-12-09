import { defineConfig } from 'vitest/config';

import base from './vitest.config.js';

// Phép kiểm dữ liệu kế hoạch của chính repo (`*.plan.test.ts`), tách khỏi `npm test` (CR số 16):
// CHK-S5-04 chạy unit test ở commit nội dung, bỏ qua `.sdlc/`, nên không được đọc `.sdlc` ở đó.
export default defineConfig({
  ...base,
  test: {
    ...base.test,
    include: ['packages/**/*.plan.test.ts'],
    exclude: ['**/node_modules/**', '**/dist/**'],
  },
});
