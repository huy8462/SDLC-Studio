import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { compileSchema, parseYamlValue } from '@sdlc-studio/core/kernel';
import { describe, expect, it } from 'vitest';

import {
  apisInPhase,
  checkIntegrations,
  checkOpenApi,
  compareApiSpec,
  expandCodes,
  INTEGRATIONS_SCHEMA,
  normField,
  parseIntegrations,
  parseOpenApi,
  resolveRef,
  splitFields,
  srsApis,
  srsErrorCodes,
  type ApiProblem,
  type ApiSpecContext,
  type IntegrationsDoc,
  type SrsApi,
} from './apispec.js';
import { DDD_FILES, errorStatus, genOpenApi, parseDddData } from './generate.js';
import { DIFF_SCHEMA } from './model.js';
import { readAdrRows, readCmpRows, readRequirements, type SrsReq } from './tsd.js';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8');

const CTX: ApiSpecContext = {
  cmpCodes: new Set(['CMP-01', 'CMP-23']),
  dddDocIds: new Set(['DDD-03']),
  adrCodes: new Set(['ADR-006', 'ADR-008']),
  errCodes: new Set(['ERR-S3-01', 'ERR-DOC-02', 'ERR-PRJ-05']),
};

/** Tóm tắt vi phạm để so: `quy tắc @ vị trí`. */
const brief = (ps: readonly ApiProblem[]) => ps.map((p) => `${p.rule} @ ${p.pointer}`);

/** Cây JSON của test, sửa tự do qua `node` và `list`. */
type Node = Record<string, unknown>;

/** Nút đối tượng theo đường đi trong cây của test. */
function node(root: unknown, ...path: readonly (string | number)[]): Node {
  let n = root;
  for (const k of path) n = (n as Node)[String(k)];
  return n as Node;
}

const list = (root: unknown, ...path: readonly (string | number)[]) =>
  node(root, ...path) as unknown as unknown[];

const P = '/things/{id}';
const post = (d: Node) => node(d, 'paths', P, 'post');

const errorBody = {
  description: 'Lỗi',
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
};

// Đặc tả OpenAPI nhỏ nhất đạt mọi quy tắc; từng test sửa một chỗ.
function oas(): Node {
  return {
    openapi: '3.1.0',
    info: { title: 'T', version: '1.0.0' },
    paths: {
      '/things/{id}': {
        post: {
          operationId: 'saveThing',
          'x-cmp': 'CMP-23',
          'x-ddd': 'DDD-03',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { tags: { type: 'array', items: { type: 'string' } } },
                },
              },
            },
          },
          responses: {
            '200': {
              description: 'Thành công',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/Thing' } } },
            },
            '422': errorBody,
            '409': errorBody,
            '403': { $ref: '#/components/responses/Forbidden' },
          },
          'x-errors': ['ERR-S3-01', 'ERR-DOC-02', 'ERR-PRJ-05'],
        },
      },
    },
    components: {
      responses: { Forbidden: errorBody },
      schemas: {
        Thing: { type: 'object', 'x-cmp': 'CMP-23', properties: { name: { type: 'string' } } },
        Error: { type: 'object', 'x-cmp': 'CMP-01', properties: { code: { type: 'string' } } },
      },
    },
  };
}

