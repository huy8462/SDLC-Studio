/**
 * Kiểm định dạng đặc tả API và đối chiếu API với SRS (mục 6.4, 6.5 của DDD tổng quan; mục 5.4 của
 * DDD-03; BR-S3-03, BR-S3-21, ERR-S3-03; TSK-092). Mọi hàm là hàm thuần trên giá trị đã đọc.
 *
 * `checkOpenApi` thực hiện ba điều kiện của CHK-S3-03 trên `openapi.yaml`; `checkIntegrations` thực
 * hiện điều kiện của `integrations.yaml`; `srsApis` đọc khai báo API của SRS; `compareApiSpec` trả
 * từng khác biệt thành một `ApiDiff`.
 *
 * Thay thế so với thiết kế đã ký (đề nghị ghi vào yêu cầu thay đổi số 14): điều kiện 1 ("đọc được
 * theo lược đồ gốc của OpenAPI 3.1") và điều kiện 2 ("bộ quy tắc `spectral:oas` không có lỗi mức
 * `error`") không dùng Spectral, vì sản phẩm không thêm thư viện phụ thuộc. Thay vào đó là bộ kiểm
 * cấu trúc tự viết, đặt tên theo quy tắc tương ứng của Spectral:
 * - `oas3-schema`: `openapi` là 3.1.x; `info.title`, `info.version` là chuỗi không rỗng; `paths` là
 *   đối tượng, khóa bắt đầu bằng `/`, mỗi mục đường dẫn chỉ có phương thức HTTP hợp lệ và trường của
 *   Path Item; mỗi thao tác có `responses` không rỗng với mã phản hồi hợp lệ và `description`; tham số
 *   có `name`, `in` hợp lệ, `schema` hoặc `content`; thân yêu cầu có `content`.
 * - `invalid-ref`: mọi `$ref` trỏ tới một nút có thật trong cùng tệp.
 * - `path-params`: tham số trong mẫu đường dẫn được khai báo là tham số `in: path` bắt buộc, và
 *   ngược lại; không có hai đường dẫn tương đương.
 * - `operation-operationId-unique`, `operation-parameters` (không trùng `name` và `in`), `array-items`
 *   (lược đồ kiểu mảng có `items`).
 * Các quy tắc khác của `spectral:oas` (ví dụ trong `example`, biến của `servers`, quy tắc mức cảnh báo)
 * chưa có.
 *
 * Cách hiểu `sdlc-errors` (theo bảng mã phản hồi ở mục 7 của DDD tổng quan và `gen.py`): mỗi mã trong
 * `x-errors` có phản hồi theo mã HTTP của nó (`errorStatus` của bộ sinh) dùng lược đồ `Error`:
 * ERR-PRJ-05 là 403 (phản hồi chung `Forbidden`), ERR-DOC-02, ERR-GAT-07, ERR-AIC-06 là 409, mọi mã
 * khác là 422. Thao tác chỉ có mã 403 hoặc 409 thì không cần phản hồi 422.
 *
 * Cách hiểu `sdlc-schema-ref`: thân dạng "đối tượng có tên" là lược đồ viết tại chỗ có `title` (hoặc
 * mảng có phần tử như vậy); thân viết tại chỗ không có tên (đầu vào, đầu ra dạng `{a, b}` của
 * `endpoints.yaml`) không bắt buộc dùng `$ref`. "Được tham chiếu" tính mọi `$ref` trong tệp, trừ
 * `$ref` của lược đồ tới chính nó.
 *
 * Phần thêm so với mục 6.4, 6.5: `checkIntegrations` kiểm cả `$ref` (`#/definitions/...` và
 * `openapi.yaml#/...`). Đối chiếu: tên trường SRS chỉ so với thuộc tính cùng phía (đầu vào với đầu
 * vào); dòng "Thao tác" của SRS (API-02) so với `x-srs-field` ở cấp thao tác; dòng mã lỗi "Như API-nn"
 * lấy mã lỗi của API đó; API không có dòng mã lỗi thì tập mã lỗi SRS là các mã ERR ghi ở các dòng khác
 * của API (ví dụ dòng mã thoát của API-03).
 */
import {
  allTables,
  columnOf,
  declaredTables,
  isBlankCell,
  proseMask,
} from '@sdlc-studio/core/docstore';
import { compileSchema, err, ok, parseYamlValue, type Result } from '@sdlc-studio/core/kernel';

import { errorStatus } from './generate.js';
import type { ApiDiff } from './model.js';
import type { SrsReq } from './tsd.js';

// ---------------------------------------------------------------- kiểu chung

/** Quy tắc của CHK-S3-03, theo thứ tự báo cáo. */
export const API_RULES = [
  'oas3-schema',
  'invalid-ref',
  'path-params',
  'operation-operationId-unique',
  'operation-parameters',
  'array-items',
  'sdlc-operation-id',
  'sdlc-owner',
  'sdlc-errors',
  'sdlc-schema-ref',
  'integrations-schema',
  'sdlc-srs-api',
  'sdlc-technical-field',
] as const;

export type ApiRule = (typeof API_RULES)[number];

/** Một vi phạm quy tắc định dạng: quy tắc, vị trí dạng `paths./x.get`, thông báo, mã liên quan. */
export interface ApiProblem {
  readonly rule: ApiRule;
  readonly pointer: string;
  readonly message: string;
  readonly code?: string;
}

/** Mã có thật trong bộ tài liệu, để kiểm tham chiếu. */
export interface ApiSpecContext {
  /** Mã CMP của TSD. */
  readonly cmpCodes: ReadonlySet<string>;
  /** Mã tài liệu DDD, ví dụ `DDD-03`. */
  readonly dddDocIds: ReadonlySet<string>;
  /** Mã ADR của sổ ADR. */
  readonly adrCodes: ReadonlySet<string>;
  /** Mã ERR khai báo trong SRS. */
  readonly errCodes: ReadonlySet<string>;
  /** `openapi.yaml` đã đọc: khi có, `checkIntegrations` kiểm cả `$ref` tới `openapi.yaml#/...`. */
  readonly openapi?: unknown;
}

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const at = (...segs: readonly (string | number)[]) => segs.join('.');

function problem(rule: ApiRule, pointer: string, message: string, code?: string): ApiProblem {
  return code === undefined ? { rule, pointer, message } : { rule, pointer, message, code };
}

/** Sắp vi phạm theo thứ tự quy tắc trong `API_RULES`, giữ thứ tự gặp trong tệp. */
const byRule = (out: readonly ApiProblem[]) =>
  API_RULES.flatMap((r) => out.filter((p) => p.rule === r));

/** Nút tại `$ref` cục bộ (`#/a/b`); không có thì `undefined`. */
export function resolveRef(doc: unknown, ref: string): unknown {
  if (ref === '#') return doc;
  if (!ref.startsWith('#/')) return undefined;
  let node: unknown = doc;
  for (const raw of ref.slice(2).split('/')) {
    let seg: string;
    try {
      seg = decodeURIComponent(raw).replaceAll('~1', '/').replaceAll('~0', '~');
    } catch {
      return undefined;
    }
    if (Array.isArray(node)) node = node[Number(seg)];
    else if (isObj(node) && Object.hasOwn(node, seg)) node = node[seg];
    else return undefined;
  }
  return node;
}

