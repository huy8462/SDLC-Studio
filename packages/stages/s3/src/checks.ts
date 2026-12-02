/**
 * 12 kiểm tra CHK-S3 của cổng 3 (mục 8 của DDD-03, mục 10 của SRS-03; TSK-092). Mỗi CHK là hàm thuần
 * trên ảnh chụp của bộ máy cổng. Tài liệu của cổng là `docs(3)`, tức thư mục `docs/TSD` và `docs/DDD`;
 * SRS (tài liệu đầu vào) nằm trong `texts` của ảnh chụp; `openapi.yaml`, `integrations.yaml` cũng nằm
 * trong `texts` (tệp đặc tả của giai đoạn). Bảng chỉ đọc ở tệp ngôn ngữ gốc (không có `translationOf`)
 * để một lỗi không thành hai vi phạm.
 *
 * CHK-S3-10 kiểm tất định cột biện pháp của bảng mối đe dọa và đếm số mối đe dọa giao cho tác tử
 * review; CHK-S3-11 do tác tử review thực hiện, CHK ở đây chỉ đếm số NFR giao cho tác tử (như CHK-S2-09,
 * CHK-S2-10).
 *
 * Dữ liệu sai lược đồ (`constraints.yaml`, `entities.yaml`, `stateful-objects.yaml`...) làm CHK cần nó
 * ném lỗi, để bộ máy cổng báo "CHK không chạy được"; tệp chưa có thì danh sách rỗng. Riêng CHK-S3-03
 * báo dữ liệu nguồn của bộ sinh sai (kể cả `assignment-rules.yaml`) và đặc tả API không đọc được
 * (ERR-S3-03) thành vi phạm, vì đó chính là điều CHK-S3-03 kiểm; CHK-S3-08 báo thiếu
 * `stateful-objects.yaml` thành vi phạm, vì không có danh sách thì không kiểm được sơ đồ trạng thái.
 *
 * Bảng gán FR: khi có `docs/TSD/_data/assignment-rules.yaml`, CMP của FR tính bằng quy tắc gán (mục
 * 5.3), và CHK-S3-03 so bảng gán FR, bảng "Yêu cầu của từng CMP" trong văn bản TSD với đầu ra của bộ
 * sinh; khi chưa có, đọc bảng gán trong văn bản TSD (cột FR, CMP chính, CMP cùng tham gia; mục 3.3).
 */
import {
  allTables,
  columnOf,
  isBlankCell,
  type DocumentFile,
  type DiagramType,
  type PlainTable,
} from '@sdlc-studio/core/docstore';
import type { CheckDefinition, CheckContext, GateSnapshot } from '@sdlc-studio/core/gate';
import { compileSchema, err, ok, parseYamlValue, type Result } from '@sdlc-studio/core/kernel';
import type { Violation } from '@sdlc-studio/core/trace';

import {
  apisInPhase,
  checkIntegrations,
  checkOpenApi,
  compareApiSpec,
  parseIntegrations,
  parseOpenApi,
  srsApis,
  srsErrorCodes,
  type ApiProblem,
  type ApiSpecContext,
  type IntegrationsDoc,
} from './apispec.js';
import {
  assignmentRows,
  assignmentStats,
  renderCmpTable,
  renderFrTable,
  type AssignmentRow,
  type FrSource,
} from './assignment.js';
import { forbiddenNames } from './constraints.js';
import {
  ddData,
  dddDocIdOf,
  DDD_FILES,
  GENERATOR_CONFIG_FILE,
  generatorConfig,
  generate,
  generatedDrift,
  SSE_EVENT_ENTITY,
  type DddData,
} from './generate.js';
import { validateRules, type ApiDiff, type AssignmentRules } from './model.js';
import { DDD_DATA_DIR, DDD_DIR, normName, S3_FILES, s3DataFrom, type S3Data } from './store.js';
import {
  ADR_STATUS_LABEL,
  ADR_STATUSES,
  readAdrDetails,
  readAdrRows,
  readCmpRows,
  readNfrAssignment,
  readRequirements,
  readTechRows,
  readThreats,
  type AdrDetail,
  type AdrRow,
  type CmpRow,
  type NfrAssignmentRow,
  type SrsReq,
  type TechRow,
  type ThreatRow,
} from './tsd.js';

// ---------------------------------------------------------------- tệp của ảnh chụp

/** Tệp đặc tả API trong `texts` của ảnh chụp (mục 2.1 của DDD-03). */
export const API_SPEC_FILES = {
  openapi: DDD_FILES.openapi,
  integrations: `${DDD_DIR}/api/integrations.yaml`,
} as const;

/** Danh sách đối tượng có trạng thái (CHK-S3-08). */
export const STATEFUL_OBJECTS_FILE = `${DDD_DATA_DIR}/stateful-objects.yaml`;

/** Một đối tượng có trạng thái của SRS cần sơ đồ trạng thái trong DDD. */
export interface StatefulObject {
  /** Tên đối tượng, trùng `ref` của chỉ thị `sdlc:diagram type=state` (so sau chuẩn hóa). */
  readonly name: string;
  /** Tài liệu SRS có sơ đồ hoặc bảng trạng thái của đối tượng (ví dụ `SRS-00`). */
  readonly source?: string;
  /** Pha nhỏ nhất của đối tượng; vắng mặt thì xét ở mọi pha. */
  readonly phase?: number;
}

export const STATEFUL_OBJECT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['name'],
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 100 },
    source: { type: 'string', minLength: 1 },
    phase: { type: 'integer', minimum: 0, maximum: 9 },
  },
} as const;

export const validateStatefulObjects = compileSchema<{ items: StatefulObject[] }>({
  type: 'object',
  additionalProperties: false,
  required: ['items'],
  properties: { items: { type: 'array', items: STATEFUL_OBJECT_SCHEMA } },
});

