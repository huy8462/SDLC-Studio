import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { parseYamlValue } from '@sdlc-studio/core/kernel';
import { describe, expect, it } from 'vitest';

import {
  DDD_FILES,
  ERROR_SCHEMA_CMP,
  ddData,
  differences,
  dddDocIdOf,
  endpointsMarkdown,
  entityMarkdown,
  erMarkdown,
  errorStatus,
  expandErrors,
  fieldSchema,
  firstDifference,
  formatOpenApi,
  generate,
  generatedDrift,
  genOpenApi,
  inlineSchema,
  injectGenerated,
  parseDddData,
  splitTop,
  successStatus,
  type DddEndpoint,
  type DddEntity,
} from './generate.js';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8');

const data = parseDddData(read(DDD_FILES.entities), read(DDD_FILES.endpoints));
if (!data.ok) throw new Error(JSON.stringify(data.error));
const { entities, endpoints } = data.value;

/** Mọi tệp DDD của bộ SDLC-Studio (như glob `DDD-*.md` của gen.py). */
const dddPaths = readdirSync(`${root}docs/DDD`)
  .filter((f) => /^DDD-.*\.md$/.test(f))
  .sort()
  .map((f) => `docs/DDD/${f}`);
const texts = new Map(dddPaths.map((p) => [p, read(p)]));

/**
 * Chỗ `docs/DDD/api/openapi.yaml` của repo đã bị sửa tay sau lần chạy gen.py cuối, chưa đưa về nguồn
 * (`tools/tsd-ddd/spec/*.txt`, nay là `docs/DDD/_data/*.yaml`). Đã chứng minh lệch nằm ở tệp repo chứ
 * không ở bản chuyển: chạy `python3 tools/tsd-ddd/gen.py` trên một bản sao (docs/SRS, docs/TSD,
 * docs/DDD, tools/tsd-ddd) ngoài repo cho `openapi.yaml` bằng đúng `genOpenApi` (không chỗ khác nào), và
 * khác tệp repo đúng ở các chỗ dưới đây; các tệp Markdown DDD-* thì gen.py cho đúng từng byte như repo.
 * Sửa tay đến từ TSK-048 (SignoffView), TSK-067 (DomainPackInfo, CR-013), TSK-070 (confirmUnsigned),
 * TSK-073, TSK-074 (bộ đề), TSK-079, TSK-081 (nguồn giai đoạn 1), TSK-085 (giai đoạn 2). Khi nguồn được
 * bổ sung, xóa dòng tương ứng ở đây.
 */
const op = (path: string, method: string, rest: string) =>
  `/paths/${`/api/v1${path}`.replaceAll('/', '~1')}/${method}/${rest}`;
const JSON_BODY = 'requestBody/content/application~1json/schema';
const JSON_200 = 'responses/200/content/application~1json/schema';
const HAND_EDITED = [
  op(
    '/projects/{projectId}/documents/{docId}/sections/{sectionId}',
    'put',
    `${JSON_BODY}/properties/confirmUnsigned`,
  ),
  op('/projects/{projectId}/gates/{gate}/signoffs', 'get', `${JSON_200}/items/$ref`),
  op('/evals/{evalRunId}', 'get', 'parameters/1'),
  op('/projects/{projectId}/s1/sources', 'get', `${JSON_200}/properties/report`),
  op('/projects/{projectId}/s1/sources', 'get', `${JSON_200}/properties/linkChecks`),
  op('/projects/{projectId}/s1/sources', 'get', `${JSON_200}/required/3`),
  op('/projects/{projectId}/s1/sources/check-links', 'post', `${JSON_200}/$ref`),
  op('/projects/{projectId}/s1/sources/check-links', 'post', `${JSON_200}/type`),
  op('/projects/{projectId}/s1/sources/check-links', 'post', `${JSON_200}/items`),
  op(
    '/projects/{projectId}/s2/brd-review/{lineId}',
    'put',
    `${JSON_BODY}/properties/answer/maxLength`,
  ),
  op(
    '/projects/{projectId}/s2/brd-review/{lineId}',
    'put',
    `${JSON_BODY}/properties/recommendation`,
  ),
  op('/projects/{projectId}/s2/brd-review/{lineId}', 'put', `${JSON_BODY}/properties/status`),
  op('/projects/{projectId}/s2/brd-review/{lineId}', 'put', `${JSON_BODY}/properties/crCode`),
  op('/projects/{projectId}/s2/brd-review/{lineId}', 'put', `${JSON_BODY}/required`),
  op('/projects/{projectId}/s2/functions', 'get', `${JSON_200}/properties/scope`),
  op(
    '/projects/{projectId}/s2/examples/recompute',
    'post',
    'responses/201/content/application~1json/schema/items/$ref',
  ),
  op(
    '/projects/{projectId}/s2/diagrams/render',
    'post',
    `${JSON_BODY}/properties/source/maxLength`,
  ),
  op('/projects/{projectId}/s2/diagrams/render', 'post', `${JSON_BODY}/properties/type/enum`),
  '/components/schemas/DomainPackInfo/properties/title',
  '/components/schemas/DomainPackInfo/properties/languages',
  '/components/schemas/DomainPackInfo/properties/source',
  '/components/schemas/DomainPackInfo/properties/templates',
  '/components/schemas/DomainPackInfo/properties/vagueWords',
  '/components/schemas/EvalStageResult/properties/note',
  '/components/schemas/LinkCheck/x-store',
  '/components/schemas/NumericExample/properties/variables/additionalProperties',
  '/components/schemas/SignoffView',
  '/components/schemas/ExampleResult',
];

