/**
 * Đọc văn bản Markdown của giai đoạn 1 cho SCR-27, SCR-28 (giao diện không nhập mã của lõi, mục 5.16
 * của DDD-00): chia báo cáo thị trường thành đoạn theo ba loại nội dung (FR-S1-05, quy ước `[[SL-n]]`,
 * `[[ND-n]]` ở mục 4 của DDD-01) và đọc bảng khai báo `<!-- sdlc:table declares=X -->`.
 */
import type { Claim, DataPoint } from '../../api/s1.js';

/** Loại nội dung của một đoạn: dữ kiện có nguồn, ước tính (suy từ nguồn), giả định, chưa phân loại. */
export type ContentKind = 'fact' | 'estimate' | 'assumption' | 'none';

export interface ReportBlock {
  readonly kind: 'heading' | 'para';
  readonly level?: number;
  readonly text: string;
  readonly content?: ContentKind;
}

const REF = /\[\[(SL|ND)-(\d+)\]\]/g;

/** Bỏ phần đầu YAML và chú thích chỉ thị. */
export function bodyOf(source: string): string {
  const noFront = source.replace(/^---\n[\s\S]*?\n---\n?/, '');
  return noFront.replace(/<!--[\s\S]*?-->/g, '');
}

/**
 * Loại của một đoạn: có `[[SL-n]]` là dữ kiện có nguồn; có `[[ND-n]]` thì theo loại nhận định
 * (`derived` là ước tính, `unverified` là giả định); không có tham chiếu là chưa phân loại.
 */
export function contentKindOf(text: string, claims: readonly Claim[]): ContentKind {
  const refs = [...text.matchAll(REF)];
  if (refs.some((m) => m[1] === 'SL')) return 'fact';
  const nds = refs.filter((m) => m[1] === 'ND').map((m) => Number(m[2]));
  if (nds.length === 0) return 'none';
  const kinds = nds.map((n) => claims.find((c) => c.id === n)?.kind);
  return kinds.every((k) => k === 'derived') ? 'estimate' : 'assumption';
}

/** Mã nguồn hiển thị, ví dụ N-03. */
export const sourceCode = (no: number) => `N-${String(no).padStart(2, '0')}`;

/** Thay `[[SL-n]]` bằng giá trị, đơn vị và nguồn; `[[ND-n]]` bằng các nguồn căn cứ (FR-S1-04). */
export function renderRefs(
  text: string,
  dataPoints: readonly DataPoint[],
  claims: readonly Claim[],
): string {
  return text.replace(REF, (whole, kind: string, n: string) => {
    const id = Number(n);
    if (kind === 'SL') {
      const p = dataPoints.find((d) => d.id === id);
      if (!p) return whole;
      return `${p.value}${p.unit ? ` ${p.unit}` : ''} [${sourceCode(p.sourceNo)}]`;
    }
    const c = claims.find((x) => x.id === id);
    if (!c) return whole;
    return c.sourceNos?.length ? `[${c.sourceNos.map(sourceCode).join(', ')}]` : '';
  });
}

/** Tiêu đề và đoạn văn của báo cáo; đoạn gồm các dòng liền nhau. */
export function reportBlocks(
  source: string,
  dataPoints: readonly DataPoint[],
  claims: readonly Claim[],
): ReportBlock[] {
  const out: ReportBlock[] = [];
  let para: string[] = [];
  const flush = () => {
    const raw = para.join(' ').trim();
    para = [];
    if (raw === '') return;
    out.push({
      kind: 'para',
      text: renderRefs(raw, dataPoints, claims).replace(/\s+/g, ' ').trim(),
      content: contentKindOf(raw, claims),
    });
  };
  for (const line of bodyOf(source).split('\n')) {
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) {
      flush();
      out.push({ kind: 'heading', level: (h[1] ?? '#').length, text: (h[2] ?? '').trim() });
    } else if (line.trim() === '') {
      flush();
    } else {
      para.push(line.trim());
    }
  }
  flush();
  return out;
}

// ---------------------------------------------------------------------------------------------
// Bảng khai báo

