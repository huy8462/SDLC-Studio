/**
 * Hàm thuần của SCR-65 (mô tả hạ tầng), SCR-66 (quy trình triển khai), SCR-67 (hiệu năng theo NFR)
 * (TSK-162): mã tài liệu của tác tử `compose`, bảng các bước của tài liệu CI/CD, dòng và số liệu tóm tắt
 * của bảng hiệu năng, địa chỉ tạo DEF hoặc CR từ NFR không đạt.
 */
import type { PerfResult, PerfScenario } from '../../api/s7.js';
import { newDefectQuery } from '../s6/exec-text.js';

/** Mã tài liệu mà skill `infra-release` đặt cho từng tài liệu (mục 1 của skill). */
export const RELEASE_DOCS = { infra: 'REL-HT', cicd: 'REL-CICD', rollback: 'REL-RB' } as const;

export const COMPARATOR_SIGN: Readonly<Record<PerfScenario['comparator'], string>> = {
  lte: '≤',
  lt: '<',
  gte: '≥',
  gt: '>',
};

/** Ngưỡng dạng "http_req_duration.p(95) ≤ 2000 ms". */
export function thresholdText(
  s: Pick<PerfScenario, 'metric' | 'comparator' | 'threshold' | 'unit'>,
) {
  return `${s.metric} ${COMPARATOR_SIGN[s.comparator]} ${s.threshold}${s.unit ? ` ${s.unit}` : ''}`;
}

/** Số thập phân dấu chấm hiện theo ngôn ngữ giao diện (dấu phẩy với tiếng Việt), giữ đủ chữ số. */
export function decimalText(value: string, language: string): string {
  return language === 'en' ? value : value.replace('.', ',');
}

/** Một dòng của bảng SCR-67: kịch bản và lần đo gần nhất của NFR đó (nếu có). */
export interface PerfRow {
  readonly nfr: string;
  readonly scenario?: PerfScenario;
  readonly latest?: PerfResult;
}

/**
 * Mỗi kịch bản một dòng, kèm lần đo gần nhất của NFR; NFR có kết quả mà không còn kịch bản vẫn có dòng.
 */
export function perfRows(
  scenarios: readonly PerfScenario[],
  results: readonly PerfResult[],
): PerfRow[] {
  const latest = new Map<string, PerfResult>();
  for (const r of results) {
    const cur = latest.get(r.nfr);
    if (cur === undefined || cur.at <= r.at) latest.set(r.nfr, r);
  }
  const rows: PerfRow[] = scenarios.map((s) => {
    const r = latest.get(s.nfr);
    return { nfr: s.nfr, scenario: s, ...(r ? { latest: r } : {}) };
  });
  for (const [nfr, r] of latest)
    if (!scenarios.some((s) => s.nfr === nfr)) rows.push({ nfr, latest: r });
  return rows;
}

/** Số liệu tóm tắt: số NFR có ngưỡng, số dòng đạt trên số dòng đã đo, lần đo gần nhất. */
export function perfSummary(rows: readonly PerfRow[]): {
  nfrs: number;
  passed: number;
  measured: number;
  last?: PerfResult;
} {
  const measured = rows.flatMap((r) => (r.latest ? [r.latest] : []));
  const last = measured.reduce<PerfResult | undefined>(
    (a, r) => (a === undefined || a.at < r.at ? r : a),
    undefined,
  );
  return {
    nfrs: new Set(rows.filter((r) => r.scenario).map((r) => r.nfr)).size,
    passed: measured.filter((r) => r.passed).length,
    measured: measured.length,
    ...(last ? { last } : {}),
  };
}

/** Địa chỉ mở biểu mẫu Ghi DEF (SCR-62) với nguồn hiệu năng và mã NFR điền sẵn (FR-S7-17). */
export function perfDefectHref(projectId: string, r: PerfResult): string {
  const repro = `${r.metric} = ${r.measured}, ngưỡng ${COMPARATOR_SIGN[r.comparator]} ${r.threshold} (${r.environment})`;
  return `/p/${encodeURIComponent(projectId)}/stage/6/defects${newDefectQuery({
    source: 'performance',
    requirement: r.nfr,
    build: r.build,
    reproSteps: repro,
  })}`;
}

/** Địa chỉ mở biểu mẫu CR (SCR-16) với mã NFR và tiêu đề điền sẵn (đổi ngưỡng thay vì sửa mã). */
export function perfCrHref(projectId: string, r: PerfResult, title: string): string {
  const q = new URLSearchParams({ code: r.nfr, title });
  return `/p/${encodeURIComponent(projectId)}/cr/new?${q.toString()}`;
}

/** Bảng Markdown: tiêu đề cột và các dòng. */
export interface MdTable {
  readonly header: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/)
    .map((c) =>
      c
        .trim()
        .replaceAll('\\|', '|')
        .replace(/^`(.*)`$/, '$1'),
    );

const SEPARATOR = /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?$/;

/**
 * Bảng đầu tiên dưới tiêu đề khớp `heading` (ví dụ "Các bước") trong văn bản Markdown, bỏ qua khối mã;
 * không có thì `undefined`. Dòng chỉ có ô trống bị bỏ.
 */
export function tableUnder(source: string, heading: RegExp): MdTable | undefined {
  const lines = source.split('\n');
  let inHeading = false;
  let fenced = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i] ?? '';
    if (/^\s*(```|~~~)/.test(l)) fenced = !fenced;
    if (fenced) continue;
    if (/^#{1,6}\s/.test(l)) {
      inHeading = heading.test(l.replace(/^#+\s*/, ''));
      continue;
    }
    if (!inHeading || !l.trim().startsWith('|') || !SEPARATOR.test((lines[i + 1] ?? '').trim()))
      continue;
    const rows: string[][] = [];
    for (let r = i + 2; r < lines.length && (lines[r] ?? '').trim().startsWith('|'); r++) {
      const row = cells(lines[r] ?? '');
      if (row.some((c) => c !== '')) rows.push(row);
    }
    return { header: cells(l), rows };
  }
  return undefined;
}

/** Bảng các bước của tài liệu CI/CD (mục "Các bước" của template `cicd@1`). */
export const pipelineSteps = (source: string): MdTable | undefined =>
  tableUnder(source, /(các bước|steps)/i);
