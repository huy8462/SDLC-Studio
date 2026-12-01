/**
 * Kiểm tra CHK-S6 của phần thiết kế test ở cổng 6 (mục 8 của DDD-06, mục 10 của SRS-06; TSK-106):
 * CHK-S6-01, 02 (Chặn), 08, 10 (Gắn cờ), 11 (Thống kê). Các CHK của phần SIT và UAT (03 đến 07, 09)
 * ở `exec-checks.ts` (TSK-137). Mỗi CHK là hàm thuần trên ảnh chụp của bộ máy cổng; phần đọc ảnh chụp dùng chung với ma
 * trận độ phủ (`s6ViewOf`). "Đợt" là pha hiện tại của dự án (`currentPhase`).
 *
 * CHK-S6-08 cần bản ghi duyệt `.sdlc/stages/S6/tc-approval.yaml` và cột kết quả mong đợi tại commit
 * duyệt, là dữ liệu ngoài ảnh chụp: hàm thu thập `tc-approval` (gói giai đoạn) đọc chúng và ghi kết quả
 * vào `.sdlc/stages/S6/collected/`. CHK-S6-10 do tác tử review thực hiện; CHK ở đây đếm số BR giao cho
 * tác tử và gắn cờ tất định BR có ngưỡng mà số TC loại biên ít hơn `2 × G`.
 *
 * Bảng ngưỡng `br-thresholds.yaml` sai lược đồ làm CHK cần nó ném lỗi, để bộ máy cổng báo "CHK không chạy
 * được".
 */
import type { CheckDefinition, GateSnapshot } from '@sdlc-studio/core/gate';
import { compileSchema, parseYamlValue, type Result } from '@sdlc-studio/core/kernel';
import type { Violation } from '@sdlc-studio/core/trace';

import {
  brMinimumsOf,
  inPhase,
  s6ViewOf,
  tcsByRequirement,
  type Requirement,
  type S6View,
} from './coverage.js';
import { TC_APPROVAL_SCHEMA, type TestCaseApproval } from './model.js';
import {
  matchExample,
  readTestCases,
  TC_KIND_LABEL,
  TC_KINDS,
  TC_RUN_LABEL,
  TC_RUN_MODES,
  type BrMinimum,
  type TestCase,
} from './rules.js';
import { execStatsText, S6_EXEC_CHECKS } from './exec-checks.js';
import type { S6Data } from './store.js';

/** Kết quả lỗi thành ngoại lệ để bộ máy cổng báo "CHK không chạy được". */
function must<T>(r: Result<T>): T {
  if (r.ok) return r.value;
  const p = r.error.params;
  const where = [p['file'], p['path']].filter((x) => x !== undefined && x !== '').join(' ');
  throw new Error(`${where}: ${String(p['reason'] ?? r.error.code)}`);
}

const dataOf = (view: S6View): S6Data => must(view.data);

const v = (
  docId: string | undefined,
  line: number | undefined,
  message: string,
  code?: string,
): Violation => ({
  kind: 'rule',
  ...(docId === undefined ? {} : { docId }),
  ...(line === undefined ? {} : { line }),
  ...(code === undefined ? {} : { code }),
  message,
});

const one = (code: string, kind: 'block' | 'flag' | 'stat') => ({
  code,
  kind: () => kind,
  gates: [6] as const,
});

const minimumText = (m: BrMinimum) =>
  `1 + 2 × ${m.G} + ${m.N} = ${m.minimum}` +
  (m.overridden ? ` (G, N theo br-thresholds.yaml)` : '');

/** BR của đợt: BR còn hiệu lực có pha (qua FR liên kết) thuộc đợt, hoặc không đọc được pha. */
export function brsInPhase(view: S6View, phase: number): Requirement[] {
  return view.requirements.filter((r) => r.kind === 'BR' && inPhase(r, phase));
}

// ---------------------------------------------------------------- CHK-S6-01

/**
 * CHK-S6-01: mỗi FR của đợt và mỗi BR nối với chúng có ít nhất một TC liên kết lên; mỗi BR có số TC
 * không nhỏ hơn `1 + 2 × G + N` (BR-S6-01, BR-S6-21). Bảng TC thiếu cột "Yêu cầu nguồn" cũng là vi
 * phạm, vì TC của bảng đó không liên kết được lên mã nào.
 */
