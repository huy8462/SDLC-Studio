/**
 * 10 kiểm tra CHK-S1 của cổng 1 (mục 8 của DDD-01, mục 10 của SRS-01; TSK-077). Mỗi CHK là hàm thuần
 * trên ảnh chụp của bộ máy cổng. Tài liệu của cổng là `docs(1)`, tức thư mục `docs/BRD`; báo cáo thị
 * trường là tệp `bao-cao-thi-truong.<ngôn ngữ>.md` (hoặc template `mkt@`), business case là
 * `business-case.<ngôn ngữ>.md` (hoặc template `bc@`), còn lại là BRD.
 *
 * Bảng BO, BRQ chỉ đọc ở tệp ngôn ngữ gốc (không có `translationOf`) để một lỗi không thành hai vi
 * phạm. CHK-S1-09 do tác tử review thực hiện (skill `review-s1`); CHK ở đây chỉ đếm số nhận định
 * giao cho tác tử.
 */
import type { DocumentFile } from '@sdlc-studio/core/docstore';
import type { CheckContext, CheckDefinition, GateSnapshot } from '@sdlc-studio/core/gate';
import type { Violation } from '@sdlc-studio/core/trace';

import { validateLinkChecks } from './model.js';
import {
  dataAgeDays,
  DEFAULT_MAX_DATA_AGE_DAYS,
  isStale,
  linkSources,
  sourceProblem,
} from './rules.js';
import { s1DataFrom, type S1Data } from './store.js';
import {
  columnOf,
  contentItems,
  dataRefs,
  declaredTables,
  isBlankCell,
  paragraphs,
  unitNumbers,
  type DeclaredTable,
} from './text.js';

export const LINK_CHECK_KIND = 'link-check';

/** Vai trò của một tệp trong `docs/BRD`. */
export type S1DocRole = 'market' | 'business-case' | 'brd';

export function roleOf(f: Pick<DocumentFile, 'path' | 'meta'>): S1DocRole {
  const name = f.path.split('/').pop() ?? '';
  const template = f.meta.template ?? '';
  if (/^bao-cao-thi-truong\./.test(name) || template.startsWith('mkt@')) return 'market';
  if (/^business-case\./.test(name) || template.startsWith('bc@')) return 'business-case';
  return 'brd';
}

/** Dữ liệu giai đoạn 1 của ảnh chụp; sai lược đồ thì ném lỗi để CHK báo "không chạy được". */
function dataOf(snap: GateSnapshot): S1Data {
  const r = s1DataFrom(snap.data);
  if (!r.ok) {
    const p = r.error.params;
    throw new Error(`${String(p['file'] ?? '')}: ${String(p['reason'] ?? r.error.code)}`);
  }
  return r.value;
}

const textOf = (snap: GateSnapshot, f: DocumentFile) => snap.texts.get(f.path) ?? '';
const isSource = (f: DocumentFile) => !f.meta.translationOf;

/** Bảng khai báo loại `kind` của các tệp BRD ngôn ngữ gốc, kèm tệp. */
function tablesOf(
  snap: GateSnapshot,
  kind: string,
): { file: DocumentFile; table: DeclaredTable }[] {
  return snap.docs
    .filter((f) => isSource(f) && roleOf(f) === 'brd')
    .flatMap((file) =>
      declaredTables(textOf(snap, file))
        .filter((t) => t.kind === kind)
        .map((table) => ({ file, table })),
    );
}

const v = (
  file: DocumentFile,
  line: number | undefined,
  message: string,
  code?: string,
): Violation => ({
  kind: 'rule',
  docId: file.meta.id,
  ...(line === undefined ? {} : { line }),
  ...(code === undefined ? {} : { code }),
  message,
});