describe('checkOpenApi: bộ kiểm cấu trúc thay lược đồ gốc OpenAPI 3.1 và spectral:oas', () => {
  it('đặc tả mẫu đạt mọi quy tắc', () => {
    expect(checkOpenApi(oas(), CTX)).toEqual([]);
  });

  it('không phải đối tượng', () => {
    expect(brief(checkOpenApi('x', CTX))).toEqual(['oas3-schema @ ']);
  });

  it('oas3-schema: phiên bản, info, khóa đường dẫn, phương thức lạ, phản hồi', () => {
    const d = oas();
    d.openapi = '3.0.3';
    d.info = { version: '1' };
    node(d, 'paths', P).fetch = {};
    node(post(d), 'responses')['2000'] = { description: 'x' };
    node(post(d), 'responses')['201'] = { content: {} };
    node(d, 'paths').nolead = {
      get: { operationId: 'getX', 'x-cmp': 'CMP-23', 'x-ddd': 'DDD-03' },
    };
    expect(brief(checkOpenApi(d, CTX))).toEqual([
      'oas3-schema @ openapi',
      'oas3-schema @ info.title',
      'oas3-schema @ paths./things/{id}.fetch',
      // Khóa dạng số nguyên được JavaScript xếp theo giá trị số.
      'oas3-schema @ paths./things/{id}.post.responses.201',
      'oas3-schema @ paths./things/{id}.post.responses.2000',
      'oas3-schema @ paths.nolead',
      'oas3-schema @ paths.nolead.get',
    ]);
  });

  it('oas3-schema: tham số thiếu in hoặc schema, thân yêu cầu thiếu content, paths không phải đối tượng', () => {
    const d = oas();
    list(post(d), 'parameters').push({ name: 'q' }, { name: 'r', in: 'query' });
    post(d).requestBody = { required: true };
    expect(brief(checkOpenApi(d, CTX))).toEqual([
      'oas3-schema @ paths./things/{id}.post.parameters.1',
      'oas3-schema @ paths./things/{id}.post.parameters.2',
      'oas3-schema @ paths./things/{id}.post.requestBody',
    ]);
    expect(brief(checkOpenApi({ ...oas(), paths: [] }, CTX))).toEqual([
      'oas3-schema @ paths',
      'sdlc-schema-ref @ components.schemas.Thing',
    ]);
  });

  it('invalid-ref: $ref không trỏ tới nút có thật, hoặc trỏ ra ngoài tệp', () => {
    const d = oas();
    node(d, 'components', 'schemas', 'Thing', 'properties').other = {
      $ref: '#/components/schemas/Nope',
    };
    node(d, 'components', 'schemas', 'Thing', 'properties').ext = { $ref: 'other.yaml#/X' };
    const ps = checkOpenApi(d, CTX);
    expect(brief(ps)).toEqual([
      'invalid-ref @ components.schemas.Thing.properties.other.$ref',
      'invalid-ref @ components.schemas.Thing.properties.ext.$ref',
    ]);
    expect(ps[0]?.message).toContain('#/components/schemas/Nope');
  });

  it('resolveRef: giải mã ~1, ~0 và chỉ số mảng', () => {
    const doc = { paths: { '/a/b': { x: [1, 2] } }, 'k~': 3 };
    expect(resolveRef(doc, '#/paths/~1a~1b/x/1')).toBe(2);
    expect(resolveRef(doc, '#/k~0')).toBe(3);
    expect(resolveRef(doc, '#/paths/none')).toBeUndefined();
    expect(resolveRef(doc, 'x.yaml#/a')).toBeUndefined();
  });

  it('path-params: tham số mẫu chưa khai báo, tham số path thừa, thiếu required, đường dẫn tương đương', () => {
    const d = oas();
    const op = post(d);
    op.parameters = [
      { name: 'other', in: 'path', required: true, schema: { type: 'string' } },
      { name: 'id', in: 'path', schema: { type: 'string' } },
    ];
    node(d, 'paths')['/things/{key}'] = {
      parameters: [{ name: 'key', in: 'path', required: true, schema: { type: 'string' } }],
      get: { ...structuredClone(op), operationId: 'getThing', parameters: undefined },
    };
    expect(brief(checkOpenApi(d, CTX))).toEqual([
      'path-params @ paths./things/{id}.post.parameters.0',
      'path-params @ paths./things/{id}.post.parameters.1',
      'path-params @ paths./things/{key}',
    ]);
  });

  it('tham số path khai báo ở mục đường dẫn được tính cho mọi thao tác', () => {
    const d = oas();
    const op = post(d);
    node(d, 'paths', P).parameters = op.parameters;
    delete op.parameters;
    expect(checkOpenApi(d, CTX)).toEqual([]);
    delete node(d, 'paths', P).parameters;
    expect(brief(checkOpenApi(d, CTX))).toEqual(['path-params @ paths./things/{id}.post']);
  });

  it('operationId trùng là vi phạm của cả operation-operationId-unique và sdlc-operation-id', () => {
    const d = oas();
    node(d, 'paths')['/things'] = { get: { ...structuredClone(post(d)) } };
    delete node(d, 'paths', '/things', 'get').parameters;
    const ps = checkOpenApi(d, CTX);
    expect(brief(ps)).toEqual([
      'operation-operationId-unique @ paths./things.get',
      'sdlc-operation-id @ paths./things.get',
    ]);
    expect(ps[0]?.code).toBe('saveThing');
  });

  it('operation-parameters: hai tham số cùng name và in', () => {
    const d = oas();
    list(post(d), 'parameters').push({ name: 'q', in: 'query', schema: {} });
    list(post(d), 'parameters').push({ name: 'q', in: 'query', schema: {} });
    expect(brief(checkOpenApi(d, CTX))).toEqual([
      'operation-parameters @ paths./things/{id}.post.parameters.2',
    ]);
  });

  it('array-items: lược đồ mảng thiếu items; mảng trong example không bị xét', () => {
    const d = oas();
    node(d, 'components', 'schemas', 'Thing', 'properties').list = {
      type: 'array',
      example: { type: 'array' },
    };
    expect(brief(checkOpenApi(d, CTX))).toEqual([
      'array-items @ components.schemas.Thing.properties.list',
    ]);
  });

  it('sdlc-operation-id: thiếu operationId, không theo camelCase', () => {
    const d = oas();
    post(d).operationId = 'Save_thing';
    expect(checkOpenApi(d, CTX).map((p) => [p.rule, p.code])).toEqual([
      ['sdlc-operation-id', 'Save_thing'],
    ]);
    delete post(d).operationId;
    expect(brief(checkOpenApi(d, CTX))).toEqual(['sdlc-operation-id @ paths./things/{id}.post']);
  });

  it('sdlc-owner: x-cmp không có trong TSD, thiếu x-ddd, x-ddd không có thật', () => {
    const d = oas();
    post(d)['x-cmp'] = 'CMP-99';
    delete post(d)['x-ddd'];
    expect(checkOpenApi(d, CTX).map((p) => [p.rule, p.code])).toEqual([
      ['sdlc-owner', 'CMP-99'],
      ['sdlc-owner', undefined],
    ]);
    post(d)['x-cmp'] = 'CMP-23';
    post(d)['x-ddd'] = 'DDD-99';
    expect(checkOpenApi(d, CTX).map((p) => p.code)).toEqual(['DDD-99']);
  });

  it('sdlc-errors: mẫu mã, mã chưa khai báo trong SRS, thiếu phản hồi dùng lược đồ Error', () => {
    const d = oas();
    const op = post(d);
    op['x-errors'] = ['ERR-S3-1', 'ERR-S3-09', 'ERR-S3-01'];
    delete node(op, 'responses')['422'];
    const ps = checkOpenApi(d, CTX);
    expect(brief(ps)).toEqual([
      'sdlc-errors @ paths./things/{id}.post.x-errors.0',
      'sdlc-errors @ paths./things/{id}.post.x-errors.1',
      'sdlc-errors @ paths./things/{id}.post.responses',
    ]);
    expect(ps[1]?.message).toBe('ERR-S3-09 chưa khai báo trong SRS');
    expect(ps[2]?.message).toContain('ERR-S3-09, ERR-S3-01');
    expect(ps[2]?.message).toContain('phản hồi 422');
    op['x-errors'] = 'ERR-S3-01';
    expect(brief(checkOpenApi(d, CTX))).toEqual(['sdlc-errors @ paths./things/{id}.post.x-errors']);
  });

  it('sdlc-errors: mã 409 cần phản hồi 409, mã 403 dùng phản hồi Forbidden chung; không cần 422 khi không có mã 422', () => {
    const d = oas();
    const op = post(d);
    op['x-errors'] = ['ERR-DOC-02', 'ERR-PRJ-05'];
    delete node(op, 'responses')['422'];
    expect(checkOpenApi(d, CTX)).toEqual([]);
    node(op, 'responses')['409'] = {
      description: 'x',
      content: { 'application/json': { schema: {} } },
    };
    delete node(op, 'responses')['403'];
    expect(checkOpenApi(d, CTX).map((p) => p.message)).toEqual([
      'Thao tác có ERR-DOC-02 trong x-errors nhưng thiếu phản hồi 409 dùng lược đồ Error',
      'Thao tác có ERR-PRJ-05 trong x-errors nhưng thiếu phản hồi 403 dùng lược đồ Error',
    ]);
    expect([
      errorStatus('ERR-PRJ-05'),
      errorStatus('ERR-GAT-07'),
      errorStatus('ERR-S3-01'),
    ]).toEqual(['403', '409', '422']);
  });

  it('sdlc-schema-ref: thân có tên viết tại chỗ, lược đồ thiếu x-cmp, lược đồ không ai tham chiếu', () => {
    const d = oas();
    const op = post(d);
    node(op, 'responses', '200', 'content', 'application/json').schema = {
      type: 'array',
      items: { type: 'object', title: 'Thing' },
    };
    delete node(d, 'components', 'schemas', 'Error')['x-cmp'];
    node(d, 'components', 'schemas').Self = {
      type: 'object',
      'x-cmp': 'CMP-23',
      properties: { s: { $ref: '#/components/schemas/Self' } },
    };
    expect(brief(checkOpenApi(d, CTX))).toEqual([
      'sdlc-schema-ref @ paths./things/{id}.post.responses.200.content.application/json.schema',
      'sdlc-schema-ref @ components.schemas.Thing',
      'sdlc-schema-ref @ components.schemas.Error',
      'sdlc-schema-ref @ components.schemas.Self',
    ]);
  });
});