/**
 * Đối tượng có trạng thái từ giá trị YAML đã đọc theo đường dẫn. Tệp chưa có thì `undefined` (CHK-S3-08
 * khi đó báo một vi phạm). Sai lược đồ hoặc tên trùng (sau chuẩn hóa) là ERR-TRC-01.
 */
export function statefulObjectsFrom(
  data: ReadonlyMap<string, unknown>,
): Result<readonly StatefulObject[] | undefined> {
  const raw = data.get(STATEFUL_OBJECTS_FILE);
  if (raw === undefined) return ok(undefined);
  const v = validateStatefulObjects(raw, { file: STATEFUL_OBJECTS_FILE });
  if (!v.ok) return v;
  const seen = new Set<string>();
  for (const [i, o] of v.value.items.entries()) {
    const k = normName(o.name);
    if (seen.has(k))
      return err('ERR-TRC-01', {
        file: STATEFUL_OBJECTS_FILE,
        path: `/items/${i}`,
        reason: `tên ${o.name} lặp lại`,
      });
    seen.add(k);
  }
  return ok(v.value.items);
}

/** Kết quả lỗi thành ngoại lệ để bộ máy cổng báo "CHK không chạy được". */
function must<T>(r: Result<T>): T {
  if (r.ok) return r.value;
  const p = r.error.params;
  const where = [p['file'], p['path']].filter((x) => x !== undefined && x !== '').join(' ');
  throw new Error(`${where}: ${String(p['reason'] ?? r.error.code)}`);
}

const dataOf = (snap: GateSnapshot): S3Data => must(s3DataFrom(snap.data));
const dddOf = (snap: GateSnapshot): DddData => must(ddData(snap.data));

// ---------------------------------------------------------------- văn bản đã đọc

const textOf = (snap: GateSnapshot, f: DocumentFile) => snap.texts.get(f.path) ?? '';
const isSource = (f: DocumentFile) => !f.meta.translationOf;

interface At<T> {
  readonly file: DocumentFile;
  readonly row: T;
}

/** Bảng gán FR trong văn bản TSD: FR, CMP chính, CMP cùng tham gia (mục 3.3 của DDD-03). */
export interface FrAssignmentRow {
  readonly fr: string;
  readonly cmps: readonly string[];
  readonly line: number;
}

const FR_ASSIGN = {
  fr: /^fr$/i,
  main: /^(cmp chính|main cmp|primary cmp|primary component)$/i,
  co: /^(cmp cùng tham gia|other cmps?|supporting cmps?|co-?participating cmps?)$/i,
};

const codesIn = (prefix: string, s: string) => [
  ...new Set(s.match(new RegExp(`\\b${prefix}-[A-Z0-9]+(?:-[A-Z0-9]+)*\\b`, 'g')) ?? []),
];

/** Dòng của bảng gán FR trong một tệp TSD (bảng có cột FR và cột CMP chính). */
export function readFrAssignment(text: string): FrAssignmentRow[] {
  return allTables(text)
    .filter((t) => columnOf(t.header, FR_ASSIGN.fr) >= 0 && columnOf(t.header, FR_ASSIGN.main) >= 0)
    .flatMap((t) => {
      const fi = columnOf(t.header, FR_ASSIGN.fr);
      const mi = columnOf(t.header, FR_ASSIGN.main);
      const ci = columnOf(t.header, FR_ASSIGN.co);
      return t.rows.flatMap((r) => {
        const fr = codesIn('FR', r.cells[fi] ?? '')[0];
        if (!fr) return [];
        const main = codesIn('CMP', r.cells[mi] ?? '');
        const co = ci < 0 ? [] : codesIn('CMP', r.cells[ci] ?? '');
        return [{ fr, cmps: [...main, ...co.filter((c) => !main.includes(c))], line: r.line }];
      });
    });
}

/** FR, NFR kèm mã tài liệu khai báo. */
interface Req {
  readonly row: SrsReq;
  readonly docId: string;
}

/** Phần văn bản của ảnh chụp mà các CHK-S3 dùng chung; tính một lần cho mỗi ảnh chụp. */
interface S3View {
  readonly srs: readonly DocumentFile[];
  readonly tsd: readonly DocumentFile[];
  readonly ddd: readonly DocumentFile[];
  /**
   * FR, NFR của SRS (mã đầu tiên gặp), rồi NFR khai báo ở tài liệu khác mà chỉ mục có (ví dụ NFR kế thừa
   * từ BRD), với pha của chỉ mục.
   */
  readonly reqs: readonly Req[];
  readonly adrRows: readonly At<AdrRow>[];
  readonly adrDetails: readonly At<AdrDetail>[];
  readonly cmps: readonly At<CmpRow>[];
  readonly tech: readonly At<TechRow>[];
  readonly nfrRows: readonly At<NfrAssignmentRow>[];
  readonly threats: readonly At<ThreatRow>[];
  readonly frTable: readonly At<FrAssignmentRow>[];
  readonly adrCodes: ReadonlySet<string>;
  readonly cmpCodes: ReadonlySet<string>;
  /** Mã ở trạng thái Không áp dụng trong chỉ mục. */
  readonly inactive: ReadonlySet<string>;
}

const VIEWS = new WeakMap<GateSnapshot, S3View>();

function rowsOf<T>(
  snap: GateSnapshot,
  files: readonly DocumentFile[],
  read: (text: string) => T[],
): At<T>[] {
  return files.flatMap((file) => read(textOf(snap, file)).map((row) => ({ file, row })));
}