/** Duyệt mọi nút; `visit` nhận nút và đường đi tới nó. */
function walk(
  node: unknown,
  path: readonly (string | number)[],
  visit: (n: unknown, path: readonly (string | number)[]) => void,
): void {
  visit(node, path);
  if (Array.isArray(node)) node.forEach((v, i) => walk(v, [...path, i], visit));
  else if (isObj(node)) for (const [k, v] of Object.entries(node)) walk(v, [...path, k], visit);
}

/** Nút `$ref` thì trả nút được trỏ tới (một lần), không thì giữ nguyên. */
const deref = (doc: unknown, v: unknown): unknown =>
  isObj(v) && typeof v.$ref === 'string' ? resolveRef(doc, v.$ref) : v;

// ---------------------------------------------------------------- mã lỗi

/** Mẫu mã lỗi của `x-errors` (`ERR-<nhóm>-<nn>`). */
export const ERR_CODE = /^ERR-[A-Z0-9]+-\d{2}$/;
const ERROR_SCHEMA_REF = '#/components/schemas/Error';

// ---------------------------------------------------------------- openapi.yaml

const METHODS = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'] as const;
const PATH_ITEM_FIELDS = new Set(['$ref', 'summary', 'description', 'servers', 'parameters']);
const PARAM_IN = new Set(['query', 'header', 'path', 'cookie']);
const STATUS = /^([1-5](\d\d|XX)|default)$/;
const CAMEL = /^[a-z][a-zA-Z0-9]*$/;
/** Khóa mà nội dung bên dưới là dữ liệu, không phải lược đồ. */
const DATA_KEYS = new Set(['example', 'examples', 'default', 'enum', 'const']);

interface Param {
  readonly name: string;
  readonly in: string;
  readonly required: boolean;
  readonly pointer: string;
}

/** Tham số đã giải `$ref`; tham số sai dạng ghi vào `out`. */
function readParams(doc: Obj, list: unknown, base: string, out: ApiProblem[]): Param[] {
  if (list === undefined) return [];
  if (!Array.isArray(list)) {
    out.push(problem('oas3-schema', base, '`parameters` phải là danh sách'));
    return [];
  }
  const params: Param[] = [];
  list.forEach((raw, i) => {
    const p = deref(doc, raw);
    const pointer = at(base, i);
    if (!isObj(p)) return; // `$ref` hỏng đã được báo ở invalid-ref
    if (!isText(p.name) || typeof p.in !== 'string' || !PARAM_IN.has(p.in)) {
      out.push(
        problem(
          'oas3-schema',
          pointer,
          'Tham số phải có `name` và `in` là query, header, path hoặc cookie',
        ),
      );
      return;
    }
    if (p.schema === undefined && p.content === undefined)
      out.push(
        problem('oas3-schema', pointer, `Tham số "${p.name}" thiếu \`schema\` hoặc \`content\``),
      );
    params.push({ name: p.name, in: p.in, required: p.required === true, pointer });
  });
  return params;
}

/** Phản hồi (đã giải `$ref`) có nội dung dùng lược đồ `Error`. */
function usesErrorSchema(doc: Obj, response: unknown): boolean {
  const r = deref(doc, response);
  if (!isObj(r) || !isObj(r.content)) return false;
  return Object.values(r.content).some(
    (m) => isObj(m) && isObj(m.schema) && m.schema.$ref === ERROR_SCHEMA_REF,
  );
}

/** Lược đồ viết tại chỗ có tên (`title`), hoặc mảng có phần tử như vậy. */
function namedInline(schema: unknown): string | undefined {
  if (!isObj(schema) || typeof schema.$ref === 'string') return undefined;
  if (isText(schema.title)) return schema.title;
  return schema.type === 'array' ? namedInline(schema.items) : undefined;
}

/** Kiểm `content` của thân yêu cầu hoặc phản hồi theo `sdlc-schema-ref`. */
function checkBodyContent(content: unknown, pointer: string, out: ApiProblem[]): void {
  if (!isObj(content)) return;
  for (const [media, m] of Object.entries(content)) {
    const name = isObj(m) ? namedInline(m.schema) : undefined;
    if (name)
      out.push(
        problem(
          'sdlc-schema-ref',
          at(pointer, 'content', media, 'schema'),
          `Thân dạng đối tượng có tên "${name}" phải dùng $ref tới components.schemas`,
        ),
      );
  }
}

function checkOperation(
  doc: Obj,
  op: Obj,
  pointer: string,
  ctx: ApiSpecContext,
  out: ApiProblem[],
): void {
  // Điều kiện 1, 2: cấu trúc.
  if (!isObj(op.responses) || Object.keys(op.responses).length === 0) {
    out.push(problem('oas3-schema', pointer, 'Thao tác thiếu `responses`'));
  } else {
    for (const [status, r] of Object.entries(op.responses)) {
      const rp = at(pointer, 'responses', status);
      if (!STATUS.test(status))
        out.push(problem('oas3-schema', rp, `Mã phản hồi "${status}" không hợp lệ`));
      if (isObj(r) && r.$ref === undefined && typeof r.description !== 'string')
        out.push(problem('oas3-schema', rp, 'Phản hồi thiếu `description`'));
      const resolved = deref(doc, r);
      if (isObj(resolved)) checkBodyContent(resolved.content, rp, out);
    }
  }
  if (op.requestBody !== undefined) {
    const body = deref(doc, op.requestBody);
    const bp = at(pointer, 'requestBody');
    if (isObj(body) && !isObj(body.content))
      out.push(problem('oas3-schema', bp, 'Thân yêu cầu thiếu `content`'));
    if (isObj(body)) checkBodyContent(body.content, bp, out);
  }

  // sdlc-operation-id (tính duy nhất kiểm ở cấp tệp).
  const opId = op.operationId;
  if (!isText(opId))
    out.push(problem('sdlc-operation-id', pointer, 'Thao tác thiếu `operationId`'));
  else if (!CAMEL.test(opId))
    out.push(
      problem(
        'sdlc-operation-id',
        pointer,
        `operationId "${opId}" không theo dạng camelCase`,
        opId,
      ),
    );

  // sdlc-owner
  const cmp = op['x-cmp'];
  if (!isText(cmp)) out.push(problem('sdlc-owner', pointer, 'Thao tác thiếu `x-cmp`'));
  else if (!ctx.cmpCodes.has(cmp))
    out.push(problem('sdlc-owner', pointer, `x-cmp "${cmp}" không phải mã CMP có trong TSD`, cmp));
  const ddd = op['x-ddd'];
  if (!isText(ddd)) out.push(problem('sdlc-owner', pointer, 'Thao tác thiếu `x-ddd`'));
  else if (!ctx.dddDocIds.has(ddd))
    out.push(problem('sdlc-owner', pointer, `x-ddd "${ddd}" không phải tài liệu DDD có thật`, ddd));

  // sdlc-errors
  const errors = op['x-errors'];
  if (errors === undefined) return;
  const ep = at(pointer, 'x-errors');
  if (!Array.isArray(errors)) {
    out.push(problem('sdlc-errors', ep, '`x-errors` phải là danh sách mã lỗi'));
    return;
  }
  const byStatus = new Map<string, string[]>();
  errors.forEach((code, i) => {
    if (typeof code !== 'string' || !ERR_CODE.test(code)) {
      out.push(
        problem('sdlc-errors', at(ep, i), `Mã lỗi "${String(code)}" không khớp ERR-<nhóm>-<nn>`),
      );
      return;
    }
    if (!ctx.errCodes.has(code))
      out.push(problem('sdlc-errors', at(ep, i), `${code} chưa khai báo trong SRS`, code));
    const s = errorStatus(code);
    byStatus.set(s, [...(byStatus.get(s) ?? []), code]);
  });
  const responses = isObj(op.responses) ? op.responses : {};
  for (const [status, codes] of byStatus) {
    if (!usesErrorSchema(doc, responses[status]))
      out.push(
        problem(
          'sdlc-errors',
          at(pointer, 'responses'),
          `Thao tác có ${codes.join(', ')} trong x-errors nhưng thiếu phản hồi ${status} dùng lược đồ Error`,
          codes[0],
        ),
      );
  }
}

