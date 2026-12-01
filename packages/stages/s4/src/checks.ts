/**
 * 11 kiểm tra CHK-S4 của cổng 4 (mục 8 của DDD-04, mục 10 của SRS-04; TSK-099). Mỗi CHK là hàm của
 * ảnh chụp của bộ máy cổng và dữ liệu đọc tại đúng commit của ảnh chụp (`s4GateInputOf`): SRS (đầu
 * vào), `docs/UIUX`, tệp của prototype, bản ghi trong `.sdlc/stages/S4`.
 *
 * - CHK-S4-04 cần dữ liệu `flows`, CHK-S4-06 cần dữ liệu `a11y` (bước thu thập, mục 6.2 của DDD tổng
 *   quan); hàm thu thập ở `pack.ts`. CHK-S4-04 còn kiểm tĩnh như `tools/uiux/verify.py`: mỗi UC có
 *   luồng, mỗi cạnh có liên kết `data-action` tới đúng màn hình đích.
 * - CHK-S4-09 do tác tử review thực hiện trên ảnh chụp lại; CHK ở đây chỉ đếm số ảnh giao cho tác tử.
 * - Dữ liệu sai lược đồ làm CHK ném lỗi để bộ máy cổng báo "CHK không chạy được".
 */
import type { CheckContext, CheckDefinition, GateSnapshot } from '@sdlc-studio/core/gate';
import { compileSchema } from '@sdlc-studio/core/kernel';
import { defaultParams, type Viewport } from '@sdlc-studio/core/project';
import type { Violation } from '@sdlc-studio/core/trace';

import {
  describeValueViolation,
  scanCss,
  tokenNames,
  tokensCssMatches,
  type CssValueViolation,
} from './css.js';
import { s4GateInputOf, type S4GateInput } from './gate-input.js';
import {
  A11Y_IMPACTS,
  A11Y_VIOLATION_SCHEMA,
  COMMENT_STATUSES,
  SEVERE_IMPACTS,
  type A11yImpact,
  type A11yViolation,
  type FlowEdge,
} from './model.js';
import {
  fieldDiff,
  htmlText,
  inPhase,
  isNoDataLoad,
  isScreenFile,
  normText,
  parseScreenHtml,
  requiredStates,
  SCREEN_FILE,
  srsFieldNames,
  uiErrorMessage,
  type ScreenHtml,
} from './rules.js';
import { S4_FILES, uiuxPath } from './store.js';

// ---------------------------------------------------------------- dữ liệu thu thập

/** Loại dữ liệu ngoài: kết quả bấm thử luồng (CHK-S4-04). */
export const FLOWS_KIND = 'flows';
/** Loại dữ liệu ngoài: kết quả kiểm tra khả năng truy cập (CHK-S4-06). */
export const A11Y_KIND = 'a11y';

/** Kết quả bấm thử một luồng; `edge` là cạnh không bấm được. */
export interface FlowRun {
  readonly uc: string;
  /** Số cạnh đã bấm được. */
  readonly steps: number;
  readonly pass: boolean;
  readonly edge?: FlowEdge;
  readonly message?: string;
}

/** Kết quả thu thập `flows`. */
export interface FlowsCollected {
  readonly checkedAt: string;
  readonly commit: string;
  readonly flows: readonly FlowRun[];
}

/** Một cặp (SCR, trạng thái) không mở được (ERR-S4-04). */
export interface PageFailure {
  readonly scr: string;
  readonly state: string;
  readonly code: string;
  readonly message?: string;
}

/** Kết quả thu thập `a11y`. */
export interface A11yCollected {
  readonly checkedAt: string;
  readonly commit: string;
  readonly checked: number;
  readonly violations: readonly A11yViolation[];
  readonly failed: readonly PageFailure[];
}

const EDGE = {
  type: 'object',
  required: ['from', 'to', 'action'],
  properties: { from: { type: 'string' }, to: { type: 'string' }, action: { type: 'string' } },
} as const;