function viewOf(snap: GateSnapshot): S3View {
  const cached = VIEWS.get(snap);
  if (cached) return cached;
  const srs = snap.files.filter((f) => f.meta.type === 'SRS' && isSource(f));
  const tsd = snap.docs.filter((f) => f.meta.type === 'TSD' && isSource(f));
  const ddd = snap.docs.filter((f) => f.meta.type === 'DDD' && isSource(f));
  const seen = new Set<string>();
  const reqs: Req[] = [];
  for (const { file, row } of rowsOf(snap, srs, readRequirements)) {
    if (seen.has(row.code)) continue;
    seen.add(row.code);
    reqs.push({ row, docId: file.meta.id });
  }
  for (const c of snap.index.codes) {
    if (c.type !== 'NFR' || c.language !== snap.index.sourceLanguage || seen.has(c.code)) continue;
    seen.add(c.code);
    const phase = c.phase;
    reqs.push({
      row: {
        code: c.code,
        kind: 'NFR',
        statement: '',
        phaseText: phase === undefined ? '' : String(phase),
        ...(phase === undefined ? {} : { phase }),
        line: c.line,
      },
      docId: c.docId,
    });
  }
  const adrRows = rowsOf(snap, tsd, readAdrRows);
  const cmps = rowsOf(snap, tsd, readCmpRows);
  const view: S3View = {
    srs,
    tsd,
    ddd,
    reqs,
    adrRows,
    adrDetails: rowsOf(snap, tsd, readAdrDetails),
    cmps,
    tech: rowsOf(snap, tsd, readTechRows),
    nfrRows: rowsOf(snap, tsd, readNfrAssignment),
    threats: rowsOf(snap, tsd, readThreats),
    frTable: rowsOf(snap, tsd, readFrAssignment),
    adrCodes: new Set(adrRows.map((a) => a.row.code)),
    cmpCodes: new Set(cmps.map((c) => c.row.code)),
    inactive: new Set(
      snap.index.codes.filter((c) => c.status === 'not_applicable').map((c) => c.code),
    ),
  };
  VIEWS.set(snap, view);
  return view;
}

const v = (
  where: DocumentFile | string | undefined,
  line: number | undefined,
  message: string,
  code?: string,
): Violation => ({
  kind: 'rule',
  ...(where === undefined ? {} : { docId: typeof where === 'string' ? where : where.meta.id }),
  ...(line === undefined ? {} : { line }),
  ...(code === undefined ? {} : { code }),
  message,
});

const one = (code: string, kind: 'block' | 'flag' | 'stat') => ({
  code,
  kind: () => kind,
  gates: [3] as const,
});

// ---------------------------------------------------------------- bảng gán (CHK-S3-01, 02)

/**
 * Dòng gán FR, NFR còn hiệu lực: FR theo quy tắc gán khi có `assignment-rules.yaml`, không thì theo
 * bảng gán trong văn bản TSD; NFR theo bảng gán NFR của TSD.
 */
export function assignmentOf(
  snap: GateSnapshot,
  rules: AssignmentRules | undefined = dataOf(snap).rules,
): AssignmentRow[] {
  const view = viewOf(snap);
  const active = view.reqs.filter(({ row }) => !view.inactive.has(row.code));
  const frs: FrSource[] = active
    .filter(({ row }) => row.kind === 'FR')
    .map(({ docId, row }) => ({
      code: row.code,
      doc: docId,
      statement: row.statement,
      phaseText: row.phaseText,
      ...(row.phase === undefined ? {} : { phase: row.phase }),
    }));
  const nfrs = active.filter(({ row }) => row.kind === 'NFR').map(({ row }) => row);
  const rows = assignmentRows(
    frs,
    nfrs,
    view.nfrRows.map((r) => r.row).filter((r) => !view.inactive.has(r.nfr)),
    rules,
  );
  if (rules) return rows;
  const table = new Map<string, string[]>();
  for (const { row } of view.frTable) {
    const prev = table.get(row.fr) ?? [];
    table.set(row.fr, [...prev, ...row.cmps.filter((c) => !prev.includes(c))]);
  }
  return rows.map((r) => (r.kind === 'FR' ? { ...r, cmps: table.get(r.code) ?? [] } : r));
}

/** CHK-S3-01: FR, NFR còn hiệu lực có pha nhỏ hơn hoặc bằng pha hiện tại được gán tới CMP có thật. */
const chk01: CheckDefinition = {
  ...one('CHK-S3-01', 'block'),
  run: (snap, ctx) => {
    const view = viewOf(snap);
    const rows = assignmentOf(snap);
    const stats = assignmentStats(
      rows,
      view.cmps.map((c) => c.row),
      ctx.currentPhase,
      view.adrCodes,
    );
    const where = new Map(view.reqs.map((r) => [r.row.code, r]));
    const byCode = new Map(rows.map((r) => [r.code, r]));
    return {
      violations: stats.unassignedRequirements.map((code) => {
        const at = where.get(code);
        const unknown = (byCode.get(code)?.cmps ?? []).filter((c) => !view.cmpCodes.has(c));
        const phase = at?.row.phaseText ? `pha ${at.row.phaseText}` : 'chưa đọc được pha';
        return v(
          at?.docId,
          at?.row.line,
          `${code} (${phase}) chưa được gán vào CMP nào có trong TSD` +
            (unknown.length > 0 ? ` (${unknown.join(', ')} không có trong TSD)` : ''),
          code,
        );
      }),
    };
  },
};

/** CHK-S3-02: CMP có FR hoặc NFR gán tới, hoặc là hạ tầng dùng chung có ADR tồn tại. */
const chk02: CheckDefinition = {
  ...one('CHK-S3-02', 'block'),
  run: (snap, ctx) => {
    const view = viewOf(snap);
    const stats = assignmentStats(
      assignmentOf(snap),
      view.cmps.map((c) => c.row),
      ctx.currentPhase,
      view.adrCodes,
    );
    const empty = new Set(stats.emptyComponents);
    return {
      violations: view.cmps
        .filter(({ row }) => empty.has(row.code))
        .map(({ file, row }) =>
          v(
            file,
            row.line,
            row.kind === 'shared'
              ? `${row.code} là hạ tầng dùng chung nhưng cột ADR không có mã ADR tồn tại, và chưa có FR, NFR nào gán tới`
              : `${row.code} chưa có FR, NFR nào gán tới, cũng không phải hạ tầng dùng chung có ADR`,
            row.code,
          ),
        ),
    };
  },
};