/** Mẫu đường dẫn sau khi thay mọi tham số bằng `{}`, để phát hiện đường dẫn tương đương. */
const pathShape = (p: string) => p.replace(/\{[^}]*\}/g, '{}');

function checkPaths(doc: Obj, ctx: ApiSpecContext, out: ApiProblem[]): void {
  if (!isObj(doc.paths)) {
    out.push(problem('oas3-schema', 'paths', '`paths` phải là một đối tượng'));
    return;
  }
  const ids = new Map<string, string>();
  const shapes = new Map<string, string>();
  for (const [path, item] of Object.entries(doc.paths)) {
    const pp = at('paths', path);
    if (!path.startsWith('/'))
      out.push(problem('oas3-schema', pp, `Đường dẫn "${path}" phải bắt đầu bằng "/"`));
    if (!isObj(item)) {
      out.push(problem('oas3-schema', pp, 'Mục đường dẫn phải là một đối tượng'));
      continue;
    }
    const shape = pathShape(path);
    const twin = shapes.get(shape);
    if (twin !== undefined)
      out.push(problem('path-params', pp, `Đường dẫn tương đương với "${twin}"`));
    else shapes.set(shape, path);

    for (const k of Object.keys(item)) {
      if (
        !(METHODS as readonly string[]).includes(k) &&
        !PATH_ITEM_FIELDS.has(k) &&
        !k.startsWith('x-')
      )
        out.push(
          problem(
            'oas3-schema',
            at(pp, k),
            `"${k}" không phải phương thức HTTP hay trường của mục đường dẫn`,
          ),
        );
    }
    const template = [...path.matchAll(/\{([^}]*)\}/g)].map((m) => m[1] ?? '');
    const dup = template.filter((n, i) => template.indexOf(n) !== i);
    for (const n of new Set(dup))
      out.push(problem('path-params', pp, `Tham số "${n}" lặp lại trong mẫu đường dẫn`));
    const shared = readParams(doc, item.parameters, at(pp, 'parameters'), out);

    for (const m of METHODS) {
      const op = item[m];
      if (op === undefined) continue;
      const op_ = at(pp, m);
      if (!isObj(op)) {
        out.push(problem('oas3-schema', op_, 'Thao tác phải là một đối tượng'));
        continue;
      }
      const own = readParams(doc, op.parameters, at(op_, 'parameters'), out);
      const seen = new Set<string>();
      for (const p of own) {
        const key = `${p.in}:${p.name}`;
        if (seen.has(key))
          out.push(
            problem('operation-parameters', p.pointer, `Tham số "${p.name}" (${p.in}) lặp lại`),
          );
        seen.add(key);
      }
      const merged = [
        ...shared.filter((s) => !own.some((o) => o.name === s.name && o.in === s.in)),
        ...own,
      ];
      const inPath = merged.filter((p) => p.in === 'path');
      for (const p of inPath) {
        if (!template.includes(p.name))
          out.push(
            problem(
              'path-params',
              p.pointer,
              `Tham số đường dẫn "${p.name}" không có trong mẫu đường dẫn`,
            ),
          );
        if (!p.required)
          out.push(
            problem(
              'path-params',
              p.pointer,
              `Tham số đường dẫn "${p.name}" phải có required: true`,
            ),
          );
      }
      for (const n of new Set(template)) {
        if (!inPath.some((p) => p.name === n))
          out.push(
            problem(
              'path-params',
              op_,
              `Tham số "${n}" của mẫu đường dẫn chưa được khai báo là tham số path`,
            ),
          );
      }
      if (isText(op.operationId)) {
        const prev = ids.get(op.operationId);
        if (prev !== undefined) {
          const msg = `operationId "${op.operationId}" trùng với ${prev}`;
          out.push(problem('operation-operationId-unique', op_, msg, op.operationId));
          out.push(problem('sdlc-operation-id', op_, msg, op.operationId));
        } else ids.set(op.operationId, op_);
      }
      checkOperation(doc, op, op_, ctx, out);
    }
  }
}

/** Kiểm `$ref` của một tệp: cục bộ thì phải trỏ tới nút có thật; ngoài tệp thì theo `external`. */
function checkRefs(
  doc: unknown,
  out: ApiProblem[],
  external: (ref: string) => string | undefined,
): void {
  walk(doc, [], (n, path) => {
    if (!isObj(n) || typeof n.$ref !== 'string') return;
    const ref = n.$ref;
    const pointer = at(...path, '$ref');
    if (ref.startsWith('#')) {
      if (resolveRef(doc, ref) === undefined)
        out.push(problem('invalid-ref', pointer, `$ref "${ref}" không trỏ tới nút nào trong tệp`));
    } else {
      const msg = external(ref);
      if (msg) out.push(problem('invalid-ref', pointer, msg));
    }
  });
}

/** Lược đồ kiểu mảng thiếu `items` (bỏ qua phần dữ liệu như `example`, `enum`). */
function checkArrayItems(doc: unknown, out: ApiProblem[]): void {
  const visit = (n: unknown, path: readonly (string | number)[]) => {
    if (Array.isArray(n)) {
      n.forEach((v, i) => visit(v, [...path, i]));
      return;
    }
    if (!isObj(n)) return;
    const isArray = n.type === 'array' || (Array.isArray(n.type) && n.type.includes('array'));
    if (isArray && n.items === undefined && n.prefixItems === undefined)
      out.push(problem('array-items', at(...path), 'Lược đồ kiểu mảng thiếu `items`'));
    for (const [k, v] of Object.entries(n)) if (!DATA_KEYS.has(k)) visit(v, [...path, k]);
  };
  visit(doc, []);
}

