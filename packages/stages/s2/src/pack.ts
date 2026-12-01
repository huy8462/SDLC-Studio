/**
 * Gói giai đoạn 2 đăng ký với lõi (mục 2 của DDD-02, `StagePack` ở mục 5 của DDD tổng quan; TSK-083):
 * loại tài liệu SRS, tầng FR, NFR, BR, UC, SCR, API cho CHK-COR-04 và 11 CHK-S2. Giai đoạn 2 không có
 * hàm thu thập riêng. Lõi không nạp gói giai đoạn (ADR-011): máy chủ và dòng lệnh lấy gói này rồi
 * truyền vào bộ máy cổng.
 */
import type { DocType } from '@sdlc-studio/core/docstore';
import type { CheckDefinition, Collector } from '@sdlc-studio/core/gate';

import { S2_CHECKS } from './checks.js';

/** Phần mà một gói giai đoạn đăng ký với bộ máy cổng (cùng dạng với gói giai đoạn 1). */
export interface StagePack {
  readonly stage: number;
  readonly docTypes: readonly DocType[];
  /** Loại mã mà cổng của giai đoạn chịu trách nhiệm cho CHK-COR-04. */
  readonly layers: readonly string[];
  readonly checks: readonly CheckDefinition[];
  readonly collectors: Readonly<Record<string, Collector>>;
}

/** Gói giai đoạn 2. */
export function s2Pack(): StagePack {
  return {
    stage: 2,
    docTypes: ['SRS'],
    layers: ['FR', 'NFR', 'BR', 'UC', 'SCR', 'API'],
    checks: S2_CHECKS,
    collectors: {},
  };
}
