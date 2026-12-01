/**
 * Chi phí của một lần chạy (BR-COR-22; mục 5.6 của DDD-00; TSK-054 bước 3):
 * `cost = (inputTokens × priceIn + outputTokens × priceOut) ÷ 1.000.000`, đơn giá cho 1.000.000
 * token đọc từ `ClaudeConnection.prices` lúc kết thúc, làm tròn nửa lên tới 4 chữ số thập phân.
 * Tính bằng số nguyên (BigInt) để không sai số dấu phẩy động.
 */
import type { ClaudeConnection, Usage } from '../claude/index.js';
import type { CostNote } from './model.js';

const SCALE = 4;

/** "3.5" → 35000n (đơn vị 10⁻⁴). */
function toScaled(price: string): bigint {
  const [whole = '0', frac = ''] = price.split('.');
  return BigInt(whole) * 10n ** BigInt(SCALE) + BigInt(frac.padEnd(SCALE, '0').slice(0, SCALE));
}

/** 8100n → "0.81" (bỏ số 0 cuối, giữ ít nhất 2 chữ số thập phân). */
function fromScaled(v: bigint): string {
  const s = v.toString().padStart(SCALE + 1, '0');
  const whole = s.slice(0, -SCALE);
  let frac = s.slice(-SCALE).replace(/0+$/, '');
  if (frac.length < 2) frac = frac.padEnd(2, '0');
  return `${whole}.${frac}`;
}

export interface RunCost {
  readonly cost?: string;
  readonly costNote: CostNote;
}

/** Chi phí theo BR-COR-22; thuê bao: không có chi phí; mô hình chưa có đơn giá: `no_price`. */
export function runCost(
  connection: Pick<ClaudeConnection, 'mode' | 'prices'>,
  model: string,
  usage: Pick<Usage, 'inputTokens' | 'outputTokens'>,
): RunCost {
  if (connection.mode === 'subscription') return { costNote: 'subscription' };
  const price = connection.prices?.find((p) => p.model === model);
  if (price === undefined) return { costNote: 'no_price' };
  const total =
    BigInt(usage.inputTokens ?? 0) * toScaled(price.inputPerMTok) +
    BigInt(usage.outputTokens ?? 0) * toScaled(price.outputPerMTok);
  const rounded = (total + 500_000n) / 1_000_000n;
  return { cost: fromScaled(rounded), costNote: 'priced' };
}

/** Tổng các chi phí dạng chuỗi (BR-COR-22), tính bằng số nguyên; danh sách rỗng là "0.00". */
export function sumCosts(costs: readonly string[]): string {
  return fromScaled(costs.reduce((acc, c) => acc + toScaled(c), 0n));
}