/**
 * Chỗ `genOpenApi` cố ý khác `gen_openapi` (đề nghị ghi vào yêu cầu thay đổi số 14, xem đầu
 * generate.ts): `Error` có `x-cmp`; bỏ lược đồ của thực thể không thao tác nào dùng tới (`ProjectRef`
 * chỉ được `InstallConfig` dùng). Hết khi `openapi.yaml` của repo được sinh lại.
 */
const NOT_GEN_PY = [
  '/components/schemas/Error/x-cmp',
  '/components/schemas/InstallConfig',
  '/components/schemas/ProjectRef',
  '/components/schemas/ModelCallLog',
  '/components/schemas/Link',
];
const KNOWN = [...HAND_EDITED, ...NOT_GEN_PY].sort();

const unesc = (k: string) => k.replaceAll('~1', '/').replaceAll('~0', '~');

/** Bản sao của `repo` mà tại mỗi chỗ trong `pointers` lấy theo `gen` (xóa khi `gen` không có). */
function revert(repo: unknown, gen: unknown, pointers: readonly string[]): unknown {
  const out = structuredClone(repo);
  // Đi từ cuối lên để xóa phần tử mảng không làm lệch chỉ số của chỗ khác.
  for (const p of [...pointers].reverse()) {
    const keys = p.split('/').slice(1).map(unesc);
    const last = keys.pop() ?? '';
    let a = out as Record<string, unknown>;
    let g = gen as Record<string, unknown> | undefined;
    for (const k of keys) {
      a = a[k] as Record<string, unknown>;
      g = g?.[k] as Record<string, unknown> | undefined;
    }
    const want = g?.[last];
    if (want !== undefined) a[last] = structuredClone(want);
    else if (Array.isArray(a)) a.splice(Number(last), 1);
    else Reflect.deleteProperty(a, last);
  }
  return out;
}

const names = new Set(['User', 'Project']);
const value = <T>(r: { ok: true; value: T } | { ok: false }) => (r.ok ? r.value : 'LỖI');