export const validateFlowsCollected = compileSchema<FlowsCollected>({
  type: 'object',
  required: ['checkedAt', 'commit', 'flows'],
  properties: {
    checkedAt: { type: 'string' },
    commit: { type: 'string' },
    flows: {
      type: 'array',
      items: {
        type: 'object',
        required: ['uc', 'steps', 'pass'],
        properties: {
          uc: { type: 'string' },
          steps: { type: 'integer', minimum: 0 },
          pass: { type: 'boolean' },
          edge: EDGE,
          message: { type: 'string' },
        },
      },
    },
  },
});

export const validateA11yCollected = compileSchema<A11yCollected>({
  type: 'object',
  required: ['checkedAt', 'commit', 'checked', 'violations', 'failed'],
  properties: {
    checkedAt: { type: 'string' },
    commit: { type: 'string' },
    checked: { type: 'integer', minimum: 0 },
    violations: { type: 'array', items: A11Y_VIOLATION_SCHEMA },
    failed: {
      type: 'array',
      items: {
        type: 'object',
        required: ['scr', 'state', 'code'],
        properties: {
          scr: { type: 'string' },
          state: { type: 'string' },
          code: { type: 'string' },
          message: { type: 'string' },
        },
      },
    },
  },
});

function must<T>(r: { ok: true; value: T } | { ok: false; error: { code: string } }): T {
  if (!r.ok) throw new Error(`${r.error.code} ${JSON.stringify(r.error)}`);
  return r.value;
}

// ---------------------------------------------------------------- tiện ích

const v = (
  message: string,
  where?: { readonly file?: string; readonly line?: number; readonly code?: string },
): Violation => ({
  kind: 'rule',
  ...(where?.file === undefined ? {} : { docId: where.file }),
  ...(where?.line === undefined ? {} : { line: where.line }),
  ...(where?.code === undefined ? {} : { code: where.code }),
  message,
});

const one = (code: string, kind: 'block' | 'flag' | 'stat', needs?: readonly string[]) => ({
  code,
  kind: () => kind,
  gates: [4] as const,
  ...(needs === undefined ? {} : { needs }),
});

const scrNo = (code: string) => Number(code.replace(/^\D+/, ''));
const byScr = (a: string, b: string) => scrNo(a) - scrNo(b) || (a < b ? -1 : a > b ? 1 : 0);
const ucKey = (u: string) => u.replace(/^UC-/, '').split('.').map(Number);
const byUc = (a: string, b: string) => {
  const x = ucKey(a);
  const y = ucKey(b);
  return (x[0] ?? 0) - (y[0] ?? 0) || (x[1] ?? 0) - (y[1] ?? 0);
};

/** Tệp màn hình đã đọc của prototype, nhớ theo dữ liệu của ảnh chụp. */
const PARSED = new WeakMap<S4GateInput, ReadonlyMap<string, ScreenHtml>>();

/** Tệp màn hình (`prototype/<SCR>/<trạng thái>.html`) và kết quả đọc, theo thứ tự tên tệp. */
export function screenFiles(input: S4GateInput): ReadonlyMap<string, ScreenHtml> {
  let hit = PARSED.get(input);
  if (hit === undefined) {
    const out = new Map<string, ScreenHtml>();
    for (const file of input.data.prototypeFiles)
      if (isScreenFile(file)) out.set(file, parseScreenHtml(input.prototype.get(file) ?? ''));
    PARSED.set(input, (hit = out));
  }
  return hit;
}

/** SCR có thư mục màn hình trong prototype hoặc có dòng trong `screens.yaml`. */
export function prototypeScrs(input: S4GateInput): string[] {
  const out = new Set(input.data.screens.map((s) => s.scr));
  for (const file of screenFiles(input).keys()) {
    const dir = SCREEN_FILE.exec(file)?.[1];
    if (dir !== undefined && /^SCR-\d+$/.test(dir)) out.add(dir);
  }
  return [...out].sort(byScr);
}

/** Kích thước chụp ảnh của dự án (`ProjectParams.viewports`); không cấu hình thì mặc định. */
export function viewportsOf(ctx: Pick<CheckContext, 'project'>): readonly Viewport[] {
  const vs = ctx.project?.params?.viewports;
  return vs !== undefined && vs.length > 0 ? vs : defaultParams().viewports;
}

const fileOf = (file: string) => uiuxPath(file);

