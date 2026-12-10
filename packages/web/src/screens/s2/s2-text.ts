/**
 * Đọc văn bản SRS cho SCR-33 đến SCR-36 (giao diện không nhập mã của lõi hay gói giai đoạn, mục 5.16
 * của DDD-00): bảng khai báo `<!-- sdlc:table declares=X -->` kèm số dòng, bảng trường của màn hình
 * (cột Trường, Loại, Kiểm tra theo CHK-S2-08), khối sơ đồ mermaid, và cờ của dòng FR, NFR chưa đủ
 * điều kiện qua cổng 2 (CHK-S2-02 thiếu BRQ nguồn, ưu tiên hay pha sai; CHK-S2-04 thiếu chỉ tiêu đo).
 */
import type { Section } from '../../api/endpoints.js';

export interface TableRow {
  readonly cells: readonly string[];
  /** Dòng của hàng trong tệp, đếm từ 1 như `Section.lineStart`. */
  readonly line: number;
}

export interface SrsTable {
  readonly docId: string;
  readonly kind: string;
  /** Dòng tiêu đề của bảng. */
  readonly line: number;
  readonly header: readonly string[];
  readonly rows: readonly TableRow[];
  /** Dòng chữ ngay trước bảng (ví dụ "SCR-31 Đánh giá BRD và hỏi đáp:"). */
  readonly lead: string;
}

function cells(line: string): string[] {
  const t = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return t.split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
}