describe('dữ liệu nguồn của bộ DDD (TSK-092)', () => {
  it('đọc được hai tệp _data của repo', () => {
    expect(entities).toHaveLength(105);
    expect(endpoints).toHaveLength(175);
    expect(entities[0]).toMatchObject({ name: 'InstallConfig', doc: 'DDD-00', cmp: 'CMP-13' });
    expect(endpoints[1]).toMatchObject({ operation: 'exchangeToken', errors: 'ERR-PRJ-05' });
    expect(endpoints[1]?.scr).toBeUndefined();
  });

  it('tệp vắng mặt là danh sách rỗng', () => {
    expect(ddData(new Map())).toEqual({ ok: true, value: { entities: [], endpoints: [] } });
  });

  it('sai lược đồ hoặc kiểm chéo không đạt: ERR-TRC-01 kèm tệp và vị trí', () => {
    const ent = (type: string) => ({
      entities: [
        {
          name: 'A',
          title: 'A',
          doc: 'DDD-00',
          store: 's',
          cmp: 'CMP-01',
          fields: [{ name: 'x', type, required: true, description: 'd' }],
        },
      ],
    });
    const ep = (o: Partial<DddEndpoint>) => ({
      endpoints: [
        {
          doc: 'DDD-00',
          group: 'g',
          method: 'GET',
          path: '/a',
          operation: 'getA',
          summary: 's',
          cmp: 'CMP-01',
          ...o,
        },
      ],
    });
    const run = (e: unknown, p: unknown) =>
      ddData(
        new Map<string, unknown>([
          [DDD_FILES.entities, e],
          [DDD_FILES.endpoints, p],
        ]),
      );
    const bad = run(ent('ngay'), ep({}));
    expect(bad.ok).toBe(false);
    if (!bad.ok)
      expect(bad.error).toMatchObject({
        code: 'ERR-TRC-01',
        params: { file: DDD_FILES.entities, path: '/entities/0/fields/0/type' },
      });
    expect(run(ent('list:ref:A'), ep({})).ok).toBe(true);
    expect(run({ entities: [{ name: 'A' }] }, ep({})).ok).toBe(false);
    const getRef = run(ent('string'), ep({ input: 'A' }));
    expect(!getRef.ok && getRef.error.params).toMatchObject({ path: '/endpoints/0/input' });
    const unknownOut = run(ent('string'), ep({ output: 'B[]' }));
    expect(!unknownOut.ok && unknownOut.error.params['reason']).toBe('thực thể không có: B');
    const badErr = run(ent('string'), ep({ errors: 'ERR-X-1' }));
    expect(!badErr.ok && badErr.error.params).toMatchObject({ path: '/endpoints/0/errors' });
    const dup = run(ent('string'), {
      endpoints: [...ep({}).endpoints, ...ep({ path: '/b' }).endpoints],
    });
    expect(!dup.ok && dup.error.params['reason']).toBe('thao tác getA lặp lại');
  });
});

describe('kiểu thuộc tính và lược đồ đầu vào, đầu ra (js_type, inline_schema)', () => {
  it('kiểu đơn, danh sách, liệt kê, ref, thực thể', () => {
    expect(value(fieldSchema('datetime', names))).toEqual({ type: 'string', format: 'date-time' });
    expect(value(fieldSchema('code', names))).toEqual({
      type: 'string',
      pattern: '^[A-Z]{2,4}(-[A-Z0-9]+)?-[0-9]+(\\.[0-9]+)?$',
    });
    expect(value(fieldSchema('list:enum[a, b ,c]', names))).toEqual({
      type: 'array',
      items: { type: 'string', enum: ['a', 'b', 'c'] },
    });
    expect(value(fieldSchema('ref:Project', names))).toEqual({
      type: 'string',
      description: 'Khóa của Project',
    });
    expect(value(fieldSchema('list:User', names))).toEqual({
      type: 'array',
      items: { $ref: '#/components/schemas/User' },
    });
    expect(fieldSchema('ref:Nope', names).ok).toBe(false);
    expect(fieldSchema('enum[]', names).ok).toBe(false);
    expect(fieldSchema('float', names).ok).toBe(false);
  });

  it('chuỗi đầu vào, đầu ra', () => {
    expect(splitTop('a:enum[x, y]!, b:{c:string}, d:integer')).toEqual([
      'a:enum[x, y]!',
      ' b:{c:string}',
      ' d:integer',
    ]);
    expect(value(inlineSchema(undefined, names))).toBeUndefined();
    expect(value(inlineSchema('-', names))).toBeUndefined();
    expect(value(inlineSchema('file', names))).toBe('file');
    expect(value(inlineSchema('User[]', names))).toEqual({
      type: 'array',
      items: { $ref: '#/components/schemas/User' },
    });
    expect(
      value(inlineSchema('{q:string!, lang:enum[vi, en], p:list:ref:Project}', names)),
    ).toEqual({
      type: 'object',
      properties: {
        q: { type: 'string' },
        lang: { type: 'string', enum: ['vi', 'en'] },
        p: { type: 'array', items: { type: 'string', description: 'Khóa của Project' } },
      },
      additionalProperties: false,
      required: ['q'],
    });
    expect(inlineSchema('{q}', names).ok).toBe(false);
  });

  it('mở khoảng mã lỗi', () => {
    expect(expandErrors('ERR-S7-01..04, ERR-S7-06')).toEqual([
      'ERR-S7-01',
      'ERR-S7-02',
      'ERR-S7-03',
      'ERR-S7-04',
      'ERR-S7-06',
    ]);
    expect(expandErrors('-')).toEqual([]);
    expect(expandErrors(undefined)).toEqual([]);
  });
});

