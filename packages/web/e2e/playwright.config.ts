/**
 * Kiểm thử giao diện của Pha 0 (TSK-032; mục 10 của DDD tổng quan; NFR-17, NFR-18).
 *
 * Chạy sau `npm run build`: mỗi luồng khởi động `sdlc serve` thật (dòng lệnh đã build) với
 * `SDLC_HOME` tạm, repo mẫu tạm và bộ nối Claude giả (tệp `claude` giả đặt đầu `PATH`).
 *
 * Trình duyệt chọn bằng biến `E2E_BROWSERS` (mặc định `chromium`), ví dụ
 * `E2E_BROWSERS=chromium,firefox,msedge`. Firefox và Edge cần được cài trên máy chạy.
 */
import { defineConfig, devices } from '@playwright/test';

const ALL = {
  chromium: { ...devices['Desktop Chrome'] },
  firefox: { ...devices['Desktop Firefox'] },
  msedge: { ...devices['Desktop Edge'], channel: 'msedge' },
} as const;

const wanted = (process.env['E2E_BROWSERS'] ?? 'chromium')
  .split(',')
  .map((s) => s.trim())
  .filter((s): s is keyof typeof ALL => s in ALL);

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: '../../../playwright-report' }]],
  outputDir: '../../../test-results',
  // Mỗi thao tác, mỗi lần chuyển trang có thời hạn riêng: quá hạn thì test lỗi kèm tên bước thay vì
  // chờ tới hết thời gian của cả test (TSK-149).
  use: {
    trace: 'off',
    viewport: { width: 1440, height: 900 },
    actionTimeout: 60_000,
    navigationTimeout: 60_000,
  },
  projects: wanted.map((name) => ({ name, use: ALL[name] })),
});