const chk01: CheckDefinition = {
  ...one('CHK-S6-01', 'block'),
  run: (snap, ctx) => {
    const view = s6ViewOf(snap);
    const minimums = brMinimumsOf(view, dataOf(view).thresholds);
    const by = tcsByRequirement(view.tcs.map((t) => t.row));
    const out: Violation[] = view.tcTables
      .filter((t) => t.row.missingColumns.includes('sources'))
      .map((t) =>
        v(
          t.file.meta.id,
          t.row.line,
          'Bảng TC thiếu cột "Yêu cầu nguồn": TC của bảng không liên kết lên FR, BR, SCR, API nào',
        ),
      );
    for (const r of view.requirements) {
      if (!inPhase(r, ctx.currentPhase)) continue;
      const count = by.get(r.code)?.length ?? 0;
      if (r.kind === 'FR' && count === 0)
        out.push(v(r.docId, r.line, `${r.code} chưa có TC nào liên kết lên (BR-S6-01)`, r.code));
      if (r.kind !== 'BR') continue;
      const m = minimums.get(r.code);
      if (!m || count >= m.minimum) continue;
      out.push(
        v(
          r.docId,
          r.line,
          count === 0
            ? `${r.code} chưa có TC nào liên kết lên; cần tối thiểu ${minimumText(m)} (BR-S6-21)`
            : `${r.code} có ${count} TC, cần tối thiểu ${minimumText(m)} (BR-S6-21)`,
          r.code,
        ),
      );
    }
    return { violations: out };
  },
};

// ---------------------------------------------------------------- CHK-S6-02

/**
 * CHK-S6-02: mỗi khối `sdlc-example` của SRS (BR còn hiệu lực, thuộc đợt) có một TC loại "ví dụ số"
 * liên kết tới BR đó, với cột dữ liệu chứa đủ từng cặp biến và giá trị, và cột kết quả mong đợi chứa
 * `result` (FR-S6-03).
 */
const chk02: CheckDefinition = {
  ...one('CHK-S6-02', 'block'),
  run: (snap, ctx) => {
    const view = s6ViewOf(snap);
    const brs = new Map(view.requirements.filter((r) => r.kind === 'BR').map((r) => [r.code, r]));
    const tcs = view.tcs.map((t) => t.row);
    const inactive = new Set(
      snap.index.codes.filter((c) => c.status === 'not_applicable').map((c) => c.code),
    );
    const out: Violation[] = [];
    for (const { file, row: ex } of view.examples) {
      const br = brs.get(ex.br);
      if (inactive.has(ex.br) || (br && !inPhase(br, ctx.currentPhase))) continue;
      const m = matchExample(ex, tcs);
      if (m.tc) continue;
      const vars = Object.entries(ex.variables)
        .map(([k, x]) => `${k} = ${String(x)}`)
        .join(', ');
      const near = m.near.map((n) => `${n.tc} thiếu ${n.missing.join(', ')}`).join('; ');
      out.push(
        v(
          file.meta.id,
          ex.line,
          `${ex.br}, ví dụ ${vars} cho kết quả ${ex.result}: chưa có TC loại "ví dụ số" liên kết tới ${ex.br} chép đúng biến và kết quả` +
            (near === '' ? '' : ` (${near})`),
          ex.br,
        ),
      );
    }
    return { violations: out };
  },
};

// ---------------------------------------------------------------- CHK-S6-08

/** Loại dữ liệu thu thập của CHK-S6-08. */
export const TC_APPROVAL_KIND = 'tc-approval';

/** Kết quả mong đợi của một TC tại một commit. */
export interface ExpectedValue {
  readonly tc: string;
  readonly value: string;
}

/** Kết quả thu thập `tc-approval`: bản ghi duyệt và cột kết quả mong đợi tại commit duyệt. */
export interface ApprovalCollected {
  readonly approval?: TestCaseApproval;
  readonly expected: readonly ExpectedValue[];
  /** Không đọc được bộ test case tại commit duyệt. */
  readonly problem?: string;
}

export const validateApprovalCollected = compileSchema<ApprovalCollected>({
  type: 'object',
  additionalProperties: false,
  required: ['expected'],
  properties: {
    approval: TC_APPROVAL_SCHEMA,
    expected: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['tc', 'value'],
        properties: { tc: { type: 'string' }, value: { type: 'string' } },
      },
    },
    problem: { type: 'string' },
  },
});

/** Tệp là bản dịch: phần đầu YAML có `translationOf` khác rỗng. */
export function isTranslationText(text: string): boolean {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!m) return false;
  const fm = parseYamlValue(m[1] ?? '', 'front-matter');
  if (!fm.ok || typeof fm.value !== 'object' || fm.value === null) return false;
  const t = (fm.value as Record<string, unknown>)['translationOf'];
  return typeof t === 'string' && t !== '';
}