describe('mã phản hồi HTTP (mục 7 của DDD tổng quan, CR số 10)', () => {
  it('403, 409, 422 theo mã lỗi', () => {
    expect(errorStatus('ERR-PRJ-05')).toBe('403');
    for (const c of ['ERR-DOC-02', 'ERR-GAT-07', 'ERR-AIC-06']) expect(errorStatus(c)).toBe('409');
    expect(errorStatus('ERR-DOC-03')).toBe('422');
  });

  it('204 khi không có đầu ra, 201 cho POST tạo mới, còn lại 200', () => {
    expect(successStatus({ method: 'POST', operation: 'createX' })).toBe('204');
    expect(successStatus({ method: 'POST', operation: 'createX', output: 'X' })).toBe('201');
    expect(successStatus({ method: 'POST', operation: 'previewX', output: 'X' })).toBe('200');
    expect(successStatus({ method: 'POST', operation: 'compareApiSpec', output: 'X' })).toBe('200');
    expect(successStatus({ method: 'PUT', operation: 'setX', output: 'X' })).toBe('200');
    expect(successStatus({ method: 'GET', operation: 'getX', output: 'file' })).toBe('200');
  });

  it('thao tác của repo: mã vào đúng phản hồi; exchangeToken không cần phiên', () => {
    const doc = genOpenApi(entities, endpoints) as {
      paths: Record<string, Record<string, Record<string, unknown>>>;
    };
    const ex = doc.paths['/api/v1/session/exchange']?.['post'];
    expect(ex?.['security']).toEqual([]);
    expect(Object.keys(ex?.['responses'] as object).sort()).toEqual(['204', '403']);
    for (const p of Object.values(doc.paths))
      for (const op of Object.values(p)) {
        const res = op['responses'] as Record<string, { description?: string }>;
        const errs = (op['x-errors'] ?? []) as string[];
        expect(res['403']).toEqual({ $ref: '#/components/responses/Forbidden' });
        expect(Boolean(res['409'])).toBe(errs.some((c) => errorStatus(c) === '409'));
        expect(Boolean(res['422'])).toBe(errs.some((c) => errorStatus(c) === '422'));
        if (op['operationId'] !== 'exchangeToken') expect(op['security']).toBeUndefined();
      }
  });
});

describe('Markdown sinh ra (ent_md, er_md, ep_md)', () => {
  const e: DddEntity = {
    name: 'A',
    title: 'Thực thể A',
    doc: 'DDD-00',
    store: '`a.yaml`',
    cmp: 'CMP-01',
    note: 'Ghi chú.',
    fields: [
      { name: 'b', type: 'B', required: true, description: 'Một B' },
      {
        name: 'bs',
        type: 'list:ref:B',
        required: false,
        constraint: 'Tối đa 3',
        description: 'Các B',
      },
      { name: 'self', type: 'A', required: false, description: 'Chính nó' },
    ],
  };
  const lone: DddEntity = { ...e, name: 'C', title: 'C', fields: [] };

  it('bảng thực thể và sơ đồ quan hệ', () => {
    expect(entityMarkdown(e)).toBe(
      [
        '#### Thực thể A (`A`)',
        '',
        'Nơi lưu: `a.yaml`. Thành phần quản lý: CMP-01. Ghi chú.',
        '',
        '| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |',
        '|---|---|---|---|---|',
        '| `b` | B | M |  | Một B |',
        '| `bs` | list:ref:B | O | Tối đa 3 | Các B |',
        '| `self` | A | O |  | Chính nó |',
      ].join('\n'),
    );
    expect(erMarkdown([e, lone], new Set(['A', 'B', 'C']))).toBe(
      ['```mermaid', 'erDiagram', '    A }o--|| B : b', '    A }o--o{ B : bs', '    C', '```'].join(
        '\n',
      ),
    );
  });

  it('bảng điểm cuối nhóm theo group', () => {
    const ep: DddEndpoint = {
      doc: 'DDD-00',
      group: 'G',
      method: 'POST',
      path: '/a/{id}',
      operation: 'createA',
      summary: 'Tạo',
      cmp: 'CMP-01',
      input: '{x:string!}',
      errors: 'ERR-A-01..02',
    };
    expect(endpointsMarkdown([ep, { ...ep, scr: 'SCR-01', fr: 'FR-A-01', output: 'A' }])).toBe(
      [
        '| Phương thức và đường dẫn | Thao tác | Mô tả | SCR | FR | CMP | Đầu vào | Đầu ra | Mã lỗi |',
        '|---|---|---|---|---|---|---|---|---|',
        '| **G** | | | | | | | | |',
        '| `POST /a/{id}` | `createA` | Tạo |  |  | CMP-01 | `{x:string!}` |  | ERR-A-01..02 |',
        '| `POST /a/{id}` | `createA` | Tạo | SCR-01 | FR-A-01 | CMP-01 | `{x:string!}` | `A` | ERR-A-01..02 |',
      ].join('\n'),
    );
  });

  it('mã tài liệu của tệp DDD', () => {
    expect(dddDocIdOf('docs/DDD/DDD-03-danh-gia-ky-thuat-tsd-ddd.vi.md')).toBe('DDD-03');
    expect(dddDocIdOf('docs/DDD/ddd-05-lap-trinh.en.md')).toBe('DDD-05');
    expect(dddDocIdOf('docs/DDD/DDD-SDLC-Studio-tong-quan.vi.md')).toBe('DDD-TQ');
    expect(dddDocIdOf('docs/DDD/ddd-tong-quan.vi.md')).toBe('DDD-TQ');
    expect(dddDocIdOf('docs/DDD/README.md')).toBeUndefined();
    expect(dddDocIdOf('docs/DDD/api/openapi.yaml')).toBeUndefined();
  });
});

