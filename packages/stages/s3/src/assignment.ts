/**
 * Bảng gán FR, NFR vào CMP (mục 5.3 của DDD-03; FR-S3-06, BR-S3-01, BR-S3-02, BR-S3-24; TSK-091).
 *
 * Bảng gán FR được sinh từ quy tắc gán (`assignment-rules.yaml`: CMP mặc định theo nhóm FR và ghi đè
 * theo từng FR) và bảng FR của SRS; bảng gán NFR đọc từ TSD (cột cách đáp ứng). Bộ sinh là hàm thuần,
 * đầu ra ổn định theo thứ tự khai báo, thay phần bảng của `tools/tsd-ddd/gen.py` cũ (đã bỏ ở TSK-141).
 */
import { allTables, columnOf, proseMask } from '@sdlc-studio/core/docstore';

import type { AssignmentRules, AssignmentStats } from './model.js';
import type { CmpRow, NfrAssignmentRow, SrsReq } from './tsd.js';

/** Một FR của SRS kèm tệp SRS chứa nó (`SRS-00`) và cột Pha nguyên văn. */
export interface FrSource {
  readonly code: string;
  readonly doc: string;
  readonly statement: string;
  readonly phaseText: string;
  readonly phase?: number;
}

export interface AssignmentRow {
  readonly code: string;
  readonly kind: 'FR' | 'NFR';
  readonly doc?: string;
  readonly phase?: number;
  readonly phaseText?: string;
  /** CMP chính, rồi CMP cùng tham gia. */
  readonly cmps: readonly string[];
  readonly statement: string;
  /** Cách đáp ứng (chỉ NFR). */
  readonly how?: string;
}

const groupOf = (fr: string) => fr.split('-')[1] ?? '';

/** CMP của một FR theo quy tắc gán; không có quy tắc nào khớp thì rỗng. */
export function cmpsOf(rules: AssignmentRules, fr: string): string[] {
  const base = [...(rules.defaults.find((d) => d.group === groupOf(fr))?.cmps ?? [])];
  const ov = rules.overrides.find((o) => o.fr === fr);
  if (!ov) return base;
  return ov.mode === 'replace'
    ? [...ov.cmps]
    : [...base, ...ov.cmps.filter((c) => !base.includes(c))];
}

/** Dòng gán của mọi FR (theo thứ tự trong SRS) và NFR (theo bảng gán NFR của TSD). */
export function assignmentRows(
  frs: readonly FrSource[],
  nfrs: readonly SrsReq[],
  nfrRows: readonly NfrAssignmentRow[],
  rules: AssignmentRules | undefined,
): AssignmentRow[] {
  const empty: AssignmentRules = { defaults: [], overrides: [] };
  const out: AssignmentRow[] = frs.map((f) => ({
    code: f.code,
    kind: 'FR',
    doc: f.doc,
    ...(f.phase === undefined ? {} : { phase: f.phase }),
    phaseText: f.phaseText,
    cmps: cmpsOf(rules ?? empty, f.code),
    statement: f.statement,
  }));
  // NFR theo thứ tự của bảng gán NFR trong TSD, rồi NFR của SRS chưa có dòng gán.
  const bySrs = new Map(nfrs.map((n) => [n.code, n]));
  const seen = new Set<string>();
  for (const r of nfrRows) {
    if (seen.has(r.nfr)) continue;
    seen.add(r.nfr);
    const n = bySrs.get(r.nfr);
    out.push({
      code: r.nfr,
      kind: 'NFR',
      ...(n?.phase === undefined ? {} : { phase: n.phase }),
      cmps: r.cmps,
      statement: n?.statement ?? '',
      ...(r.how ? { how: r.how } : {}),
    });
  }
  for (const n of nfrs) {
    if (seen.has(n.code)) continue;
    out.push({
      code: n.code,
      kind: 'NFR',
      ...(n.phase === undefined ? {} : { phase: n.phase }),
      cmps: [],
      statement: n.statement,
    });
  }
  return out;
}

/**
 * `AssignmentStats` cho pha `phase` (BR-S3-24): FR, NFR có pha nhỏ hơn hoặc bằng `phase` mà không có
 * CMP tồn tại; CMP không có FR, NFR nào và không thuộc loại hạ tầng dùng chung có ADR (BR-S3-02).
 */
export function assignmentStats(
  rows: readonly AssignmentRow[],
  cmps: readonly CmpRow[],
  phase: number,
  adrCodes: ReadonlySet<string>,
): AssignmentStats {
  const known = new Set(cmps.map((c) => c.code));
  const unassigned = rows
    .filter((r) => (r.phase ?? 0) <= phase && !r.cmps.some((c) => known.has(c)))
    .map((r) => r.code);
  const used = new Set(rows.flatMap((r) => r.cmps));
  const empty = cmps
    .filter(
      (c) => !used.has(c.code) && !(c.kind === 'shared' && c.adrs.some((a) => adrCodes.has(a))),
    )
    .map((c) => c.code);
  return { unassignedRequirements: unassigned, emptyComponents: empty };
}

