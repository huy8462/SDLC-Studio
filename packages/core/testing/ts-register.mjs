// Đăng ký bộ nạp `ts-resolve.mjs`: `node --import <tệp này> worker.ts`. Chỉ dùng trong kiểm thử.
import { register } from 'node:module';

register('./ts-resolve.mjs', import.meta.url);