// ---------------------------------------------------------------- đặc tả API (CHK-S3-03, 04)

/** Ngữ cảnh mã có thật cho bộ quy tắc của CHK-S3-03. */
export function apiSpecContext(snap: GateSnapshot): ApiSpecContext {
  const view = viewOf(snap);
  return {
    cmpCodes: view.cmpCodes,
    adrCodes: view.adrCodes,
    errCodes: srsErrorCodes(view.srs.map((f) => textOf(snap, f))),
    dddDocIds: new Set(
      view.ddd.flatMap((f) => [f.meta.id, dddDocIdOf(f.path)].filter((x) => x !== undefined)),
    ),
  };
}

// ---------------------------------------------------------------- bảng gán sinh ra (CHK-S3-03)

/** Cột của bảng "Yêu cầu của từng CMP" (`renderCmpTable`). */
const CMP_REQ = {
  cmp: /^cmp$/i,
  count: /^(số fr|fr count|number of frs)$/i,
};

const isFrTable = (t: PlainTable) =>
  columnOf(t.header, FR_ASSIGN.fr) >= 0 && columnOf(t.header, FR_ASSIGN.main) >= 0;
const isCmpReqTable = (t: PlainTable) =>
  columnOf(t.header, CMP_REQ.cmp) >= 0 && columnOf(t.header, CMP_REQ.count) >= 0;

/** Một chỗ bảng gán trong văn bản TSD khác đầu ra của bộ sinh. */
export interface AssignmentDrift {
  /** Bảng gán FR, hoặc bảng "Yêu cầu của từng CMP". */
  readonly table: 'FR' | 'CMP';
  /** Mã FR hoặc CMP của dòng; rỗng khi cả bảng thiếu hoặc tiêu đề khác. */
  readonly code: string;
  readonly file?: DocumentFile;
  readonly line?: number;
  readonly reason: string;
}

const TABLE_NAME = { FR: 'bảng gán FR', CMP: 'bảng "Yêu cầu của từng CMP"' } as const;

function tableDrift(
  table: 'FR' | 'CMP',
  generated: string,
  have: readonly { file: DocumentFile; t: PlainTable }[],
  key: RegExp,
): AssignmentDrift[] {
  const name = TABLE_NAME[table];
  const want = allTables(generated);
  const header = want[0]?.header ?? [];
  const rows = new Map(want.flatMap((t) => t.rows).map((r) => [r.cells[0] ?? '', r.cells]));
  const first = have[0];
  if (!first)
    return rows.size === 0
      ? []
      : [{ table, code: '', reason: `TSD chưa có ${name} do bộ sinh viết từ quy tắc gán` }];
  const out: AssignmentDrift[] = [];
  const seen = new Set<string>();
  for (const { file, t } of have) {
    if (t.header.join('|') !== header.join('|'))
      out.push({
        table,
        code: '',
        file,
        line: t.line,
        reason: `tiêu đề ${name} khác đầu ra của bộ sinh: ${t.header.join(' | ')}`,
      });
    const ki = Math.max(columnOf(t.header, key), 0);
    for (const r of t.rows) {
      const code = r.cells[ki] ?? '';
      const at = { table, code, file, line: r.line };
      const cells = rows.get(code);
      if (seen.has(code)) out.push({ ...at, reason: `${name}: dòng ${code} lặp lại` });
      else if (!cells)
        out.push({ ...at, reason: `${name}: dòng ${code} không có trong đầu ra của bộ sinh` });
      else {
        const diff = header.flatMap((h, i) =>
          (r.cells[i] ?? '') === (cells[i] ?? '')
            ? []
            : [`${h} "${r.cells[i] ?? ''}", bộ sinh "${cells[i] ?? ''}"`],
        );
        if (diff.length > 0)
          out.push({
            ...at,
            reason: `${name}: dòng ${code} khác đầu ra của bộ sinh: ${diff.join('; ')}`,
          });
      }
      seen.add(code);
    }
  }
  for (const code of rows.keys())
    if (!seen.has(code))
      out.push({
        table,
        code,
        file: first.file,
        line: first.t.line,
        reason: `${name}: thiếu dòng ${code} của đầu ra của bộ sinh`,
      });
  return out;
}

/**
 * Chỗ bảng gán trong văn bản TSD ngôn ngữ gốc khác đầu ra của bộ sinh khi có quy tắc gán (mục 5.3, 5.5
 * của DDD-03): bảng gán FR (`renderFrTable`) và bảng "Yêu cầu của từng CMP" (`renderCmpTable`), tính từ
 * dòng gán theo `rules`. Tệp bảng gán không có cặp dòng GEN nên so theo ô của từng dòng, khóa là mã FR
 * hoặc CMP: dòng khác, thiếu, thừa hoặc lặp lại; tiêu đề khác; bảng chưa có. Câu thống kê ở phần đầu
 * của tệp (từ `assign-head.md`) không so, vì phần đầu không nằm trong ảnh chụp.
 */
export function assignmentDrift(snap: GateSnapshot, rules: AssignmentRules): AssignmentDrift[] {
  const view = viewOf(snap);
  const rows = assignmentOf(snap, rules);
  const tables = view.tsd.flatMap((file) =>
    allTables(textOf(snap, file)).map((t) => ({ file, t })),
  );
  return [
    ...tableDrift(
      'FR',
      renderFrTable(rows),
      tables.filter((x) => isFrTable(x.t)),
      FR_ASSIGN.fr,
    ),
    ...tableDrift(
      'CMP',
      renderCmpTable(
        rows,
        view.cmps.map((c) => c.row),
      ),
      tables.filter((x) => isCmpReqTable(x.t)),
      CMP_REQ.cmp,
    ),
  ];
}

const specProblem = (file: string, p: ApiProblem) =>
  v(undefined, undefined, `${file}, ${p.pointer || '/'}: [${p.rule}] ${p.message}`, p.code);

