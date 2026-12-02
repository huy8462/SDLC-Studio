/**
 * Kiểm tra CHK-S6 của phần SIT và UAT ở cổng 6 (mục 8 của DDD-06, mục 10 của SRS-06; TSK-137):
 * CHK-S6-03 đến 07 (Chặn), 09 (Gắn cờ) và phần thực thi của CHK-S6-11 (Thống kê).
 *
 * "Bản build nộp vào cổng" là `build` ở phần đầu YAML của biên bản nghiệm thu
 * (`docs/TEST/bien-ban-nghiem-thu.<ngôn ngữ gốc>.md`). Đợt chạy, DEF và kết quả UAT nằm trong `.sdlc/`,
 * ngoài ảnh chụp: hàm thu thập `s6-exec` đọc chúng tại đầu nhánh cùng danh sách mã CR và vai trò ký
 * của người dùng (`users.yaml`), ghi vào `.sdlc/stages/S6/collected/s6-exec.yaml`. Kết quả thu thập sai
 * lược đồ làm CHK ném lỗi để bộ máy cổng báo "CHK không chạy được".
 */
import type {
  CheckDefinition,
  CheckContext,
  Collector,
  GateSnapshot,
} from '@sdlc-studio/core/gate';
import { readCrs } from '@sdlc-studio/core/change';
import { compileSchema, ok, type Result } from '@sdlc-studio/core/kernel';
import { defaultGates, readUsers } from '@sdlc-studio/core/project';
import type { Violation } from '@sdlc-studio/core/trace';

import { ACCEPTANCE_DOC, sectionFilled } from './acceptance.js';
import { s6ViewOf } from './coverage.js';
import { isBlocking, leakedDefects } from './defects.js';
import {
  DEFECT_SCHEMA,
  SEVERITIES,
  DEFECT_STATUSES,
  TEST_RUN_SCHEMA,
  UAT_RESULT_SCHEMA,
  type Defect,
  type TestRun,
  type UatResult,
} from './exec-model.js';
import { defectPath, readS6Exec } from './exec-store.js';
import { passRate, resultsOf, tcOutcome } from './outcome.js';
import { readUatScripts, UAT_DOC, uatComplete, type UatScript } from './uat.js';

export const S6_EXEC_KIND = 's6-exec';

export interface ExecCollected {
  readonly runs: readonly TestRun[];
  readonly defects: readonly Defect[];
  readonly uat: readonly UatResult[];
  /** Mã CR đang có. */
  readonly crs: readonly string[];
  /** Vai trò ký của từng người dùng (`users.yaml`). */
  readonly signers: readonly { readonly userId: string; readonly signRoles: readonly string[] }[];
}

export const EMPTY_EXEC_COLLECTED: ExecCollected = {
  runs: [],
  defects: [],
  uat: [],
  crs: [],
  signers: [],
};

export const validateExecCollected = compileSchema<ExecCollected>({
  type: 'object',
  additionalProperties: false,
  required: ['runs', 'defects', 'uat', 'crs', 'signers'],
  properties: {
    runs: { type: 'array', items: TEST_RUN_SCHEMA },
    defects: { type: 'array', items: DEFECT_SCHEMA },
    uat: { type: 'array', items: UAT_RESULT_SCHEMA },
    crs: { type: 'array', items: { type: 'string' } },
    signers: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['userId', 'signRoles'],
        properties: {
          userId: { type: 'string' },
          signRoles: { type: 'array', items: { type: 'string' } },
        },
      },
    },
  },
});

/** Hàm thu thập `s6-exec`: dữ liệu thực thi, mã CR và vai trò ký tại đầu nhánh. */
export const s6ExecCollector: Collector = async ({ repo }) => {
  const [exec, crs, users] = await Promise.all([
    readS6Exec(repo, 'HEAD'),
    readCrs(repo, 'HEAD'),
    readUsers(repo, 'HEAD'),
  ]);
  if (!exec.ok) return exec;
  if (!crs.ok) return crs;
  // Chưa có `users.yaml` thì không ai giữ vai trò ký (CHK-S6-06 báo DEF Hoãn).
  if (!users.ok && users.error.code !== 'SYS-03') return users;
  const roles = users.ok ? users.value.value.roles : [];
  return ok({
    ...exec.value.data,
    crs: crs.value.map((c) => c.record.code).sort(),
    signers: roles.map((r) => ({
      userId: r.userId,
      signRoles: [...(r.signRoles ?? [])],
    })),
  } satisfies ExecCollected);
};