const CODE = /^[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+$/;
const codesIn = (cell: string | undefined, prefix: string): string[] =>
  [...(cell ?? '').matchAll(new RegExp(`\\b${prefix}-[A-Z0-9]+(?:-[A-Z0-9]+)*\\b`, 'g'))].map(
    (m) => m[0],
  );

const COL = {
  metric: /^(chỉ số đo|chỉ số|metric|measure|kpi)/i,
  threshold: /^(ngưỡng|threshold|target)/i,
  bo: /^(bo|bo liên quan|related bo|business objective)s?$/i,
  parent: /^(cha|brq cha|parent|parent brq)$/i,
  priority: /^(ưu tiên|priority)$/i,
  phase: /^(pha|phase)$/i,
};

const PRIORITIES = ['bắt buộc', 'nên có', 'tùy chọn', 'must', 'should', 'could'];

/** Số liệu được tham chiếu trong `docs(1)`, kèm vị trí đầu tiên. */
function referencedPoints(snap: GateSnapshot): Map<number, { file: DocumentFile; line: number }> {
  const out = new Map<number, { file: DocumentFile; line: number }>();
  for (const f of snap.docs) {
    for (const r of dataRefs(textOf(snap, f))) {
      if (r.kind === 'SL' && !out.has(r.n)) out.set(r.n, { file: f, line: r.line });
    }
  }
  return out;
}

const one = (code: string, kind: 'block' | 'flag' | 'stat') => ({
  code,
  kind: () => kind,
  gates: [1] as const,
});

/** CHK-S1-01: số liệu có nguồn, ngày lấy; nguồn là tên tài liệu có tệp (BR-S1-01, BR-S1-22). */
const chk01: CheckDefinition = {
  ...one('CHK-S1-01', 'block'),
  run: (snap) => {
    const data = dataOf(snap);
    const attachments = data.idea?.attachments ?? [];
    const out: Violation[] = [];
    for (const f of snap.docs) {
      const text = textOf(snap, f);
      for (const r of dataRefs(text)) {
        if (r.kind === 'SL') {
          const p = data.dataPoints.find((d) => d.id === r.n);
          if (p === undefined) {
            out.push(v(f, r.line, `[[SL-${r.n}]] không có trong danh mục số liệu`));
            continue;
          }
          const problem = sourceProblem(p, data.sources, attachments);
          if (problem) out.push(v(f, r.line, `[[SL-${r.n}]]: ${problem}`));
        } else if (!data.claims.some((c) => c.id === r.n)) {
          out.push(v(f, r.line, `[[ND-${r.n}]] không có trong danh mục nhận định`));
        }
      }
      if (roleOf(f) !== 'brd') {
        for (const u of unitNumbers(text)) {
          out.push(
            v(
              f,
              u.line,
              // Nêu phần còn thiếu là nguồn và ngày lấy (cột cuối của CHK-S1-01; DEF-P4-037).
              `Số liệu "${u.text}" thiếu nguồn và ngày lấy; ghi vào danh mục số liệu và viết [[SL-n]]`,
            ),
          );
        }
      }
    }
    return { violations: out };
  },
};

/** CHK-S1-02: kết quả API-06 của chính lần nộp là đạt cho mọi nguồn đường dẫn đang dùng (BR-S1-23). */
const chk02: CheckDefinition = {
  ...one('CHK-S1-02', 'block'),
  needs: [LINK_CHECK_KIND],
  run: (snap) => {
    const data = dataOf(snap);
    const collected = snap.collected.get(LINK_CHECK_KIND);
    const parsed = validateLinkChecks(collected?.result ?? [], { file: LINK_CHECK_KIND });
    if (!parsed.ok) throw new Error(`${LINK_CHECK_KIND}: ${String(parsed.error.params['reason'])}`);
    const out: Violation[] = [];
    for (const s of linkSources(data.sources)) {
      const c = parsed.value.find((x) => x.sourceNo === s.no);
      if (c === undefined) {
        out.push({
          kind: 'rule',
          message: `Nguồn số ${s.no} (${s.ref}) chưa được kiểm tra đường dẫn`,
        });
      } else if (!c.passed) {
        out.push({
          kind: 'rule',
          message: `Nguồn số ${s.no} (${s.ref}) không đạt: ${
            c.finalStatus === undefined ? 'không có mã phản hồi' : `mã phản hồi ${c.finalStatus}`
          }`,
        });
      }
    }
    return { violations: out };
  },
};

/** CHK-S1-03: mỗi BO có chỉ số đo và ngưỡng (hoặc cách đặt ngưỡng). */
const chk03: CheckDefinition = {
  ...one('CHK-S1-03', 'block'),
  run: (snap) => {
    const out: Violation[] = [];
    for (const { file, table } of tablesOf(snap, 'BO')) {
      const metric = columnOf(table.header, COL.metric);
      const threshold = columnOf(table.header, COL.threshold);
      if (metric < 0) out.push(v(file, table.line, 'Bảng BO thiếu cột chỉ số đo'));
      if (threshold < 0) out.push(v(file, table.line, 'Bảng BO thiếu cột ngưỡng'));
      for (const row of table.rows) {
        const code = row.cells[0] ?? '';
        if (metric >= 0 && isBlankCell(row.cells[metric]))
          out.push(v(file, row.line, `${code} thiếu chỉ số đo`, code));
        if (threshold >= 0 && isBlankCell(row.cells[threshold]))
          out.push(v(file, row.line, `${code} thiếu ngưỡng hoặc cách đặt ngưỡng`, code));
      }
    }
    return { violations: out };
  },
};

/**
 * CHK-S1-04: mỗi BRQ ghi ít nhất một BO tồn tại (trực tiếp ở cột BO, hoặc qua BRQ cha ở cột Cha);
 * mỗi BO được ít nhất một BRQ ghi.
 */
const chk04: CheckDefinition = {
  ...one('CHK-S1-04', 'block'),
  run: (snap) => {
    const bos = new Map<string, { file: DocumentFile; line: number }>();
    for (const { file, table } of tablesOf(snap, 'BO')) {
      for (const row of table.rows) {
        const code = (row.cells[0] ?? '').trim();
        if (CODE.test(code)) bos.set(code, { file, line: row.line });
      }
    }
    interface Brq {
      readonly file: DocumentFile;
      readonly line: number;
      readonly bos: string[];
      readonly parent?: string;
      readonly hasColumn: boolean;
    }
    const brqs = new Map<string, Brq>();
    for (const { file, table } of tablesOf(snap, 'BRQ')) {
      const bo = columnOf(table.header, COL.bo);
      const parent = columnOf(table.header, COL.parent);
      for (const row of table.rows) {
        const code = (row.cells[0] ?? '').trim();
        if (!CODE.test(code)) continue;
        const p = parent >= 0 ? codesIn(row.cells[parent], 'BRQ')[0] : undefined;
        brqs.set(code, {
          file,
          line: row.line,
          bos: bo >= 0 ? codesIn(row.cells[bo], 'BO') : [],
          ...(p ? { parent: p } : {}),
          hasColumn: bo >= 0 || parent >= 0,
        });
      }
    }
    const resolve = (code: string, seen: Set<string>): string[] => {
      const b = brqs.get(code);
      if (b === undefined || seen.has(code)) return [];
      seen.add(code);
      const own = b.bos.filter((x) => bos.has(x));
      return own.length > 0 || b.parent === undefined ? own : resolve(b.parent, seen);
    };
    const out: Violation[] = [];
    const covered = new Set<string>();
    for (const [code, b] of brqs) {
      for (const x of b.bos) {
        if (bos.has(x)) covered.add(x);
        else out.push(v(b.file, b.line, `${code} ghi ${x} không tồn tại`, code));
      }
      if (resolve(code, new Set()).length === 0) {
        out.push(
          v(
            b.file,
            b.line,
            b.hasColumn
              ? `${code} không ghi BO nào tồn tại, kể cả qua BRQ cha`
              : `${code} nằm trong bảng không có cột BO hoặc cột BRQ cha`,
            code,
          ),
        );
      }
    }
    for (const [code, at] of bos) {
      if (!covered.has(code)) out.push(v(at.file, at.line, `${code} chưa có BRQ nào ghi`, code));
    }
    return { violations: out };
  },
};

/** CHK-S1-05: ưu tiên thuộc 3 giá trị; pha là số nguyên. */
const chk05: CheckDefinition = {
  ...one('CHK-S1-05', 'block'),
  run: (snap) => {
    const out: Violation[] = [];
    for (const { file, table } of tablesOf(snap, 'BRQ')) {
      const priority = columnOf(table.header, COL.priority);
      const phase = columnOf(table.header, COL.phase);
      if (priority < 0) out.push(v(file, table.line, 'Bảng BRQ thiếu cột ưu tiên'));
      if (phase < 0) out.push(v(file, table.line, 'Bảng BRQ thiếu cột pha'));
      for (const row of table.rows) {
        const code = row.cells[0] ?? '';
        const pr = (row.cells[priority] ?? '').trim().toLowerCase();
        if (priority >= 0 && !PRIORITIES.includes(pr))
          out.push(
            v(
              file,
              row.line,
              `${code} có ưu tiên "${row.cells[priority] ?? ''}" ngoài 3 giá trị`,
              code,
            ),
          );
        if (phase >= 0 && !/^\d+$/.test((row.cells[phase] ?? '').trim()))
          out.push(
            v(
              file,
              row.line,
              `${code} có pha "${row.cells[phase] ?? ''}" không phải số nguyên`,
              code,
            ),
          );
      }
    }
    return { violations: out };
  },
};

/** CHK-S1-06: không có điểm mở "Chặn SRS" chưa có quyết định (BR-S1-03). */
const chk06: CheckDefinition = {
  ...one('CHK-S1-06', 'block'),
  run: (snap) => ({
    violations: dataOf(snap)
      .openItems.filter(
        (o) =>
          o.blocking === 'blocks_srs' && (o.decision === undefined || o.decision.trim() === ''),
      )
      .map((o) => ({
        kind: 'rule' as const,
        message: `Điểm mở số ${o.no} chặn SRS chưa có quyết định`,
      })),
  }),
};

const SCOPE = /^(phạm vi|scope)$/i;
const IN_SCOPE = /^(trong phạm vi|in scope)$/i;
const OUT_SCOPE = /^(ngoài phạm vi|out of scope)$/i;
const bare = (title: string) => title.replace(/^\d+(?:\.\d+)*\.?\s*/, '').trim();

/** CHK-S1-07: mục phạm vi của BRD tổng quan có phần trong và ngoài phạm vi, mỗi phần có ít nhất 1 dòng. */
const chk07: CheckDefinition = {
  ...one('CHK-S1-07', 'block'),
  run: (snap) => {
    const overviews = snap.docs.filter(
      (f) => isSource(f) && roleOf(f) === 'brd' && !f.meta.parent && f.meta.type === 'BRD',
    );
    const out: Violation[] = [];
    for (const f of overviews) {
      const secs = f.parsed.sections;
      const scope = secs.find((s) => s.level === 2 && SCOPE.test(bare(s.title)));
      if (scope === undefined) {
        out.push(v(f, undefined, 'BRD không có mục phạm vi'));
        continue;
      }
      const subs = secs.filter(
        (s) => s.level === 3 && s.lineStart > scope.lineStart && s.lineEnd <= scope.lineEnd,
      );
      for (const [re, name] of [
        [IN_SCOPE, 'trong phạm vi'],
        [OUT_SCOPE, 'ngoài phạm vi'],
      ] as const) {
        const s = subs.find((x) => re.test(bare(x.title)));
        if (s === undefined) out.push(v(f, scope.lineStart, `Mục phạm vi thiếu phần ${name}`));
        else if (contentItems(textOf(snap, f), s.lineStart, s.lineEnd) === 0)
          out.push(v(f, s.lineStart, `Phần ${name} chưa có dòng nào`));
      }
    }
    return { violations: out };
  },
};

const maxAge = (ctx: CheckContext) =>
  ctx.project?.params.maxDataAgeDays ?? DEFAULT_MAX_DATA_AGE_DAYS;

/** CHK-S1-08 (gắn cờ): số liệu được tham chiếu có tuổi không lớn hơn N (BR-S1-21). */
const chk08: CheckDefinition = {
  ...one('CHK-S1-08', 'flag'),
  run: (snap, ctx) => {
    const data = dataOf(snap);
    const n = maxAge(ctx);
    const out: Violation[] = [];
    for (const [id, at] of referencedPoints(snap)) {
      const p = data.dataPoints.find((d) => d.id === id);
      if (p === undefined) continue;
      const age = dataAgeDays(p.retrievedOn, snap.committedAt);
      if (isStale(age, n))
        out.push(
          v(
            at.file,
            at.line,
            `[[SL-${id}]] lấy ngày ${p.retrievedOn}, tuổi ${age} ngày, quá ${n} ngày`,
          ),
        );
    }
    return { violations: out };
  },
};

/** CHK-S1-09 (gắn cờ): tác tử review đánh giá nhận định suy từ nguồn; ở đây đếm số nhận định giao cho tác tử. */
const chk09: CheckDefinition = {
  ...one('CHK-S1-09', 'flag'),
  run: (snap) => ({
    violations: [],
    value: String(dataOf(snap).claims.filter((c) => c.kind === 'derived').length),
  }),
};

/** Số liệu thống kê của CHK-S1-10. */
export interface S1Stats {
  readonly sourcesUsed: number;
  readonly sourcesUnused: number;
  readonly dataPoints: number;
  readonly claimsDerived: number;
  readonly claimsUnverified: number;
  readonly unclassified: number;
  readonly openItemsOpen: number;
  readonly pendingMarks: number;
}

export function s1Stats(snap: GateSnapshot): S1Stats {
  const data = dataOf(snap);
  let unclassified = 0;
  let pendingMarks = 0;
  const decided = new Set(
    data.openItems
      .filter((o) => o.decision !== undefined && o.decision.trim() !== '')
      .map((o) => o.no),
  );
  for (const f of snap.docs) {
    const text = textOf(snap, f);
    if (roleOf(f) === 'market' && isSource(f)) {
      unclassified += paragraphs(text).filter((p) => !/\[\[(SL|ND)-\d+\]\]/.test(p.text)).length;
    }
    for (const s of f.parsed.infoStates) {
      if (s.state === 'unconfirmed' && s.openItem !== undefined && decided.has(s.openItem))
        pendingMarks += 1;
    }
  }
  return {
    sourcesUsed: data.sources.filter((s) => s.status === 'used').length,
    sourcesUnused: data.sources.filter((s) => s.status === 'unused').length,
    dataPoints: data.dataPoints.length,
    claimsDerived: data.claims.filter((c) => c.kind === 'derived').length,
    claimsUnverified: data.claims.filter((c) => c.kind === 'unverified').length,
    unclassified,
    openItemsOpen: data.openItems.length - decided.size,
    pendingMarks,
  };
}

/** CHK-S1-10 (thống kê): nguồn, số liệu, nhận định, đoạn chưa phân loại, điểm mở còn mở. */
const chk10: CheckDefinition = {
  ...one('CHK-S1-10', 'stat'),
  run: (snap) => {
    const s = s1Stats(snap);
    return {
      violations: [],
      value:
        `nguồn dùng ${s.sourcesUsed}, không dùng ${s.sourcesUnused}; số liệu ${s.dataPoints}; ` +
        `nhận định suy từ nguồn ${s.claimsDerived}, chưa kiểm chứng ${s.claimsUnverified}; ` +
        `đoạn chưa phân loại ${s.unclassified}; điểm mở còn mở ${s.openItemsOpen}; ` +
        `chuỗi chờ xác nhận của điểm mở đã quyết định ${s.pendingMarks}`,
    };
  },
};

/** 10 CHK-S1 của cổng 1. */
export const S1_CHECKS: readonly CheckDefinition[] = [
  chk01,
  chk02,
  chk03,
  chk04,
  chk05,
  chk06,
  chk07,
  chk08,
  chk09,
  chk10,
];
