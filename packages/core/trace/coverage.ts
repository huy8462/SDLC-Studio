/**
 * Tỷ lệ phủ giữa hai tầng theo BR-COR-21 (FR-TRC-02; mục 5.3 của DDD-00).
 *
 * B là số mã còn hiệu lực của tầng trên trong phạm vi; A là số mã trong B có ít nhất một liên kết
 * với một mã tầng dưới. Tỷ lệ = A ÷ B × 100, cắt bỏ tới 1 chữ số thập phân, không làm tròn lên.
 * B = 0 thì không có tỷ lệ ("Không áp dụng").
 */
import { kindPrefixOf } from '../docstore/index.js';
import type { CodeEntry, CoverageRow, Index } from './model.js';

/**
 * `floor(a × 1000 ÷ b) ÷ 10`, tính bằng số nguyên để không có sai số dấu phẩy động; trả chuỗi có
 * đúng 1 chữ số thập phân ("95.1"). `b = 0` trả `null`. Dùng chung cho BR-COR-21, 23, 24.
 */
export function truncate1(a: number, b: number): string | null {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0) {
    throw new RangeError('truncate1 chỉ nhận số nguyên không âm');
  }
  if (b === 0) return null;
  const tenths = (BigInt(a) * 1000n) / BigInt(b);
  return `${tenths / 10n}.${tenths % 10n}`;
}

/** Một cặp tầng của chuỗi truy vết: loại mã tầng trên và các loại mã tầng dưới. */
export interface LayerPair {
  readonly upper: string;
  readonly lower: readonly string[];
}

/** Các cặp tầng ở sơ đồ 6.2 của BRD tổng quan, theo thứ tự của sơ đồ. */
export const LAYER_PAIRS: readonly LayerPair[] = [
  { upper: 'BO', lower: ['BRQ'] },
  { upper: 'BRQ', lower: ['FR', 'NFR'] },
  { upper: 'FR', lower: ['BR'] },
  { upper: 'FR', lower: ['SCR'] },
  { upper: 'FR', lower: ['API'] },
  { upper: 'BR', lower: ['TC'] },
  { upper: 'SCR', lower: ['TC'] },
  { upper: 'API', lower: ['TC'] },
  { upper: 'TC', lower: ['DEF'] },
  { upper: 'TC', lower: ['REL'] },
  { upper: 'SCR', lower: ['UG'] },
  { upper: 'REL', lower: ['OPS'] },
];

/** Tỷ lệ phủ của một cặp tầng. `scope` giới hạn các mã tầng trên được xét (ví dụ theo pha). */
export function coverage(
  index: Index,
  upper: string,
  lower: readonly string[],
  scope: (entry: CodeEntry) => boolean = () => true,
): CoverageRow {
  const active = new Set(
    index.codes
      .filter((c) => c.language === index.sourceLanguage && c.status === 'active')
      .map((c) => c.code),
  );
  const uppers = new Set(
    index.codes
      .filter(
        (c) =>
          c.language === index.sourceLanguage &&
          c.status === 'active' &&
          kindPrefixOf(c.code) === upper &&
          scope(c),
      )
      .map((c) => c.code),
  );
  // Liên kết nối hai mã dù được khai báo ở dòng của mã tầng dưới (chiều lên) hay ở dòng của mã
  // tầng trên (chiều xuống).
  const covered = new Set<string>();
  const pair = (up: string, low: string): void => {
    if (uppers.has(up) && active.has(low) && lower.includes(kindPrefixOf(low))) covered.add(up);
  };
  for (const link of index.links) {
    pair(link.to, link.from);
    pair(link.from, link.to);
  }
  const percent = truncate1(covered.size, uppers.size);
  return {
    upper,
    lower: lower.join(', '),
    total: uppers.size,
    covered: covered.size,
    ...(percent === null ? {} : { percent }),
  };
}