describe('so với tệp của repo (đầu ra của gen.py)', () => {
  it('có đủ 10 tệp DDD', () => {
    expect(dddPaths).toHaveLength(10);
  });

  it.each(dddPaths)('chèn lại vào %s cho đúng văn bản hiện có', (p) => {
    const t = texts.get(p) ?? '';
    const docId = dddDocIdOf(p) ?? '';
    expect(injectGenerated(t, docId, entities, endpoints)).toBe(t);
  });

  it('chèn vào khối đã bị xóa nội dung thì dựng lại đúng', () => {
    const p = 'docs/DDD/DDD-03-danh-gia-ky-thuat-tsd-ddd.vi.md';
    const t = texts.get(p) ?? '';
    const emptied = t.replace(/(<!-- GEN:(\w+):BEGIN -->)[\s\S]*?(<!-- GEN:\2:END -->)/g, '$1\n$3');
    expect(emptied).not.toBe(t);
    expect(injectGenerated(emptied, 'DDD-03', entities, endpoints)).toBe(t);
  });

  it('genOpenApi bằng openapi.yaml của repo, trừ các chỗ đã sửa tay và các chỗ khác gen.py đã biết', () => {
    const repo = parseYamlValue(read(DDD_FILES.openapi));
    if (!repo.ok) throw new Error(JSON.stringify(repo.error));
    const doc = genOpenApi(entities, endpoints);
    // Mọi chỗ khác nằm trong danh sách đã biết (HAND_EDITED, NOT_GEN_PY); ngoài đó hai bên bằng nhau.
    const diffs = differences(repo.value, doc);
    expect([...diffs].sort()).toEqual(KNOWN);
    expect(doc).toEqual(revert(repo.value, doc, diffs));
    const back = parseYamlValue(formatOpenApi(doc));
    expect(back.ok && back.value).toEqual(doc);
  });

  it('openapi sinh ra tự nhất quán: $ref tới lược đồ có thật, tham số đường dẫn đủ', () => {
    const doc = genOpenApi(entities, endpoints) as {
      paths: Record<string, Record<string, { parameters?: { name: string; in: string }[] }>>;
      components: { schemas: Record<string, unknown> };
    };
    const refs = [...JSON.stringify(doc).matchAll(/#\/components\/schemas\/(\w+)/g)].map(
      (m) => m[1],
    );
    for (const r of refs) expect(doc.components.schemas).toHaveProperty(r ?? '');
    for (const [path, ops] of Object.entries(doc.paths))
      for (const op of Object.values(ops)) {
        const declared = (op.parameters ?? []).filter((x) => x.in === 'path').map((x) => x.name);
        expect(declared).toEqual([...path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]));
      }
  });

  it('generate trên repo: tệp DDD không lệch; openapi.yaml lệch đúng các chỗ sửa tay (CHK-S3-03)', () => {
    const out = generate({ entities, endpoints, texts });
    expect([...out.keys()]).toEqual([...dddPaths, DDD_FILES.openapi]);
    for (const p of dddPaths) expect(out.get(p)).toBe(texts.get(p));
    const current = new Map([...texts, [DDD_FILES.openapi, read(DDD_FILES.openapi)]]);
    const drift = generatedDrift(current, out);
    expect(drift.filter((d) => d.path !== DDD_FILES.openapi)).toEqual([]);
    expect(drift.map((d) => d.pointer ?? '').sort()).toEqual(KNOWN);
  });
});