/** Cột kết quả mong đợi của các tệp TEST ngôn ngữ gốc (mã TC đầu tiên gặp). Hàm thuần. */
export function expectedValues(files: readonly { path: string; text: string }[]): ExpectedValue[] {
  const out: ExpectedValue[] = [];
  const seen = new Set<string>();
  for (const f of [...files].sort((a, b) => a.path.localeCompare(b.path))) {
    if (isTranslationText(f.text)) continue;
    for (const t of readTestCases(f.text)) {
      if (seen.has(t.code)) continue;
      seen.add(t.code);
      out.push({ tc: t.code, value: t.expected });
    }
  }
  return out;
}

const short = (s: string) => (s.length > 200 ? `${s.slice(0, 199)}…` : s);

/** BR nguồn của một TC kèm tên quy tắc, để so với kết quả mong đợi (FR-S6-19). */
function sourceBrs(view: S6View, tc: TestCase | undefined): string {
  const brs = (tc?.sources ?? []).filter((s) => s.startsWith('BR-'));
  if (brs.length === 0) return '(không có)';
  return brs
    .map((b) => {
      const name = view.brRules.get(b)?.row.name;
      return name ? `${b} (${name})` : b;
    })
    .join(', ');
}

/**
 * Điểm gắn cờ của CHK-S6-08 từ kết quả thu thập và TC hiện tại: mỗi lần sửa trong `expectedEdits`, và
 * mỗi TC có kết quả mong đợi hiện tại khác giá trị tại commit duyệt mà lần sửa sau cùng ghi trong lịch
 * sử không giải thích (sửa bằng đường khác). Chưa duyệt thì một điểm gắn cờ. Hàm thuần.
 */
export function approvalFlags(view: S6View, collected: ApprovalCollected): Violation[] {
  const at = new Map(view.tcs.map((t) => [t.row.code, t]));
  const where = (tc: string) => {
    const x = at.get(tc);
    return { docId: x?.file.meta.id, line: x?.row.line };
  };
  const a = collected.approval;
  if (!a) return [v(undefined, undefined, 'Bộ test case chưa được duyệt (FR-S6-19)')];
  const out: Violation[] = [];
  if (collected.problem)
    out.push(
      v(
        undefined,
        undefined,
        `Không đọc được bộ test case tại commit duyệt ${a.commit.slice(0, 12)}: ${collected.problem}`,
      ),
    );
  const lastEdit = new Map<string, string>();
  for (const e of a.expectedEdits) {
    lastEdit.set(e.tc, e.newValue);
    const w = where(e.tc);
    out.push(
      v(
        w.docId,
        w.line,
        `${e.tc}: kết quả mong đợi sửa sau khi duyệt (BR-S6-05): cũ "${short(e.oldValue)}", mới "${short(e.newValue)}"; BR nguồn: ${sourceBrs(view, at.get(e.tc)?.row)}` +
          (e.reason ? `; lý do: ${short(e.reason)}` : ''),
        e.tc,
      ),
    );
  }
  for (const { tc, value } of collected.expected) {
    const now = at.get(tc)?.row;
    if (!now || now.expected === value || lastEdit.get(tc) === now.expected) continue;
    const w = where(tc);
    out.push(
      v(
        w.docId,
        w.line,
        `${tc}: kết quả mong đợi khác giá trị lúc duyệt (commit ${a.commit.slice(0, 12)}) mà không có lần sửa nào ghi lý do: lúc duyệt "${short(value)}", hiện tại "${short(now.expected)}"; BR nguồn: ${sourceBrs(view, now)}`,
        tc,
      ),
    );
  }
  return out;
}

/** CHK-S6-08 (gắn cờ): không có lần sửa kết quả mong đợi nào sau khi duyệt (BR-S6-05). */
const chk08: CheckDefinition = {
  ...one('CHK-S6-08', 'flag'),
  needs: [TC_APPROVAL_KIND],
  run: (snap) => {
    const raw = snap.collected.get(TC_APPROVAL_KIND)?.result ?? { expected: [] };
    const collected = must(validateApprovalCollected(raw, { file: TC_APPROVAL_KIND }));
    return { violations: approvalFlags(s6ViewOf(snap), collected) };
  },
};

// ---------------------------------------------------------------- CHK-S6-10

/** Một BR kèm các TC của nó, đầu vào của tác tử review cho CHK-S6-10. */
export interface BrReviewItem {
  readonly br: string;
  readonly name: string;
  readonly rule: string;
  readonly G: number;
  readonly N: number;
  readonly minimum: number;
  /** Ngưỡng đếm được, ở dạng đoạn văn đã khớp. */
  readonly thresholds: readonly string[];
  readonly tcs: readonly TestCase[];
}