function must<T>(r: Result<T>): T {
  if (r.ok) return r.value;
  throw new Error(`${S6_EXEC_KIND}: ${String(r.error.params['reason'] ?? r.error.code)}`);
}

/** Dữ liệu thu thập; chưa thu (ảnh chụp không có) thì rỗng. */
export function execOf(snap: GateSnapshot): ExecCollected {
  const raw = snap.collected.get(S6_EXEC_KIND)?.result;
  return raw === undefined
    ? EMPTY_EXEC_COLLECTED
    : must(validateExecCollected(raw, { file: S6_EXEC_KIND }));
}

/** Biên bản nghiệm thu ngôn ngữ gốc của ảnh chụp: đường dẫn, mã, bản build và văn bản. */
export function acceptanceOf(
  snap: GateSnapshot,
): { path: string; docId: string; build?: string; text: string } | undefined {
  const f = snap.docs.find((d) => ACCEPTANCE_DOC.test(d.path) && !d.meta.translationOf);
  if (f === undefined) return undefined;
  return {
    path: f.path,
    docId: f.meta.id,
    ...(f.meta.build === undefined ? {} : { build: f.meta.build }),
    text: snap.texts.get(f.path) ?? '',
  };
}

/** Kịch bản UAT của ảnh chụp (tài liệu ngôn ngữ gốc). */
export function uatScriptsOf(snap: GateSnapshot): UatScript[] {
  const out: UatScript[] = [];
  for (const f of snap.docs.filter((d) => UAT_DOC.test(d.path) && !d.meta.translationOf))
    for (const s of readUatScripts(snap.texts.get(f.path) ?? ''))
      if (!out.some((x) => x.uc === s.uc)) out.push(s);
  return out;
}

const v = (message: string, code?: string, docId?: string, line?: number): Violation => ({
  kind: 'rule',
  ...(docId === undefined ? {} : { docId }),
  ...(line === undefined ? {} : { line }),
  ...(code === undefined ? {} : { code }),
  message,
});

const one = (code: string, kind: 'block' | 'flag') => ({
  code,
  kind: () => kind,
  gates: [6] as const,
});

const NO_BUILD = 'chưa có biên bản nghiệm thu ghi bản build nộp vào cổng (trường build)';

/**
 * Chưa bắt đầu thực thi: chưa có đợt chạy, kết quả UAT, DEF nào và biên bản nghiệm thu chưa ghi bản
 * build. Khi đó cổng 6 chỉ xét phần thiết kế, nên CHK-S6-03 đến 07 và 09 không báo (TSK-148, L17).
 */
export function executionNotStarted(snap: GateSnapshot): boolean {
  const exec = execOf(snap);
  return (
    exec.runs.length === 0 &&
    exec.uat.length === 0 &&
    exec.defects.length === 0 &&
    acceptanceOf(snap)?.build === undefined
  );
}

/** Bọc phép kiểm tra phần thực thi: bỏ qua khi chưa bắt đầu thực thi. */
const execOnly = (c: CheckDefinition): CheckDefinition => ({
  ...c,
  run: (snap, ctx) => (executionNotStarted(snap) ? { violations: [] } : c.run(snap, ctx)),
});