describe('lược đồ của openapi.yaml (sdlc-schema-ref, mục 6.4 của DDD tổng quan)', () => {
  const ent = (name: string, type = 'string'): DddEntity => ({
    name,
    title: name,
    doc: 'DDD-01',
    store: 'tệp',
    cmp: 'CMP-01',
    fields: [{ name: 'x', type, required: true, description: 'x' }],
  });
  const ep: DddEndpoint = {
    doc: 'DDD-01',
    group: 'Nhóm',
    method: 'GET',
    path: '/things/{id}',
    operation: 'getThing',
    summary: 'Đọc',
    cmp: 'CMP-01',
    output: 'Thing',
  };

  it('chỉ có thực thể đến được từ thao tác (kể cả qua thực thể khác) và Error có x-cmp', () => {
    const doc = genOpenApi(
      [ent('Thing', 'list:Part'), ent('Part', 'Leaf'), ent('Leaf'), ent('Unused', 'Leaf')],
      [ep],
    ) as { components: { schemas: Record<string, Record<string, unknown>> } };
    expect(Object.keys(doc.components.schemas)).toEqual(['Thing', 'Part', 'Leaf', 'Error']);
    expect(doc.components.schemas['Error']?.['x-cmp']).toBe(ERROR_SCHEMA_CMP);
  });

  it('ref:Tên là chuỗi khóa, không làm thực thể đích có lược đồ', () => {
    const doc = genOpenApi([ent('Thing', 'ref:Other'), ent('Other')], [ep]) as {
      components: { schemas: Record<string, unknown> };
    };
    expect(Object.keys(doc.components.schemas)).toEqual(['Thing', 'Error']);
  });

  it('không có điểm cuối thì chỉ có Error', () => {
    const doc = genOpenApi([ent('Thing')], []) as { components: { schemas: object } };
    expect(Object.keys(doc.components.schemas)).toEqual(['Error']);
  });
});

describe('generatedDrift (CHK-S3-03: phần sinh bị sửa tay)', () => {
  const p = 'docs/DDD/DDD-03-danh-gia-ky-thuat-tsd-ddd.vi.md';
  const t = texts.get(p) ?? '';
  const out = generate({ entities, endpoints, texts: new Map([[p, t]]) });

  it('sửa tay trong khối GEN: báo khối và dòng BEGIN', () => {
    const edited = t.replace(
      '#### Ràng buộc kỹ thuật (`TechConstraint`)',
      '#### Ràng buộc (`TechConstraint`)',
    );
    expect(edited).not.toBe(t);
    const drift = generatedDrift(new Map([[p, edited]]), out);
    const line = t.split('\n').indexOf('<!-- GEN:ENTITIES:BEGIN -->') + 1;
    expect(drift).toContainEqual({
      path: p,
      block: 'ENTITIES',
      line,
      reason: 'khối GEN:ENTITIES khác đầu ra của bộ sinh',
    });
  });

  it('openapi.yaml bị sửa: báo vị trí; thiếu tệp cũng là lệch', () => {
    const doc = genOpenApi(entities, endpoints) as { info: { version: string } };
    const changed = formatOpenApi({ ...doc, info: { ...doc.info, version: '9.9.9' } });
    expect(
      generatedDrift(
        new Map([
          [p, t],
          [DDD_FILES.openapi, changed],
        ]),
        out,
      ),
    ).toEqual([
      {
        path: DDD_FILES.openapi,
        pointer: '/info/version',
        reason: 'khác đầu ra của bộ sinh tại /info/version',
      },
    ]);
    expect(generatedDrift(new Map([[p, t]]), out)).toEqual([
      { path: DDD_FILES.openapi, reason: 'tệp sinh ra chưa có trong repo' },
    ]);
  });

  it('JSON Pointer thoát ký tự /', () => {
    expect(firstDifference({ paths: { '/a/b': 1 } }, { paths: { '/a/b': 2 } })).toBe(
      '/paths/~1a~1b',
    );
    expect(firstDifference([1, 2], [1])).toBe('/1');
    expect(firstDifference({ a: [1] }, { a: [1] })).toBeUndefined();
  });
});