/** `sdlc-schema-ref` phần components: mỗi lược đồ có `x-cmp` và được tham chiếu. */
function checkComponentSchemas(doc: Obj, out: ApiProblem[]): void {
  const schemas =
    isObj(doc.components) && isObj(doc.components.schemas) ? doc.components.schemas : {};
  const used = new Set<string>();
  const prefix = '#/components/schemas/';
  walk(doc, [], (n, path) => {
    if (!isObj(n) || typeof n.$ref !== 'string' || !n.$ref.startsWith(prefix)) return;
    const target = n.$ref.slice(prefix.length);
    const self = path[0] === 'components' && path[1] === 'schemas' && path[2] === target;
    if (!self) used.add(target);
  });
  for (const [name, s] of Object.entries(schemas)) {
    const sp = at('components', 'schemas', name);
    if (!isObj(s) || !isText(s['x-cmp']))
      out.push(problem('sdlc-schema-ref', sp, `Lược đồ "${name}" thiếu x-cmp`));
    if (!used.has(name))
      out.push(
        problem(
          'sdlc-schema-ref',
          sp,
          `Lược đồ "${name}" không được thao tác hay lược đồ nào tham chiếu`,
        ),
      );
  }
}

/**
 * CHK-S3-03 trên `openapi.yaml` đã đọc: bộ kiểm cấu trúc thay cho lược đồ gốc OpenAPI 3.1 và
 * `spectral:oas` (xem đầu tệp), và năm quy tắc riêng (trừ `sdlc-technical-field`, thuộc
 * `integrations.yaml`). Trả danh sách rỗng khi đạt.
 */
export function checkOpenApi(doc: unknown, ctx: ApiSpecContext): ApiProblem[] {
  if (!isObj(doc)) return [problem('oas3-schema', '', 'Tệp không phải một đối tượng OpenAPI')];
  const out: ApiProblem[] = [];
  if (typeof doc.openapi !== 'string' || !/^3\.1\.\d+$/.test(doc.openapi))
    out.push(
      problem(
        'oas3-schema',
        'openapi',
        `Trường openapi phải là 3.1.x, đang là "${String(doc.openapi)}"`,
      ),
    );
  if (!isObj(doc.info)) out.push(problem('oas3-schema', 'info', 'Thiếu `info`'));
  else {
    if (!isText(doc.info.title))
      out.push(problem('oas3-schema', 'info.title', 'Thiếu `info.title`'));
    if (!isText(doc.info.version))
      out.push(problem('oas3-schema', 'info.version', 'Thiếu `info.version`'));
  }
  checkPaths(doc, ctx, out);
  checkRefs(doc, out, (ref) => `$ref "${ref}" trỏ ra ngoài tệp`);
  checkArrayItems(doc, out);
  checkComponentSchemas(doc, out);
  return byRule(out);
}

// ---------------------------------------------------------------- integrations.yaml

/** Lược đồ của `integrations.yaml`, bằng đúng `tools/tsd-ddd/integrations.schema.json` (có test so). */
export const INTEGRATIONS_SCHEMA = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'Hợp đồng tích hợp của SDLC Studio (integrations.yaml)',
  type: 'object',
  required: ['contractVersion', 'schemaDialect', 'contracts'],
  additionalProperties: false,
  properties: {
    contractVersion: { type: 'string', pattern: '^\\d+\\.\\d+\\.\\d+$' },
    schemaDialect: { const: 'https://json-schema.org/draft/2020-12/schema' },
    definitions: { type: 'object', additionalProperties: { type: 'object' } },
    contracts: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['x-srs-api', 'name', 'component', 'transport', 'errors', 'operations'],
        properties: {
          'x-srs-api': { type: 'string', pattern: '^API-\\d{2}$' },
          name: { type: 'string' },
          component: { type: 'string', pattern: '^CMP-\\d{2}$' },
          transport: { type: 'string' },
          'x-adr': { type: 'string', pattern: '^ADR-\\d{3}$' },
          timeoutSeconds: { type: 'object' },
          retry: { type: 'object' },
          errors: {
            type: 'array',
            items: { type: 'string', pattern: '^ERR-[A-Z0-9]+-\\d{2}$' },
            uniqueItems: true,
          },
          constraints: { type: 'array', items: { type: 'string' } },
          operations: {
            type: 'array',
            minItems: 1,
            items: {
              type: 'object',
              required: ['operationId'],
              properties: {
                operationId: { type: 'string', pattern: '^[a-zA-Z0-9]+\\.[a-zA-Z0-9]+$' },
                input: { type: ['object', 'null'] },
                output: { type: ['object', 'null'] },
              },
            },
          },
        },
      },
    },
  },
} as const;

/** Một thao tác của hợp đồng tích hợp. */
export interface IntegrationOperation {
  readonly operationId: string;
  readonly input?: Readonly<Record<string, unknown>> | null;
  readonly output?: Readonly<Record<string, unknown>> | null;
  readonly 'x-srs-field'?: unknown;
  readonly 'x-technical'?: unknown;
  readonly 'x-adr'?: unknown;
}

/** Một hợp đồng tích hợp (một API của SRS). */
export interface IntegrationContract {
  readonly 'x-srs-api': string;
  readonly name: string;
  readonly component: string;
  readonly transport: string;
  readonly 'x-adr'?: string;
  readonly errors: readonly string[];
  readonly operations: readonly IntegrationOperation[];
}

/** `integrations.yaml` đã đúng lược đồ. */
export interface IntegrationsDoc {
  readonly contractVersion: string;
  readonly schemaDialect: string;
  readonly definitions?: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
  readonly contracts: readonly IntegrationContract[];
}

export const validateIntegrations = compileSchema<IntegrationsDoc>(INTEGRATIONS_SCHEMA);

interface AjvIssue {
  readonly instancePath?: string;
  readonly message?: string;
  readonly keyword?: string;
}

/** `/contracts/0/x-srs-api` thành `contracts.0.x-srs-api`. */
const fromJsonPointer = (p: string) =>
  p
    .split('/')
    .slice(1)
    .map((s) => s.replaceAll('~1', '/').replaceAll('~0', '~'))
    .join('.');

/** Nhãn của một thuộc tính hoặc thao tác theo `sdlc-technical-field`; đạt thì `undefined`. */
function labelProblem(node: Obj, adrCodes: ReadonlySet<string>): string | undefined {
  const srs = isText(node['x-srs-field']);
  const tech = node['x-technical'] === true;
  if (srs && tech) return 'có cả x-srs-field và x-technical; chỉ được có một';
  if (!srs && !tech) return 'thiếu x-srs-field, hoặc x-technical: true kèm x-adr';
  if (tech) {
    const adr = node['x-adr'];
    if (!isText(adr)) return 'x-technical thiếu x-adr';
    if (!adrCodes.has(adr)) return `x-adr "${adr}" không phải ADR có thật`;
  }
  return undefined;
}

/**
 * Kiểm `integrations.yaml` đã đọc: đúng lược đồ `integrations.schema.json`, mỗi hợp đồng có
 * `x-srs-api`, quy tắc `sdlc-technical-field`, và `$ref` trỏ tới nút có thật (`#/definitions/...`
 * trong tệp; `openapi.yaml#/...` khi `ctx.openapi` có).
 */
