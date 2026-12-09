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
    include: ['packages/**/*.test.{ts,tsx}', 'tools/**/*.test.{ts,mjs}'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/*.plan.test.ts'],
    environment: 'node',
    // Kiểm thử tích hợp gọi git nhiều lần; trên Windows mỗi lệnh git chậm hơn hẳn, và khi chạy cả
    // bộ song song thì một test có thể chậm gấp đôi lúc chạy riêng. Mức 30 giây vẫn làm 7 test quá
    // thời gian dù kết quả đúng (chạy toàn bộ sau TSK-018 trên máy chủ sản phẩm); 120 giây thì đạt.
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
});
