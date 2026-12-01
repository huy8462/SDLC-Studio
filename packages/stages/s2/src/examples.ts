/**
 * Bộ tính tất định cho ví dụ số (mục 5.2 của DDD-02; FR-S2-06, BR-S2-21; TSK-083).
 *
 * 1. Bộ phân tích viết tay cho văn phạm: số, tên biến, `+ - * /` (nhận cả `×`, `÷`), ngoặc đơn và
 *    các hàm `min`, `max`, `floor`, `ceil`, `abs`. Không dùng `eval`.
 * 2. Tính bằng số thập phân độ chính xác tùy ý (`decimal.js`, 40 chữ số có nghĩa).
 * 3. Làm tròn: `truncate` cắt về phía 0, `half_up` làm tròn nửa lên, `none` giữ nguyên.
 * 4. So với kết quả khai báo sau khi chuẩn hóa: bỏ dấu ngăn nghìn, dấu phẩy thập phân thành dấu chấm.
 */
import { Decimal } from 'decimal.js';

import { err, ok, parseYamlValue, type Result } from '@sdlc-studio/core/kernel';

import { ROUNDINGS, type NumericExample, type Rounding } from './model.js';
import { fencedBlocks } from './text.js';

const D = Decimal.clone({ precision: 40, rounding: Decimal.ROUND_HALF_UP });
type Dec = InstanceType<typeof D>;

/** Lỗi khi tính: biến không có giá trị, chia cho 0, biểu thức sai cú pháp. */
export class ExampleError extends Error {}

/** Chuẩn hóa chuỗi số: bỏ dấu ngăn nghìn, dấu phẩy thập phân thành dấu chấm, bỏ khoảng trắng. */
export function normalizeNumber(raw: string | number): string {
  if (typeof raw === 'number') return String(raw);
  const s = raw.replace(/[\s\u00a0]/g, '');
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  if (lastDot >= 0 && lastComma >= 0) {
    // Dấu xuất hiện sau cùng là dấu thập phân.
    return lastComma > lastDot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  }
  if (lastComma >= 0) {
    // Nhiều dấu phẩy là ngăn nghìn; một dấu phẩy là dấu thập phân.
    return (s.match(/,/g) ?? []).length > 1 ? s.replace(/,/g, '') : s.replace(',', '.');
  }
  if ((s.match(/\./g) ?? []).length > 1) return s.replace(/\./g, '');
  return s;
}

type Token =
  | { t: 'num'; v: string }
  | { t: 'id'; v: string }
  | { t: 'op'; v: '+' | '-' | '*' | '/' }
  | { t: '(' }
  | { t: ')' }
  | { t: ',' };

function tokenize(expr: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const c = expr[i] ?? '';
    if (/\s/.test(c)) {
      i += 1;
    } else if (/[0-9]/.test(c)) {
      const m = /^[0-9]+(?:[.,][0-9]+)*/.exec(expr.slice(i));
      const raw = m?.[0] ?? c;
      out.push({ t: 'num', v: normalizeNumber(raw) });
      i += raw.length;
    } else if (/[\p{L}_]/u.test(c)) {
      const m = /^[\p{L}_][\p{L}\p{N}_]*/u.exec(expr.slice(i));
      const raw = m?.[0] ?? c;
      out.push({ t: 'id', v: raw });
      i += raw.length;
    } else if ('+-*/×÷'.includes(c)) {
      out.push({ t: 'op', v: c === '×' ? '*' : c === '÷' ? '/' : (c as '+' | '-' | '*' | '/') });
      i += 1;
    } else if (c === '(' || c === ')' || c === ',') {
      out.push({ t: c } as Token);
      i += 1;
    } else {
      throw new ExampleError(`ký tự "${c}" không hợp lệ trong biểu thức`);
    }
  }
  return out;
}

