/**
 * Gói giai đoạn 8 đăng ký với lõi (mục 2 của DDD-08; TSK-174): loại tài liệu OPS, UG kèm nhóm ký
 * (`documentTypes[].signRole`), tầng OPS, UG cho CHK-COR-04, CHK-S8-01 đến 10 và hàm thu thập `s8-docs`.
 */
import type { DocType } from '@sdlc-studio/core/docstore';
import type { CheckDefinition, Collector } from '@sdlc-studio/core/gate';

import { S8_CHECKS, S8_DOCS_KIND, s8Collector } from './checks.js';
import { S8_DOCUMENT_TYPES, type S8SignGroup } from './roles.js';

export interface S8StagePack {
  readonly stage: number;
  readonly docTypes: readonly DocType[];
  readonly documentTypes: readonly { readonly type: string; readonly signRole: S8SignGroup }[];
  readonly layers: readonly string[];
  readonly checks: readonly CheckDefinition[];
  readonly collectors: Readonly<Record<string, Collector>>;
}

/** Gói giai đoạn 8 (tài liệu vận hành và hướng dẫn sử dụng). */
export function s8Pack(): S8StagePack {
  return {
    stage: 8,
    docTypes: ['OPS', 'UG'],
    documentTypes: S8_DOCUMENT_TYPES.map(({ type, signRole }) => ({ type, signRole })),
    layers: ['OPS', 'UG'],
    checks: S8_CHECKS,
    collectors: { [S8_DOCS_KIND]: s8Collector },
  };
}