export function checkIntegrations(doc: unknown, ctx: ApiSpecContext): ApiProblem[] {
  const out: ApiProblem[] = [];
  const valid = validateIntegrations(doc);
  if (!valid.ok) {
    const issues = Array.isArray(valid.error.cause) ? (valid.error.cause as AjvIssue[]) : [];
    for (const e of issues)
      out.push(
        problem(
          'integrations-schema',
          fromJsonPointer(e.instancePath ?? ''),
          `Không đúng lược đồ integrations.schema.json: ${e.message ?? e.keyword ?? ''}`,
        ),
      );
  }
  if (!isObj(doc)) return byRule(out);
  const contracts = Array.isArray(doc.contracts) ? doc.contracts : [];
  contracts.forEach((c, ci) => {
    const cp = at('contracts', ci);
    if (!isObj(c)) return;
    const api = isText(c['x-srs-api']) ? c['x-srs-api'] : undefined;
    if (!api) out.push(problem('sdlc-srs-api', cp, 'Hợp đồng thiếu x-srs-api'));
    const ops = Array.isArray(c.operations) ? c.operations : [];
    ops.forEach((op, oi) => {
      if (!isObj(op)) return;
      const op_ = at(cp, 'operations', oi);
      const id = isText(op.operationId) ? op.operationId : `#${oi}`;
      const opLevel = isText(op['x-srs-field']) || op['x-technical'] === true;
      if (opLevel) {
        const msg = labelProblem(op, ctx.adrCodes);
        if (msg) out.push(problem('sdlc-technical-field', op_, `Thao tác ${id}: ${msg}`, api));
        return;
      }
      for (const part of ['input', 'output'] as const) {
        const schema = op[part];
        if (!isObj(schema) || !isObj(schema.properties)) continue;
        for (const [name, prop] of Object.entries(schema.properties)) {
          const msg = isObj(prop) ? labelProblem(prop, ctx.adrCodes) : 'không phải lược đồ';
          if (msg)
            out.push(
              problem(
                'sdlc-technical-field',
                at(op_, part, 'properties', name),
                `${id}, ${part === 'input' ? 'đầu vào' : 'đầu ra'} "${name}": ${msg}`,
                api,
              ),
            );
        }
      }
    });
  });
  checkRefs(doc, out, (ref) => {
    const hash = ref.indexOf('#');
    const file = hash < 0 ? ref : ref.slice(0, hash);
    if (file !== 'openapi.yaml') return `$ref "${ref}" trỏ tới tệp không được phép`;
    if (ctx.openapi === undefined) return undefined;
    return resolveRef(ctx.openapi, ref.slice(hash)) === undefined
      ? `$ref "${ref}" không trỏ tới nút nào trong openapi.yaml`
      : undefined;
  });
  return byRule(out);
}

// ---------------------------------------------------------------- đọc tệp (ERR-S3-03)

/** Đọc `openapi.yaml`; không đọc được YAML hoặc không phải đối tượng là ERR-S3-03. */
export function parseOpenApi(text: string, file = 'docs/DDD/api/openapi.yaml'): Result<Obj> {
  const v = parseYamlValue(text, file);
  if (!v.ok) return err('ERR-S3-03', { ...v.error.params, file });
  return isObj(v.value)
    ? ok(v.value)
    : err('ERR-S3-03', { file, path: '/', reason: 'NOT_AN_OBJECT' });
}

/**
 * Đọc `integrations.yaml` theo lược đồ: không đọc được hoặc sai lược đồ là ERR-S3-03 (đối chiếu không
 * chạy; mục 9 của SRS-03).
 */
export function parseIntegrations(
  text: string,
  file = 'docs/DDD/api/integrations.yaml',
): Result<IntegrationsDoc> {
  const v = parseYamlValue(text, file);
  if (!v.ok) return err('ERR-S3-03', { ...v.error.params, file });
  return validateIntegrations(v.value, { code: 'ERR-S3-03', file });
}

// ---------------------------------------------------------------- khai báo API của SRS

/** Một trường của bảng API trong SRS; kiểu và tính bắt buộc chỉ có khi bảng có cột tương ứng. */
export interface SrsApiField {
  /** Tên nguyên văn (đã bỏ khoảng trắng hai đầu). */
  readonly name: string;
  readonly type?: string;
  readonly required?: boolean;
}

/** Khai báo một API trong SRS, gộp từ mọi tệp. */
export interface SrsApi {
  readonly code: string;
  readonly title: string;
  /** FR liên quan: cột FR của bảng `declares=API` và dòng "FR liên quan" của bảng đặc tả. */
  readonly frs: readonly string[];
  readonly inputs: readonly SrsApiField[];
  readonly outputs: readonly SrsApiField[];
  /** Dòng "Thao tác" (khi API mô tả theo thao tác thay vì đầu vào, đầu ra). */
  readonly operations: readonly string[];
  readonly errors: readonly string[];
  /**
   * Có bảng đặc tả (không chỉ có dòng trong danh mục). API chỉ có trong danh mục có `errors` rỗng và
   * vẫn được so mã lỗi (mục 6.5 của DDD tổng quan không miễn trường hợp này).
   */
  readonly detailed: boolean;
  /** Có bảng trường với cột kiểu hoặc cột bắt buộc: khi đó so cả kiểu, tính bắt buộc. */
  readonly typed: boolean;
}

const API_CODE = /\bAPI-\d+\b/g;
const firstApi = (s: string) => s.match(API_CODE)?.[0];
const clean = (s: string) => s.replace(/\*\*/g, '').trim();

const ROW = {
  input: /^(đầu vào|inputs?)$/i,
  output: /^(đầu ra|outputs?)$/i,
  operations: /^(thao tác|operations?)$/i,
  errors: /(mã lỗi|error codes?|errors)/i,
  frs: /^(fr liên quan|related frs?)$/i,
};

const FIELD_COLUMNS = {
  field: /^(trường( api)?|tên trường|fields?|field name|api field)$/i,
  type: /^(kiểu|kiểu dữ liệu|type|data type)$/i,
  required: /^(bắt buộc|required|m\/o|điều kiện truyền dữ liệu)$/i,
  direction: /^(chiều|hướng|vào\/ra|direction|in\/out)$/i,
};

const CATALOG_COLUMNS = {
  code: /^(mã|code|id)$/i,
  title: /^(tên|name|tên api)$/i,
  fr: /^(fr|fr liên quan|related frs?)$/i,
};

/**
 * Mã có tiền tố `prefix` trong một ô, kèm khoảng "X-01 đến X-05", "X-01 đến 05" được mở thành từng mã
 * (số có hai chữ số như mã gốc).
 */
export function expandCodes(text: string, prefix: string): string[] {
  const out: string[] = [];
  const re = new RegExp(
    `\\b(${prefix}-(?:[A-Z0-9]+-)*)(\\d+)(?:\\s+(?:đến|to)\\s+(?:${prefix}-(?:[A-Z0-9]+-)*)?(\\d+))?\\b`,
    'g',
  );
  for (const m of text.matchAll(re)) {
    const head = m[1] ?? '';
    const from = m[2] ?? '';
    const to = m[3];
    if (to === undefined) out.push(`${head}${from}`);
    else
      for (let n = Number(from); n <= Number(to); n++)
        out.push(`${head}${String(n).padStart(from.length, '0')}`);
  }
  return [...new Set(out)];
}