const FUNCTIONS: Readonly<Record<string, (args: Dec[]) => Dec>> = {
  min: (a) => D.min(...a),
  max: (a) => D.max(...a),
  floor: (a) => (a[0] as Dec).floor(),
  ceil: (a) => (a[0] as Dec).ceil(),
  abs: (a) => (a[0] as Dec).abs(),
};

/** Tính biểu thức với giá trị biến; lỗi ném `ExampleError`. */
export function evaluate(
  expression: string,
  variables: Readonly<Record<string, string | number>>,
): Dec {
  const tokens = tokenize(expression);
  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];

  const primary = (): Dec => {
    const tok = next();
    if (!tok) throw new ExampleError('biểu thức kết thúc sớm');
    if (tok.t === 'num') return new D(tok.v);
    if (tok.t === 'op' && (tok.v === '-' || tok.v === '+')) {
      const v = primary();
      return tok.v === '-' ? v.neg() : v;
    }
    if (tok.t === '(') {
      const v = sum();
      if (next()?.t !== ')') throw new ExampleError('thiếu dấu ngoặc đóng');
      return v;
    }
    if (tok.t === 'id') {
      const fn = FUNCTIONS[tok.v.toLowerCase()];
      if (fn && peek()?.t === '(') {
        next();
        const args = [sum()];
        while (peek()?.t === ',') {
          next();
          args.push(sum());
        }
        if (next()?.t !== ')') throw new ExampleError(`thiếu dấu ngoặc đóng của hàm ${tok.v}`);
        return fn(args);
      }
      const value = variables[tok.v];
      if (value === undefined) throw new ExampleError(`biến ${tok.v} không có giá trị`);
      return new D(normalizeNumber(value));
    }
    throw new ExampleError('biểu thức sai cú pháp');
  };

  const product = (): Dec => {
    let v = primary();
    for (let t = peek(); t?.t === 'op' && (t.v === '*' || t.v === '/'); t = peek()) {
      next();
      const r = primary();
      if (t.v === '/') {
        if (r.isZero()) throw new ExampleError('chia cho 0');
        v = v.div(r);
      } else {
        v = v.mul(r);
      }
    }
    return v;
  };

  const sum = (): Dec => {
    let v = product();
    for (let t = peek(); t?.t === 'op' && (t.v === '+' || t.v === '-'); t = peek()) {
      next();
      const r = product();
      v = t.v === '+' ? v.add(r) : v.sub(r);
    }
    return v;
  };

  const value = sum();
  if (pos !== tokens.length) throw new ExampleError('biểu thức sai cú pháp');
  return value;
}

export function roundTo(value: Dec, rounding: Rounding, decimals: number): Dec {
  if (rounding === 'none') return value;
  return value.toDecimalPlaces(
    decimals,
    rounding === 'truncate' ? Decimal.ROUND_DOWN : Decimal.ROUND_HALF_UP,
  );
}

/** Kết quả tính lại một ví dụ. */
export interface ExampleCheck {
  readonly example: NumericExample;
  /** Kết quả tính lại sau khi làm tròn; vắng khi không tính được. */
  readonly computed?: string;
  readonly matches: boolean;
  /** Lý do không tính được (biến thiếu, chia cho 0, cú pháp). */
  readonly problem?: string;
}

/** `evaluateExample`: tính lại và so với kết quả khai báo; chênh lệch cho phép là 0. */
export function checkExample(ex: NumericExample): ExampleCheck {
  try {
    const computed = roundTo(evaluate(ex.expression, ex.variables), ex.rounding, ex.decimals);
    const declared = new D(normalizeNumber(ex.result));
    return { example: ex, computed: computed.toFixed(), matches: computed.eq(declared) };
  } catch (e) {
    const problem = e instanceof ExampleError ? e.message : String(e);
    return { example: ex, matches: false, problem };
  }
}

/** Một khối `sdlc-example` đã đọc: ví dụ đủ 4 phần, hoặc danh sách phần còn thiếu (ERR-S2-02). */
export interface ExampleBlock {
  readonly br: string;
  readonly line: number;
  readonly example?: NumericExample;
  readonly missing?: readonly string[];
  readonly invalid?: string;
}

