/**
 * Gói giai đoạn 3 đăng ký với lõi (mục 2 của DDD-03, `StagePack` ở mục 5 của DDD tổng quan; TSK-092):
 * loại tài liệu TSD, DDD (sổ ADR, bảng gán là tài liệu loại TSD; đặc tả API là tệp đặc tả trong
 * `docs/DDD/api`), tầng CMP, ADR cho CHK-COR-04 và 12 CHK-S3. Giai đoạn 3 không có hàm thu thập riêng.
 * Lõi không nạp gói giai đoạn (ADR-011): máy chủ và dòng lệnh lấy gói này rồi truyền vào bộ máy cổng.
 */
import type { DocType } from '@sdlc-studio/core/docstore';
import type { CheckDefinition, Collector } from '@sdlc-studio/core/gate';

import { S3_CHECKS } from './checks.js';

/** Phần mà một gói giai đoạn đăng ký với bộ máy cổng (cùng dạng với gói giai đoạn 1, 2). */
export interface StagePack {
  readonly stage: number;
  readonly docTypes: readonly DocType[];
  /** Loại mã mà cổng của giai đoạn chịu trách nhiệm cho CHK-COR-04. */
  readonly layers: readonly string[];
  readonly checks: readonly CheckDefinition[];
  readonly collectors: Readonly<Record<string, Collector>>;
}

/** Gói giai đoạn 3. */
export function s3Pack(): StagePack {
  return {
    stage: 3,
    docTypes: ['TSD', 'DDD'],
    layers: ['CMP', 'ADR'],
    checks: S3_CHECKS,
    collectors: {},
  };
}