const SEPARATOR = /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/;
const FENCE = /^\s*(`{3,}|~{3,})/;

/** Mọi bảng Markdown ngoài khối mã, kèm chỉ thị `declares` đứng ngay trước (nếu có). */
function allTables(docId: string, source: string): (SrsTable & { declares?: string })[] {
  const lines = source.split('\n');
  const out: (SrsTable & { declares?: string })[] = [];
  let fence: string | undefined;
  let declares: string | undefined;
  let lead = '';
  for (let i = 0; i < lines.length; i++) {
    const text = lines[i] ?? '';
    const f = FENCE.exec(text);
    if (f) {
      const mark = f[1] ?? '';
      if (fence === undefined) fence = mark;
      else if (mark.startsWith(fence)) fence = undefined;
      continue;
    }
    if (fence !== undefined) continue;
    const d = /<!--\s*sdlc:table\s+declares=([A-Z]+)\b[^>]*-->/.exec(text);
    if (d) {
      declares = d[1];
      continue;
    }
    const isRow = text.trim().startsWith('|');
    const next = (lines[i + 1] ?? '').trim();
    if (isRow && SEPARATOR.test(next)) {
      const rows: TableRow[] = [];
      let j = i + 2;
      for (; j < lines.length && (lines[j] ?? '').trim().startsWith('|'); j++) {
        rows.push({ cells: cells(lines[j] ?? ''), line: j + 1 });
      }
      out.push({
        docId,
        kind: declares ?? '',
        line: i + 1,
        header: cells(text),
        rows,
        lead,
        ...(declares ? { declares } : {}),
      });
      declares = undefined;
      i = j - 1;
      continue;
    }
    if (text.trim() !== '') {
      lead = text.trim();
      if (!text.trim().startsWith('<!--')) declares = undefined;
    }
  }
  return out;
}

/**
 * Bảng của mục khai báo một mã (`<!-- sdlc:item code=<MÃ> -->` rồi tiêu đề mục, tới tiêu đề cùng hoặc
 * cao cấp hơn): với API là bảng mục, Đầu vào, Đầu ra (FR-S2-09; DEF-P4-039). Không có mục thì rỗng.
 */
export function itemTables(docId: string, source: string, code: string): SrsTable[] {
  const lines = source.split('\n');
  const esc = code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const mark = new RegExp(`<!--\\s*sdlc:item\\s+code=${esc}(?![A-Za-z0-9.-])`);
  const at = lines.findIndex((l) => mark.test(l));
  if (at < 0) return [];
  let level = 7;
  let end = lines.length;
  let fence = false;
  for (let i = at + 1; i < lines.length; i++) {
    const text = lines[i] ?? '';
    if (FENCE.test(text)) fence = !fence;
    if (fence) continue;
    const h = /^(#{1,6})\s/.exec(text);
    if (!h) continue;
    const n = (h[1] ?? '').length;
    if (level === 7) level = n;
    else if (n <= level) {
      end = i;
      break;
    }
  }
  return allTables(docId, source)
    .filter((t) => t.line > at + 1 && t.line <= end && t.declares === undefined)
    .map((t) => ({
      docId: t.docId,
      kind: t.kind,
      line: t.line,
      header: t.header,
      rows: t.rows,
      lead: t.lead,
    }));
}

/** Bảng khai báo loại `kind` (FR, BR, NFR, SCR, API, EVT, ERR) của một tài liệu. */
export function tablesOf(docId: string, source: string, kind: string): SrsTable[] {
  return allTables(docId, source).filter((t) => t.declares === kind);
}

/** Chỉ số cột có tên khớp mẫu (bỏ dấu `*`), -1 khi không có. */
export function columnOf(header: readonly string[], pattern: RegExp): number {
  return header.findIndex((h) => pattern.test(h.replace(/\*/g, '').trim()));
}

export const COLUMNS = {
  code: /^(mã|code|id)$/i,
  statement: /^(yêu cầu|requirement|phát biểu|statement|nội dung)/i,
  brq: /^(brq nguồn|brq|nguồn brq|source brq)/i,
  priority: /^(ưu tiên|priority)$/i,
  phase: /^(pha|phase)$/i,
  name: /^(tên|name|quy tắc|rule)$/i,
  rule: /^(điều kiện|condition|quy tắc|rule)/i,
  result: /^(kết quả|result)/i,
  target: /^(chỉ tiêu|target|measure)/i,
  verify: /^(cách kiểm|verification|how to verify)/i,
  fr: /^(fr|fr liên quan|related fr)$/i,
  permission: /^(quyền|permission|access)/i,
  purpose: /^(mục đích|purpose)/i,
  field: /^(trường|field)$/i,
  fieldType: /^(loại|kiểu|type)$/i,
  fieldCheck: /^(kiểm tra|validation|check)/i,
  condition: /^(điều kiện phát sinh|condition|when)/i,
  message: /^(thông báo|message)/i,
  screen: /^(màn hình|screen)s?$/i,
};

const cell = (r: TableRow, i: number) => (i < 0 ? '' : (r.cells[i] ?? '').trim());

export const PRIORITIES = ['bắt buộc', 'nên có', 'tùy chọn', 'must', 'should', 'could'] as const;
export type FrProblem = 'noBrq' | 'priority' | 'phase';

export interface FrRow {
  readonly docId: string;
  readonly code: string;
  readonly statement: string;
  readonly brqs: readonly string[];
  readonly priority: string;
  readonly phase: string;
  readonly line: number;
  readonly problems: readonly FrProblem[];
}

const BRQ = /\bBRQ(?:-[A-Z0-9]+)+(?:\.\d+)?\b/g;

/** Dòng FR của các bảng khai báo FR, kèm lỗi theo CHK-S2-02. */
export function frRows(docId: string, source: string): FrRow[] {
  return tablesOf(docId, source, 'FR').flatMap((t) => {
    const ix = {
      code: Math.max(columnOf(t.header, COLUMNS.code), 0),
      statement: columnOf(t.header, COLUMNS.statement),
      brq: columnOf(t.header, COLUMNS.brq),
      priority: columnOf(t.header, COLUMNS.priority),
      phase: columnOf(t.header, COLUMNS.phase),
    };
    return t.rows
      .filter((r) => /^FR-/.test(cell(r, ix.code)))
      .map((r) => {
        const brqs = [...new Set(cell(r, ix.brq).match(BRQ) ?? [])];
        const priority = cell(r, ix.priority);
        const phase = cell(r, ix.phase);
        const problems: FrProblem[] = [];
        if (brqs.length === 0) problems.push('noBrq');
        if (ix.priority >= 0 && !(PRIORITIES as readonly string[]).includes(priority.toLowerCase()))
          problems.push('priority');
        if (ix.phase >= 0 && !/^\d+$/.test(phase)) problems.push('phase');
        return {
          docId,
          code: cell(r, ix.code),
          statement: cell(r, ix.statement),
          brqs,
          priority,
          phase,
          line: r.line,
          problems,
        };
      });
  });
}

export interface BrRow {
  readonly docId: string;
  readonly code: string;
  readonly name: string;
  readonly rule: string;
  readonly result: string;
  readonly line: number;
}

export function brRows(docId: string, source: string): BrRow[] {
  return tablesOf(docId, source, 'BR').flatMap((t) => {
    const code = Math.max(columnOf(t.header, COLUMNS.code), 0);
    const cond = columnOf(t.header, /^(điều kiện|condition)/i);
    const name = columnOf(t.header, COLUMNS.name);
    const rule = cond >= 0 ? cond : name;
    const result = columnOf(t.header, COLUMNS.result);
    return t.rows
      .filter((r) => /^BR-/.test(cell(r, code)))
      .map((r) => ({
        docId,
        code: cell(r, code),
        name: cond >= 0 ? cell(r, name) : '',
        rule: cell(r, rule),
        result: cell(r, result),
        line: r.line,
      }));
  });
}

export interface NfrRow {
  readonly docId: string;
  readonly code: string;
  readonly statement: string;
  readonly target: string;
  readonly verify: string;
  readonly phase: string;
  readonly line: number;
  /** Chỉ tiêu trống hoặc không có con số (CHK-S2-04). */
  readonly noTarget: boolean;
}

export function nfrRows(docId: string, source: string): NfrRow[] {
  return tablesOf(docId, source, 'NFR').flatMap((t) => {
    const ix = {
      code: Math.max(columnOf(t.header, COLUMNS.code), 0),
      statement: columnOf(t.header, COLUMNS.statement),
      target: columnOf(t.header, COLUMNS.target),
      verify: columnOf(t.header, COLUMNS.verify),
      phase: columnOf(t.header, COLUMNS.phase),
    };
    return t.rows
      .filter((r) => /^NFR-/.test(cell(r, ix.code)))
      .map((r) => {
        const target = cell(r, ix.target);
        return {
          docId,
          code: cell(r, ix.code),
          statement: cell(r, ix.statement),
          target,
          verify: cell(r, ix.verify),
          phase: cell(r, ix.phase),
          line: r.line,
          noTarget: !/\d/.test(target),
        };
      });
  });
}

export interface ScrRow {
  readonly docId: string;
  readonly code: string;
  readonly name: string;
  readonly purpose: string;
  readonly frs: string;
  readonly permission: string;
  readonly line: number;
}

export function scrRows(docId: string, source: string): ScrRow[] {
  return tablesOf(docId, source, 'SCR').flatMap((t) => {
    const ix = {
      code: Math.max(columnOf(t.header, COLUMNS.code), 0),
      name: columnOf(t.header, /^(tên|name)$/i),
      purpose: columnOf(t.header, COLUMNS.purpose),
      frs: columnOf(t.header, COLUMNS.fr),
      permission: columnOf(t.header, COLUMNS.permission),
    };
    return t.rows
      .filter((r) => /^SCR-/.test(cell(r, ix.code)))
      .map((r) => ({
        docId,
        code: cell(r, ix.code),
        name: cell(r, ix.name),
        purpose: cell(r, ix.purpose),
        frs: cell(r, ix.frs),
        permission: cell(r, ix.permission),
        line: r.line,
      }));
  });
}

export interface FieldTable extends SrsTable {
  /** Mã SCR nêu ở dòng chữ ngay trước bảng. */
  readonly scr: string | undefined;
}

/** Bảng trường của màn hình: có cột Trường và Loại (CHK-S2-08). */
export function fieldTables(docId: string, source: string): FieldTable[] {
  return allTables(docId, source)
    .filter(
      (t) =>
        t.declares === undefined &&
        columnOf(t.header, COLUMNS.field) >= 0 &&
        columnOf(t.header, COLUMNS.fieldType) >= 0,
    )
    .map((t) => ({ ...t, scr: /^\**(SCR-\d+(?:\.\d+)?)\b/.exec(t.lead)?.[1] }));
}

export type DiagramKind = 'flowchart' | 'sequence' | 'state' | 'er' | 'other';

export interface DiagramBlock {
  readonly docId: string;
  /** Dòng mở khối. */
  readonly line: number;
  readonly kind: DiagramKind;
  readonly source: string;
  /** Tiêu đề mục gần nhất phía trên khối. */
  readonly heading: string;
}

export function diagramKind(source: string): DiagramKind {
  const first =
    source
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l !== '' && !l.startsWith('%%')) ?? '';
  if (/^(flowchart|graph)\b/.test(first)) return 'flowchart';
  if (/^sequenceDiagram\b/.test(first)) return 'sequence';
  if (/^stateDiagram(-v2)?\b/.test(first)) return 'state';
  if (/^erDiagram\b/.test(first)) return 'er';
  return 'other';
}

/** Khối ```mermaid của một tài liệu. */
export function diagramBlocks(docId: string, source: string): DiagramBlock[] {
  const lines = source.split('\n');
  const out: DiagramBlock[] = [];
  let heading = '';
  for (let i = 0; i < lines.length; i++) {
    const text = lines[i] ?? '';
    const h = /^#{1,6}\s+(.*)$/.exec(text);
    if (h) heading = (h[1] ?? '').trim();
    const open = /^\s*(`{3,})mermaid\s*$/.exec(text);
    if (!open) continue;
    const fence = open[1] ?? '```';
    const body: string[] = [];
    let j = i + 1;
    for (; j < lines.length && !(lines[j] ?? '').trim().startsWith(fence); j++) {
      body.push(lines[j] ?? '');
    }
    const src = body.join('\n');
    out.push({ docId, line: i + 1, kind: diagramKind(src), source: src, heading });
    i = j;
  }
  return out;
}

/** Mục nhỏ nhất chứa dòng `line`. */
export function sectionAt(sections: readonly Section[], line: number): Section | undefined {
  return sections
    .filter((s) => s.lineStart <= line && line <= s.lineEnd)
    .reduce<Section | undefined>(
      (best, s) =>
        best === undefined || s.lineEnd - s.lineStart < best.lineEnd - best.lineStart ? s : best,
      undefined,
    );
}
