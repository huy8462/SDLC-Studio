/**
 * Gói giai đoạn 7 đăng ký với lõi (mục 2 của DDD-07, `StagePack` ở mục 5 của DDD tổng quan; TSK-167):
 * loại tài liệu RELEASE, tầng REL cho CHK-COR-04, CHK-S7-01 đến 12, hàm thu thập `s7-golive` và
 * `secrets-release`. Lõi không nạp gói giai đoạn (ADR-011): máy chủ và dòng lệnh lấy gói này rồi truyền
 * vào bộ máy cổng.
 */
import type { DocType } from '@sdlc-studio/core/docstore';
import type { CheckDefinition, Collector } from '@sdlc-studio/core/gate';

import {
  goliveCollector,
  S7_CHECKS,
  S7_GOLIVE_KIND,
  secretsCollector,
  SECRETS_RELEASE_KIND,
} from './checks.js';

/** Phần mà một gói giai đoạn đăng ký với bộ máy cổng (cùng dạng với các gói giai đoạn khác). */
export interface S7StagePack {
  readonly stage: number;
  readonly docTypes: readonly DocType[];
  readonly layers: readonly string[];
  readonly checks: readonly CheckDefinition[];
  readonly collectors: Readonly<Record<string, Collector>>;
}

/** Gói giai đoạn 7 (hạ tầng, hiệu năng, pentest, go-live). */
export function s7Pack(): S7StagePack {
  return {
    stage: 7,
    docTypes: ['RELEASE'],
    layers: ['REL'],
    checks: S7_CHECKS,
    collectors: { [S7_GOLIVE_KIND]: goliveCollector, [SECRETS_RELEASE_KIND]: secretsCollector },
  };
}
