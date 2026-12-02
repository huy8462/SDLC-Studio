/**
 * Ma trận truy vết theo tầng (FR-TRC-06; `getTraceMatrix` ở mục 6 của DDD-00; TSK-038).
 *
 * Mỗi dòng xuất phát từ một mã còn hiệu lực của tầng đầu tiên được chọn; mỗi cột kế tiếp là tập
 * mã của tầng đó đạt tới được qua liên kết xuống (mục 4.2 của DDD-00). Bộ lọc `phase` giữ mã có
 * pha nhỏ hơn hoặc bằng giá trị lọc (mã khai báo ở bảng có cột Pha, như BRQ, FR, NFR; DEF-P4-028:
 * lọc cả dòng theo pha của mã tầng bắt đầu); `onlyGaps` giữ dòng có ít nhất một cột rỗng. Tỷ lệ
 * phủ của từng cặp tầng liền nhau tính theo BR-COR-21 trên cùng bộ lọc pha, nên ô rỗng và tỷ lệ phủ
 * luôn khớp nhau. Hàm thuần trên chỉ mục.
 */
import { codeKind, kindPrefixOf } from '../docstore/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import { coverage } from './coverage.js';
import type { CodeEntry, CoverageRow, Index } from './model.js';

/** Các tầng mặc định của SCR-13, đúng danh sách của FR-TRC-06; `+` gộp hai loại vào một tầng. */
export const DEFAULT_LAYERS = 'BO,BRQ,FR+NFR,BR,SCR,API,TC,DEF,REL,UG';

/** Một dòng của ma trận. */
export interface MatrixRow {
  readonly code: string;
  readonly docId: string;
  readonly sectionId: string;
  /** Một phần tử cho mỗi tầng sau tầng đầu: các mã đạt tới được, sắp theo mã. */
  readonly cells: readonly (readonly string[])[];
}

export interface TraceMatrix {
  /** Các tầng sau khi đọc `layers`: mỗi tầng là danh sách tiền tố loại mã. */
  readonly layers: readonly (readonly string[])[];
  readonly rows: readonly MatrixRow[];
  readonly coverage: readonly CoverageRow[];
}

export interface MatrixFilter {
  /** Chuỗi tầng như `BO,BRQ,FR+NFR`; bỏ trống thì `DEFAULT_LAYERS`. */
  readonly layers?: string;
  readonly phase?: number;
  readonly onlyGaps?: boolean;
}

/**
 * Đọc chuỗi tầng: tầng cách nhau bằng dấu phẩy, loại trong một tầng cách nhau bằng `+`. Mỗi loại
 * phải có số tầng trong sổ loại mã; cần ít nhất hai tầng. Sai thì SYS-02.
 */
export function parseLayers(spec: string): Result<string[][]> {
  const layers = spec
    .split(',')
    .map((g) =>
      g
        .split('+')
        .map((p) => p.trim().toUpperCase())
        .filter((p) => p !== ''),
    )
    .filter((g) => g.length > 0);
  const bad = layers.flat().filter((p) => codeKind(p)?.layer === undefined);
  if (bad.length > 0 || layers.length < 2)
    return err('SYS-02', { layers: spec, invalid: bad.join(', ') });
  return ok(layers);
}

/**
 * Cạnh đi xuống của đồ thị liên kết: từ mã tầng trên tới mã tầng dưới. Liên kết cùng tầng (BRQ con
 * dẫn BRQ cha) đi từ mã được dẫn xuống mã dẫn nó.
 */
export function downEdges(index: Index): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  const add = (a: string, b: string) => {
    let set = out.get(a);
    if (!set) out.set(a, (set = new Set()));
    set.add(b);
  };
  for (const l of index.links) {
    if (l.direction === 'down') add(l.from, l.to);
    else if (l.direction === 'up' || l.direction === 'same') add(l.to, l.from);
  }
  return out;
}

/** Mã còn hiệu lực ở bản ngôn ngữ gốc, theo mã. */
export function activeEntries(index: Index): Map<string, CodeEntry> {
  const out = new Map<string, CodeEntry>();
  for (const c of index.codes) {
    if (c.language === index.sourceLanguage && c.status === 'active' && !out.has(c.code))
      out.set(c.code, c);
  }
  return out;
}