/** Tệp đặc tả không đọc được: ERR-S3-03 kèm dòng của lỗi đọc khi bộ đọc YAML có (DEF-P4-045). */
const unreadable = (file: string, r: Result<unknown>) => {
  if (r.ok) return undefined;
  const n = Number(r.error.params['line']);
  const line = Number.isInteger(n) && n > 0 ? n : undefined;
  const at = line === undefined ? '' : `, dòng ${line}`;
  return v(
    undefined,
    line,
    `${file} không đọc được (ERR-S3-03)${at}: ${String(r.error.params['reason'] ?? r.error.code)}`,
    'ERR-S3-03',
  );
};

/**
 * CHK-S3-03: bộ quy tắc ở mục 6.4 của DDD tổng quan trên `openapi.yaml` và `integrations.yaml`
 * (`checkOpenApi`, `checkIntegrations`), và đầu ra của bộ sinh bằng nội dung trong repo
 * (`generatedDrift`: khối GEN của tệp DDD ngôn ngữ gốc và `openapi.yaml`; `assignmentDrift`: bảng gán
 * trong TSD khi có quy tắc gán). Bản dịch của tệp DDD không được sinh lại: bảng sinh ra là văn bản, được
 * dịch như phần còn lại.
 */
const chk03: CheckDefinition = {
  ...one('CHK-S3-03', 'block'),
  run: (snap) => {
    const out: Violation[] = assignmentViolations(snap);
    const ctx = apiSpecContext(snap);
    const oasText = snap.texts.get(API_SPEC_FILES.openapi);
    let openapi: unknown;
    let oasUnreadable = false;
    if (oasText !== undefined) {
      const parsed = parseOpenApi(oasText, API_SPEC_FILES.openapi);
      const bad = unreadable(API_SPEC_FILES.openapi, parsed);
      oasUnreadable = bad !== undefined;
      if (bad) out.push(bad);
      else if (parsed.ok) {
        openapi = parsed.value;
        for (const p of checkOpenApi(openapi, ctx)) out.push(specProblem('openapi.yaml', p));
      }
    }
    const intText = snap.texts.get(API_SPEC_FILES.integrations);
    if (intText !== undefined) {
      const parsed = parseYamlValue(intText, API_SPEC_FILES.integrations);
      const bad = unreadable(API_SPEC_FILES.integrations, parsed);
      if (bad) out.push(bad);
      else if (parsed.ok)
        for (const p of checkIntegrations(parsed.value, {
          ...ctx,
          ...(openapi === undefined ? {} : { openapi }),
        }))
          out.push(specProblem('integrations.yaml', p));
    }
    // Phần sinh: chạy lại bộ sinh trên ảnh chụp và so với văn bản trong repo.
    if (!snap.data.has(DDD_FILES.entities) && !snap.data.has(DDD_FILES.endpoints)) {
      out.push(
        v(
          undefined,
          undefined,
          `Chưa có ${DDD_FILES.entities}, ${DDD_FILES.endpoints}: không chạy được bộ sinh để so với ${API_SPEC_FILES.openapi} và bảng sinh trong DDD`,
        ),
      );
      return { violations: out };
    }
    const data = ddData(snap.data);
    if (!data.ok) {
      const p = data.error.params;
      out.push(
        v(
          undefined,
          undefined,
          `Dữ liệu nguồn của bộ sinh sai (${String(p['file'] ?? '')} ${String(p['path'] ?? '')}): ${String(p['reason'] ?? data.error.code)}`,
          data.error.code,
        ),
      );
      return { violations: out };
    }
    const config = generatorConfig(snap.data.get(GENERATOR_CONFIG_FILE));
    if (!config.ok) {
      const p = config.error.params;
      out.push(
        v(
          undefined,
          undefined,
          `Cấu hình bộ sinh sai (${GENERATOR_CONFIG_FILE} ${String(p['path'] ?? '')}): ${String(p['reason'] ?? config.error.code)}`,
          config.error.code,
        ),
      );
      return { violations: out };
    }
    const dddFiles = viewOf(snap).ddd;
    const byPath = new Map(dddFiles.map((f) => [f.path, f]));
    const texts = new Map(dddFiles.map((f) => [f.path, textOf(snap, f)]));
    const generated = generate({ ...data.value, texts, config: config.value });
    for (const d of generatedDrift(snap.texts, generated)) {
      // Tệp không đọc được đã là một vi phạm ERR-S3-03 ở trên.
      if (oasUnreadable && d.path === API_SPEC_FILES.openapi) continue;
      const file = byPath.get(d.path);
      out.push(
        file
          ? v(file, d.line, `${d.reason} (sửa tay, hoặc chưa chạy lại bộ sinh)`)
          : v(undefined, undefined, `${d.path}: ${d.reason}`),
      );
    }
    return { violations: out };
  },
};

/** Phần bảng gán của CHK-S3-03: quy tắc gán sai lược đồ, hoặc bảng trong TSD lệch đầu ra của bộ sinh. */
function assignmentViolations(snap: GateSnapshot): Violation[] {
  const raw = snap.data.get(S3_FILES.rules);
  if (raw === undefined) return [];
  const rules = validateRules(raw, { file: S3_FILES.rules });
  if (!rules.ok) {
    const p = rules.error.params;
    return [
      v(
        undefined,
        undefined,
        `Dữ liệu nguồn của bộ sinh sai (${S3_FILES.rules} ${String(p['path'] ?? '')}): ${String(p['reason'] ?? rules.error.code)}`,
        rules.error.code,
      ),
    ];
  }
  return assignmentDrift(snap, rules.value).map((d) =>
    v(
      d.file,
      d.line,
      `${d.reason} (sửa tay, hoặc chưa chạy lại bộ sinh)`,
      d.code === '' ? undefined : d.code,
    ),
  );
}

