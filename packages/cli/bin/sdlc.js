#!/usr/bin/env node
// Điểm vào của lệnh `sdlc`. Tệp này có sẵn trong repo để npm luôn tạo được liên kết lệnh
// khi `npm ci`, kể cả trước khi build; mã thật nằm ở dist sau `npm run build`.
import { existsSync } from 'node:fs';

const main = new URL('../dist/main.js', import.meta.url);
if (!existsSync(main)) {
  console.error('sdlc: chưa build gói cli. Chạy "npm run build" ở gốc repo trước.');
  process.exit(1);
}
await import(main.href);