/** `FR-PRJ-01, FR-PRJ-02, FR-PRJ-03` thành `FR-PRJ-01 đến 03` (như `gen.py`). */
export function compressCodes(codes: readonly string[], to = 'đến'): string {
  const out: string[] = [];
  const split = (c: string) => {
    const i = c.lastIndexOf('-');
    return [c.slice(0, i), Number(c.slice(i + 1)), c.slice(i + 1)] as const;
  };
  let i = 0;
  while (i < codes.length) {
    let j = i;
    const [pre] = split(codes[i] ?? '');
    while (j + 1 < codes.length) {
      const [p2, n2] = split(codes[j + 1] ?? '');
      const [, n1] = split(codes[j] ?? '');
      if (p2 !== pre || n2 !== n1 + 1) break;
      j += 1;
    }
    if (j - i >= 2) out.push(`${codes[i] ?? ''} ${to} ${split(codes[j] ?? '')[2]}`);
    else out.push(...codes.slice(i, j + 1));
    i = j + 1;
  }
  return out.join(', ');
}

const PENDING = /\s*\(chờ xác nhận, Open item \d+\)/g;

/** Tóm tắt yêu cầu tối đa 110 ký tự, cắt ở ranh giới từ (như `gen.py`). */
export function shortStatement(text: string): string {
  const t = text.replace(PENDING, '');
  const chars = [...t];
  if (chars.length <= 110) return t;
  const cut = chars.slice(0, 107).join('');
  const sp = cut.lastIndexOf(' ');
  return `${sp >= 0 ? cut.slice(0, sp) : cut} ...`;
}

/** Bảng "Gán FR vào CMP" theo từng tệp SRS. */
export function renderFrTable(rows: readonly AssignmentRow[]): string {
  const lines: string[] = [];
  let cur: string | undefined;
  for (const r of rows) {
    if (r.kind !== 'FR') continue;
    if (r.doc !== cur) {
      cur = r.doc;
      lines.push('', `### ${cur ?? ''}`, '');
      lines.push('| FR | Pha | CMP chính | CMP cùng tham gia | Tóm tắt yêu cầu |');
      lines.push('|---|---|---|---|---|');
    }
    lines.push(
      `| ${r.code} | ${r.phaseText ?? ''} | ${r.cmps[0] ?? ''} | ${r.cmps.slice(1).join(', ')} | ${shortStatement(r.statement)} |`,
    );
  }
  return lines.join('\n').trim();
}

/** Bảng "Yêu cầu của từng CMP": số FR, FR rút gọn, NFR. */
export function renderCmpTable(rows: readonly AssignmentRow[], cmps: readonly CmpRow[]): string {
  const out = ['| CMP | Tên | Số FR | FR | NFR |', '|---|---|---|---|---|'];
  for (const c of [...cmps].sort((a, b) => a.code.localeCompare(b.code))) {
    const frs = rows.filter((r) => r.kind === 'FR' && r.cmps.includes(c.code)).map((r) => r.code);
    const nfrs = rows.filter((r) => r.kind === 'NFR' && r.cmps.includes(c.code)).map((r) => r.code);
    out.push(
      `| ${c.code} | ${c.name} | ${frs.length} | ${compressCodes(frs)} | ${nfrs.join(', ')} |`,
    );
  }
  return out.join('\n');
}

/** Phân bố FR theo pha đầu tiên ghi ở cột Pha: `Pha 0: 26 FR; Pha 1: 81 FR`. */
export function phaseSummary(rows: readonly AssignmentRow[]): string {
  const by = new Map<string, number>();
  for (const r of rows) {
    if (r.kind !== 'FR') continue;
    const p = (r.phaseText ?? '').trim().charAt(0);
    by.set(p, (by.get(p) ?? 0) + 1);
  }
  return [...by]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([p, n]) => `Pha ${p}: ${n} FR`)
    .join('; ');
}

/**
 * Văn bản tệp bảng gán từ phần đầu có chỗ giữ `{{N_FR}}`, `{{N_NFR}}`, `{{N_CMP}}`, `{{EMPTY}}`,
 * `{{BY_PHASE}}`, `{{FR_TABLE}}`, `{{CMP_TABLE}}` (định dạng của `tools/tsd-ddd/spec/assign-head.md`).
 */
export function renderAssignmentDoc(
  head: string,
  rows: readonly AssignmentRow[],
  cmps: readonly CmpRow[],
): string {
  const used = new Set(rows.flatMap((r) => r.cmps));
  const empty = cmps.filter((c) => !used.has(c.code)).length;
  const values: Record<string, string> = {
    N_FR: String(rows.filter((r) => r.kind === 'FR').length),
    N_CMP: String(cmps.length),
    N_NFR: String(rows.filter((r) => r.kind === 'NFR' && r.cmps.length > 0).length),
    EMPTY: String(empty),
    BY_PHASE: phaseSummary(rows),
    FR_TABLE: renderFrTable(rows),
    CMP_TABLE: renderCmpTable(rows, cmps),
  };
  return head.replace(/\{\{([A-Z_]+)\}\}/g, (m, k: string) => values[k] ?? m);
}

