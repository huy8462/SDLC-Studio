import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    // Nhập giữa các gói đi thẳng vào mã nguồn TypeScript, không cần build trước khi test.
    conditions: ['sdlc-source'],
  },
  test: {
    include: ['packages/**/*.test.ts', 'tools/**/*.test.{ts,mjs}'],
    exclude: ['**/node_modules/**', '**/dist/**'],
    environment: 'node',
  },
});
