/** Chỉ mục mẫu nhỏ cho kiểm thử ma trận, mã lân cận, bao đóng (TSK-038). Chỉ dùng trong kiểm thử. */
import type { CodeEntry, Index, IndexLink } from './model.js';

const entry = (code: string, extra: Partial<CodeEntry> = {}): CodeEntry => ({
  code,
  type: code.split('-')[0] ?? '',
  docId: 'D',
  language: 'vi',
  sectionId: '1',
  line: 1,
  status: 'active',
  ...extra,
});
const up = (from: string, to: string): IndexLink => ({
  from,
  to,
  docId: 'D',
  line: 1,
  direction: 'up',
});

/**
 * BO-01 → BRQ-01 → FR-AA-01 (pha 0) → BR-AA-01, SCR-01; BRQ-01 → FR-AA-02 (pha 2);
 * BO-02 → BRQ-02 → NFR-01; BO-03 không có BRQ; BRQ-03 Không áp dụng nối BO-03.
 */
export const SAMPLE: Index = {
  commit: '0'.repeat(40),
  sourceLanguage: 'vi',
  codes: [
    entry('BO-01'),
    entry('BO-02'),
    entry('BO-03'),
    entry('BRQ-01'),
    entry('BRQ-02'),
    entry('BRQ-03', { status: 'not_applicable' }),
    entry('FR-AA-01', { phase: 0 }),
    entry('FR-AA-02', { phase: 2 }),
    entry('NFR-01', { phase: 1 }),
    entry('BR-AA-01'),
    entry('SCR-01'),
    entry('FR-AA-01', { language: 'en' }),
  ],
  refs: [],
  links: [
    up('BRQ-01', 'BO-01'),
    up('BRQ-02', 'BO-02'),
    up('BRQ-03', 'BO-03'),
    up('FR-AA-01', 'BRQ-01'),
    up('FR-AA-02', 'BRQ-01'),
    up('NFR-01', 'BRQ-02'),
    up('BR-AA-01', 'FR-AA-01'),
    { from: 'FR-AA-01', to: 'SCR-01', docId: 'D', line: 2, direction: 'down' },
  ],
};