/** Khối GEN của bảng gán trong TSD: bảng gán FR và bảng "Yêu cầu của từng CMP". */
export const ASSIGN_BLOCKS = ['ASSIGN_FR', 'ASSIGN_CMP'] as const;
export type AssignBlock = (typeof ASSIGN_BLOCKS)[number];

const beginOf = (k: AssignBlock) => `<!-- GEN:${k}:BEGIN -->`;
const endOf = (k: AssignBlock) => `<!-- GEN:${k}:END -->`;
const blockRe = (k: AssignBlock) => new RegExp(`(${beginOf(k)})[\\s\\S]*?(${endOf(k)})`, 'g');

/** Văn bản có cặp dòng GEN của khối `k`. */
export const hasAssignBlock = (text: string, k: AssignBlock) =>
  text.includes(beginOf(k)) && text.includes(endOf(k));

/** Bảng viết tay cùng loại với khối `k` (bảng gán FR: cột FR và CMP chính; bảng CMP: cột CMP và Số FR). */
function hasHandTable(text: string, k: AssignBlock): boolean {
  const cols: readonly RegExp[] =
    k === 'ASSIGN_FR'
      ? [/^fr$/i, /^(cmp chính|main cmp|primary cmp|primary component)$/i]
      : [/^cmp$/i, /^(số fr|fr count|number of frs)$/i];
  return allTables(text).some((t) => cols.every((c) => columnOf(t.header, c) >= 0));
}

const SECTION =
  /^#{1,6}\s+(\d+(\.\d+)*\.?\s+)?(gán yêu cầu|requirements? assignment|assigning requirements)/iu;
const HEADING = /^(#{1,6})\s/;

/** Dòng chèn khối mới: cuối mục "Gán yêu cầu vào thành phần"; không có mục đó thì cuối tệp. */
function insertAt(text: string): number | undefined {
  const lines = text.split('\n');
  const prose = proseMask(lines);
  const start = lines.findIndex((l, i) => prose[i] && SECTION.test(l));
  if (start < 0) return undefined;
  const level = (HEADING.exec(lines[start] ?? '')?.[1] ?? '').length;
  const next = lines.findIndex(
    (l, i) => i > start && prose[i] && (HEADING.exec(l)?.[1]?.length ?? 7) <= level,
  );
  return next < 0 ? lines.length : next;
}

/**
 * Đặt bảng gán sinh ra vào các văn bản TSD ngôn ngữ gốc `texts` (theo đường dẫn); trả các văn bản đã đổi.
 * Khối GEN đã có ở tệp nào thì thay phần giữa cặp dòng GEN. Chưa có ở tệp nào: TSD đã có bảng cùng loại
 * viết tay (bộ TSD viết trước khi có khối GEN) thì để nguyên cho CHK-S3-03 so; không thì thêm khối vào
 * cuối mục "Gán yêu cầu vào thành phần" của tệp đầu tiên có mục đó, không có thì cuối tệp TSD đầu tiên
 * có bảng `declares=CMP`, không có nữa thì cuối tệp TSD đầu tiên. Bảng rỗng thì không thêm khối mới.
 * Hàm thuần.
 */
export function placeAssignment(
  texts: ReadonlyMap<string, string>,
  tables: Readonly<Record<AssignBlock, string>>,
): Map<string, string> {
  const cur = new Map(texts);
  const paths = [...cur.keys()].sort();
  for (const k of ASSIGN_BLOCKS) {
    const content = tables[k].trim();
    const filled = paths.filter((p) => hasAssignBlock(cur.get(p) ?? '', k));
    for (const p of filled)
      cur.set(
        p,
        (cur.get(p) ?? '').replace(blockRe(k), (_m, a: string, b: string) =>
          content === '' ? `${a}\n${b}` : `${a}\n${content}\n${b}`,
        ),
      );
    if (filled.length > 0 || content === '') continue;
    if (paths.some((p) => hasHandTable(cur.get(p) ?? '', k))) continue;
    const target =
      paths.find((p) => insertAt(cur.get(p) ?? '') !== undefined) ??
      paths.find((p) => /sdlc:table\s+declares=CMP\b/.test(cur.get(p) ?? '')) ??
      paths[0];
    if (target === undefined) continue;
    const text = cur.get(target) ?? '';
    const lines = text.replace(/\n+$/, '').split('\n');
    const at = Math.min(insertAt(text) ?? lines.length, lines.length);
    const before = lines.slice(0, at);
    while (before.length > 0 && (before.at(-1) ?? '').trim() === '') before.pop();
    const block = ['', beginOf(k), content, endOf(k), ''];
    const after = lines.slice(at);
    cur.set(target, [...before, ...block, ...after].join('\n').replace(/\n*$/, '\n'));
  }
  return new Map([...cur].filter(([p, t]) => texts.get(p) !== t));
}