const DIFF_TEXT: Readonly<Record<string, (d: ApiDiff) => string>> = {
  'operation/missing_in_ddd': (d) =>
    d.name === d.api
      ? `${d.api} chưa có đặc tả chi tiết (không có hợp đồng x-srs-api: ${d.api} trong integrations.yaml)`
      : `${d.api}: thao tác "${d.name}" của SRS không có trong DDD`,
  'operation/extra_in_ddd': (d) => `${d.api}: thao tác ${d.name} của DDD không có trong SRS`,
  'field/missing_in_ddd': (d) => `${d.api}: thiếu trường "${d.name}" của SRS trong DDD`,
  'field/extra_in_ddd': (d) =>
    `${d.api}: trường thừa ${d.dddValue ?? d.name}${d.operation ? ` ở ${d.operation}` : ''} (không có x-srs-field, không là trường kỹ thuật có ADR)`,
  'field/type': (d) =>
    `${d.api}: trường "${d.name}" khác kiểu: SRS ${d.srsValue ?? ''}, DDD ${d.dddValue ?? ''}`,
  'field/required': (d) =>
    `${d.api}: trường "${d.name}" khác tính bắt buộc: SRS ${d.srsValue ?? ''}, DDD ${d.dddValue ?? ''}`,
  'error/missing_in_ddd': (d) => `${d.api}: mã lỗi ${d.name} có ở SRS nhưng DDD không có`,
  'error/extra_in_ddd': (d) => `${d.api}: mã lỗi ${d.name} có ở DDD nhưng SRS không ghi`,
};

/** Thông báo của một khác biệt API. */
export function apiDiffMessage(d: ApiDiff): string {
  const f = DIFF_TEXT[`${d.subject}/${d.attribute}`];
  return f ? f(d) : `${d.api}: ${d.subject} ${d.name} ${d.attribute}`;
}

/** Khác biệt API của ảnh chụp ở pha `phase` (CHK-S3-04, SCR-45). */
export function apiDiffsOf(snap: GateSnapshot, phase: number): ApiDiff[] {
  const view = viewOf(snap);
  const intText = snap.texts.get(API_SPEC_FILES.integrations);
  let doc: IntegrationsDoc = { contractVersion: '', schemaDialect: '', contracts: [] };
  if (intText !== undefined) {
    const parsed = parseIntegrations(intText, API_SPEC_FILES.integrations);
    if (!parsed.ok)
      throw new Error(
        `${API_SPEC_FILES.integrations} không đọc được (ERR-S3-03), không chạy đối chiếu; xem CHK-S3-03`,
      );
    doc = parsed.value;
  }
  const apis = srsApis(view.srs.map((f) => textOf(snap, f)));
  return compareApiSpec(
    apisInPhase(
      apis,
      view.reqs.map((r) => r.row),
      phase,
    ),
    doc,
    { adrCodes: view.adrCodes },
  );
}

/** CHK-S3-04: `compareApiSpec` rỗng với API của SRS có FR liên quan thuộc pha hiện tại. */
const chk04: CheckDefinition = {
  ...one('CHK-S3-04', 'block'),
  run: (snap, ctx) => {
    const view = viewOf(snap);
    const declaredAt = new Map<string, { file: DocumentFile; line: number }>();
    for (const file of view.srs)
      for (const d of file.parsed.declarations)
        if (d.kind === 'API' && !declaredAt.has(d.code))
          declaredAt.set(d.code, { file, line: d.line });
    return {
      violations: apiDiffsOf(snap, ctx.currentPhase).map((d) => {
        const at = declaredAt.get(d.api);
        return v(at?.file, at?.line, apiDiffMessage(d), d.api);
      }),
    };
  },
};

// ---------------------------------------------------------------- công nghệ, NFR, ràng buộc

/** CHK-S3-05: dòng bảng công nghệ có phiên bản, giấy phép, và ADR tồn tại. */
const chk05: CheckDefinition = {
  ...one('CHK-S3-05', 'block'),
  run: (snap) => {
    const view = viewOf(snap);
    const out: Violation[] = [];
    for (const { file, row } of view.tech) {
      const problems: string[] = [];
      if (isBlankCell(row.version)) problems.push('thiếu phiên bản');
      if (isBlankCell(row.license)) problems.push('thiếu giấy phép');
      const unknown = row.adrs.filter((a) => !view.adrCodes.has(a));
      if (row.adrs.length === 0) problems.push('cột ADR không có mã ADR');
      else if (unknown.length === row.adrs.length)
        problems.push(`ADR ${unknown.join(', ')} không có trong sổ ADR`);
      if (problems.length > 0) out.push(v(file, row.line, `${row.name}: ${problems.join('; ')}`));
    }
    return { violations: out };
  },
};

/**
 * NFR còn hiệu lực, mỗi NFR kèm ADR còn hiệu lực ghi NFR đó là liên quan và cách đáp ứng ở bảng gán
 * NFR (đầu vào của CHK-S3-06 và của tác tử review ở CHK-S3-11).
 */
export interface NfrCoverage {
  readonly nfr: string;
  readonly adrs: readonly string[];
  readonly how: readonly string[];
}

export function nfrCoverage(snap: GateSnapshot): NfrCoverage[] {
  const view = viewOf(snap);
  const status = new Map(view.adrRows.map((a) => [a.row.code, a.row.status]));
  const live = (code: string) => status.get(code) !== 'superseded';
  const adrsOf = new Map<string, Set<string>>();
  const add = (nfr: string, adr: string) => {
    const s = adrsOf.get(nfr) ?? new Set<string>();
    s.add(adr);
    adrsOf.set(nfr, s);
  };
  for (const { row } of view.adrRows)
    if (live(row.code)) for (const n of row.nfrs) add(n, row.code);
  for (const { row } of view.adrDetails)
    if (live(row.code) && row.nfrs) for (const n of codesIn('NFR', row.nfrs)) add(n, row.code);
  return view.reqs
    .filter(({ row }) => row.kind === 'NFR' && !view.inactive.has(row.code))
    .map(({ row }) => ({
      nfr: row.code,
      adrs: [...(adrsOf.get(row.code) ?? [])].sort(),
      how: view.nfrRows
        .filter((r) => r.row.nfr === row.code && !isBlankCell(r.row.how))
        .map((r) => r.row.how),
    }));
}

