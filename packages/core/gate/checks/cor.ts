/** 11 kiểm tra CHK-COR dùng chung của lõi (mục 8 của DDD-00; FR-GAT-04; TSK-044). */
import { COR_DOC_CHECKS } from './cor-doc.js';
import { COR_TEMPLATE_CHECKS } from './cor-template.js';
import { COR_TRACE_CHECKS } from './cor-trace.js';
import { COR_WORD_CHECKS } from './cor-words.js';
import type { CheckDefinition } from './registry.js';

export const COR_CHECKS: readonly CheckDefinition[] = [
  ...COR_TRACE_CHECKS,
  ...COR_TEMPLATE_CHECKS,
  ...COR_DOC_CHECKS,
  ...COR_WORD_CHECKS,
];