// ---------------------------------------------------------------- CHK-S4-01

/** Trạng thái còn thiếu của từng SCR thuộc pha hiện tại (BR-S4-21). */
export function missingStates(
  input: S4GateInput,
  currentPhase: number,
): { scr: string; state: string }[] {
  const files = new Set(input.data.prototypeFiles);
  const out: { scr: string; state: string }[] = [];
  for (const scr of [...input.srs.screens.keys()].sort(byScr)) {
    const s = input.srs.screens.get(scr);
    if (s === undefined || !inPhase(s, currentPhase)) continue;
    const designs = input.data.screens.filter((d) => d.scr === scr);
    for (const state of requiredStates(s.levels, isNoDataLoad(designs))) {
      const has =
        designs.some((d) => d.state === state && files.has(d.file)) ||
        files.has(`prototype/${scr}/${state}.html`);
      if (!has) out.push({ scr, state });
    }
  }
  return out;
}

const chk01: CheckDefinition = {
  ...one('CHK-S4-01', 'block'),
  run: (snap, ctx) => ({
    violations: missingStates(s4GateInputOf(snap), ctx.currentPhase).map((m) =>
      v(`${m.scr}: thiếu thiết kế ở trạng thái ${m.state}`, {
        file: S4_FILES.screens,
        code: m.scr,
      }),
    ),
  }),
};

// ---------------------------------------------------------------- CHK-S4-02

const chk02: CheckDefinition = {
  ...one('CHK-S4-02', 'block'),
  run: (snap) => {
    const input = s4GateInputOf(snap);
    const out: Violation[] = [];
    const parsed = screenFiles(input);
    for (const [file, html] of parsed) {
      const where = { file: fileOf(file), ...(html.main ? { line: html.main.line } : {}) };
      const scr = html.main?.scr;
      const screen = scr === undefined ? undefined : input.srs.screens.get(scr);
      if (scr === undefined) {
        out.push(v(`${file}: không có phần tử main mang data-scr`, where));
        continue;
      }
      if (screen === undefined) {
        out.push(v(`${file}: mã ${scr} không có trong SRS`, { ...where, code: scr }));
        continue;
      }
      if (screen.frCodes.length === 0) {
        out.push(v(`${file}: ${scr} không ghi FR nào trong SRS`, { ...where, code: scr }));
        continue;
      }
      const m = SCREEN_FILE.exec(file);
      if (m?.[1] !== scr || m[2] !== html.main?.state)
        out.push(
          v(
            `${file}: data-scr hoặc data-state (${scr}, ${html.main?.state ?? 'không có'}) lệch tên tệp`,
            { ...where, code: scr },
          ),
        );
    }
    for (const d of input.data.screens) {
      const html = parsed.get(d.file);
      if (html?.main !== undefined && html.main.scr !== d.scr)
        out.push(
          v(`${d.file}: screens.yaml ghi ${d.scr} nhưng tệp mang ${html.main.scr}`, {
            file: S4_FILES.screens,
            code: d.scr,
          }),
        );
    }
    return { violations: out };
  },
};

// ---------------------------------------------------------------- CHK-S4-03

/** Khác biệt trường của từng SCR có tệp trạng thái `default` mang mã SCR của SRS (BR-S4-03). */
export function fieldDiffs(
  input: S4GateInput,
): { scr: string; file: string; line?: number; missing: string[]; extra: string[] }[] {
  const out: { scr: string; file: string; line?: number; missing: string[]; extra: string[] }[] =
    [];
  for (const [file, html] of screenFiles(input)) {
    const scr = html.main?.scr;
    if (scr === undefined || html.main?.state !== 'default' || !input.srs.screens.has(scr))
      continue;
    const d = fieldDiff(
      srsFieldNames(input.srs, scr),
      html.fields.map((f) => f.name),
    );
    if (d.missing.length > 0 || d.extra.length > 0)
      out.push({
        scr,
        file,
        line: html.main.line,
        missing: [...d.missing],
        extra: [...d.extra],
      });
  }
  return out.sort((a, b) => byScr(a.scr, b.scr));
}

