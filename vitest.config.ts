import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    // Nhập giữa các gói đi thẳng vào mã nguồn TypeScript, không cần build trước khi test.
    conditions: ['sdlc-source'],
  },
  ssr: {
    // Các gói của workspace nằm trong node_modules dưới dạng liên kết; phải xử lý chúng như mã
    // nguồn thì điều kiện `sdlc-source` mới được áp dụng, nếu không test sẽ chạy trên dist cũ.
    noExternal: [/^@sdlc-studio\//],
    resolve: { conditions: ['sdlc-source'] },
  },
  test: {
    include: ['packages/**/*.test.ts', 'tools/**/*.test.{ts,mjs}'],
    exclude: ['**/node_modules/**', '**/dist/**'],
    environment: 'node',
  },
});