export interface DeclaredTable {
  readonly kind: string;
  readonly header: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

function cells(line: string): string[] {
  const t = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return t.split(/(?<!\\)\|/).map((c) => c.trim());
}

const SEPARATOR = /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/;

/** Các bảng có chỉ thị `<!-- sdlc:table declares=KIND -->` trong văn bản. */
export function declaredTables(source: string, kind: string): DeclaredTable[] {
  const lines = source.split('\n');
  const out: DeclaredTable[] = [];
  const marker = new RegExp(`<!--\\s*sdlc:table\\s+declares=${kind}\\b[^>]*-->`);
  for (let i = 0; i < lines.length; i++) {
    if (!marker.test(lines[i] ?? '')) continue;
    let j = i + 1;
    while (j < lines.length && (lines[j] ?? '').trim() === '') j++;
    if (!(lines[j] ?? '').trim().startsWith('|')) continue;
    const header = cells(lines[j] ?? '');
    const rows: string[][] = [];
    for (j += 1; j < lines.length && (lines[j] ?? '').trim().startsWith('|'); j++) {
      if (SEPARATOR.test((lines[j] ?? '').trim())) continue;
      rows.push(cells(lines[j] ?? ''));
    }
    out.push({ kind, header, rows });
    i = j;
  }
  return out;
}

/** Chỉ số cột có tên khớp mẫu (bỏ dấu `*`). */
export function columnOf(header: readonly string[], pattern: RegExp): number {
  return header.findIndex((h) => pattern.test(h.replace(/\*/g, '').trim()));
}

export const COLUMNS = {
  name: /^(mục tiêu|yêu cầu|objective|requirement|tên|name)/i,
  metric: /^(chỉ số đo|chỉ số|metric|measure|kpi)/i,
  threshold: /^(ngưỡng|threshold|target)/i,
  bo: /^(bo|bo liên quan|related bo|business objective)s?$/i,
  parent: /^(cha|brq cha|parent|parent brq)$/i,
  priority: /^(ưu tiên|priority)$/i,
  phase: /^(pha|phase)$/i,
};

const PRIORITIES = ['bắt buộc', 'nên có', 'có thể có', 'must', 'should', 'could'];

const blank = (c: string | undefined) => {
  const t = (c ?? '').trim();
  return t === '' || /^[-–—]+$/.test(t) || /^\((trống|empty|none)\)$/i.test(t);
};

export interface BoRow {
  readonly code: string;
  readonly docId: string;
  readonly name: string;
  readonly metric: string;
  readonly threshold: string;
  /** Thiếu chỉ số hoặc ngưỡng (CHK-S1-03). */
  readonly missing: readonly ('metric' | 'threshold')[];
}

export interface BrqRow {
  readonly code: string;
  readonly docId: string;
  readonly name: string;
  readonly bo: string;
  readonly priority: string;
  readonly phase: string;
  readonly parent: string;
  /** Thiếu BO (và không có BRQ cha), ưu tiên ngoài 3 giá trị, pha không phải số (CHK-S1-04, 05). */
  readonly missing: readonly ('bo' | 'priority' | 'phase')[];
}

const cell = (row: readonly string[], i: number) => (i >= 0 ? (row[i] ?? '') : '');

export function boRows(docId: string, source: string): BoRow[] {
  return declaredTables(source, 'BO').flatMap((t) => {
    const [name, metric, threshold] = [COLUMNS.name, COLUMNS.metric, COLUMNS.threshold].map((p) =>
      columnOf(t.header, p),
    ) as [number, number, number];
    return t.rows.map((r) => {
      const missing: BoRow['missing'][number][] = [];
      if (blank(cell(r, metric))) missing.push('metric');
      if (blank(cell(r, threshold))) missing.push('threshold');
      return {
        code: r[0] ?? '',
        docId,
        name: cell(r, name),
        metric: cell(r, metric),
        threshold: cell(r, threshold),
        missing,
      };
    });
  });
}

export function brqRows(docId: string, source: string): BrqRow[] {
  return declaredTables(source, 'BRQ').flatMap((t) => {
    const [name, bo, priority, phase, parent] = [
      COLUMNS.name,
      COLUMNS.bo,
      COLUMNS.priority,
      COLUMNS.phase,
      COLUMNS.parent,
    ].map((p) => columnOf(t.header, p)) as [number, number, number, number, number];
    return t.rows.map((r) => {
      const missing: BrqRow['missing'][number][] = [];
      if (!/BO-/.test(cell(r, bo)) && !/BRQ-/.test(cell(r, parent))) missing.push('bo');
      if (!PRIORITIES.includes(cell(r, priority).trim().toLowerCase())) missing.push('priority');
      if (!/^\d+$/.test(cell(r, phase).trim())) missing.push('phase');
      return {
        code: r[0] ?? '',
        docId,
        name: cell(r, name),
        bo: cell(r, bo),
        priority: cell(r, priority),
        phase: cell(r, phase),
        parent: cell(r, parent),
        missing,
      };
    });
  });
}