// integrations.yaml nhỏ nhất đạt mọi quy tắc.
function integ(): Node {
  return {
    contractVersion: '0.1.0',
    schemaDialect: 'https://json-schema.org/draft/2020-12/schema',
    definitions: { Usage: { type: 'object' } },
    contracts: [
      {
        'x-srs-api': 'API-01',
        name: 'Kết nối Claude',
        component: 'CMP-07',
        transport: 'tiến trình con',
        errors: ['ERR-AIC-01'],
        operations: [
          {
            operationId: 'claude.test',
            input: {
              type: 'object',
              required: ['mode'],
              properties: {
                mode: { type: 'string', 'x-srs-field': 'Cách kết nối' },
                cwd: { type: 'string', 'x-technical': true, 'x-adr': 'ADR-008' },
              },
            },
            output: {
              type: 'object',
              properties: {
                usage: { $ref: '#/definitions/Usage', 'x-srs-field': 'Lượng sử dụng' },
                report: {
                  $ref: 'openapi.yaml#/components/schemas/Thing',
                  'x-srs-field': 'Báo cáo',
                },
              },
            },
          },
          {
            operationId: 'git.worktree',
            'x-technical': true,
            'x-adr': 'ADR-008',
            input: { type: 'object', properties: { branch: { type: 'string' } } },
          },
        ],
      },
    ],
  };
}