const REQUIRED = ['expression', 'variables', 'rounding', 'result'] as const;

/**
 * Đọc khối `sdlc-example` của văn bản. Mã BR lấy từ khóa `br` của khối nếu có, không thì `brAt(line)`
 * (BR có vùng khai báo chứa dòng, hoặc BR khai báo gần nhất phía trước); không có BR thì bỏ qua khối.
 * `decimals` vắng thì lấy số chữ số thập phân của kết quả.
 */
export function readExamples(
  text: string,
  brAt: (line: number) => string | undefined,
): ExampleBlock[] {
  const out: ExampleBlock[] = [];
  for (const block of fencedBlocks(text, 'sdlc-example')) {
    const parsed = parseYamlValue(block.content, `sdlc-example:${block.line}`);
    const raw = (
      parsed.ok && typeof parsed.value === 'object' && parsed.value !== null ? parsed.value : {}
    ) as Record<string, unknown>;
    const br = typeof raw['br'] === 'string' && raw['br'] !== '' ? raw['br'] : brAt(block.line);
    if (br === undefined) continue;
    const missing = REQUIRED.filter((k) => raw[k] === undefined || raw[k] === '');
    if (!parsed.ok) {
      out.push({ br, line: block.line, invalid: 'khối không đọc được dạng YAML' });
      continue;
    }
    if (missing.length > 0) {
      out.push({ br, line: block.line, missing });
      continue;
    }
    const rounding = String(raw['rounding']);
    if (!(ROUNDINGS as readonly string[]).includes(rounding)) {
      out.push({ br, line: block.line, invalid: `quy tắc làm tròn "${rounding}" không hợp lệ` });
      continue;
    }
    const result = normalizeNumber(String(raw['result']));
    const decimals =
      typeof raw['decimals'] === 'number' ? raw['decimals'] : (result.split('.')[1]?.length ?? 0);
    const vars = raw['variables'];
    if (typeof vars !== 'object' || vars === null || Array.isArray(vars)) {
      out.push({ br, line: block.line, invalid: 'giá trị biến phải là một bảng tên biến' });
      continue;
    }
    out.push({
      br,
      line: block.line,
      example: {
        br,
        expression: String(raw['expression']),
        variables: Object.fromEntries(
          Object.entries(vars as Record<string, unknown>).map(([k, v]) => [
            k,
            typeof v === 'number' ? v : String(v),
          ]),
        ),
        rounding: rounding as Rounding,
        decimals,
        result,
      },
    });
  }
  return out;
}

/** Ví dụ thiếu phần: ERR-S2-02 kèm mã BR và phần thiếu. */
export function requireComplete(block: ExampleBlock): Result<NumericExample> {
  if (block.example) return ok(block.example);
  return err('ERR-S2-02', {
    br: block.br,
    ...(block.missing ? { missing: block.missing.join(', ') } : {}),
    ...(block.invalid ? { reason: block.invalid } : {}),
  });
}

/**
 * Cột quy tắc của BR có công thức: có dấu `=` và một toán tử số học giữa hai toán hạng là số, tên biến
 * viết hoa ngắn (A, B, x1 viết hoa) hoặc ngoặc. Lời văn như "mục được chọn + mọi mục" không tính.
 */
export function hasFormula(rule: string): boolean {
  if (!rule.includes('=')) return false;
  // Mã có gạch nối (FR-S2-12, CHK-S1-08) không phải phép trừ.
  const text = rule.replace(/\b[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+(?:\.\d+)?\b/g, 'mã');
  const operand = String.raw`(?:\d[\d.,]*|\b[A-Z][A-Z0-9_]{0,2}\b|\))`;
  const after = String.raw`(?:\d|\b[A-Z][A-Z0-9_]{0,2}\b|\()`;
  return new RegExp(`${operand}\\s*[+\\-*/×÷]\\s*${after}`).test(text);
}