const chk03: CheckDefinition = {
  ...one('CHK-S4-03', 'block'),
  run: (snap) => ({
    violations: fieldDiffs(s4GateInputOf(snap)).flatMap((d) => {
      const where = { file: fileOf(d.file), ...(d.line ? { line: d.line } : {}), code: d.scr };
      return [
        ...(d.missing.length > 0
          ? [v(`${d.scr}: trường thiếu: ${d.missing.join('; ')}`, where)]
          : []),
        ...(d.extra.length > 0 ? [v(`${d.scr}: trường thừa: ${d.extra.join('; ')}`, where)] : []),
      ];
    }),
  }),
};

// ---------------------------------------------------------------- CHK-S4-04

/**
 * Phần tĩnh của CHK-S4-04 (như `tools/uiux/verify.py`): mỗi UC thuộc pha có một luồng, UC và nút của
 * luồng có trong SRS, mỗi cạnh có liên kết `a[data-action]` tới màn hình đích trên trang `default`
 * của nút đi.
 */
export function flowStaticViolations(input: S4GateInput, currentPhase: number): Violation[] {
  const out: Violation[] = [];
  const at = (code: string) => ({ file: S4_FILES.flows, code });
  const flows = new Set(input.data.flows.map((f) => f.uc));
  for (const uc of [...input.srs.useCases.values()].sort((a, b) => byUc(a.code, b.code)))
    if (inPhase(uc, currentPhase) && !flows.has(uc.code))
      out.push(v(`${uc.code}: chưa có luồng màn hình`, at(uc.code)));
  const parsed = screenFiles(input);
  for (const f of input.data.flows) {
    if (!input.srs.useCases.has(f.uc)) out.push(v(`${f.uc}: UC không có trong SRS`, at(f.uc)));
    for (const n of f.nodes)
      if (!input.srs.screens.has(n))
        out.push(v(`${f.uc}: nút ${n} không phải SCR của SRS`, at(f.uc)));
    for (const e of f.edges) {
      const page = parsed.get(`prototype/${e.from}/default.html`);
      const target = new RegExp(`^(\\.\\./)?${e.to}/[^/]+\\.html$`);
      if (!page?.actions.some((a) => a.action === e.action && target.test(a.href ?? '')))
        out.push(v(`${f.uc}: ${e.from} không có liên kết «${e.action}» tới ${e.to}`, at(f.uc)));
    }
  }
  return out;
}

const chk04: CheckDefinition = {
  ...one('CHK-S4-04', 'block', [FLOWS_KIND]),
  run: (snap, ctx) => {
    const input = s4GateInputOf(snap);
    const out = flowStaticViolations(input, ctx.currentPhase);
    const collected = must(
      validateFlowsCollected(snap.collected.get(FLOWS_KIND)?.result, { file: FLOWS_KIND }),
    );
    const runs = new Map(collected.flows.map((r) => [r.uc, r]));
    for (const f of input.data.flows) {
      const r = runs.get(f.uc);
      const at = { file: S4_FILES.flows, code: f.uc };
      if (r === undefined) out.push(v(`${f.uc}: chưa có kết quả bấm thử luồng`, at));
      else if (!r.pass)
        out.push(
          v(
            r.edge
              ? `${f.uc}: không bấm được cạnh ${r.edge.from} → ${r.edge.to} «${r.edge.action}»`
              : `${f.uc}: không mở được màn hình ${f.nodes[0] ?? ''}${r.message ? ` (${r.message})` : ''}`,
            at,
          ),
        );
    }
    return { violations: out };
  },
};

// ---------------------------------------------------------------- CHK-S4-05

/** Một giá trị ngoài bộ quy chuẩn trong một tệp của prototype (mục 5.5). */
export interface TokenValueViolation extends CssValueViolation {
  /** Đường dẫn tính từ `docs/UIUX`. */
  readonly file: string;
}

/**
 * Quét mục 5.5 trên mọi tệp `.html` (CSS nội tuyến) và `.css` của prototype, trừ `tokens.css`.
 * Bộ quy chuẩn chưa có thì không quét.
 */