/** CHK-S3-06: NFR có ADR còn hiệu lực ghi là liên quan, hoặc dòng gán NFR có cách đáp ứng. */
const chk06: CheckDefinition = {
  ...one('CHK-S3-06', 'block'),
  run: (snap) => {
    const where = new Map(viewOf(snap).reqs.map((r) => [r.row.code, r]));
    return {
      violations: nfrCoverage(snap)
        .filter((c) => c.adrs.length === 0 && c.how.length === 0)
        .map((c) => {
          const at = where.get(c.nfr);
          return v(
            at?.docId,
            at?.row.line,
            `${c.nfr} chưa có ADR còn hiệu lực ghi là NFR liên quan, cũng chưa có cách đáp ứng ở bảng gán NFR`,
            c.nfr,
          );
        }),
    };
  },
};

/** CHK-S3-07: không tên nào của bảng công nghệ trùng (sau chuẩn hóa) với dòng `must_not_use`. */
const chk07: CheckDefinition = {
  ...one('CHK-S3-07', 'block'),
  run: (snap) => {
    const { constraints } = dataOf(snap);
    const out: Violation[] = [];
    for (const { file, row } of viewOf(snap).tech)
      if (forbiddenNames(constraints, [row.name]).length > 0)
        out.push(
          v(
            file,
            row.line,
            `Công nghệ "${row.name}" thuộc danh sách không được dùng của ràng buộc kỹ thuật`,
          ),
        );
    return { violations: out };
  },
};

// ---------------------------------------------------------------- sơ đồ (CHK-S3-08)

/** Chỉ thị `sdlc:diagram` của các tệp DDD ngôn ngữ gốc (hoặc của `files`). */
function diagramsOf(snap: GateSnapshot, type?: DiagramType, files = viewOf(snap).ddd) {
  return files.flatMap((file) =>
    file.parsed.diagrams
      .filter((d) => type === undefined || d.type === type)
      .map((d) => ({ file, d })),
  );
}

/** UC của SRS kèm pha nhỏ nhất của FR liên quan (`undefined` khi không FR nào đọc được pha). */
export function ucPhases(snap: GateSnapshot): {
  code: string;
  phase?: number;
  file: DocumentFile;
  line: number;
}[] {
  const view = viewOf(snap);
  const phaseOf = new Map(view.reqs.map((r) => [r.row.code, r.row.phase]));
  const out: { code: string; phase?: number; file: DocumentFile; line: number }[] = [];
  const seen = new Set<string>();
  for (const file of view.srs)
    for (const d of file.parsed.declarations) {
      if (d.kind !== 'UC' || seen.has(d.code)) continue;
      seen.add(d.code);
      const phases = file.parsed.references
        .filter((r) => r.from === d.code && r.code.startsWith('FR-'))
        .flatMap((r) => {
          const p = phaseOf.get(r.code);
          return p === undefined ? [] : [p];
        });
      const phase = phases.length > 0 ? Math.min(...phases) : d.phase;
      out.push({ code: d.code, ...(phase === undefined ? {} : { phase }), file, line: d.line });
    }
  return out;
}

/**
 * CHK-S3-08: mỗi UC còn hiệu lực của SRS có pha nhỏ hơn hoặc bằng pha hiện tại (pha nhỏ nhất của FR
 * liên quan; không đọc được thì vẫn xét) có đúng một `sdlc:diagram type=sequence ref=<mã UC>` trong DDD;
 * mỗi đối tượng của `stateful-objects.yaml` thuộc pha có ít nhất một `type=state ref=<tên>`. Chưa có
 * `stateful-objects.yaml` là một vi phạm: không có danh sách đã duyệt thì không kiểm được sơ đồ trạng
 * thái, và cổng không được qua bằng cách bỏ tệp đầu vào.
 */
const chk08: CheckDefinition = {
  ...one('CHK-S3-08', 'block'),
  run: (snap: GateSnapshot, ctx: CheckContext) => {
    const objects = must(statefulObjectsFrom(snap.data));
    const inactive = viewOf(snap).inactive;
    const sequences = diagramsOf(snap, 'sequence');
    const out: Violation[] = [];
    for (const uc of ucPhases(snap)) {
      if (inactive.has(uc.code) || (uc.phase !== undefined && uc.phase > ctx.currentPhase))
        continue;
      const found = sequences.filter((s) => s.d.ref.trim() === uc.code);
      if (found.length === 0)
        out.push(v(uc.file, uc.line, `${uc.code} chưa có sơ đồ tuần tự trong DDD`, uc.code));
      else if (found.length > 1)
        out.push(
          v(
            found[1]?.file,
            found[1]?.d.line,
            `${uc.code} có ${found.length} sơ đồ tuần tự trong DDD; cần đúng một`,
            uc.code,
          ),
        );
    }
    if (objects === undefined)
      out.push(
        v(
          undefined,
          undefined,
          `Chưa có danh sách đối tượng có trạng thái (${STATEFUL_OBJECTS_FILE}, do tác tử lập từ sơ đồ và bảng trạng thái của SRS, người soạn duyệt): chưa kiểm được sơ đồ trạng thái trong DDD`,
        ),
      );
    const states = new Set(diagramsOf(snap, 'state').map((s) => normName(s.d.ref)));
    for (const o of objects ?? []) {
      if (o.phase !== undefined && o.phase > ctx.currentPhase) continue;
      if (!states.has(normName(o.name)))
        out.push(
          v(
            undefined,
            undefined,
            `Đối tượng có trạng thái "${o.name}"${o.source ? ` (${o.source})` : ''} chưa có sơ đồ trạng thái trong DDD (sdlc:diagram type=state ref=${o.name})`,
          ),
        );
    }
    return { violations: out };
  },
};

// ---------------------------------------------------------------- thực thể (CHK-S3-09)