/** Từng BR của đợt kèm câu quy tắc, ngưỡng và các TC của nó. */
export function brReviewItems(snap: GateSnapshot, phase: number): BrReviewItem[] {
  const view = s6ViewOf(snap);
  const minimums = brMinimumsOf(view, dataOf(view).thresholds);
  const by = tcsByRequirement(view.tcs.map((t) => t.row));
  return brsInPhase(view, phase).map((r) => {
    const m = minimums.get(r.code);
    const rule = view.brRules.get(r.code)?.row;
    return {
      br: r.code,
      name: rule?.name ?? '',
      rule: rule?.condition ?? '',
      G: m?.G ?? 0,
      N: m?.N ?? 0,
      minimum: m?.minimum ?? 1,
      thresholds: (m?.thresholds ?? []).map((t) => t.text),
      tcs: by.get(r.code) ?? [],
    };
  });
}

/**
 * CHK-S6-10 (gắn cờ): tác tử review xét từng BR kèm các TC của nó; ở đây giá trị là số BR giao cho tác
 * tử, và gắn cờ BR có `G` ngưỡng mà số TC loại "biên" ít hơn `2 × G`.
 */
const chk10: CheckDefinition = {
  ...one('CHK-S6-10', 'flag'),
  run: (snap, ctx) => {
    const items = brReviewItems(snap, ctx.currentPhase);
    const view = s6ViewOf(snap);
    const at = new Map(view.requirements.map((r) => [r.code, r]));
    const out: Violation[] = [];
    for (const b of items) {
      const boundary = b.tcs.filter((t) => t.kind === 'boundary').length;
      if (b.G === 0 || boundary >= 2 * b.G) continue;
      const r = at.get(b.br);
      out.push(
        v(
          r?.docId,
          r?.line,
          `${b.br} có ${b.G} ngưỡng${b.thresholds.length > 0 ? ` (${b.thresholds.join('; ')})` : ''} nhưng chỉ ${boundary} TC loại biên; cần ${2 * b.G}: mỗi ngưỡng một TC tại đúng giá trị ngưỡng và một TC tại giá trị kề ngưỡng`,
          b.br,
        ),
      );
    }
    return { violations: out, value: String(items.length) };
  },
};

// ---------------------------------------------------------------- CHK-S6-11

/** Số liệu thống kê của phần thiết kế test. */
export interface S6DesignStats {
  readonly total: number;
  readonly byKind: Readonly<Record<string, number>>;
  readonly byRun: Readonly<Record<string, number>>;
}

export function s6DesignStats(tcs: readonly TestCase[]): S6DesignStats {
  const byKind: Record<string, number> = {};
  const byRun: Record<string, number> = {};
  for (const t of tcs) {
    const k = t.kind ?? 'unknown';
    const r = t.run ?? 'unknown';
    byKind[k] = (byKind[k] ?? 0) + 1;
    byRun[r] = (byRun[r] ?? 0) + 1;
  }
  return { total: tcs.length, byKind, byRun };
}

/** Giá trị của CHK-S6-11 ở dạng chữ. */
export function formatDesignStats(
  s: S6DesignStats,
  exec = 'tỷ lệ đạt, số DEF theo mức và trạng thái, số lỗi lọt: chưa có đợt chạy SIT',
): string {
  const part = <K extends string>(
    keys: readonly K[],
    label: Readonly<Record<K, string>>,
    counts: Readonly<Record<string, number>>,
  ) => {
    const list = keys.filter((k) => (counts[k] ?? 0) > 0).map((k) => `${label[k]} ${counts[k]}`);
    if ((counts['unknown'] ?? 0) > 0) list.push(`không rõ ${counts['unknown']}`);
    return list.length === 0 ? '(không có)' : list.join(', ');
  };
  return (
    `TC ${s.total}; theo loại: ${part(TC_KINDS, TC_KIND_LABEL, s.byKind)}; ` +
    `theo cách chạy: ${part(TC_RUN_MODES, TC_RUN_LABEL, s.byRun)}; ` +
    exec
  );
}

/**
 * CHK-S6-11 (thống kê): số TC theo loại và cách chạy; tỷ lệ đạt (BR-S6-24), số DEF theo mức và trạng
 * thái, số lỗi lọt (BR-S6-22) từ dữ liệu thu thập `s6-exec`.
 */
const chk11: CheckDefinition = {
  ...one('CHK-S6-11', 'stat'),
  // Đọc `s6-exec` khi đã thu (các CHK 03 đến 07, 09 cần nó); chưa thu thì phần thực thi trống.
  run: (snap) => ({
    violations: [],
    value: formatDesignStats(
      s6DesignStats(s6ViewOf(snap).tcs.map((t) => t.row)),
      execStatsText(snap),
    ),
  }),
};

/** CHK-S6 của cổng 6: phần thiết kế test và phần SIT, UAT, theo mã. */
export const S6_CHECKS: readonly CheckDefinition[] = [
  chk01,
  chk02,
  ...S6_EXEC_CHECKS,
  chk08,
  chk10,
  chk11,
];