describe('checkIntegrations: lược đồ, x-srs-api, sdlc-technical-field', () => {
  const ctx = { ...CTX, openapi: oas() };

  it('tệp mẫu đạt', () => {
    expect(checkIntegrations(integ(), ctx)).toEqual([]);
  });

  it('lược đồ nhúng bằng đúng tools/tsd-ddd/integrations.schema.json', () => {
    expect(INTEGRATIONS_SCHEMA).toEqual(JSON.parse(read('tools/tsd-ddd/integrations.schema.json')));
  });

  it('sai lược đồ integrations.schema.json, thiếu x-srs-api', () => {
    const d = integ();
    delete d.contractVersion;
    node(d, 'contracts', 0).component = 'CMP-7';
    delete node(d, 'contracts', 0)['x-srs-api'];
    const ps = checkIntegrations(d, ctx);
    expect(brief(ps)).toEqual([
      'integrations-schema @ ',
      'integrations-schema @ contracts.0',
      'integrations-schema @ contracts.0.component',
      'sdlc-srs-api @ contracts.0',
    ]);
    expect(ps[0]?.message).toMatch(/^Không đúng lược đồ integrations.schema.json: /);
  });

  it('sdlc-technical-field: thiếu nhãn, có cả hai nhãn, kỹ thuật thiếu ADR hoặc ADR không có thật', () => {
    const d = integ();
    const props = node(d, 'contracts', 0, 'operations', 0, 'input', 'properties');
    props.none = { type: 'string' };
    props.both = { type: 'string', 'x-srs-field': 'A', 'x-technical': true, 'x-adr': 'ADR-008' };
    props.noAdr = { type: 'string', 'x-technical': true };
    props.badAdr = { type: 'string', 'x-technical': true, 'x-adr': 'ADR-999' };
    node(d, 'contracts', 0, 'operations', 1)['x-adr'] = 'ADR-998';
    const ps = checkIntegrations(d, ctx);
    expect(ps.map((p) => `${p.pointer}: ${p.message}`)).toEqual([
      'contracts.0.operations.0.input.properties.none: claude.test, đầu vào "none": thiếu x-srs-field, hoặc x-technical: true kèm x-adr',
      'contracts.0.operations.0.input.properties.both: claude.test, đầu vào "both": có cả x-srs-field và x-technical; chỉ được có một',
      'contracts.0.operations.0.input.properties.noAdr: claude.test, đầu vào "noAdr": x-technical thiếu x-adr',
      'contracts.0.operations.0.input.properties.badAdr: claude.test, đầu vào "badAdr": x-adr "ADR-999" không phải ADR có thật',
      'contracts.0.operations.1: Thao tác git.worktree: x-adr "ADR-998" không phải ADR có thật',
    ]);
    expect(new Set(ps.map((p) => p.code))).toEqual(new Set(['API-01']));
  });

  it('nhãn ở cấp thao tác áp dụng cho mọi thuộc tính của thao tác', () => {
    const d = integ();
    const op = node(d, 'contracts', 0, 'operations', 0);
    op['x-srs-field'] = 'Kiểm tra kết nối';
    node(op, 'input', 'properties').none = { type: 'string' };
    expect(checkIntegrations(d, ctx)).toEqual([]);
  });

  it('$ref: #/definitions và openapi.yaml#/... phải trỏ tới nút có thật; tệp khác không được phép', () => {
    const d = integ();
    const out = node(d, 'contracts', 0, 'operations', 0, 'output', 'properties');
    out.a = { $ref: '#/definitions/Nope', 'x-srs-field': 'A' };
    out.b = { $ref: 'openapi.yaml#/components/schemas/Nope', 'x-srs-field': 'B' };
    out.c = { $ref: 'other.yaml#/x', 'x-srs-field': 'C' };
    expect(brief(checkIntegrations(d, ctx))).toEqual([
      'invalid-ref @ contracts.0.operations.0.output.properties.a.$ref',
      'invalid-ref @ contracts.0.operations.0.output.properties.b.$ref',
      'invalid-ref @ contracts.0.operations.0.output.properties.c.$ref',
    ]);
    // Không có openapi.yaml trong ngữ cảnh thì không kiểm được tham chiếu sang đó.
    expect(brief(checkIntegrations(d, CTX))).toHaveLength(2);
  });
});

describe('đọc tệp đặc tả API (ERR-S3-03)', () => {
  it('YAML hỏng, không phải đối tượng hoặc sai lược đồ là ERR-S3-03 kèm tên tệp', () => {
    const bad = parseOpenApi('a: [', 'x.yaml');
    expect(bad.ok ? undefined : bad.error).toMatchObject({
      code: 'ERR-S3-03',
      params: { file: 'x.yaml' },
    });
    const list = parseOpenApi('- 1');
    expect(list.ok ? undefined : list.error.code).toBe('ERR-S3-03');
    const schema = parseIntegrations('contractVersion: 1');
    expect(schema.ok ? undefined : schema.error).toMatchObject({
      code: 'ERR-S3-03',
      params: { file: 'docs/DDD/api/integrations.yaml' },
    });
    expect(parseIntegrations('a: [').ok).toBe(false);
  });

  it('tệp đúng thì trả giá trị', () => {
    const r = parseIntegrations(JSON.stringify(integ()));
    expect(r.ok && r.value.contracts[0]?.['x-srs-api']).toBe('API-01');
  });
});

