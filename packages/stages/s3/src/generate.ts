/**
 * Bộ sinh của DDD (mục 5.5 của DDD-03; FR-S3-06, FR-S3-08, CHK-S3-03; TSK-092).
 *
 * Nguồn: `docs/DDD/_data/entities.yaml` (thực thể dữ liệu) và `docs/DDD/_data/endpoints.yaml` (điểm
 * cuối). Sinh ra: `docs/DDD/api/openapi.yaml`, và phần nằm giữa hai dòng `<!-- GEN:<khối>:BEGIN -->`,
 * `<!-- GEN:<khối>:END -->` của từng tệp DDD: bảng thực thể (`ENTITIES`), sơ đồ quan hệ (`ER`), bảng
 * điểm cuối (`ENDPOINTS`).
 *
 * Đây là bản chuyển sang TypeScript của `tools/tsd-ddd/gen.py` (`ent_md`, `er_md`, `ep_md`, `js_type`,
 * `inline_schema`, `expand_err`, `gen_openapi`, `inject`): văn bản Markdown giống từng byte với bản
 * Python; `openapi.yaml` được ghi bằng `stringifyYaml` của lõi nên cách trình bày khác PyYAML. Bảng gán
 * yêu cầu (phần còn lại của gen.py) nằm ở `assignment.ts`.
 *
 * Khác `gen_openapi` ở hai chỗ, để đầu ra đạt quy tắc `sdlc-schema-ref` của mục 6.4 của DDD tổng quan
 * ("mỗi lược đồ trong `components.schemas` có `x-cmp` và được ít nhất một thao tác hoặc một lược đồ
 * khác tham chiếu"), vì CHK-S3-03 đòi cả bộ quy tắc đó lẫn `openapi.yaml` bằng đầu ra của bộ sinh
 * (đề nghị ghi vào yêu cầu thay đổi số 14):
 * - lược đồ `Error` có `x-cmp: CMP-15` (máy chủ web, thành phần ánh xạ lỗi sang mã ERR; `ERROR_SCHEMA_CMP`,
 *   đổi được bằng `GENERATOR_CONFIG_FILE`);
 * - `components.schemas` chỉ có thực thể đến được bằng `$ref` từ `paths` và `components.responses`
 *   (trực tiếp hoặc qua thực thể khác). Thực thể không điểm cuối nào dùng (được phép khi có CMP quản lý,
 *   CHK-S3-09, `unused` ở mục 5.6 của DDD-03) vẫn có bảng trong DDD nhưng không có lược đồ trong
 *   `openapi.yaml`.
 *
 * Mọi hàm là hàm thuần; đầu ra ổn định theo thứ tự khai báo trong hai tệp nguồn. Hàm sinh giả định dữ
 * liệu đã qua `ddData` (kiểu, tên thực thể, mã lỗi hợp lệ); gặp dữ liệu sai thì ném lỗi lập trình.
 */
import {
  compileSchema,
  err,
  ok,
  parseYamlValue,
  stringifyYaml,
  type Result,
} from '@sdlc-studio/core/kernel';

import { DDD_DATA_DIR, DDD_DIR } from './store.js';

// ---------------------------------------------------------------- dữ liệu nguồn

export const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
export type HttpMethod = (typeof HTTP_METHODS)[number];

/** Tệp nguồn và tệp `openapi.yaml` của bộ sinh. */
export const DDD_FILES = {
  entities: `${DDD_DATA_DIR}/entities.yaml`,
  endpoints: `${DDD_DATA_DIR}/endpoints.yaml`,
  openapi: `${DDD_DIR}/api/openapi.yaml`,
} as const;

/** Một thuộc tính của thực thể. `type` theo cú pháp ở `fieldSchema`. */
export interface DddField {
  readonly name: string;
  readonly type: string;
  readonly required: boolean;
  readonly constraint?: string;
  readonly description: string;
  /** Lược đồ JSON viết sẵn thay cho lược đồ của `type` (ví dụ đối tượng lồng); mô tả vẫn do bộ sinh thêm. */
  readonly schema?: JsonSchema;
}

/** Thực thể dữ liệu (`entities.yaml`). `doc` là mã tài liệu DDD: `DDD-nn` hoặc `DDD-TQ`. */
export interface DddEntity {
  readonly name: string;
  readonly title: string;
  readonly doc: string;
  readonly store: string;
  readonly cmp: string;
  readonly note?: string;
  readonly fields: readonly DddField[];
  /**
   * Lược đồ JSON viết sẵn thay cho lược đồ dựng từ `fields` (ví dụ `allOf` mở rộng thực thể khác), cho
   * `openapi.yaml`; `fields` vẫn là nguồn của bảng trong DDD. Phần đầu (`title`, `x-ddd`, `x-cmp`,
   * `x-store`) vẫn do bộ sinh ghi.
   */
  readonly schema?: JsonSchema;
}

/**
 * Điểm cuối (`endpoints.yaml`). `input`, `output` theo cú pháp ở `inlineSchema`; `errors` là danh sách
 * mã ERR cách nhau dấu phẩy, nhận khoảng `ERR-X-01..04`. Trường tùy chọn vắng mặt tương đương `-` của
 * `endpoints.txt` cũ.
 */
export interface DddEndpoint {
  readonly doc: string;
  readonly group: string;
  readonly method: HttpMethod;
  readonly path: string;
  readonly operation: string;
  readonly summary: string;
  readonly scr?: string;
  readonly fr?: string;
  readonly cmp: string;
  readonly input?: string;
  readonly output?: string;
  readonly errors?: string;
  /** Lược đồ JSON viết sẵn của đầu vào, thay cho lược đồ dựng từ `input` (vẫn là nguồn của bảng). */
  readonly inputSchema?: JsonSchema;
  /** Lược đồ JSON viết sẵn của đầu ra, thay cho lược đồ dựng từ `output` (vẫn là nguồn của bảng). */
  readonly outputSchema?: JsonSchema;
  /**
   * Thao tác lâu chạy nền được (CR-015, TSK-114): yêu cầu có `Prefer: respond-async` nhận 202 kèm
   * `runId`; tiến độ và kết quả qua `streamRunEvents`.
   */
  readonly async?: boolean;
  /** Mã thành công khác cùng lược đồ, ví dụ `200` của `approveSubmission` khi vai trò đã ký. */
  readonly successAlso?: readonly ('200' | '201')[];
}