/** Tách ô theo dấu chấm phẩy ở ngoài dấu ngoặc. */
export function splitFields(cell: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of cell) {
    if (ch === '(') depth += 1;
    if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ';' && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim()).filter((s) => s !== '' && !/^[-–—]+$/.test(s));
}

/** Tên trường sau chuẩn hóa (mục 6.5): viết thường, bỏ phần trong ngoặc, gộp khoảng trắng. */
export function normField(name: string): string {
  let s = name.replace(/[*`]/g, '');
  for (let prev = ''; prev !== s;) {
    prev = s;
    s = s.replace(/\([^()]*\)/g, ' ');
  }
  return s.toLocaleLowerCase('vi').replace(/\s+/g, ' ').trim().replace(/\.$/, '');
}

const REQUIRED_YES = /^(m|bắt buộc|có|yes|true|required|mandatory)$/i;
const REQUIRED_NO = /^(o|tùy chọn|không|no|false|optional)$/i;

function requiredOf(cell: string): boolean | undefined {
  const c = clean(cell).toLocaleLowerCase('vi');
  if (REQUIRED_YES.test(c)) return true;
  if (REQUIRED_NO.test(c)) return false;
  return undefined;
}

interface Draft {
  code: string;
  title: string;
  frs: string[];
  inputs: SrsApiField[];
  outputs: SrsApiField[];
  operations: string[];
  errors: string[];
  /** Dòng mã lỗi ghi "Như API-nn" mà không có mã nào. */
  errorsLike?: string;
  hasErrorsRow: boolean;
  /** Mã ERR ở các dòng khác của cột API (dùng khi không có dòng mã lỗi). */
  otherErrors: string[];
  detailed: boolean;
  typed: boolean;
}

/**
 * API mà một bảng ở dòng `tableLine` (đếm từ 1) thuộc về: lùi lên tới tiêu đề gần nhất; tiêu đề có mã
 * API thì lấy mã đó, không thì lấy mã API đầu tiên của đoạn văn gần bảng nhất (ví dụ "dùng API-07").
 */
function ownerApi(lines: readonly string[], prose: readonly boolean[], tableLine: number) {
  let fromProse: string | undefined;
  let label: 'input' | 'output' | undefined;
  for (let i = tableLine - 2; i >= 0; i--) {
    if (!prose[i]) continue;
    const l = lines[i] ?? '';
    if (/^#{1,6}\s/.test(l)) return { api: firstApi(l) ?? fromProse, label };
    if (l.trim().startsWith('|')) continue;
    fromProse ??= firstApi(l);
    if (label === undefined) {
      if (/(^|[^\p{L}])(đầu vào|input)([^\p{L}]|$)/iu.test(l)) label = 'input';
      else if (/(^|[^\p{L}])(đầu ra|output)([^\p{L}]|$)/iu.test(l)) label = 'output';
    }
  }
  return { api: fromProse, label };
}

/** Giá trị của cột chiều: vào hoặc ra; giá trị khác thì `undefined`. */
function directionOf(cell: string): 'input' | 'output' | undefined {
  const c = clean(cell).toLocaleLowerCase('vi');
  if (/^(vào|đầu vào|in|input)$/.test(c)) return 'input';
  if (/^(ra|đầu ra|out|output)$/.test(c)) return 'output';
  return undefined;
}

function blank(code: string): Draft {
  return {
    code,
    title: '',
    frs: [],
    inputs: [],
    outputs: [],
    operations: [],
    errors: [],
    hasErrorsRow: false,
    otherErrors: [],
    detailed: false,
    typed: false,
  };
}

const addFields = (to: SrsApiField[], names: readonly SrsApiField[]) => {
  for (const f of names) if (!to.some((t) => normField(t.name) === normField(f.name))) to.push(f);
};

/**
 * Khai báo API của SRS (mục 6.5 của DDD tổng quan): dòng của bảng `declares=API` (mã, tên, FR); bảng
 * đặc tả dạng "Mục | Nội dung" hoặc "Mục | API-nn ... | API-mm ..." với các dòng FR liên quan, Đầu vào,
 * Đầu ra, Thao tác, Mã lỗi; và bảng trường có cột kiểu hoặc bắt buộc (dưới nhãn Đầu vào, Đầu ra hoặc
 * có cột chiều). Khai báo của cùng một mã ở nhiều tệp được gộp. Dòng mã lỗi chỉ ghi "Như API-nn" thì
 * dùng mã lỗi của API-nn; không có dòng mã lỗi thì dùng các mã ERR ghi ở các dòng khác của API.
 */
export function srsApis(texts: readonly string[]): SrsApi[] {
  const byCode = new Map<string, Draft>();
  const get = (code: string) => {
    let p = byCode.get(code);
    if (!p) {
      p = blank(code);
      byCode.set(code, p);
    }
    return p;
  };

  for (const text of texts) {
    for (const t of declaredTables(text)) {
      if (t.kind !== 'API') continue;
      const ci = Math.max(0, columnOf(t.header, CATALOG_COLUMNS.code));
      const ti = columnOf(t.header, CATALOG_COLUMNS.title);
      const fi = columnOf(t.header, CATALOG_COLUMNS.fr);
      for (const r of t.rows) {
        const code = clean(r.cells[ci] ?? '');
        if (!/^API-\d+$/.test(code)) continue;
        const p = get(code);
        if (ti >= 0 && !p.title) p.title = clean(r.cells[ti] ?? '');
        if (fi >= 0) p.frs.push(...expandCodes(r.cells[fi] ?? '', 'FR'));
      }
    }

    const lines = text.split('\n');
    const prose = proseMask(lines);
    for (const t of allTables(text)) {
      const head = t.header.map(clean);
      // Bảng đặc tả: cột đầu là "Mục".
      if (/^(mục|item)$/i.test(head[0] ?? '')) {
        const labels = t.rows.map((r) => clean(r.cells[0] ?? ''));
        const known = labels.some((l) =>
          [ROW.input, ROW.output, ROW.operations, ROW.errors].some((re) => re.test(l)),
        );
        if (!known) continue;
        const columns = head.slice(1).map((h) => firstApi(h));
        const multi = columns.some((c) => c !== undefined);
        const single = multi ? undefined : ownerApi(lines, prose, t.line).api;
        const owners = multi ? columns : [single];
        owners.forEach((code, k) => {
          if (code === undefined) return;
          const col = k + 1;
          const p = get(code);
          p.detailed = true;
          if (multi && !p.title) p.title = clean((head[col] ?? '').replace(code, ''));
          t.rows.forEach((r, ri) => {
            const label = labels[ri] ?? '';
            const cell = r.cells[col] ?? '';
            if (ROW.input.test(label)) {
              addFields(
                p.inputs,
                splitFields(cell).map((name) => ({ name })),
              );
            } else if (ROW.output.test(label)) {
              addFields(
                p.outputs,
                splitFields(cell).map((name) => ({ name })),
              );
            } else if (ROW.operations.test(label)) {
              for (const o of splitFields(cell))
                if (!p.operations.includes(o)) p.operations.push(o);
            } else if (ROW.frs.test(label)) {
              p.frs.push(...expandCodes(cell, 'FR'));
            } else if (ROW.errors.test(label) && !isBlankCell(cell)) {
              p.hasErrorsRow = true;
              const codes = expandCodes(cell, 'ERR');
              p.errors.push(...codes);
              const like = firstApi(cell);
              if (codes.length === 0 && like) p.errorsLike = like;
            } else p.otherErrors.push(...expandCodes(cell, 'ERR'));
          });
        });
        continue;
      }
      // Bảng trường có kiểu hoặc tính bắt buộc.
      const fi = columnOf(head, FIELD_COLUMNS.field);
      const yi = columnOf(head, FIELD_COLUMNS.type);
      const qi = columnOf(head, FIELD_COLUMNS.required);
      if (fi < 0 || (yi < 0 && qi < 0)) continue;
      const owner = ownerApi(lines, prose, t.line);
      if (!owner.api) continue;
      const di = columnOf(head, FIELD_COLUMNS.direction);
      if (di < 0 && !owner.label) continue;
      const p = get(owner.api);
      p.typed = true;
      for (const r of t.rows) {
        const name = clean(r.cells[fi] ?? '');
        if (name === '') continue;
        const dir = di >= 0 ? directionOf(r.cells[di] ?? '') : owner.label;
        if (!dir) continue;
        const type = yi >= 0 ? clean(r.cells[yi] ?? '') : '';
        const required = qi >= 0 ? requiredOf(r.cells[qi] ?? '') : undefined;
        const field: SrsApiField = {
          name,
          ...(type ? { type } : {}),
          ...(required === undefined ? {} : { required }),
        };
        const list = dir === 'input' ? p.inputs : p.outputs;
        const i = list.findIndex((f) => normField(f.name) === normField(name));
        if (i >= 0) list[i] = { ...list[i], ...field, name: list[i]?.name ?? name };
        else list.push(field);
      }
    }
  }

  const errorsOf = (p: Draft, seen: Set<string>): string[] => {
    if (p.errors.length > 0 || !p.hasErrorsRow) return p.hasErrorsRow ? p.errors : p.otherErrors;
    const like = p.errorsLike ? byCode.get(p.errorsLike) : undefined;
    if (!like || seen.has(like.code)) return [];
    return errorsOf(like, new Set([...seen, like.code]));
  };

  return [...byCode.values()]
    .sort((a, b) => a.code.localeCompare(b.code, 'en', { numeric: true }))
    .map((p) => ({
      code: p.code,
      title: p.title,
      frs: [...new Set(p.frs)],
      inputs: p.inputs,
      outputs: p.outputs,
      operations: p.operations,
      errors: [...new Set(errorsOf(p, new Set([p.code])))],
      detailed: p.detailed,
      typed: p.typed,
    }));
}

/** Mã ERR khai báo trong bảng `declares=ERR` của các tệp SRS. */
export function srsErrorCodes(texts: readonly string[]): Set<string> {
  const out = new Set<string>();
  for (const text of texts)
    for (const t of declaredTables(text)) {
      if (t.kind !== 'ERR') continue;
      const ci = Math.max(0, columnOf(t.header, /^(mã|code|id)$/i));
      for (const r of t.rows) {
        const c = clean(r.cells[ci] ?? '');
        if (/^ERR-[A-Z0-9]+-\d+$/.test(c)) out.add(c);
      }
    }
  return out;
}

/**
 * API thuộc phạm vi của CHK-S3-04: có ít nhất một FR liên quan với pha nhỏ hơn hoặc bằng `phase`
 * (pha của FR đọc từ SRS bằng `readRequirements`). API không có FR nào đọc được pha thì không xét.
 */
export function apisInPhase(
  apis: readonly SrsApi[],
  reqs: readonly SrsReq[],
  phase: number,
): SrsApi[] {
  const phaseOf = new Map(reqs.map((r) => [r.code, r.phase] as const));
  return apis.filter((a) =>
    a.frs.some((fr) => {
      const p = phaseOf.get(fr);
      return p !== undefined && p <= phase;
    }),
  );
}

// ---------------------------------------------------------------- compareApiSpec

/** Kiểu của SRS quy về kiểu JSON Schema. */
const TYPE_ALIASES: readonly [RegExp, string][] = [
  [/^(chuỗi|văn bản|string|text|ký tự|ngày giờ|ngày|datetime|date-time|date)$/i, 'string'],
  [/^(số nguyên|integer|int|long)$/i, 'integer'],
  [/^(số|số thực|number|decimal|float|double)$/i, 'number'],
  [/^(logic|đúng sai|boolean|bool)$/i, 'boolean'],
  [/^(danh sách|mảng|array|list)$/i, 'array'],
  [/^(đối tượng|object)$/i, 'object'],
];

const canonicalType = (t: string) => {
  const s = normField(t);
  return TYPE_ALIASES.find(([re]) => re.test(s))?.[1] ?? s;
};

/** Kiểu của một thuộc tính DDD để hiển thị và so: tên lược đồ khi là `$ref`. */
function dddType(prop: Obj): string {
  if (typeof prop.$ref === 'string') return prop.$ref.split('/').pop() ?? prop.$ref;
  if (typeof prop.type === 'string') return prop.type;
  if (Array.isArray(prop.type)) return prop.type.join('|');
  return '';
}

function sameType(srs: string, prop: Obj): boolean {
  const want = canonicalType(srs);
  const have = dddType(prop);
  if (typeof prop.$ref === 'string') return want === 'object' || want === normField(have);
  return have.split('|').includes(want);
}

interface Labelled {
  readonly operation: string;
  readonly side: 'input' | 'output';
  readonly name: string;
  readonly label: string;
  readonly prop: Obj;
  readonly required: boolean;
}

/** Mọi thuộc tính có `x-srs-field` (ở mọi mức) của đầu vào hoặc đầu ra. */
function labelled(op: IntegrationOperation, side: 'input' | 'output'): Labelled[] {
  const out: Labelled[] = [];
  const visit = (schema: unknown) => {
    if (Array.isArray(schema)) {
      schema.forEach(visit);
      return;
    }
    if (!isObj(schema)) return;
    if (isObj(schema.properties)) {
      const req = Array.isArray(schema.required) ? schema.required : [];
      for (const [name, prop] of Object.entries(schema.properties)) {
        if (isObj(prop) && isText(prop['x-srs-field']))
          out.push({
            operation: op.operationId,
            side,
            name,
            label: normField(prop['x-srs-field']),
            prop,
            required: req.includes(name),
          });
      }
    }
    for (const [k, v] of Object.entries(schema)) if (!DATA_KEYS.has(k)) visit(v);
  };
  visit(op[side]);
  return out;
}

export interface CompareOptions {
  /** Mã ADR có thật: khi có, trường kỹ thuật chỉ được miễn khi `x-adr` thuộc tập này. */
  readonly adrCodes?: ReadonlySet<string>;
}

const technical = (node: Obj, adrCodes: ReadonlySet<string> | undefined) =>
  node['x-technical'] === true &&
  isText(node['x-adr']) &&
  (adrCodes === undefined || adrCodes.has(node['x-adr']));

function diff(d: {
  api: string;
  operation?: string | undefined;
  subject: ApiDiff['subject'];
  name: string;
  attribute: ApiDiff['attribute'];
  srsValue?: string | undefined;
  dddValue?: string | undefined;
}): ApiDiff {
  return {
    api: d.api,
    ...(d.operation === undefined ? {} : { operation: d.operation }),
    subject: d.subject,
    name: d.name,
    attribute: d.attribute,
    ...(d.srsValue === undefined ? {} : { srsValue: d.srsValue }),
    ...(d.dddValue === undefined ? {} : { dddValue: d.dddValue }),
  };
}

function compareOne(
  api: SrsApi,
  contracts: readonly IntegrationContract[],
  options: CompareOptions,
) {
  const out: ApiDiff[] = [];
  if (contracts.length === 0) {
    out.push(
      diff({
        api: api.code,
        subject: 'operation',
        name: api.code,
        attribute: 'missing_in_ddd',
        ...(api.title ? { srsValue: api.title } : {}),
      }),
    );
    return out;
  }
  const ops = contracts.flatMap((c) => c.operations);

  // Thao tác (API mô tả theo thao tác): khớp với x-srs-field ở cấp thao tác.
  if (api.operations.length > 0) {
    const opLabels = ops.flatMap((o) =>
      isText(o['x-srs-field']) ? [{ id: o.operationId, label: normField(o['x-srs-field']) }] : [],
    );
    for (const name of api.operations) {
      const n = normField(name);
      if (!opLabels.some((o) => o.label.startsWith(n)))
        out.push(
          diff({
            api: api.code,
            subject: 'operation',
            name,
            attribute: 'missing_in_ddd',
            srsValue: name,
          }),
        );
    }
    for (const o of ops) {
      const obj = o as unknown as Obj;
      if (!isText(o['x-srs-field']) && !technical(obj, options.adrCodes) && !hasPropertyLabels(o))
        out.push(
          diff({
            api: api.code,
            operation: o.operationId,
            subject: 'operation',
            name: o.operationId,
            attribute: 'extra_in_ddd',
            dddValue: o.operationId,
          }),
        );
    }
  }

  // Trường của SRS phải có trong DDD.
  for (const side of ['input', 'output'] as const) {
    const fields = side === 'input' ? api.inputs : api.outputs;
    const props = ops.flatMap((o) => labelled(o, side));
    for (const f of fields) {
      const n = normField(f.name);
      const hits = props.filter((p) => p.label.startsWith(n));
      if (hits.length === 0) {
        out.push(
          diff({
            api: api.code,
            subject: 'field',
            name: f.name,
            attribute: 'missing_in_ddd',
            srsValue: f.name,
          }),
        );
        continue;
      }
      if (!api.typed) continue;
      for (const h of hits) {
        if (f.type !== undefined && !sameType(f.type, h.prop))
          out.push(
            diff({
              api: api.code,
              operation: h.operation,
              subject: 'field',
              name: f.name,
              attribute: 'type',
              srsValue: f.type,
              dddValue: dddType(h.prop),
            }),
          );
        if (f.required !== undefined && f.required !== h.required)
          out.push(
            diff({
              api: api.code,
              operation: h.operation,
              subject: 'field',
              name: f.name,
              attribute: 'required',
              srsValue: f.required ? 'M' : 'O',
              dddValue: h.required ? 'M' : 'O',
            }),
          );
      }
    }
  }

  // Trường thừa: thuộc tính mức đầu của đầu vào, đầu ra không có x-srs-field, không là kỹ thuật có ADR.
  for (const o of ops) {
    const obj = o as unknown as Obj;
    if (isText(o['x-srs-field']) || technical(obj, options.adrCodes)) continue;
    for (const side of ['input', 'output'] as const) {
      const schema = o[side];
      if (!isObj(schema) || !isObj(schema.properties)) continue;
      for (const [name, prop] of Object.entries(schema.properties)) {
        if (isObj(prop) && (isText(prop['x-srs-field']) || technical(prop, options.adrCodes)))
          continue;
        out.push(
          diff({
            api: api.code,
            operation: o.operationId,
            subject: 'field',
            name,
            attribute: 'extra_in_ddd',
            dddValue: `${side}.${name}`,
          }),
        );
      }
    }
  }

  // Mã lỗi: tập của hợp đồng bằng tập của SRS. API chỉ có dòng trong danh mục thì SRS không ghi mã lỗi
  // nào (tập rỗng), nên mọi mã lỗi của hợp đồng là thừa.
  const ddd = [...new Set(contracts.flatMap((c) => c.errors))];
  for (const e of api.errors)
    if (!ddd.includes(e))
      out.push(
        diff({
          api: api.code,
          subject: 'error',
          name: e,
          attribute: 'missing_in_ddd',
          srsValue: e,
        }),
      );
  for (const e of ddd)
    if (!api.errors.includes(e))
      out.push(
        diff({
          api: api.code,
          subject: 'error',
          name: e,
          attribute: 'extra_in_ddd',
          dddValue: e,
        }),
      );
  return out;
}

/** Thao tác có ít nhất một thuộc tính mức đầu mang `x-srs-field` (thao tác mô tả theo trường). */
function hasPropertyLabels(o: IntegrationOperation): boolean {
  return (['input', 'output'] as const).some((side) => {
    const s = o[side];
    return (
      isObj(s) &&
      isObj(s.properties) &&
      Object.values(s.properties).some((p) => isObj(p) && isText(p['x-srs-field']))
    );
  });
}

/**
 * `compareApiSpec` (mục 6.5 của DDD tổng quan, BR-S3-21): với mỗi API của SRS (đã lọc theo pha bằng
 * `apisInPhase` khi chạy CHK-S3-04), tìm hợp đồng có `x-srs-api` bằng mã đó và trả từng khác biệt:
 * API chưa có hợp đồng; thao tác thiếu hoặc thừa (API mô tả theo thao tác); trường của SRS không có
 * thuộc tính nào có `x-srs-field` bắt đầu bằng tên trường sau chuẩn hóa (cùng phía đầu vào hoặc đầu
 * ra); thuộc tính mức đầu không có `x-srs-field` và không là trường kỹ thuật có ADR; kiểu, tính bắt
 * buộc khác nhau (chỉ khi SRS có bảng trường có cột tương ứng); mã lỗi thiếu hoặc thừa. Danh sách rỗng
 * là đạt (BR-S3-03).
 */
export function compareApiSpec(
  apis: readonly SrsApi[],
  integrations: IntegrationsDoc,
  options: CompareOptions = {},
): ApiDiff[] {
  return apis.flatMap((api) =>
    compareOne(
      api,
      integrations.contracts.filter((c) => c['x-srs-api'] === api.code),
      options,
    ),
  );
}
