/**
 * Gói giai đoạn 1 đăng ký với lõi (mục 2 của DDD-01, `StagePack` ở mục 5 của DDD tổng quan;
 * TSK-077): loại tài liệu BRD, tầng BRQ cho CHK-COR-04, 10 CHK-S1 và hàm thu thập `link-check` cho
 * CHK-S1-02. Lõi không nạp gói giai đoạn (ADR-011): máy chủ và dòng lệnh lấy gói này rồi truyền vào
 * bộ máy cổng.
 */
import type { DocType } from '@sdlc-studio/core/docstore';
import type { CheckDefinition, Collector } from '@sdlc-studio/core/gate';
import { checkLink, type CheckLinkOptions, type LinkCheckResult } from '@sdlc-studio/core/http';
import { ok, type Clock } from '@sdlc-studio/core/kernel';

import { LINK_CHECK_KIND, S1_CHECKS } from './checks.js';
import type { LinkCheck } from './model.js';
import { linkSources } from './rules.js';
import { readS1Data } from './store.js';

/** Phần mà một gói giai đoạn đăng ký với bộ máy cổng. */
export interface StagePack {
  readonly stage: number;
  readonly docTypes: readonly DocType[];
  /** Loại mã mà cổng của giai đoạn chịu trách nhiệm cho CHK-COR-04. */
  readonly layers: readonly string[];
  readonly checks: readonly CheckDefinition[];
  readonly collectors: Readonly<Record<string, Collector>>;
}

/** Số lời gọi API-06 đồng thời tối đa (mục 9 của DDD-01). */
export const LINK_CHECK_CONCURRENCY = 4;

export interface S1PackDeps {
  readonly clock: Clock;
  /** Thay `checkLink` trong kiểm thử. */
  readonly checkLink?: (url: string, options: CheckLinkOptions) => Promise<LinkCheckResult>;
  /** Tùy chọn thêm cho `checkLink` (tên miền cho phép, thời gian chờ). */
  readonly linkOptions?: Omit<CheckLinkOptions, 'clock'>;
}

/** Chạy `run` trên từng phần tử, tối đa `limit` lời gọi cùng lúc, giữ thứ tự kết quả. */
export async function mapLimit<T, R>(
  items: readonly T[],
  limit: number,
  run: (item: T) => Promise<R>,
): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await run(items[i] as T);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

/**
 * Hàm thu thập `link-check`: đọc danh mục nguồn tại commit nội dung, kiểm từng nguồn `url` đang
 * dùng qua API-06, tối đa 4 lời gọi đồng thời. Một nguồn không đạt không làm bước thu thập lỗi.
 */
export function linkCheckCollector(deps: S1PackDeps): Collector {
  const check = deps.checkLink ?? checkLink;
  return async ({ repo, contentCommit }) => {
    const read = await readS1Data(repo, contentCommit);
    if (!read.ok) return read;
    const sources = linkSources(read.value.data.sources);
    const results = await mapLimit(sources, LINK_CHECK_CONCURRENCY, async (s) => {
      const r = await check(s.ref, { ...deps.linkOptions, clock: deps.clock });
      const out: LinkCheck = {
        sourceNo: s.no,
        checkedAt: r.checkedAt,
        ...(r.finalStatus === undefined ? {} : { finalStatus: r.finalStatus }),
        passed: r.pass,
      };
      return out;
    });
    return ok(results);
  };
}

/** Gói giai đoạn 1. */
export function s1Pack(deps: S1PackDeps): StagePack {
  return {
    stage: 1,
    docTypes: ['BRD'],
    layers: ['BRQ'],
    checks: S1_CHECKS,
    collectors: { [LINK_CHECK_KIND]: linkCheckCollector(deps) },
  };
}
