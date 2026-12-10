/**
 * 11 kiểm tra CHK-S2 của cổng 2 (mục 8 của DDD-02, mục 10 của SRS-02; TSK-083). Mỗi CHK là hàm thuần
 * trên ảnh chụp của bộ máy cổng. Tài liệu của cổng là `docs(2)`, tức thư mục `docs/SRS`; bảng đặc tả
 * chỉ đọc ở tệp ngôn ngữ gốc (không có `translationOf`) để một lỗi không thành hai vi phạm. BRQ đọc từ
 * tài liệu đầu vào (BRD đã ký) trong `texts` của ảnh chụp.
 *
 * CHK-S2-09, CHK-S2-10 do tác tử review thực hiện; CHK ở đây chỉ đếm số FR, BR giao cho tác tử.
 */
import type { DocumentFile } from '@sdlc-studio/core/docstore';
import type { CheckDefinition, GateSnapshot } from '@sdlc-studio/core/gate';
import type { Violation } from '@sdlc-studio/core/trace';

import { checkExample, hasFormula, readExamples, requireComplete } from './examples.js';
import {
  coveredBrqs,
  isClarifyBr,
  MUST,
  nfrTargetProblem,
  normPriority,
  notApplicableLine,
  phasesIn,
  PRIORITIES,
  readBrqRows,
  readSpecTables,
  ruleLabelProblems,
  scopePhases,
  fieldTableProblems,
  type SpecTables,
} from './rules.js';
import { s2DataFrom, type S2Data } from './store.js';

/** Dữ liệu giai đoạn 2 của ảnh chụp; sai lược đồ thì ném lỗi để CHK báo "không chạy được". */
function dataOf(snap: GateSnapshot): S2Data {
  const r = s2DataFrom(snap.data);
  if (!r.ok) {
    const p = r.error.params;
    throw new Error(`${String(p['file'] ?? '')}: ${String(p['reason'] ?? r.error.code)}`);
  }
  return r.value;
}

const textOf = (snap: GateSnapshot, f: DocumentFile) => snap.texts.get(f.path) ?? '';
const isSource = (f: DocumentFile) => !f.meta.translationOf;

/** Tệp SRS ngôn ngữ gốc của cổng. */
const sources = (snap: GateSnapshot) => snap.docs.filter(isSource);

/** Bảng đặc tả của từng tệp SRS ngôn ngữ gốc. */
function specOf(snap: GateSnapshot): { file: DocumentFile; spec: SpecTables }[] {
  return sources(snap).map((file) => ({ file, spec: readSpecTables(textOf(snap, file)) }));
}

const v = (
  file: DocumentFile | undefined,
  line: number | undefined,
  message: string,
  code?: string,
): Violation => ({
  kind: 'rule',
  ...(file ? { docId: file.meta.id } : {}),
  ...(line === undefined ? {} : { line }),
  ...(code === undefined ? {} : { code }),
  message,
});

const one = (code: string, kind: 'block' | 'flag' | 'stat') => ({
  code,
  kind: () => kind,
  gates: [2] as const,
});

/** Mã đã khai báo trong chỉ mục, theo loại. */
function declared(snap: GateSnapshot, type: string): Set<string> {
  return new Set(snap.index.codes.filter((c) => c.type === type).map((c) => c.code));
}

const phasesOfScope = (snap: GateSnapshot) =>
  scopePhases(sources(snap).map((f) => textOf(snap, f)));

