/** Gói giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng (CMP-28; DDD-08). */
import { opsSaveGuard } from './ops.js';

export * from './model.js';
export * from './store.js';
export * from './text.js';
export * from './roles.js';
export * from './ops.js';
export * from './trials.js';
export * from './alerts.js';
export * from './ug.js';
export * from './highlight.js';
export * from './capture.js';
export * from './release-notes.js';
export * from './updates.js';
export * from './agents.js';
export * from './checks.js';
export * from './pack.js';

/** Kiểm tra của gói giai đoạn 8 mà `saveSection` gọi trước khi commit (mục 5.1 của DDD-08). */
export const S8_SAVE_GUARDS = [opsSaveGuard] as const;