export function tokenValueViolations(input: S4GateInput): TokenValueViolation[] {
  const tokens = input.data.tokens;
  if (tokens === undefined) return [];
  const names = tokenNames(tokens);
  const out: TokenValueViolation[] = [];
  for (const [file, text] of input.prototype) {
    if (file === TOKENS_CSS) continue;
    if (file.endsWith('.css')) out.push(...scanCss(text, names).map((x) => ({ ...x, file })));
    else
      for (const s of parseScreenHtml(text).styles)
        out.push(
          ...scanCss(s.css, names, { line: s.line, inline: s.kind === 'attribute' }).map((x) => ({
            ...x,
            file,
          })),
        );
  }
  return out;
}

/** `tokens.css` của prototype, tính từ `docs/UIUX`. */
export const TOKENS_CSS = 'prototype/assets/tokens.css';

const scrOfFile = (file: string) => {
  const dir = SCREEN_FILE.exec(file)?.[1];
  return dir !== undefined && /^SCR-\d+$/.test(dir) ? { code: dir } : {};
};

const chk05: CheckDefinition = {
  ...one('CHK-S4-05', 'block'),
  run: (snap) => {
    const input = s4GateInputOf(snap);
    const tokens = input.data.tokens;
    if (tokens === undefined)
      return {
        violations: [v('Chưa có bộ quy chuẩn giao diện (tokens.json)', { file: S4_FILES.tokens })],
      };
    const out: Violation[] = tokenValueViolations(input).map((x) =>
      v(`${x.file}:${x.line}: ${describeValueViolation(x)}`, {
        file: fileOf(x.file),
        line: x.line,
        ...scrOfFile(x.file),
      }),
    );
    for (const [file, html] of screenFiles(input))
      for (const r of html.remote)
        out.push(
          v(`${file}: nạp tài nguyên từ mạng (${r.attr}="${r.url}")`, {
            file: fileOf(file),
            line: r.line,
            ...scrOfFile(file),
          }),
        );
    const css = input.prototype.get(TOKENS_CSS);
    if (css === undefined)
      out.push(v(`Chưa có ${TOKENS_CSS} sinh từ tokens.json`, { file: fileOf(TOKENS_CSS) }));
    else if (!tokensCssMatches(css, tokens))
      out.push(
        v(`${TOKENS_CSS} khác kết quả sinh từ tokens.json (không sửa tay; sinh lại)`, {
          file: fileOf(TOKENS_CSS),
        }),
      );
    if (!input.data.tokensApproved)
      out.push(
        v(
          input.data.approval === undefined
            ? 'Bộ quy chuẩn giao diện chưa được Trưởng thiết kế duyệt'
            : 'tokens.json đã đổi sau lần duyệt; bộ quy chuẩn về trạng thái chờ duyệt',
          { file: S4_FILES.approval },
        ),
      );
    return { violations: out };
  },
};

// ---------------------------------------------------------------- CHK-S4-06

const chk06: CheckDefinition = {
  ...one('CHK-S4-06', 'block', [A11Y_KIND]),
  run: (snap) => {
    const r = must(
      validateA11yCollected(snap.collected.get(A11Y_KIND)?.result, { file: A11Y_KIND }),
    );
    const severe: readonly string[] = SEVERE_IMPACTS;
    return {
      violations: [
        ...r.violations
          .filter((x) => severe.includes(x.impact))
          .map((x) =>
            v(`${x.scr} (${x.state}): ${x.rule}, phần tử ${x.element} (${x.impact})`, {
              file: fileOf(`prototype/${x.scr}/${x.state}.html`),
              code: x.scr,
            }),
          ),
        ...r.failed.map((f) =>
          v(
            `${f.scr} (${f.state}): không mở được màn hình (${f.code})${f.message ? `: ${f.message}` : ''}`,
            { file: fileOf(`prototype/${f.scr}/${f.state}.html`), code: f.scr },
          ),
        ),
      ],
    };
  },
};

// ---------------------------------------------------------------- CHK-S4-07

const COMMENT_PREVIEW = 200;

const chk07: CheckDefinition = {
  ...one('CHK-S4-07', 'block'),
  run: (snap) => ({
    violations: s4GateInputOf(snap)
      .data.comments.filter((c) => c.status === 'new')
      .map((c) => {
        const text = normText(c.content);
        const preview = text.length > COMMENT_PREVIEW ? `${text.slice(0, COMMENT_PREVIEW)}…` : text;
        return v(`${c.scr}: nhận xét số ${c.id} chưa xử lý: ${preview}`, {
          file: S4_FILES.comments,
          code: c.scr,
        });
      }),
  }),
};