/** CHK-S2-01: BRQ Bắt buộc thuộc phạm vi có FR liên kết lên, hoặc dòng "Không áp dụng: <lý do>". */
const chk01: CheckDefinition = {
  ...one('CHK-S2-01', 'block'),
  run: (snap) => {
    const scope = new Set(phasesOfScope(snap));
    const frCodes = declared(snap, 'FR');
    const linked = new Set(
      snap.index.refs.filter((r) => r.from !== undefined && frCodes.has(r.from)).map((r) => r.to),
    );
    for (const { spec } of specOf(snap))
      for (const f of spec.fr) for (const b of f.brqs) linked.add(b);
    const inactive = new Set(
      snap.index.codes.filter((c) => c.status === 'not_applicable').map((c) => c.code),
    );
    const srsTexts = sources(snap).map((f) => textOf(snap, f));
    const brds = snap.files.filter((f) => f.meta.type === 'BRD' && isSource(f));
    const rows = brds.flatMap((file) =>
      readBrqRows(snap.texts.get(file.path) ?? '').map((q) => ({ file, q })),
    );
    const covered = coveredBrqs(
      rows.map((r) => r.q),
      linked,
    );
    const out: Violation[] = [];
    for (const { file, q } of rows) {
      if (!MUST.has(normPriority(q.priority)) || inactive.has(q.code) || covered.has(q.code))
        continue;
      const phases = phasesIn(q.phase);
      if (phases.length === 0 || !phases.some((p) => scope.has(p))) continue;
      if (srsTexts.some((t) => notApplicableLine(t, q.code) !== undefined)) continue;
      out.push(
        v(
          file,
          q.line,
          `${q.code} (Bắt buộc, pha ${q.phase}) chưa có FR liên kết, cũng không có dòng "Không áp dụng: <lý do>"`,
          q.code,
        ),
      );
    }
    return { violations: out };
  },
};

/** CHK-S2-02: dòng FR có BRQ nguồn tồn tại, pha thuộc phạm vi, ưu tiên thuộc 3 giá trị. */
const chk02: CheckDefinition = {
  ...one('CHK-S2-02', 'block'),
  run: (snap) => {
    const scope = new Set(phasesOfScope(snap));
    const brqs = declared(snap, 'BRQ');
    const out: Violation[] = [];
    for (const { file, spec } of specOf(snap)) {
      const reported = new Set<number>();
      for (const f of spec.fr) {
        const problems: string[] = [];
        if (f.missingColumns.length > 0 && !reported.has(f.tableLine)) {
          // Một vi phạm cho cả bảng thiếu cột.
          reported.add(f.tableLine);
          out.push(v(file, f.tableLine, `Bảng FR thiếu cột ${f.missingColumns.join(', ')}`));
        }
        if (!f.missingColumns.includes('BRQ nguồn')) {
          if (f.brqs.length === 0) problems.push('cột BRQ nguồn không có mã BRQ');
          else if (!f.brqs.some((b) => brqs.has(b)))
            problems.push(`BRQ nguồn ${f.brqs.join(', ')} không tồn tại`);
        }
        if (!f.missingColumns.includes('Pha')) {
          const p = phasesIn(f.phase);
          if (p.length === 0 || p.some((x) => !scope.has(x)))
            problems.push(`pha "${f.phase}" không thuộc bảng phạm vi (${[...scope].join(', ')})`);
        }
        if (
          !f.missingColumns.includes('Ưu tiên') &&
          !(PRIORITIES as readonly string[]).includes(normPriority(f.priority))
        )
          problems.push(`ưu tiên "${f.priority}" không thuộc Bắt buộc, Nên có, Tùy chọn`);
        if (problems.length > 0)
          out.push(v(file, f.line, `${f.code}: ${problems.join('; ')}`, f.code));
      }
    }
    return { violations: out };
  },
};

/** CHK-S2-03: vùng khai báo của mỗi SCR, API có tham chiếu tới một FR tồn tại. */
const chk03: CheckDefinition = {
  ...one('CHK-S2-03', 'block'),
  run: (snap) => {
    const frCodes = declared(snap, 'FR');
    const ok = new Set<string>();
    const first = new Map<string, { file: DocumentFile; line: number }>();
    for (const file of sources(snap)) {
      const p = file.parsed;
      for (const d of p.declarations) {
        if (d.kind !== 'SCR' && d.kind !== 'API') continue;
        if (!first.has(d.code)) first.set(d.code, { file, line: d.line });
        if (p.references.some((r) => r.from === d.code && frCodes.has(r.code))) ok.add(d.code);
      }
    }
    const out: Violation[] = [];
    for (const [code, at] of first) {
      if (!ok.has(code))
        out.push(v(at.file, at.line, `${code} không tham chiếu tới FR nào tồn tại`, code));
    }
    return { violations: out };
  },
};