describe('đọc khai báo API của SRS', () => {
  it('expandCodes, splitFields, normField', () => {
    expect(expandCodes('ERR-AIC-01 đến ERR-AIC-03, ERR-S7-06', 'ERR')).toEqual([
      'ERR-AIC-01',
      'ERR-AIC-02',
      'ERR-AIC-03',
      'ERR-S7-06',
    ]);
    expect(expandCodes('FR-TRC-01 đến 03; FR-S3-08', 'FR')).toEqual([
      'FR-TRC-01',
      'FR-TRC-02',
      'FR-TRC-03',
      'FR-S3-08',
    ]);
    expect(splitFields('A (x; y); b ;; -')).toEqual(['A (x; y)', 'b']);
    expect(normField('  **Trạng thái** (hoàn thành, (bị) dừng)  của  `X`. ')).toBe(
      'trạng thái của x',
    );
  });

  const SRS = [
    [
      '<!-- sdlc:table declares=API -->',
      '| Mã | Tên | FR |',
      '|---|---|---|',
      '| API-01 | Kết nối | FR-A-01 |',
      '| API-02 | Repo | FR-A-02 |',
      '| API-09 | Chưa đặc tả | FR-A-09 |',
      '',
      '## 8. Tích hợp',
      '',
      '### 8.1. API-01 Kết nối',
      '',
      '| Mục | Nội dung |',
      '|---|---|',
      '| FR liên quan | FR-A-01 đến 03 |',
      '| Đầu vào | Cách kết nối (thuê bao; khóa); mô hình |',
      '| Đầu ra | Trạng thái (xong, lỗi) |',
      '| Mã lỗi | ERR-A-01 đến ERR-A-02 |',
      '',
      '| Mục | API-02 Repo | API-03 Lệnh |',
      '|---|---|---|',
      '| Thao tác | Đọc tệp; ghi tệp | |',
      '| Đầu vào | | Đường dẫn repo |',
      '| Mã thoát | | 2: không chạy được (ERR-A-05) |',
      '| Mã lỗi | ERR-A-04 | |',
    ].join('\n'),
    [
      '## 8. Tích hợp',
      '',
      'Giai đoạn này dùng lại API-01 với các điểm riêng:',
      '',
      '| Mục | Nội dung |',
      '|---|---|',
      '| Đầu vào | ngôn ngữ giao diện; mô hình |',
      '| Mã lỗi | ERR-B-01 |',
      '',
      '### 8.2. API-04 Tác tử',
      '',
      '| Mục | Nội dung |',
      '|---|---|',
      '| Đầu ra | Trạng thái |',
      '| Thời gian chờ, gọi lại, mã lỗi | Như API-01 |',
      '',
      '**Đầu vào**',
      '',
      '| STT | Trường API | Kiểu | Bắt buộc |',
      '|---|---|---|---|',
      '| 1 | Nhánh | Chuỗi | M |',
      '| 2 | Số lượt | Số nguyên | O |',
      '',
      '### 8.3. Không phải API',
      '',
      '| Mục | Nội dung |',
      '|---|---|',
      '| Đầu vào | bị bỏ qua vì không xác định được API |',
    ].join('\n'),
  ];

  it('gộp danh mục, bảng hai cột, bảng nhiều cột, bảng sau đoạn văn nêu mã API, bảng trường có kiểu', () => {
    const apis = srsApis(SRS);
    expect(apis.map((a) => a.code)).toEqual(['API-01', 'API-02', 'API-03', 'API-04', 'API-09']);
    const [a1, a2, a3, a4, a9] = apis;
    expect(a1).toEqual({
      code: 'API-01',
      title: 'Kết nối',
      frs: ['FR-A-01', 'FR-A-02', 'FR-A-03'],
      inputs: [
        { name: 'Cách kết nối (thuê bao; khóa)' },
        { name: 'mô hình' },
        { name: 'ngôn ngữ giao diện' },
      ],
      outputs: [{ name: 'Trạng thái (xong, lỗi)' }],
      operations: [],
      errors: ['ERR-A-01', 'ERR-A-02', 'ERR-B-01'],
      detailed: true,
      typed: false,
    });
    expect(a2).toMatchObject({
      operations: ['Đọc tệp', 'ghi tệp'],
      errors: ['ERR-A-04'],
      inputs: [],
    });
    // Không có dòng mã lỗi: dùng mã ERR ghi ở các dòng khác của cột.
    expect(a3).toMatchObject({
      title: 'Lệnh',
      inputs: [{ name: 'Đường dẫn repo' }],
      errors: ['ERR-A-05'],
    });
    // "Như API-01": dùng mã lỗi của API-01.
    expect(a4).toMatchObject({
      errors: ['ERR-A-01', 'ERR-A-02', 'ERR-B-01'],
      typed: true,
      inputs: [
        { name: 'Nhánh', type: 'Chuỗi', required: true },
        { name: 'Số lượt', type: 'Số nguyên', required: false },
      ],
    });
    expect(a9).toMatchObject({ detailed: false, inputs: [], errors: [] });
  });

  it('bảng trường có cột chiều: dòng có chiều lạ bị bỏ qua', () => {
    const text = [
      '### API-05 Lệnh',
      '',
      '| Trường | Chiều | Kiểu | Bắt buộc |',
      '|---|---|---|---|',
      '| Đường dẫn | Vào | Chuỗi | M |',
      '| Kết quả | Ra | Logic | Có điều kiện |',
      '| Ghi chú | Cả hai | Chuỗi | O |',
    ].join('\n');
    expect(srsApis([text])).toEqual([
      {
        code: 'API-05',
        title: '',
        frs: [],
        inputs: [{ name: 'Đường dẫn', type: 'Chuỗi', required: true }],
        outputs: [{ name: 'Kết quả', type: 'Logic' }],
        operations: [],
        errors: [],
        detailed: false,
        typed: true,
      },
    ]);
  });

  it('srsErrorCodes đọc bảng declares=ERR', () => {
    const text =
      '<!-- sdlc:table declares=ERR -->\n| Mã | Điều kiện |\n|---|---|\n| ERR-A-01 | x |\n| khác | y |';
    expect([...srsErrorCodes([text])]).toEqual(['ERR-A-01']);
  });

  it('apisInPhase: chỉ API có FR liên quan với pha nhỏ hơn hoặc bằng pha hiện tại (CHK-S3-04)', () => {
    const reqs = [
      { code: 'FR-A-01', kind: 'FR', statement: '', phase: 0, phaseText: '0', line: 1 },
      { code: 'FR-A-02', kind: 'FR', statement: '', phase: 3, phaseText: '3', line: 2 },
    ] as SrsReq[];
    const apis = srsApis(SRS);
    expect(apisInPhase(apis, reqs, 2).map((a) => a.code)).toEqual(['API-01']);
    expect(apisInPhase(apis, reqs, 3).map((a) => a.code)).toEqual(['API-01', 'API-02']);
  });
});

