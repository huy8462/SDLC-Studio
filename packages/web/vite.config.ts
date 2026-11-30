/**
 * Build giao diện web (CMP-16; ADR-010) thành tệp tĩnh ở `dist/`, do máy chủ (CMP-15) phục vụ.
 *
 * Không có mã nội tuyến trong `index.html`: máy chủ gửi `Content-Security-Policy: default-src
 * 'self'`, nên mọi script, kiểu và ảnh phải là tệp riêng cùng nguồn. Khi chạy `npm run dev`, Vite
 * chuyển `/api` tới máy chủ SDLC Studio ở cổng 4680 (đổi bằng biến `SDLC_API`).
 */
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  root: import.meta.dirname,
  base: '/',
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // Ảnh nhỏ cũng phải là tệp riêng: `data:` không thuộc `default-src 'self'`.
    assetsInlineLimit: 0,
    sourcemap: false,
    chunkSizeWarningLimit: 1500,
    // Khung vẽ sơ đồ mermaid là trang riêng (yêu cầu thay đổi số 12).
    rollupOptions: {
      input: {
        main: `${import.meta.dirname}/index.html`,
        mermaid: `${import.meta.dirname}/mermaid-frame.html`,
      },
    },
  },
  server: {
    proxy: { '/api': process.env['SDLC_API'] ?? 'http://127.0.0.1:4680' },
  },
});