/** CHK-S2-04: chỉ tiêu của NFR có số kèm đơn vị, hoặc "(chờ xác nhận, Open item n)" với n tồn tại. */
const chk04: CheckDefinition = {
  ...one('CHK-S2-04', 'block'),
  run: (snap) => {
    const items = new Set(dataOf(snap).openItems.map((o) => o.no));
    const out: Violation[] = [];
    for (const { file, spec } of specOf(snap)) {
      for (const n of spec.nfr) {
        const problem = nfrTargetProblem(n.target, items);
        if (problem) out.push(v(file, n.line, `${n.code}: ${problem}`, n.code));
      }
    }
    return { violations: out };
  },
};

/** BR có vùng khai báo chứa dòng, hoặc BR khai báo gần nhất phía trước trong tệp. */
function brAtOf(file: DocumentFile): (line: number) => string | undefined {
  const brs = file.parsed.declarations
    .filter((d) => d.kind === 'BR')
    .sort((a, b) => a.line - b.line);
  return (line) =>
    brs.find((d) => d.regionStart <= line && line <= d.regionEnd)?.code ??
    brs.filter((d) => d.line < line).at(-1)?.code;
}

/** CHK-S2-05: khối ví dụ đủ 4 phần và tính lại bằng kết quả; BR có công thức có ví dụ (BR-S2-21). */
const chk05: CheckDefinition = {
  ...one('CHK-S2-05', 'block'),
  run: (snap) => {
    const data = dataOf(snap);
    const out: Violation[] = [];
    const withExample = new Set(data.examples.map((e) => e.br));
    const verify = (
      file: DocumentFile | undefined,
      line: number | undefined,
      ex: (typeof data.examples)[number],
    ) => {
      const c = checkExample(ex);
      if (c.problem)
        out.push(v(file, line, `${ex.br}: ví dụ không tính được (${c.problem})`, ex.br));
      else if (!c.matches)
        out.push(
          v(
            file,
            line,
            `${ex.br}: ${ex.expression} tính lại được ${viNumber(c.computed ?? '')}, khai báo ${viNumber(ex.result)}`,
            ex.br,
          ),
        );
    };
    for (const ex of data.examples) verify(undefined, undefined, ex);
    for (const file of sources(snap)) {
      for (const block of readExamples(textOf(snap, file), brAtOf(file))) {
        withExample.add(block.br);
        const complete = requireComplete(block);
        if (!complete.ok) {
          const p = complete.error.params;
          const why = p['missing'] ? `thiếu ${String(p['missing'])}` : String(p['reason'] ?? '');
          out.push(v(file, block.line, `${block.br}: ví dụ số chưa đủ (${why})`, block.br));
          continue;
        }
        verify(file, block.line, complete.value);
      }
    }
    for (const { file, spec } of specOf(snap)) {
      for (const b of spec.br) {
        if (hasFormula(b.rule) && !withExample.has(b.code))
          out.push(v(file, b.line, `${b.code} có công thức nhưng chưa có ví dụ số`, b.code));
      }
    }
    return { violations: out };
  },
};

/** CHK-S2-06: cột quy tắc của BR có nhãn Phạm vi, KHI, THÌ với phần sau không trống. */
const chk06: CheckDefinition = {
  ...one('CHK-S2-06', 'block'),
  run: (snap) => {
    const out: Violation[] = [];
    for (const { file, spec } of specOf(snap)) {
      for (const b of spec.br) {
        if (isClarifyBr(b.name)) continue;
        const problems = ruleLabelProblems(b.rule);
        if (problems.length > 0)
          out.push(v(file, b.line, `${b.code}: ${problems.join('; ')}`, b.code));
      }
    }
    return { violations: out };
  },
};

/** CHK-S2-07: mã ERR tham chiếu trong vùng khai báo của SCR, API có khai báo trong bảng ERR. */
const chk07: CheckDefinition = {
  ...one('CHK-S2-07', 'block'),
  run: (snap) => {
    const errs = declared(snap, 'ERR');
    const out: Violation[] = [];
    for (const file of sources(snap)) {
      const owners = new Set(
        file.parsed.declarations
          .filter((d) => d.kind === 'SCR' || d.kind === 'API')
          .map((d) => d.code),
      );
      const seen = new Set<string>();
      for (const r of file.parsed.references) {
        if (r.from === undefined || !owners.has(r.from) || !r.code.startsWith('ERR-')) continue;
        if (errs.has(r.code) || seen.has(`${r.from}>${r.code}`)) continue;
        seen.add(`${r.from}>${r.code}`);
        out.push(v(file, r.line, `${r.from} dùng ${r.code} chưa khai báo trong bảng ERR`, r.code));
      }
    }
    return { violations: out };
  },
};