const api = (over: Partial<SrsApi>): SrsApi => ({
  code: 'API-01',
  title: 'Kết nối Claude',
  frs: [],
  inputs: [{ name: 'Cách kết nối (thuê bao)' }],
  outputs: [{ name: 'lượng sử dụng' }, { name: 'báo cáo' }],
  operations: [],
  errors: ['ERR-AIC-01'],
  detailed: true,
  typed: false,
  ...over,
});

const doc = (d: Node = integ()) => d as unknown as IntegrationsDoc;

describe('compareApiSpec (BR-S3-21; số khác biệt lớn hơn 0 làm CHK-S3-04 không đạt, BR-S3-03)', () => {
  it('không có khác biệt khi trường, mã lỗi khớp', () => {
    expect(compareApiSpec([api({})], doc())).toEqual([]);
  });

  it('API chưa có hợp đồng', () => {
    expect(compareApiSpec([api({ code: 'API-05' })], doc())).toEqual([
      {
        api: 'API-05',
        subject: 'operation',
        name: 'API-05',
        attribute: 'missing_in_ddd',
        srsValue: 'Kết nối Claude',
      },
    ]);
  });

  it('thiếu trường: không có x-srs-field nào bắt đầu bằng tên trường đã chuẩn hóa, cùng phía', () => {
    const diffs = compareApiSpec(
      [
        api({
          inputs: [
            { name: 'Cách kết nối' },
            { name: 'Lượng sử dụng' },
            { name: 'Cách kết nối mới' },
          ],
        }),
      ],
      doc(),
    );
    expect(diffs.map((d) => `${d.subject} ${d.attribute} ${d.name}`)).toEqual([
      'field missing_in_ddd Lượng sử dụng',
      'field missing_in_ddd Cách kết nối mới',
    ]);
  });

  it('tiêu chí 6 của SRS-03: trường kỹ thuật có ADR không là khác biệt; bỏ ADR thì là khác biệt', () => {
    const d = integ();
    expect(compareApiSpec([api({})], doc(d))).toEqual([]);
    delete node(d, 'contracts', 0, 'operations', 0, 'input', 'properties', 'cwd')['x-adr'];
    expect(compareApiSpec([api({})], doc(d))).toEqual([
      {
        api: 'API-01',
        operation: 'claude.test',
        subject: 'field',
        name: 'cwd',
        attribute: 'extra_in_ddd',
        dddValue: 'input.cwd',
      },
    ]);
    // ADR không có thật cũng không được miễn khi có danh sách ADR.
    node(d, 'contracts', 0, 'operations', 0, 'input', 'properties', 'cwd')['x-adr'] = 'ADR-999';
    expect(compareApiSpec([api({})], doc(d), { adrCodes: CTX.adrCodes })).toHaveLength(1);
    expect(compareApiSpec([api({})], doc(d))).toEqual([]);
  });

  it('trường không nhãn là trường thừa; thao tác kỹ thuật có ADR thì không', () => {
    const d = integ();
    node(d, 'contracts', 0, 'operations', 0, 'output', 'properties').extra = { type: 'string' };
    expect(
      compareApiSpec([api({})], doc(d)).map((x) => [x.operation, x.name, x.attribute]),
    ).toEqual([['claude.test', 'extra', 'extra_in_ddd']]);
  });

  it('mã lỗi thiếu hoặc thừa; API chỉ có trong danh mục có tập mã lỗi SRS rỗng', () => {
    const diffs = compareApiSpec([api({ errors: ['ERR-AIC-02'] })], doc());
    expect(diffs).toEqual([
      {
        api: 'API-01',
        subject: 'error',
        name: 'ERR-AIC-02',
        attribute: 'missing_in_ddd',
        srsValue: 'ERR-AIC-02',
      },
      {
        api: 'API-01',
        subject: 'error',
        name: 'ERR-AIC-01',
        attribute: 'extra_in_ddd',
        dddValue: 'ERR-AIC-01',
      },
    ]);
    // Mục 6.5 của DDD tổng quan không miễn API chỉ có dòng trong danh mục: SRS không ghi mã lỗi nào
    // cho API đó, nên mã lỗi của hợp đồng là thừa.
    expect(compareApiSpec([api({ errors: [], detailed: false })], doc())).toEqual([
      {
        api: 'API-01',
        subject: 'error',
        name: 'ERR-AIC-01',
        attribute: 'extra_in_ddd',
        dddValue: 'ERR-AIC-01',
      },
    ]);
  });

  it('API mô tả theo thao tác: thao tác thiếu, thao tác không nhãn là thừa', () => {
    const d = integ();
    const ops = list(d, 'contracts', 0, 'operations');
    node(ops, 0)['x-srs-field'] = 'Kiểm tra kết nối Claude';
    ops.push({ operationId: 'git.other', input: { type: 'object', properties: {} } });
    const diffs = compareApiSpec(
      [api({ operations: ['Kiểm tra kết nối', 'Đọc tệp'], inputs: [], outputs: [] })],
      doc(d),
    );
    expect(diffs.map((x) => `${x.subject} ${x.attribute} ${x.name}`)).toEqual([
      'operation missing_in_ddd Đọc tệp',
      'operation extra_in_ddd git.other',
    ]);
  });

  it('bảng SRS có cột kiểu và bắt buộc: so kiểu và tính bắt buộc', () => {
    const typed = api({
      typed: true,
      inputs: [
        { name: 'Cách kết nối', type: 'Số nguyên', required: false },
        { name: 'Cách kết nối', type: 'chuỗi', required: true },
      ],
      outputs: [{ name: 'Lượng sử dụng', type: 'Đối tượng', required: true }],
    });
    const diffs = compareApiSpec([typed], doc());
    expect(diffs).toEqual([
      {
        api: 'API-01',
        operation: 'claude.test',
        subject: 'field',
        name: 'Cách kết nối',
        attribute: 'type',
        srsValue: 'Số nguyên',
        dddValue: 'string',
      },
      {
        api: 'API-01',
        operation: 'claude.test',
        subject: 'field',
        name: 'Cách kết nối',
        attribute: 'required',
        srsValue: 'O',
        dddValue: 'M',
      },
      {
        api: 'API-01',
        operation: 'claude.test',
        subject: 'field',
        name: 'Lượng sử dụng',
        attribute: 'required',
        srsValue: 'M',
        dddValue: 'O',
      },
    ]);
    // Bảng dạng mô tả (không có cột kiểu, bắt buộc): chỉ so tên và mã lỗi.
    expect(compareApiSpec([{ ...typed, typed: false }], doc())).toEqual([]);
  });

  it('mỗi khác biệt đúng lược đồ ApiDiff của model.ts', () => {
    const diffs = compareApiSpec([api({ code: 'API-05' }), api({ errors: ['ERR-AIC-02'] })], doc());
    expect(diffs).toHaveLength(3);
    const validate = compileSchema(DIFF_SCHEMA);
    for (const d of diffs) expect(validate(d).ok).toBe(true);
  });
});