// ---------------------------------------------------------------- CHK-S4-08

/** Một ảnh trạng thái `default` cần có trong repo (BR-S4-22) và lý do chưa được tính. */
export interface MissingShot {
  readonly scr: string;
  readonly viewport: string;
  readonly reason: 'no_entry' | 'no_file' | 'stale';
  /** Commit ghi trong chỉ mục ảnh (`stale`). */
  readonly shotCommit?: string;
  /** Commit gần nhất chạm tới tệp của màn hình. */
  readonly screenCommit?: string;
}

const sameCommit = (shot: string | undefined, full: string | undefined) =>
  shot !== undefined && full !== undefined && shot.length >= 7 && full.startsWith(shot);

/** Ảnh trạng thái `default` cần có mà chưa được tính, và số ảnh cần có (mục 5.3, BR-S4-22). */
export function screenshotGaps(
  input: S4GateInput,
  viewports: readonly Pick<Viewport, 'name'>[],
): { required: number; missing: MissingShot[] } {
  const images = new Set(input.data.screenshotImages);
  const missing: MissingShot[] = [];
  const scrs = prototypeScrs(input);
  for (const scr of scrs) {
    const screenCommit = input.lastTouch.get(scr);
    for (const vp of viewports) {
      const rows = input.data.screenshots.filter(
        (s) => s.scr === scr && s.state === 'default' && s.viewport === vp.name,
      );
      const counted = rows.some((s) => images.has(s.file) && sameCommit(s.commit, screenCommit));
      if (counted) continue;
      const withFile = rows.find((s) => images.has(s.file));
      missing.push(
        rows.length === 0
          ? { scr, viewport: vp.name, reason: 'no_entry' }
          : withFile === undefined
            ? { scr, viewport: vp.name, reason: 'no_file' }
            : {
                scr,
                viewport: vp.name,
                reason: 'stale',
                ...(withFile.commit === undefined ? {} : { shotCommit: withFile.commit }),
                ...(screenCommit === undefined ? {} : { screenCommit }),
              },
      );
    }
  }
  return { required: scrs.length * viewports.length, missing };
}

const chk08: CheckDefinition = {
  ...one('CHK-S4-08', 'block'),
  run: (snap, ctx) => {
    const { required, missing } = screenshotGaps(s4GateInputOf(snap), viewportsOf(ctx));
    return {
      violations: missing.map((m) =>
        v(
          m.reason === 'no_entry'
            ? `${m.scr}: thiếu ảnh trạng thái mặc định ở kích thước ${m.viewport}`
            : m.reason === 'no_file'
              ? `${m.scr}: chỉ mục có ảnh ở kích thước ${m.viewport} nhưng tệp ảnh không có trong repo`
              : `${m.scr}: ảnh ở kích thước ${m.viewport} chụp tại commit ${m.shotCommit ?? '?'}, màn hình đã đổi ở commit ${(m.screenCommit ?? '?').slice(0, 7)}; cần chụp lại`,
          { file: S4_FILES.screenshots, code: m.scr },
        ),
      ),
      value: `${required - missing.length}/${required}`,
    };
  },
};

// ---------------------------------------------------------------- CHK-S4-09, CHK-S4-10

/** CHK-S4-09 (gắn cờ): tác tử review xem từng ảnh; ở đây đếm số ảnh (thiết kế × kích thước). */
const chk09: CheckDefinition = {
  ...one('CHK-S4-09', 'flag'),
  run: (snap, ctx) => ({
    violations: [],
    value: String(s4GateInputOf(snap).data.screens.length * viewportsOf(ctx).length),
  }),
};