export interface DddData {
  readonly entities: readonly DddEntity[];
  readonly endpoints: readonly DddEndpoint[];
}

const DOC = '^DDD-([0-9]{2}|TQ)$';
const CMP = '^CMP-[0-9]{2,3}$';
const text = { type: 'string', minLength: 1 } as const;

export const FIELD_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'type', 'required', 'description'],
  properties: {
    name: { type: 'string', pattern: '^[A-Za-z_][A-Za-z0-9_]*$' },
    type: text,
    required: { type: 'boolean' },
    constraint: text,
    description: text,
    schema: { type: 'object' },
  },
} as const;

export const ENTITY_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'title', 'doc', 'store', 'cmp', 'fields'],
  properties: {
    name: { type: 'string', pattern: '^[A-Z][A-Za-z0-9]*$' },
    title: text,
    doc: { type: 'string', pattern: DOC },
    store: text,
    cmp: { type: 'string', pattern: CMP },
    note: text,
    fields: { type: 'array', items: FIELD_SCHEMA },
    schema: { type: 'object' },
  },
} as const;

export const ENDPOINT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['doc', 'group', 'method', 'path', 'operation', 'summary', 'cmp'],
  properties: {
    doc: { type: 'string', pattern: DOC },
    group: text,
    method: { enum: HTTP_METHODS },
    path: { type: 'string', pattern: '^/' },
    operation: { type: 'string', pattern: '^[a-z][A-Za-z0-9]*$' },
    summary: text,
    scr: text,
    fr: text,
    cmp: { type: 'string', pattern: CMP },
    input: text,
    output: text,
    errors: text,
    inputSchema: { type: 'object' },
    outputSchema: { type: 'object' },
    async: { type: 'boolean' },
    successAlso: { type: 'array', items: { enum: ['200', '201'] } },
  },
} as const;

export const validateEntities = compileSchema<{ entities: DddEntity[] }>({
  type: 'object',
  additionalProperties: false,
  required: ['entities'],
  properties: { entities: { type: 'array', items: ENTITY_SCHEMA } },
});

export const validateEndpoints = compileSchema<{ endpoints: DddEndpoint[] }>({
  type: 'object',
  additionalProperties: false,
  required: ['endpoints'],
  properties: { endpoints: { type: 'array', items: ENDPOINT_SCHEMA } },
});

// ---------------------------------------------------------------- kiểu và lược đồ

export type JsonSchema = Record<string, unknown>;

/** Kiểu đơn của thuộc tính và lược đồ JSON tương ứng (bảng của `js_type`). */
export const SCALAR_TYPES: Readonly<Record<string, JsonSchema>> = {
  string: { type: 'string' },
  text: { type: 'string' },
  integer: { type: 'integer' },
  number: { type: 'number' },
  boolean: { type: 'boolean' },
  datetime: { type: 'string', format: 'date-time' },
  date: { type: 'string', format: 'date' },
  commit: { type: 'string', pattern: '^[0-9a-f]{40}$' },
  code: { type: 'string', pattern: '^[A-Z]{2,4}(-[A-Z0-9]+)?-[0-9]+(\\.[0-9]+)?$' },
  path: { type: 'string' },
  url: { type: 'string', format: 'uri' },
  hash: { type: 'string', pattern: '^[0-9a-f]{64}$' },
  object: { type: 'object' },
  decimal: { type: 'string', pattern: '^-?[0-9]+(\\.[0-9]+)?$' },
};

/** Thực thể mà luồng sự kiện đẩy (`output: sse`) trả về. */
export const SSE_EVENT_ENTITY = 'RunEvent';

const SCHEMA_REF = '#/components/schemas/';
const schemaRef = (name: string): JsonSchema => ({ $ref: SCHEMA_REF + name });
const typeErr = (reason: string) => err('ERR-TRC-01', { reason });

/**
 * Lược đồ JSON của kiểu thuộc tính (`js_type`): `list:<kiểu>`, `enum[a, b]`, `ref:<Thực thể>` (khóa
 * của thực thể, là chuỗi), tên một thực thể (`$ref`), hoặc một kiểu đơn của `SCALAR_TYPES`.
 */
export function fieldSchema(t: string, names: ReadonlySet<string>): Result<JsonSchema> {
  if (t.startsWith('list:')) {
    const items = fieldSchema(t.slice(5), names);
    return items.ok ? ok({ type: 'array', items: items.value }) : items;
  }
  if (t.startsWith('enum[')) {
    const values = t.endsWith(']') ? t.slice(5, -1).split(',') : [];
    const trimmed = values.map((x) => x.trim());
    if (trimmed.length === 0 || trimmed.some((x) => x === ''))
      return typeErr(`kiểu liệt kê sai dạng: ${t}`);
    return ok({ type: 'string', enum: trimmed });
  }
  if (t.startsWith('ref:')) {
    const target = t.slice(4);
    if (!names.has(target)) return typeErr(`ref tới thực thể không có: ${target}`);
    return ok({ type: 'string', description: 'Khóa của ' + target });
  }
  if (names.has(t)) return ok(schemaRef(t));
  const scalar = SCALAR_TYPES[t];
  return scalar ? ok({ ...scalar }) : typeErr(`kiểu không biết: ${t}`);
}

/** Lược đồ của đầu vào hoặc đầu ra một điểm cuối: tệp tải lên, luồng sự kiện, hoặc lược đồ JSON. */
export type InlineSchema = 'file' | 'sse' | JsonSchema;