// ---------------------------------------------------------------- bộ tài liệu của SDLC-Studio

const srsTexts = readdirSync(`${root}docs/SRS`)
  .filter((f) => f.endsWith('.vi.md'))
  .sort()
  .map((f) => read(`docs/SRS/${f}`));

function realContext(): ApiSpecContext {
  const ddd = readdirSync(`${root}docs/DDD`).filter((f) => f.endsWith('.vi.md'));
  return {
    cmpCodes: new Set(readCmpRows(read('docs/TSD/TSD-SDLC-Studio.vi.md')).map((r) => r.code)),
    adrCodes: new Set(readAdrRows(read('docs/TSD/TSD-ADR.vi.md')).map((r) => r.code)),
    errCodes: srsErrorCodes(srsTexts),
    dddDocIds: new Set(
      ddd.flatMap((f) => /^id:\s*(\S+)\s*$/m.exec(read(`docs/DDD/${f}`))?.[1] ?? []),
    ),
  };
}

describe('bộ đặc tả API của SDLC-Studio (đầu vào của TSK-111)', () => {
  const ctx = realContext();
  const openapi = parseOpenApi(read('docs/DDD/api/openapi.yaml'));
  const integrationsText = read('docs/DDD/api/integrations.yaml');

  it('ngữ cảnh: 28 CMP, 23 ADR, mã ERR của SRS, 10 tài liệu DDD', () => {
    expect(ctx.cmpCodes.size).toBe(28);
    expect(ctx.adrCodes.size).toBe(23);
    expect(ctx.errCodes.has('ERR-S3-03')).toBe(true);
    expect([...ctx.dddDocIds].sort()).toEqual([
      'DDD-00',
      'DDD-01',
      'DDD-02',
      'DDD-03',
      'DDD-04',
      'DDD-05',
      'DDD-06',
      'DDD-07',
      'DDD-08',
      'DDD-SDLC-STUDIO',
    ]);
  });

  it('openapi.yaml của repo (đầu ra cũ của gen.py): 4 vi phạm sdlc-schema-ref, hết khi sinh lại', () => {
    expect(openapi.ok).toBe(true);
    const ps = checkOpenApi(openapi.ok ? openapi.value : undefined, ctx);
    expect(ps.map((p) => `${p.rule} @ ${p.pointer}: ${p.message}`)).toEqual([
      'sdlc-schema-ref @ components.schemas.InstallConfig: Lược đồ "InstallConfig" không được thao tác hay lược đồ nào tham chiếu',
      'sdlc-schema-ref @ components.schemas.ModelCallLog: Lược đồ "ModelCallLog" không được thao tác hay lược đồ nào tham chiếu',
      'sdlc-schema-ref @ components.schemas.Link: Lược đồ "Link" không được thao tác hay lược đồ nào tham chiếu',
      'sdlc-schema-ref @ components.schemas.Error: Lược đồ "Error" thiếu x-cmp',
    ]);
  });

  it('đầu ra của genOpenApi trên _data của repo đạt mọi quy tắc của checkOpenApi', () => {
    const data = parseDddData(read(DDD_FILES.entities), read(DDD_FILES.endpoints));
    if (!data.ok) throw new Error(JSON.stringify(data.error));
    const doc = genOpenApi(data.value.entities, data.value.endpoints);
    expect(checkOpenApi(doc, ctx)).toEqual([]);
  });

  it('integrations.yaml: đúng lược đồ, đủ x-srs-api, không vi phạm sdlc-technical-field', () => {
    const v = parseYamlValue(integrationsText);
    expect(v.ok).toBe(true);
    const ps = checkIntegrations(v.ok ? v.value : undefined, {
      ...ctx,
      openapi: openapi.ok ? openapi.value : undefined,
    });
    expect(ps).toEqual([]);
    expect(parseIntegrations(integrationsText).ok).toBe(true);
  });

  it('SRS khai báo 13 API, mỗi API có bảng đặc tả', () => {
    const apis = srsApis(srsTexts);
    expect(apis.map((a) => a.code)).toEqual(
      Array.from({ length: 13 }, (_, i) => `API-${String(i + 1).padStart(2, '0')}`),
    );
    expect(apis.every((a) => a.detailed && !a.typed)).toBe(true);
    const byCode = new Map(apis.map((a) => [a.code, a]));
    expect(byCode.get('API-02')?.operations).toHaveLength(5);
    expect(byCode.get('API-07')?.errors).toEqual([
      'ERR-S4-04',
      'ERR-S8-03',
      'ERR-S8-04',
      'ERR-S8-05',
    ]);
    expect(byCode.get('API-08')?.errors).toEqual(byCode.get('API-01')?.errors);
    expect(byCode.get('API-12')?.errors).toEqual([
      'ERR-S7-01',
      'ERR-S7-02',
      'ERR-S7-03',
      'ERR-S7-04',
      'ERR-S7-06',
    ]);
  });

  const DIFFS_PHASE_2 = [
    'API-01 field missing_in_ddd: diễn biến từng bước để hiển thị tiến độ',
    'API-03 field missing_in_ddd: ở dạng bảng cho người đọc và dạng có cấu trúc cho máy đọc',
    'API-04 field missing_in_ddd: số cổng từ 1 đến 8',
    'API-04 error extra_in_ddd: ERR-TRC-01',
    'API-05 field missing_in_ddd: Theo từng giai đoạn: tỷ lệ lỗi cài sẵn được phát hiện',
    'API-05 field missing_in_ddd: tỷ lệ theo BR-COR-24',
    'API-05 field missing_in_ddd: số dòng thừa',
    'API-05 error extra_in_ddd: ERR-AIC-01',
    'API-07 field missing_in_ddd: Địa chỉ môi trường dùng dữ liệu mẫu',
    'API-07 field missing_in_ddd: kịch bản chụp của mục UG',
    'API-07 field missing_in_ddd: kích thước cửa sổ 1440 x 900 điểm ảnh',
    'API-07 field missing_in_ddd: Tệp ảnh PNG cho từng bước',
    'API-07 field missing_in_ddd: tọa độ của phần tử được thao tác ở bước đó (dùng làm vùng đánh dấu)',
  ];

  const DIFFS_LATER = [
    'API-08 field missing_in_ddd: lý do trả lại của lần trước nếu có',
    'API-09 field missing_in_ddd: danh sách phát hiện (mức, vị trí, mô tả) khi đọc theo tệp báo cáo',
    'API-10 field missing_in_ddd: thân yêu cầu lấy từ dữ liệu của TC',
    'API-12 field missing_in_ddd: thời điểm bắt đầu và kết thúc',
    'API-13 field missing_in_ddd: Tệp báo cáo ở định dạng có cấu trúc do dự án cấu hình',
  ];

  it('compareApiSpec: khác biệt hiện có ở Pha 2 (API-01 đến 07) và khi xét mọi pha', () => {
    const parsed = parseIntegrations(integrationsText);
    if (!parsed.ok) throw new Error(parsed.error.code);
    const apis = srsApis(srsTexts);
    const reqs = srsTexts.flatMap(readRequirements);
    const show = (phase: number) =>
      compareApiSpec(apisInPhase(apis, reqs, phase), parsed.value, { adrCodes: ctx.adrCodes }).map(
        (d) => `${d.api} ${d.subject} ${d.attribute}: ${d.name}`,
      );
    expect(apisInPhase(apis, reqs, 2).map((a) => a.code)).toEqual([
      'API-01',
      'API-02',
      'API-03',
      'API-04',
      'API-05',
      'API-06',
      'API-07',
    ]);
    expect(show(2)).toEqual(DIFFS_PHASE_2);
    expect(show(9)).toEqual([...DIFFS_PHASE_2, ...DIFFS_LATER]);
  });
});