/** CHK-S2-08: dòng của bảng trường có cột Loại và cột Kiểm tra không trống. */
const chk08: CheckDefinition = {
  ...one('CHK-S2-08', 'block'),
  run: (snap) => ({
    violations: sources(snap).flatMap((file) =>
      fieldTableProblems(textOf(snap, file)).map((p) =>
        v(file, p.line, `Trường "${p.field}": cột ${p.missing.join(', ')} trống`),
      ),
    ),
  }),
};

const countDeclared = (snap: GateSnapshot, type: string) =>
  new Set(
    sources(snap).flatMap((f) =>
      f.parsed.declarations.filter((d) => d.kind === type).map((d) => d.code),
    ),
  ).size;

/** CHK-S2-09 (gắn cờ): tác tử review xét từng FR; ở đây đếm số FR giao cho tác tử. */
const chk09: CheckDefinition = {
  ...one('CHK-S2-09', 'flag'),
  run: (snap) => ({ violations: [], value: String(countDeclared(snap, 'FR')) }),
};

/** CHK-S2-10 (gắn cờ): tác tử review xét trường hợp biên của từng BR; ở đây đếm số BR. */
const chk10: CheckDefinition = {
  ...one('CHK-S2-10', 'flag'),
  run: (snap) => ({ violations: [], value: String(countDeclared(snap, 'BR')) }),
};

/** Số liệu thống kê của CHK-S2-11. */

/** Số thập phân trong câu vi phạm (tiếng Việt) viết dấu phẩy như văn bản SRS: "95.1" thành "95,1" (DEF-P4-066). */
export function viNumber(value: string): string {
  return /^-?\d+\.\d+$/.test(value.trim()) ? value.trim().replace('.', ',') : value;
}

export interface S2Stats {
  readonly counts: Readonly<Record<'FR' | 'BR' | 'NFR' | 'UC' | 'SCR' | 'API' | 'ERR', number>>;
  readonly frByPhase: Readonly<Record<string, number>>;
  readonly openItemsOpen: number;
}

export const STAT_TYPES = ['FR', 'BR', 'NFR', 'UC', 'SCR', 'API', 'ERR'] as const;

export function s2Stats(snap: GateSnapshot): S2Stats {
  const counts = Object.fromEntries(STAT_TYPES.map((t) => [t, countDeclared(snap, t)])) as Record<
    (typeof STAT_TYPES)[number],
    number
  >;
  const frByPhase: Record<string, number> = {};
  const seen = new Set<string>();
  for (const f of sources(snap)) {
    for (const d of f.parsed.declarations) {
      if (d.kind !== 'FR' || seen.has(d.code)) continue;
      seen.add(d.code);
      const k = d.phase === undefined ? '?' : String(d.phase);
      frByPhase[k] = (frByPhase[k] ?? 0) + 1;
    }
  }
  const openItemsOpen = dataOf(snap).openItems.filter(
    (o) => o.decision === undefined || o.decision.trim() === '',
  ).length;
  return { counts, frByPhase, openItemsOpen };
}

/** CHK-S2-11 (thống kê): số FR, BR, NFR, UC, SCR, API, ERR; FR theo pha; điểm mở còn mở. */
const chk11: CheckDefinition = {
  ...one('CHK-S2-11', 'stat'),
  run: (snap) => {
    const s = s2Stats(snap);
    const phases = Object.entries(s.frByPhase)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([p, n]) => `pha ${p}: ${n}`)
      .join(', ');
    return {
      violations: [],
      value:
        STAT_TYPES.map((t) => `${t} ${s.counts[t]}`).join('; ') +
        `; FR theo pha: ${phases === '' ? '(không có)' : phases}; điểm mở còn mở ${s.openItemsOpen}`,
    };
  },
};

/** 11 CHK-S2 của cổng 2. */
export const S2_CHECKS: readonly CheckDefinition[] = [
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
  chk11,
];