const NAME = /[A-Z][A-Za-z0-9]*/g;

/**
 * Thực thể được điểm cuối tham chiếu: tên ở đầu vào, đầu ra (kể cả `Tên[]`, `list:Tên`, `ref:Tên`),
 * thực thể của luồng sự kiện (`sse`), rồi lan theo kiểu thuộc tính của thực thể đã được tham chiếu
 * (giống `$ref` của `openapi.yaml`).
 */
export function referencedEntities(data: DddData): Set<string> {
  const names = new Set(data.entities.map((e) => e.name));
  const out = new Set<string>();
  const take = (s: string | undefined) => {
    for (const m of (s ?? '').match(NAME) ?? []) if (names.has(m)) out.add(m);
  };
  for (const ep of data.endpoints) {
    take(ep.input);
    take(ep.output);
    if (ep.output?.trim() === 'sse' && names.has(SSE_EVENT_ENTITY)) out.add(SSE_EVENT_ENTITY);
  }
  const byName = new Map(data.entities.map((e) => [e.name, e]));
  const queue = [...out];
  while (queue.length > 0) {
    const e = byName.get(queue.pop() ?? '');
    for (const f of e?.fields ?? [])
      for (const m of f.type.match(NAME) ?? [])
        if (names.has(m) && !out.has(m)) {
          out.add(m);
          queue.push(m);
        }
  }
  return out;
}

/** CHK-S3-09: thực thể có CMP quản lý tồn tại, hoặc được một điểm cuối tham chiếu. */
const chk09: CheckDefinition = {
  ...one('CHK-S3-09', 'block'),
  run: (snap) => {
    const data = dddOf(snap);
    const view = viewOf(snap);
    const used = referencedEntities(data);
    const fileOf = new Map(
      view.ddd.flatMap((f) => {
        const id = dddDocIdOf(f.path);
        return id === undefined ? [] : [[id, f] as const];
      }),
    );
    return {
      violations: data.entities
        .filter((e) => !view.cmpCodes.has(e.cmp) && !used.has(e.name))
        .map((e) =>
          v(
            fileOf.get(e.doc),
            undefined,
            `Thực thể ${e.name}: ${e.cmp} không có trong TSD và không điểm cuối nào tham chiếu (${DDD_FILES.entities})`,
          ),
        ),
    };
  },
};

// ---------------------------------------------------------------- gắn cờ, thống kê

/**
 * CHK-S3-10 (gắn cờ): dòng bảng mối đe dọa có cột biện pháp không trống; giá trị là số mối đe dọa giao
 * cho tác tử review.
 */
const chk10: CheckDefinition = {
  ...one('CHK-S3-10', 'flag'),
  run: (snap) => {
    const threats = viewOf(snap).threats;
    return {
      violations: threats
        .filter(({ row }) => isBlankCell(row.mitigation))
        .map(({ file, row }) =>
          v(
            file,
            row.line,
            `Mối đe dọa ${row.no ? `${row.no} ` : ''}"${row.threat}" chưa có biện pháp`,
          ),
        ),
      value: String(threats.length),
    };
  },
};

/** CHK-S3-11 (gắn cờ): tác tử review xét từng NFR kèm ADR và cách đáp ứng; ở đây đếm số NFR. */
const chk11: CheckDefinition = {
  ...one('CHK-S3-11', 'flag'),
  run: (snap) => ({ violations: [], value: String(nfrCoverage(snap).length) }),
};

/** Số liệu thống kê của CHK-S3-12. */
export interface S3Stats {
  readonly adrByStatus: Readonly<Record<(typeof ADR_STATUSES)[number] | 'unknown', number>>;
  readonly cmps: number;
  readonly technologies: number;
  readonly entities: number;
  readonly endpoints: number;
  readonly diagramsByType: Readonly<Record<string, number>>;
}

export function s3Stats(snap: GateSnapshot): S3Stats {
  const view = viewOf(snap);
  const data = dddOf(snap);
  const adrByStatus = { proposed: 0, chosen: 0, superseded: 0, unknown: 0 };
  for (const { row } of view.adrRows) adrByStatus[row.status ?? 'unknown'] += 1;
  const diagramsByType: Record<string, number> = {};
  // Tài liệu của cổng 3 là TSD và DDD: đếm sơ đồ của cả hai (sơ đồ 3 mức nằm ở TSD).
  for (const { d } of diagramsOf(snap, undefined, [...view.tsd, ...view.ddd]))
    diagramsByType[d.type] = (diagramsByType[d.type] ?? 0) + 1;
  return {
    adrByStatus,
    cmps: view.cmpCodes.size,
    technologies: view.tech.length,
    entities: data.entities.length,
    endpoints: data.endpoints.length,
    diagramsByType,
  };
}

/**
 * CHK-S3-12 (thống kê): ADR theo trạng thái, số CMP, công nghệ, thực thể, điểm cuối, sơ đồ theo loại
 * (TSD và DDD).
 */
const chk12: CheckDefinition = {
  ...one('CHK-S3-12', 'stat'),
  run: (snap) => {
    const s = s3Stats(snap);
    const label = ADR_STATUS_LABEL.vi;
    const adr =
      ADR_STATUSES.map((k) => `${label[k]} ${s.adrByStatus[k]}`).join(', ') +
      (s.adrByStatus.unknown > 0 ? `, không rõ ${s.adrByStatus.unknown}` : '');
    const diagrams = Object.entries(s.diagramsByType)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([t, n]) => `${t} ${n}`)
      .join(', ');
    return {
      violations: [],
      value:
        `ADR: ${adr}; CMP ${s.cmps}; công nghệ ${s.technologies}; thực thể ${s.entities}; ` +
        `điểm cuối ${s.endpoints}; sơ đồ: ${diagrams === '' ? '(không có)' : diagrams}`,
    };
  },
};

/** 12 CHK-S3 của cổng 3. */
export const S3_CHECKS: readonly CheckDefinition[] = [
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
  chk12,
];