/** Tách theo dấu phẩy ở mức ngoài cùng (bỏ qua dấu phẩy trong `[]`, `{}`), như `split_top`. */
export function splitTop(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of s) {
    if (ch === '[' || ch === '{') depth += 1;
    if (ch === ']' || ch === '}') depth -= 1;
    if (ch === ',' && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out;
}

/**
 * Lược đồ của chuỗi đầu vào, đầu ra (`inline_schema`): vắng mặt hoặc `-` (không có), `file`, `sse`,
 * `{a:kiểu!, b:kiểu}` (đối tượng; `!` là bắt buộc), `Tên[]`, `Tên` (thực thể).
 */
export function inlineSchema(
  s: string | undefined,
  names: ReadonlySet<string>,
): Result<InlineSchema | undefined> {
  const v = (s ?? '').trim();
  if (v === '-' || v === '') return ok(undefined);
  if (v === 'file' || v === 'sse') return ok(v);
  if (v.startsWith('{')) {
    if (!v.endsWith('}')) return typeErr(`thiếu dấu đóng: ${v}`);
    const props: Record<string, JsonSchema> = {};
    const req: string[] = [];
    for (const part of splitTop(v.slice(1, -1))) {
      const at = part.indexOf(':');
      if (at < 0) return typeErr(`thuộc tính thiếu kiểu: ${part.trim()}`);
      const k = part.slice(0, at).trim();
      let t = part.slice(at + 1).trim();
      if (k === '') return typeErr(`thuộc tính thiếu tên: ${part.trim()}`);
      if (t.endsWith('!')) {
        req.push(k);
        t = t.slice(0, -1);
      }
      const sch = fieldSchema(t, names);
      if (!sch.ok) return sch;
      props[k] = sch.value;
    }
    const o: JsonSchema = { type: 'object', properties: props, additionalProperties: false };
    if (req.length > 0) o['required'] = req;
    return ok(o);
  }
  const name = v.endsWith('[]') ? v.slice(0, -2) : v;
  if (!names.has(name)) return typeErr(`thực thể không có: ${name}`);
  return ok(v.endsWith('[]') ? { type: 'array', items: schemaRef(name) } : schemaRef(name));
}

/** Danh sách mã lỗi, mở khoảng `ERR-X-01..04` thành từng mã (`expand_err`). */
export function expandErrors(s: string | undefined): string[] {
  const out: string[] = [];
  for (const part of (s ?? '').split(',').map((x) => x.trim())) {
    if (part === '' || part === '-') continue;
    const m = /^(ERR-[A-Z0-9]+-)(\d+)\.\.(\d+)$/.exec(part);
    if (m) {
      for (let i = Number(m[2]); i <= Number(m[3]); i += 1)
        out.push(`${m[1] ?? ''}${String(i).padStart(2, '0')}`);
    } else out.push(part);
  }
  return out;
}

// ---------------------------------------------------------------- mã phản hồi HTTP

/** Mã có phản hồi riêng (bảng mã phản hồi ở mục 7 của DDD tổng quan); mọi mã ERR khác là 422. */
export const FORBIDDEN_ERRORS: ReadonlySet<string> = new Set(['ERR-PRJ-05']);
export const CONFLICT_ERRORS: ReadonlySet<string> = new Set([
  'ERR-DOC-02',
  'ERR-GAT-07',
  'ERR-AIC-06',
]);
/** Thao tác không cần cookie phiên: bước đổi mã khởi động lấy phiên (CR số 10). */
export const PUBLIC_OPERATIONS: ReadonlySet<string> = new Set(['exchangeToken']);
/** Phản hồi 202 của thao tác chạy nền (`DddEndpoint.async`). */
export const ACCEPTED_RESPONSE: JsonSchema = {
  description:
    'Đã nhận, chạy nền (yêu cầu có tiêu đề Prefer: respond-async); theo dõi bằng streamRunEvents, sự kiện ended mang kết quả',
  content: {
    'application/json': {
      schema: {
        type: 'object',
        properties: { runId: { type: 'string', description: 'Lần chạy nền' } },
        required: ['runId'],
        additionalProperties: false,
      },
    },
  },
};

/** Thao tác POST có tiền tố này trả 200 (tính, kiểm, chạy), không phải 201 (tạo mới). */
export const NON_CREATING_PREFIXES = ['preview', 'test', 'check', 'run', 'compare'] as const;

/** Mã phản hồi HTTP của một mã ERR: 403, 409 hoặc 422. */
export function errorStatus(code: string): '403' | '409' | '422' {
  if (FORBIDDEN_ERRORS.has(code)) return '403';
  return CONFLICT_ERRORS.has(code) ? '409' : '422';
}

/** Mã phản hồi thành công: 204 khi không có đầu ra; 201 cho POST tạo mới; còn lại 200. */
export function successStatus(
  ep: Pick<DddEndpoint, 'method' | 'operation' | 'output'>,
): '200' | '201' | '204' {
  const out = (ep.output ?? '').trim();
  if (out === '' || out === '-') return '204';
  return ep.method === 'POST' && !NON_CREATING_PREFIXES.some((p) => ep.operation.startsWith(p))
    ? '201'
    : '200';
}

// ---------------------------------------------------------------- đọc và kiểm nguồn

const present = (v: string | undefined): v is string => v !== undefined && v !== '' && v !== '-';
const ERROR_CODE = /^ERR-[A-Z0-9]+-[0-9]{2}$/;

function dataErr(file: string, path: string, reason: string) {
  return err('ERR-TRC-01', { file, path, reason });
}

/** Kiểm chéo hai tệp nguồn: tên trùng, kiểu, lược đồ đầu vào, đầu ra, mã lỗi. */
function checkDddData(d: DddData): Result<DddData> {
  const fe = DDD_FILES.entities;
  const fp = DDD_FILES.endpoints;
  const names = new Set<string>();
  for (const [i, e] of d.entities.entries()) {
    if (names.has(e.name)) return dataErr(fe, `/entities/${i}/name`, `thực thể ${e.name} lặp lại`);
    names.add(e.name);
  }
  for (const [i, e] of d.entities.entries()) {
    const seen = new Set<string>();
    for (const [j, f] of e.fields.entries()) {
      const at = `/entities/${i}/fields/${j}`;
      if (seen.has(f.name))
        return dataErr(fe, `${at}/name`, `thuộc tính ${e.name}.${f.name} lặp lại`);
      seen.add(f.name);
      const t = fieldSchema(f.type, names);
      if (!t.ok) return dataErr(fe, `${at}/type`, String(t.error.params['reason']));
    }
  }
  const ops = new Set<string>();
  const routes = new Set<string>();
  for (const [i, ep] of d.endpoints.entries()) {
    const at = `/endpoints/${i}`;
    if (ops.has(ep.operation))
      return dataErr(fp, `${at}/operation`, `thao tác ${ep.operation} lặp lại`);
    ops.add(ep.operation);
    const route = `${ep.method} ${ep.path}`;
    if (routes.has(route)) return dataErr(fp, `${at}/path`, `điểm cuối ${route} lặp lại`);
    routes.add(route);
    const input = inlineSchema(ep.input, names);
    if (!input.ok) return dataErr(fp, `${at}/input`, String(input.error.params['reason']));
    if (input.value === 'sse') return dataErr(fp, `${at}/input`, 'đầu vào không thể là sse');
    if (
      ep.method === 'GET' &&
      typeof input.value === 'object' &&
      !(input.value['type'] === 'object' && 'properties' in input.value)
    )
      return dataErr(fp, `${at}/input`, 'đầu vào của GET phải có dạng {tên:kiểu, ...}');
    const output = inlineSchema(ep.output, names);
    if (!output.ok) return dataErr(fp, `${at}/output`, String(output.error.params['reason']));
    if (output.value === 'sse' && !names.has(SSE_EVENT_ENTITY))
      return dataErr(fp, `${at}/output`, `sse cần thực thể ${SSE_EVENT_ENTITY}`);
    const bad = expandErrors(ep.errors).find((c) => !ERROR_CODE.test(c));
    if (bad !== undefined) return dataErr(fp, `${at}/errors`, `mã lỗi sai dạng: ${bad}`);
  }
  return ok(d);
}

/**
 * Dữ liệu của bộ sinh từ giá trị YAML đã đọc theo đường dẫn (`GateSnapshot.data`). Tệp chưa có thì
 * danh sách rỗng. Sai lược đồ hoặc kiểm chéo không đạt là ERR-TRC-01 kèm tên tệp và vị trí. Hàm thuần.
 */
export function ddData(data: ReadonlyMap<string, unknown>): Result<DddData> {
  const entities = validateEntities(data.get(DDD_FILES.entities) ?? { entities: [] }, {
    file: DDD_FILES.entities,
  });
  if (!entities.ok) return entities;
  const endpoints = validateEndpoints(data.get(DDD_FILES.endpoints) ?? { endpoints: [] }, {
    file: DDD_FILES.endpoints,
  });
  if (!endpoints.ok) return endpoints;
  return checkDddData({
    entities: entities.value.entities,
    endpoints: endpoints.value.endpoints,
  });
}

/** Dữ liệu của bộ sinh từ văn bản hai tệp nguồn; tệp vắng mặt (`undefined`) là danh sách rỗng. */
export function parseDddData(
  entitiesText: string | undefined,
  endpointsText: string | undefined,
): Result<DddData> {
  const values = new Map<string, unknown>();
  for (const [path, t] of [
    [DDD_FILES.entities, entitiesText],
    [DDD_FILES.endpoints, endpointsText],
  ] as const) {
    if (t === undefined) continue;
    const v = parseYamlValue(t, path);
    if (!v.ok) return v;
    values.set(path, v.value);
  }
  return ddData(values);
}

// ---------------------------------------------------------------- Markdown

function must<T>(r: Result<T>): T {
  if (r.ok) return r.value;
  throw new Error(`bộ sinh DDD: dữ liệu chưa qua ddData: ${String(r.error.params['reason'])}`);
}

/** Bảng của một thực thể (`ent_md`). */
export function entityMarkdown(e: DddEntity): string {
  const lines = [`#### ${e.title} (\`${e.name}\`)`, ''];
  lines.push(`Nơi lưu: ${e.store}. Thành phần quản lý: ${e.cmp}.${e.note ? ' ' + e.note : ''}`);
  lines.push('', '| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |', '|---|---|---|---|---|');
  for (const f of e.fields)
    lines.push(
      `| \`${f.name}\` | ${f.type.replaceAll('|', '/')} | ${f.required ? 'M' : 'O'} | ${f.constraint ?? ''} | ${f.description} |`,
    );
  return lines.join('\n');
}

/**
 * Sơ đồ quan hệ của các thực thể một tài liệu (`er_md`): mỗi thuộc tính trỏ tới thực thể khác (bằng
 * tên hoặc `ref:`) là một quan hệ; thực thể không xuất hiện trong quan hệ nào được liệt kê riêng.
 */
export function erMarkdown(ents: readonly DddEntity[], allNames: ReadonlySet<string>): string {
  const lines = ['```mermaid', 'erDiagram'];
  const seen: [string, string, string][] = [];
  const keys = new Set<string>();
  for (const e of ents)
    for (const f of e.fields) {
      let t = f.type;
      const many = t.startsWith('list:');
      if (many) t = t.slice(5);
      const tgt = t.startsWith('ref:') ? t.slice(4) : allNames.has(t) ? t : '';
      const key = JSON.stringify([e.name, tgt, f.name]);
      if (tgt && tgt !== e.name && !keys.has(key)) {
        keys.add(key);
        seen.push([e.name, tgt, f.name]);
        lines.push(`    ${e.name} ${many ? '}o--o{' : '}o--||'} ${tgt} : ${f.name}`);
      }
    }
  for (const e of ents) if (!seen.some((x) => x.includes(e.name))) lines.push(`    ${e.name}`);
  lines.push('```');
  return lines.join('\n');
}

/** Bảng điểm cuối của một tài liệu, nhóm theo `group` (`ep_md`). */
export function endpointsMarkdown(eps: readonly DddEndpoint[]): string {
  const lines = [
    '| Phương thức và đường dẫn | Thao tác | Mô tả | SCR | FR | CMP | Đầu vào | Đầu ra | Mã lỗi |',
    '|---|---|---|---|---|---|---|---|---|',
  ];
  let group: string | undefined;
  for (const ep of eps) {
    if (ep.group !== group) {
      group = ep.group;
      lines.push(`| **${group}** | | | | | | | | |`);
    }
    const cell = (v: string | undefined) => (present(v) ? v : '');
    const code = (v: string | undefined) => (present(v) ? `\`${v}\`` : '');
    lines.push(
      `| \`${ep.method} ${ep.path}\` | \`${ep.operation}\` | ${ep.summary} | ${cell(ep.scr)} | ${cell(ep.fr)} | ${ep.cmp} | ${code(ep.input?.replaceAll('|', '/'))} | ${code(ep.output)} | ${cell(ep.errors)} |`,
    );
  }
  return lines.join('\n');
}

// ---------------------------------------------------------------- openapi.yaml

export const OPENAPI_VERSION = '3.1.0';
/** Phần `info` của `openapi.yaml`, giữ nguyên như gen.py đã ghi. */
export const OPENAPI_INFO = {
  title: 'SDLC Studio: giao diện giữa trình duyệt và máy chủ',
  version: '0.2.0',
  description: 'Sinh từ tools/tsd-ddd/spec bằng tools/tsd-ddd/gen.py. Không sửa tay tệp này.',
  license: { name: 'Apache-2.0', identifier: 'Apache-2.0' },
} as const;
export const API_BASE = '/api/v1';
export const SERVER_URL = 'http://127.0.0.1:4680';
export const SESSION_COOKIE = 'sdlc_session';

/** Tên và thành phần quản lý của lược đồ thân lỗi (mục 7 của DDD tổng quan: CMP-15 ánh xạ lỗi). */
export const ERROR_SCHEMA_NAME = 'Error';
export const ERROR_SCHEMA_CMP = 'CMP-15';

/**
 * Thông tin riêng của dự án trong `openapi.yaml` (TSK-115): phần `info`, địa chỉ máy chủ, tên cookie
 * phiên, CMP của lược đồ `Error`. Đọc từ `GENERATOR_CONFIG_FILE`; khóa vắng mặt lấy giá trị của SDLC
 * Studio (`DEFAULT_GENERATOR_CONFIG`), nên dự án không có tệp này sinh ra đúng như trước.
 */
export interface GeneratorConfig {
  readonly info: {
    readonly title: string;
    readonly version: string;
    readonly description: string;
    readonly license: { readonly name: string; readonly identifier: string };
  };
  readonly serverUrl: string;
  readonly sessionCookie: string;
  readonly errorCmp: string;
}

export const GENERATOR_CONFIG_FILE = '.sdlc/project/generator.yaml';

export const DEFAULT_GENERATOR_CONFIG: GeneratorConfig = {
  info: OPENAPI_INFO,
  serverUrl: SERVER_URL,
  sessionCookie: SESSION_COOKIE,
  errorCmp: ERROR_SCHEMA_CMP,
};

const validateGeneratorConfig = compileSchema<{
  info?: Partial<Omit<GeneratorConfig['info'], 'license'>> & {
    license?: GeneratorConfig['info']['license'];
  };
  serverUrl?: string;
  sessionCookie?: string;
  errorCmp?: string;
}>({
  type: 'object',
  additionalProperties: false,
  properties: {
    info: {
      type: 'object',
      additionalProperties: false,
      properties: {
        title: text,
        version: text,
        description: { type: 'string' },
        license: {
          type: 'object',
          additionalProperties: false,
          required: ['name', 'identifier'],
          properties: { name: text, identifier: text },
        },
      },
    },
    serverUrl: { type: 'string', pattern: '^https?://' },
    sessionCookie: { type: 'string', pattern: '^[A-Za-z0-9_.-]+$' },
    errorCmp: { type: 'string', pattern: '^CMP-[0-9]{2,3}$' },
  },
});

/**
 * Cấu hình bộ sinh từ giá trị YAML của `GENERATOR_CONFIG_FILE` (`undefined`: tệp vắng mặt, dùng mặc
 * định). Sai lược đồ là ERR-TRC-01 kèm tên tệp và vị trí. Hàm thuần.
 */
export function generatorConfig(value: unknown): Result<GeneratorConfig> {
  if (value === undefined || value === null) return ok(DEFAULT_GENERATOR_CONFIG);
  const v = validateGeneratorConfig(value, { file: GENERATOR_CONFIG_FILE });
  if (!v.ok) return v;
  const d = DEFAULT_GENERATOR_CONFIG;
  return ok({
    info: {
      title: v.value.info?.title ?? d.info.title,
      version: v.value.info?.version ?? d.info.version,
      description: v.value.info?.description ?? d.info.description,
      license: v.value.info?.license ?? d.info.license,
    },
    serverUrl: v.value.serverUrl ?? d.serverUrl,
    sessionCookie: v.value.sessionCookie ?? d.sessionCookie,
    errorCmp: v.value.errorCmp ?? d.errorCmp,
  });
}

/** Cấu hình bộ sinh từ văn bản của `GENERATOR_CONFIG_FILE` (`undefined`: tệp vắng mặt). */
export function parseGeneratorConfig(text: string | undefined): Result<GeneratorConfig> {
  if (text === undefined) return ok(DEFAULT_GENERATOR_CONFIG);
  const v = parseYamlValue(text, GENERATOR_CONFIG_FILE);
  return v.ok ? generatorConfig(v.value) : v;
}

const ERROR_REF = { $ref: SCHEMA_REF + ERROR_SCHEMA_NAME };
const errorContent = () => ({ 'application/json': { schema: { ...ERROR_REF } } });

function entitySchema(e: DddEntity, names: ReadonlySet<string>): JsonSchema {
  const props: Record<string, JsonSchema> = {};
  const req: string[] = [];
  for (const f of e.fields) {
    const sch = f.schema ? structuredClone(f.schema) : must(fieldSchema(f.type, names));
    if (!('$ref' in sch))
      sch['description'] = f.description + (f.constraint ? ' Ràng buộc: ' + f.constraint : '');
    props[f.name] = sch;
    if (f.required) req.push(f.name);
  }
  const head: JsonSchema = { title: e.title, 'x-ddd': e.doc, 'x-cmp': e.cmp, 'x-store': e.store };
  if (e.schema) return { ...head, ...structuredClone(e.schema) };
  const s: JsonSchema = { type: 'object', ...head, properties: props };
  if (req.length > 0) s['required'] = req;
  return s;
}

const ERROR_SCHEMA = (cmp: string): JsonSchema => ({
  type: 'object',
  title: 'Lỗi',
  'x-cmp': cmp,
  required: ['code', 'message'],
  properties: {
    code: {
      type: 'string',
      description: 'Mã ERR của SRS hoặc mã kỹ thuật SYS-nn',
      pattern: '^(ERR-[A-Z0-9]+-[0-9]{2}|SYS-[0-9]{2})$',
    },
    message: { type: 'string', description: 'Thông báo theo ngôn ngữ giao diện của người dùng' },
    details: { type: 'object', description: 'Dữ liệu kèm theo, ví dụ số cổng, mã CR, tên tệp' },
  },
});

const list = (s: string) => s.split(',').map((x) => x.trim());

function operation(ep: DddEndpoint, names: ReadonlySet<string>): JsonSchema {
  const op: JsonSchema = {
    operationId: ep.operation,
    summary: ep.summary,
    tags: [ep.group],
    'x-ddd': ep.doc,
    'x-cmp': ep.cmp,
  };
  if (present(ep.scr)) op['x-scr'] = list(ep.scr);
  if (present(ep.fr)) op['x-fr'] = list(ep.fr);
  const params: JsonSchema[] = [...ep.path.matchAll(/\{(\w+)\}/g)].map((m) => ({
    name: m[1] ?? '',
    in: 'path',
    required: true,
    schema: { type: 'string' },
  }));
  const hasPathParams = params.length > 0;
  const rq = ep.inputSchema ? structuredClone(ep.inputSchema) : must(inlineSchema(ep.input, names));
  if (rq === 'file') {
    op['requestBody'] = {
      required: true,
      content: {
        'multipart/form-data': {
          schema: {
            type: 'object',
            properties: {
              file: { type: 'string', format: 'binary' },
              meta: { type: 'string', description: 'JSON mô tả tệp' },
            },
            required: ['file'],
          },
        },
      },
    };
  } else if (rq !== undefined && rq !== 'sse') {
    if (ep.method === 'GET') {
      const required = (rq['required'] ?? []) as string[];
      const props = (rq['properties'] ?? {}) as Record<string, JsonSchema>;
      for (const [k, v] of Object.entries(props))
        params.push({ name: k, in: 'query', required: required.includes(k), schema: v });
    } else op['requestBody'] = { required: true, content: { 'application/json': { schema: rq } } };
  }
  if (params.length > 0 || (ep.method === 'GET' && typeof rq === 'object'))
    op['parameters'] = params;
  const rs = ep.outputSchema
    ? structuredClone(ep.outputSchema)
    : must(inlineSchema(ep.output, names));
  let success: JsonSchema;
  if (rs === 'file')
    success = {
      description: 'Tệp',
      content: { 'application/octet-stream': { schema: { type: 'string', format: 'binary' } } },
    };
  else if (rs === 'sse')
    success = {
      description: 'Luồng sự kiện',
      content: { 'text/event-stream': { schema: schemaRef(SSE_EVENT_ENTITY) } },
    };
  else if (rs === undefined) success = { description: 'Thành công, không có nội dung' };
  else success = { description: 'Thành công', content: { 'application/json': { schema: rs } } };
  const responses: JsonSchema = { [successStatus(ep)]: success };
  for (const code of ep.successAlso ?? []) responses[code] = structuredClone(success);
  if (ep.async === true) responses['202'] = ACCEPTED_RESPONSE;
  op['responses'] = responses;
  const errs = expandErrors(ep.errors);
  if (errs.length > 0) {
    op['x-errors'] = errs;
    // Mỗi mã vào đúng phản hồi theo bảng mã phản hồi ở mục 7 của DDD tổng quan (CR số 10):
    // ERR-PRJ-05 thuộc 403 (phản hồi Forbidden chung), mã xung đột thuộc 409, còn lại 422.
    const rule = errs.filter((c) => errorStatus(c) === '422');
    const conflict = errs.filter((c) => errorStatus(c) === '409');
    if (rule.length > 0)
      responses['422'] = {
        description: 'Vi phạm quy tắc nghiệp vụ: ' + rule.join(', '),
        content: errorContent(),
      };
    if (conflict.length > 0)
      responses['409'] = {
        description: 'Xung đột: ' + conflict.join(', '),
        content: errorContent(),
      };
  }
  // SYS-02 (400) khi có đầu vào để kiểm (tham số hoặc thân), SYS-03 (404) khi đường dẫn chỉ tới một
  // đối tượng (CR số 13 điểm 40, CR số 14 điểm 9; TSK-115).
  if (op['requestBody'] !== undefined || op['parameters'] !== undefined)
    responses['400'] = { $ref: '#/components/responses/BadRequest' };
  if (hasPathParams) responses['404'] = { $ref: '#/components/responses/NotFound' };
  responses['403'] = { $ref: '#/components/responses/Forbidden' };
  if (PUBLIC_OPERATIONS.has(ep.operation)) op['security'] = [];
  return op;
}

/** Tên lược đồ của mọi `$ref` tới `#/components/schemas/` nằm trong `v`. */
function schemaRefsIn(v: unknown, out: Set<string>): void {
  if (Array.isArray(v)) {
    for (const x of v) schemaRefsIn(x, out);
    return;
  }
  if (typeof v !== 'object' || v === null) return;
  for (const [k, x] of Object.entries(v)) {
    if (k === '$ref' && typeof x === 'string' && x.startsWith(SCHEMA_REF))
      out.add(x.slice(SCHEMA_REF.length));
    else schemaRefsIn(x, out);
  }
}

/** Lược đồ đến được từ `roots` bằng `$ref`, lan qua chính các lược đồ của `schemas`. */
function reachableSchemas(
  roots: readonly unknown[],
  schemas: Readonly<Record<string, JsonSchema>>,
): Set<string> {
  const out = new Set<string>();
  schemaRefsIn(roots, out);
  const queue = [...out];
  while (queue.length > 0) {
    const found = new Set<string>();
    schemaRefsIn(schemas[queue.pop() ?? ''], found);
    for (const n of found)
      if (!out.has(n)) {
        out.add(n);
        queue.push(n);
      }
  }
  return out;
}

/**
 * Tài liệu OpenAPI 3.1 (`gen_openapi`) dưới dạng đối tượng thuần: một thao tác cho mỗi điểm cuối dưới
 * `/api/v1`; lược đồ của mỗi thực thể mà thao tác dùng tới (trực tiếp hoặc qua thực thể khác), theo thứ
 * tự trong `entities.yaml`, rồi lược đồ `Error` (xem đầu tệp). Thứ tự khóa như gen.py, trừ khóa mã phản
 * hồi (`200`, `403`, ...) mà JavaScript luôn xếp theo số.
 */
export function genOpenApi(
  entities: readonly DddEntity[],
  endpoints: readonly DddEndpoint[],
  config: GeneratorConfig = DEFAULT_GENERATOR_CONFIG,
): Record<string, unknown> {
  const names = new Set(entities.map((e) => e.name));
  const all: Record<string, JsonSchema> = {};
  for (const e of entities) all[e.name] = entitySchema(e, names);
  all[ERROR_SCHEMA_NAME] = ERROR_SCHEMA(config.errorCmp);
  const paths: Record<string, Record<string, JsonSchema>> = {};
  for (const ep of endpoints) {
    const p = (paths[API_BASE + ep.path] ??= {});
    p[ep.method.toLowerCase()] = operation(ep, names);
  }
  const responses = {
    Forbidden: { description: 'Không có quyền: ERR-PRJ-05', content: errorContent() },
    BadRequest: {
      description: 'Yêu cầu sai lược đồ hoặc tham số: SYS-02',
      content: errorContent(),
    },
    NotFound: { description: 'Không có đối tượng: SYS-03', content: errorContent() },
  };
  // `Forbidden` dùng `Error`, nên `Error` luôn đến được.
  const used = reachableSchemas([paths, responses], all);
  const schemas: Record<string, JsonSchema> = {};
  for (const [name, s] of Object.entries(all)) if (used.has(name)) schemas[name] = s;
  return {
    openapi: OPENAPI_VERSION,
    info: { ...config.info, license: { ...config.info.license } },
    servers: [{ url: config.serverUrl, description: 'Máy cài đặt' }],
    security: [{ sessionCookie: [] }],
    tags: [...new Set(endpoints.map((ep) => ep.group))].map((name) => ({ name })),
    paths,
    components: {
      securitySchemes: {
        sessionCookie: { type: 'apiKey', in: 'cookie', name: config.sessionCookie },
      },
      responses,
      schemas,
    },
  };
}

/** Văn bản `openapi.yaml`. */
export function formatOpenApi(doc: Record<string, unknown>): string {
  return stringifyYaml(doc);
}

// ---------------------------------------------------------------- chèn vào tệp DDD

export const GEN_BLOCKS = ['ENTITIES', 'ER', 'ENDPOINTS'] as const;
export type GenBlock = (typeof GEN_BLOCKS)[number];

const blockPattern = (k: GenBlock) =>
  new RegExp(`(<!-- GEN:${k}:BEGIN -->)[\\s\\S]*?(<!-- GEN:${k}:END -->)`, 'g');

/**
 * Mã tài liệu DDD của một tệp trong `docs/DDD` (`DDD-nn`, hoặc `DDD-TQ` cho DDD tổng quan); tệp khác
 * (README, tệp trong thư mục con, không phải `.md`) thì `undefined`. Nhận cả tên của bộ SDLC-Studio
 * (`DDD-00-...`, `DDD-SDLC-Studio-tong-quan...`) lẫn tên ở mục 2.1 của DDD-03 (`ddd-<nn>-...`,
 * `ddd-tong-quan...`).
 */
export function dddDocIdOf(path: string): string | undefined {
  const prefix = `${DDD_DIR}/`;
  if (!path.startsWith(prefix)) return undefined;
  const base = path.slice(prefix.length);
  if (base.includes('/') || !base.endsWith('.md') || !/^ddd-/i.test(base)) return undefined;
  const nn = /^ddd-(\d{2})-/i.exec(base);
  return nn ? `DDD-${nn[1] ?? ''}` : 'DDD-TQ';
}

/** Nội dung của từng khối GEN cho tài liệu `docId`. */
export function generatedBlocks(
  docId: string,
  entities: readonly DddEntity[],
  endpoints: readonly DddEndpoint[],
): Record<GenBlock, string> {
  const allNames = new Set(entities.map((e) => e.name));
  const mine = entities.filter((e) => e.doc === docId);
  const eps = endpoints.filter((p) => p.doc === docId);
  return {
    ENTITIES: mine.map(entityMarkdown).join('\n\n'),
    ER: mine.length > 0 ? erMarkdown(mine, allNames) : '',
    ENDPOINTS: eps.length > 0 ? endpointsMarkdown(eps) : '',
  };
}

/**
 * Văn bản tệp DDD sau khi thay phần giữa mỗi cặp dòng GEN bằng nội dung sinh cho `docId` (`inject`).
 * Khối không có cặp dòng GEN thì bỏ qua; phần ngoài các khối giữ nguyên.
 */
export function injectGenerated(
  docText: string,
  docId: string,
  entities: readonly DddEntity[],
  endpoints: readonly DddEndpoint[],
): string {
  const blocks = generatedBlocks(docId, entities, endpoints);
  let t = docText;
  for (const k of GEN_BLOCKS)
    t = t.replace(
      blockPattern(k),
      (_m, begin: string, end: string) => `${begin}\n${blocks[k]}\n${end}`,
    );
  return t;
}

export interface GenerateInput extends DddData {
  /** Văn bản hiện có theo đường dẫn; mọi tệp DDD trong đó (`dddDocIdOf`) được sinh lại. */
  readonly texts: ReadonlyMap<string, string>;
  /** Cấu hình bộ sinh (`GENERATOR_CONFIG_FILE`); vắng mặt thì `DEFAULT_GENERATOR_CONFIG`. */
  readonly config?: GeneratorConfig;
}

/**
 * Bộ sinh (mục 5.5 của DDD-03): văn bản mới của mọi tệp DDD có trong `texts` (kể cả tệp không đổi) và
 * của `docs/DDD/api/openapi.yaml`, theo đường dẫn. Hàm thuần.
 */
export function generate(input: GenerateInput): Map<string, string> {
  const out = new Map<string, string>();
  for (const path of [...input.texts.keys()].sort()) {
    const docId = dddDocIdOf(path);
    if (docId === undefined) continue;
    out.set(
      path,
      injectGenerated(input.texts.get(path) ?? '', docId, input.entities, input.endpoints),
    );
  }
  out.set(
    DDD_FILES.openapi,
    formatOpenApi(genOpenApi(input.entities, input.endpoints, input.config)),
  );
  return out;
}

// ---------------------------------------------------------------- CHK-S3-03: phần sinh bị sửa tay

export interface GeneratedDrift {
  readonly path: string;
  /** Khối GEN bị lệch (tệp Markdown). */
  readonly block?: GenBlock;
  /** Dòng của `<!-- GEN:<khối>:BEGIN -->` trong văn bản hiện có, đếm từ 1. */
  readonly line?: number;
  /** Vị trí JSON Pointer của chỗ lệch đầu tiên (tệp YAML). */
  readonly pointer?: string;
  readonly reason: string;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const esc = (k: string) => k.replaceAll('~', '~0').replaceAll('/', '~1');

/**
 * JSON Pointer của mọi chỗ khác nhau giữa hai giá trị, theo thứ tự khóa của `b` rồi khóa chỉ có ở `a`;
 * bằng nhau thì danh sách rỗng. Khóa chỉ có ở một bên, phần tử thừa của mảng, giá trị đơn khác nhau đều
 * là một chỗ; không đi sâu hơn chỗ đó.
 */
export function differences(a: unknown, b: unknown, at = ''): string[] {
  if (Array.isArray(a) && Array.isArray(b)) {
    const out: string[] = [];
    for (let i = 0; i < Math.max(a.length, b.length); i += 1)
      if (i >= a.length || i >= b.length) out.push(`${at}/${i}`);
      else out.push(...differences(a[i], b[i], `${at}/${i}`));
    return out;
  }
  if (isRecord(a) && isRecord(b)) {
    const out: string[] = [];
    for (const k of [...Object.keys(b), ...Object.keys(a).filter((x) => !(x in b))])
      if (!(k in a) || !(k in b)) out.push(`${at}/${esc(k)}`);
      else out.push(...differences(a[k], b[k], `${at}/${esc(k)}`));
    return out;
  }
  return Object.is(a, b) ? [] : [at];
}

/** Chỗ khác nhau đầu tiên (`differences`); bằng nhau thì `undefined`. */
export function firstDifference(a: unknown, b: unknown): string | undefined {
  return differences(a, b)[0];
}

function blockContents(t: string, k: GenBlock): { body: string; line: number }[] {
  return [...t.matchAll(blockPattern(k))].map((m) => ({
    body: m[0],
    line: t.slice(0, m.index).split('\n').length,
  }));
}

/**
 * Chỗ văn bản trong repo khác đầu ra của bộ sinh (CHK-S3-03: phần sinh bị sửa tay, hoặc chưa chạy lại
 * bộ sinh sau khi sửa tệp nguồn). Tệp Markdown so từng khối GEN; tệp YAML so giá trị sau khi đọc, không
 * so cách trình bày, mỗi chỗ khác là một dòng. Tệp sinh ra mà repo chưa có cũng là một dòng.
 */
export function generatedDrift(
  currentTexts: ReadonlyMap<string, string>,
  generated: ReadonlyMap<string, string>,
): GeneratedDrift[] {
  const out: GeneratedDrift[] = [];
  for (const [path, want] of generated) {
    const cur = currentTexts.get(path);
    if (cur === undefined) {
      out.push({ path, reason: 'tệp sinh ra chưa có trong repo' });
      continue;
    }
    if (/\.ya?ml$/.test(path)) {
      const a = parseYamlValue(cur, path);
      const b = parseYamlValue(want, path);
      if (!a.ok) {
        out.push({ path, reason: `không đọc được YAML: ${String(a.error.params['reason'])}` });
        continue;
      }
      const pointers = b.ok ? differences(a.value, b.value) : [''];
      for (const pointer of pointers)
        out.push({ path, pointer, reason: `khác đầu ra của bộ sinh tại ${pointer || '/'}` });
      continue;
    }
    if (cur === want) continue;
    let found = false;
    for (const k of GEN_BLOCKS) {
      const a = blockContents(cur, k);
      const b = blockContents(want, k);
      for (const [i, x] of a.entries()) {
        if (x.body === b[i]?.body) continue;
        found = true;
        out.push({ path, block: k, line: x.line, reason: `khối GEN:${k} khác đầu ra của bộ sinh` });
      }
    }
    if (!found) out.push({ path, reason: 'văn bản khác đầu ra của bộ sinh' });
  }
  return out;
}