/** Thông báo lỗi trên màn hình lệch bảng ERR của SRS (CHK-S4-10). */
export function errorMessageViolations(input: S4GateInput): Violation[] {
  const out: Violation[] = [];
  for (const [file, html] of screenFiles(input)) {
    const where = { file: fileOf(file), ...scrOfFile(file) };
    for (const e of html.errors) {
      const srs = input.srs.errors.get(e.code);
      if (srs === undefined) {
        out.push(
          v(`${file}: ${e.code} không có trong bảng ERR của SRS`, { ...where, line: e.line }),
        );
        continue;
      }
      const want = normText(htmlText(uiErrorMessage(srs.message)));
      if (normText(e.text) !== want)
        out.push(
          v(`${file}: thông báo của ${e.code} là "${e.text}", bảng ERR ghi "${want}"`, {
            ...where,
            line: e.line,
          }),
        );
    }
    if (html.main?.state === 'error' && html.errors.length === 0)
      out.push(v(`${file}: trạng thái lỗi không có thông báo ERR (data-err)`, where));
  }
  return out;
}

const chk10: CheckDefinition = {
  ...one('CHK-S4-10', 'flag'),
  run: (snap) => ({ violations: errorMessageViolations(s4GateInputOf(snap)) }),
};

// ---------------------------------------------------------------- CHK-S4-11

/** Số liệu thống kê của CHK-S4-11. */
export interface S4Stats {
  readonly screens: number;
  readonly designs: number;
  readonly screenFiles: number;
  readonly flows: number;
  readonly edges: number;
  readonly screenshots: number;
  /** Vi phạm khả năng truy cập theo mức; chưa có kết quả thì vắng. */
  readonly a11y?: Readonly<Record<A11yImpact, number>>;
  readonly comments: Readonly<Record<(typeof COMMENT_STATUSES)[number], number>>;
}

export function s4Stats(snap: GateSnapshot): S4Stats {
  const input = s4GateInputOf(snap);
  const d = input.data;
  const collected = snap.collected.get(A11Y_KIND);
  const fromCollected =
    collected?.commit === snap.contentCommit ? validateA11yCollected(collected.result) : undefined;
  const violations = fromCollected?.ok
    ? fromCollected.value.violations
    : d.a11yReports[0]?.violations;
  const comments = { new: 0, fixed: 0, to_cr: 0, wont_fix: 0 };
  for (const c of d.comments) comments[c.status] += 1;
  let a11y: Record<A11yImpact, number> | undefined;
  if (violations !== undefined) {
    a11y = { minor: 0, moderate: 0, serious: 0, critical: 0 };
    for (const x of violations) a11y[x.impact] += 1;
  }
  return {
    screens: new Set(d.screens.map((s) => s.scr)).size,
    designs: d.screens.length,
    screenFiles: screenFiles(input).size,
    flows: d.flows.length,
    edges: d.flows.reduce((n, f) => n + f.edges.length, 0),
    screenshots: d.screenshots.length,
    ...(a11y === undefined ? {} : { a11y }),
    comments,
  };
}

const COMMENT_LABEL: Readonly<Record<(typeof COMMENT_STATUSES)[number], string>> = {
  new: 'mới',
  fixed: 'đã sửa',
  to_cr: 'thành CR',
  wont_fix: 'không sửa',
};

/** CHK-S4-11 (thống kê): SCR, thiết kế, tệp màn hình, luồng, ảnh, vi phạm theo mức, nhận xét. */
const chk11: CheckDefinition = {
  ...one('CHK-S4-11', 'stat'),
  run: (snap) => {
    const s = s4Stats(snap);
    const a11y =
      s.a11y === undefined
        ? 'chưa có kết quả'
        : [...A11Y_IMPACTS]
            .reverse()
            .map((k) => `${k} ${s.a11y?.[k] ?? 0}`)
            .join(', ');
    const comments = COMMENT_STATUSES.map((k) => `${COMMENT_LABEL[k]} ${s.comments[k]}`).join(', ');
    return {
      violations: [],
      value:
        `SCR ${s.screens}; thiết kế ${s.designs}; tệp màn hình ${s.screenFiles}; ` +
        `luồng ${s.flows}; cạnh ${s.edges}; ảnh ${s.screenshots}; ` +
        `khả năng truy cập: ${a11y}; nhận xét: ${comments}`,
    };
  },
};

/** 11 CHK-S4 của cổng 4. */
export const S4_CHECKS: readonly CheckDefinition[] = [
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