/** Năm mục của biên bản: mục cấp 2 đánh số 1 đến 5, mỗi mục có nội dung (CHK-S6-07). */
export function missingSections(text: string): number[] {
  const lines = text.split('\n');
  const bodies = new Map<number, string[]>();
  let current: number | undefined;
  for (const l of lines) {
    const h = /^##\s+([1-9])\.\s/.exec(l);
    if (h) {
      current = Number(h[1]);
      if (!bodies.has(current)) bodies.set(current, []);
      continue;
    }
    if (/^##\s/.test(l)) current = undefined;
    else if (current !== undefined) bodies.get(current)?.push(l);
  }
  return [1, 2, 3, 4, 5].filter((n) => {
    const b = bodies.get(n);
    return b === undefined || !sectionFilled(b.join('\n'));
  });
}

/** CHK-S6-03 (chặn): mỗi TC ưu tiên Bắt buộc Đạt hoặc Không đạt trên bản build nộp vào cổng. */
const chk03: CheckDefinition = {
  ...one('CHK-S6-03', 'block'),
  needs: [S6_EXEC_KIND],
  run: (snap) => {
    const acc = acceptanceOf(snap);
    if (acc?.build === undefined) return { violations: [v(NO_BUILD)] };
    const build = acc.build;
    const { runs } = execOf(snap);
    const violations: Violation[] = [];
    for (const { file, row } of s6ViewOf(snap).tcs) {
      if (row.priority !== 'must') continue;
      const o = tcOutcome(runs, row.code, build);
      if (o === 'pass' || o === 'fail') continue;
      const why = o === 'flaky' ? 'không ổn định' : 'chưa chạy';
      violations.push(
        v(`${row.code}: ${why} trên bản build ${build}`, row.code, file.meta.id, row.line),
      );
    }
    return { violations };
  },
};

/** CHK-S6-04 (chặn): DEF có mã yêu cầu đang có, hoặc ngoài yêu cầu kèm CR đang có (BR-S6-02). */
const chk04: CheckDefinition = {
  ...one('CHK-S6-04', 'block'),
  needs: [S6_EXEC_KIND],
  run: (snap) => {
    const exec = execOf(snap);
    const codes = new Set(snap.index.codes.map((c) => c.code));
    const crs = new Set(exec.crs);
    const violations: Violation[] = [];
    for (const d of exec.defects) {
      const okay = d.outOfScope
        ? d.crCode !== undefined && crs.has(d.crCode)
        : d.requirement !== undefined && codes.has(d.requirement);
      if (okay) continue;
      const what = d.outOfScope
        ? `CR ${d.crCode ?? '(trống)'} không có`
        : `mã yêu cầu ${d.requirement ?? '(trống)'} không có`;
      violations.push(v(`${d.code}: ${what}`, d.code, defectPath(d.code)));
    }
    return { violations };
  },
};

/** CHK-S6-05 (chặn): DEF mức Nghiêm trọng hoặc Cao ở Đã đóng hoặc Không phải lỗi. */
const chk05: CheckDefinition = {
  ...one('CHK-S6-05', 'block'),
  needs: [S6_EXEC_KIND],
  run: (snap) => ({
    violations: execOf(snap)
      .defects.filter(isBlocking)
      .map((d) =>
        v(`${d.code}: mức ${d.severity}, trạng thái ${d.status}`, d.code, defectPath(d.code)),
      ),
  }),
};

const gate6Roles = (ctx: CheckContext): string[] =>
  [...(ctx.project?.gates ?? defaultGates())].find((g) => g.gate === 6)?.signRoles.slice() ?? [];

/** CHK-S6-06 (chặn): DEF Hoãn có lý do và người quyết định giữ vai trò ký của cổng 6 (BR-S6-06). */
const chk06: CheckDefinition = {
  ...one('CHK-S6-06', 'block'),
  needs: [S6_EXEC_KIND],
  run: (snap, ctx) => {
    const exec = execOf(snap);
    const roles = new Set(gate6Roles(ctx));
    const violations: Violation[] = [];
    for (const d of exec.defects) {
      if (d.status !== 'deferred') continue;
      const signer = exec.signers.find((s) => s.userId === d.decidedBy);
      const why =
        d.decisionReason === undefined
          ? 'thiếu lý do'
          : d.decidedBy === undefined
            ? 'thiếu người quyết định'
            : signer?.signRoles.some((r) => roles.has(r))
              ? undefined
              : `${d.decidedBy} không giữ vai trò ký của cổng 6`;
      if (why !== undefined) violations.push(v(`${d.code}: ${why}`, d.code, defectPath(d.code)));
    }
    return { violations };
  },
};

/** CHK-S6-07 (chặn): mỗi UC có kết quả UAT cho mọi bước trên bản build; biên bản đủ 5 mục. */
const chk07: CheckDefinition = {
  ...one('CHK-S6-07', 'block'),
  needs: [S6_EXEC_KIND],
  run: (snap) => {
    const acc = acceptanceOf(snap);
    if (acc?.build === undefined) return { violations: [v(NO_BUILD)] };
    const build = acc.build;
    const { uat } = execOf(snap);
    const violations: Violation[] = [];
    for (const s of uatScriptsOf(snap)) {
      const r = uat.find((u) => u.uc === s.uc && u.build === build);
      if (!uatComplete(s, r))
        violations.push(
          v(`${s.uc}: chưa có kết quả UAT cho mọi bước trên bản build ${build}`, s.uc),
        );
    }
    for (const n of missingSections(acc.text))
      violations.push(v(`Biên bản nghiệm thu: mục ${n} chưa có nội dung`, undefined, acc.docId));
    return { violations };
  },
};

/** CHK-S6-09 (gắn cờ): không có TC không ổn định trên bản build nộp vào cổng (BR-S6-23). */
const chk09: CheckDefinition = {
  ...one('CHK-S6-09', 'flag'),
  needs: [S6_EXEC_KIND],
  run: (snap) => {
    const build = acceptanceOf(snap)?.build;
    if (build === undefined) return { violations: [] };
    const { runs } = execOf(snap);
    return {
      violations: passRate(runs, build).flakyTcs.map((tc) =>
        v(
          `${tc}: không ổn định trên bản build ${build} (${resultsOf(runs, tc, build)
            .map((r) => r.outcome)
            .filter((o) => o !== 'not_run')
            .join(', ')})`,
          tc,
        ),
      ),
    };
  },
};

/** Phần thực thi của CHK-S6-11: tỷ lệ đạt (BR-S6-24), số DEF theo mức và trạng thái, số lỗi lọt. */
export function execStatsText(snap: GateSnapshot): string {
  const exec = execOf(snap);
  if (exec.runs.length === 0 && exec.defects.length === 0)
    return 'tỷ lệ đạt, số DEF theo mức và trạng thái, số lỗi lọt: chưa có đợt chạy SIT';
  const build = acceptanceOf(snap)?.build ?? exec.runs[exec.runs.length - 1]?.build;
  const rate = build === undefined ? undefined : passRate(exec.runs, build);
  const rateText =
    rate?.rate === undefined
      ? 'tỷ lệ đạt: chưa có TC đã chạy'
      : `tỷ lệ đạt trên bản build ${build}: ${rate.rate.toFixed(1).replace('.', ',')} %`;
  const count = <K extends string>(keys: readonly K[], pick: (d: Defect) => K) => {
    const list = keys
      .map((k) => [k, exec.defects.filter((d) => pick(d) === k).length] as const)
      .filter(([, n]) => n > 0)
      .map(([k, n]) => `${k} ${n}`);
    return list.length === 0 ? '(không có)' : list.join(', ');
  };
  const tcs = s6ViewOf(snap).tcs.map((t) => t.row);
  const leaks = leakedDefects(exec.defects, exec.runs, tcs).length;
  return (
    `${rateText}; DEF ${exec.defects.length}, theo mức: ${count(SEVERITIES, (d) => d.severity)}; ` +
    `theo trạng thái: ${count(DEFECT_STATUSES, (d) => d.status)}; số lỗi lọt: ${leaks}`
  );
}

/** CHK-S6 của phần SIT và UAT (cổng 6). */
export const S6_EXEC_CHECKS: readonly CheckDefinition[] = [
  execOnly(chk03),
  execOnly(chk04),
  execOnly(chk05),
  execOnly(chk06),
  execOnly(chk07),
  execOnly(chk09),
];