/** Mã thuộc bộ lọc pha: mã không ghi pha luôn được giữ. */
const inPhase = (phase: number | undefined) => (c: CodeEntry) =>
  phase === undefined || c.phase === undefined || c.phase <= phase;

/** `traceMatrix(index, layers, {phase, onlyGaps})`. */
export function traceMatrix(index: Index, filter: MatrixFilter = {}): Result<TraceMatrix> {
  const parsed = parseLayers(filter.layers ?? DEFAULT_LAYERS);
  if (!parsed.ok) return parsed;
  const layers = parsed.value;
  const keep = inPhase(filter.phase);
  const entries = activeEntries(index);
  const usable = (code: string) => {
    const e = entries.get(code);
    return e !== undefined && keep(e);
  };
  const edges = downEdges(index);
  const reach = (start: string): Set<string> => {
    const seen = new Set<string>([start]);
    const queue = [start];
    for (let i = 0; i < queue.length; i += 1) {
      for (const next of edges.get(queue[i] as string) ?? []) {
        if (seen.has(next) || !usable(next)) continue;
        seen.add(next);
        queue.push(next);
      }
    }
    seen.delete(start);
    return seen;
  };
  const [first = [], ...rest] = layers;
  const rows: MatrixRow[] = [];
  for (const e of entries.values()) {
    if (!first.includes(kindPrefixOf(e.code)) || !keep(e)) continue;
    const reached = [...reach(e.code)].sort();
    const cells = rest.map((group) => reached.filter((c) => group.includes(kindPrefixOf(c))));
    if (filter.onlyGaps && !cells.some((c) => c.length === 0)) continue;
    rows.push({ code: e.code, docId: e.docId, sectionId: e.sectionId, cells });
  }
  rows.sort((a, b) => compareCodes(a.code, b.code));
  // Tỷ lệ phủ trên chỉ mục đã lọc pha: mã ngoài pha không tính ở cả tầng trên lẫn tầng dưới.
  const scoped: Index = { ...index, codes: index.codes.filter(keep) };
  const cov: CoverageRow[] = [];
  for (let i = 0; i + 1 < layers.length; i += 1) {
    for (const upper of layers[i] ?? []) cov.push(coverage(scoped, upper, layers[i + 1] ?? []));
  }
  return ok({ layers, rows, coverage: cov });
}

/** Lọc dòng như SCR-13 đang hiển thị: tình trạng liên kết và cụm tìm mã (DEF-P4-029). */
export interface MatrixRowFilter {
  /** `gaps`: dòng có ít nhất một ô rỗng; `full`: dòng đủ liên kết; bỏ trống là mọi dòng. */
  readonly status?: 'all' | 'gaps' | 'full';
  /** Mã của dòng hoặc một mã trong ô chứa cụm này (không phân biệt hoa thường). */
  readonly query?: string;
}

/** Giữ các dòng hợp bộ lọc dòng; tầng và tỷ lệ phủ giữ nguyên. */
export function filterMatrixRows(m: TraceMatrix, f: MatrixRowFilter): TraceMatrix {
  const status = f.status ?? 'all';
  const query = (f.query ?? '').trim().toUpperCase();
  const gap = (r: MatrixRow) => r.cells.some((c) => c.length === 0);
  const rows = m.rows.filter(
    (r) =>
      (status === 'all' || (status === 'gaps') === gap(r)) &&
      (query === '' ||
        r.code.includes(query) ||
        r.cells.some((c) => c.some((x) => x.includes(query)))),
  );
  return { ...m, rows };
}

/** So hai mã: theo tiền tố, nhóm, rồi số thứ tự theo giá trị số (`FR-PRJ-2` trước `FR-PRJ-10`). */
export function compareCodes(a: string, b: string): number {
  const split = (c: string) => c.split(/(\d+)/).map((p) => (/^\d+$/.test(p) ? Number(p) : p));
  const pa = split(a);
  const pb = split(b);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const x = pa[i];
    const y = pb[i];
    if (x === y) continue;
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (typeof x === 'number' && typeof y === 'number') return x - y;
    return String(x) < String(y) ? -1 : 1;
  }
  return 0;
}
