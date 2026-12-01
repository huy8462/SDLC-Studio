import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  buildGateSnapshot,
  createRegistry,
  gateResult,
  runGate,
  type CheckResult,
  type GateSnapshot,
} from '@sdlc-studio/core/gate';
import { stringifyYaml } from '@sdlc-studio/core/kernel';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { API_SPEC_FILES, readFrAssignment, S3_CHECKS, STATEFUL_OBJECTS_FILE } from './checks.js';
import {
  DDD_FILES,
  formatOpenApi,
  genOpenApi,
  injectGenerated,
  type DddEndpoint,
  type DddEntity,
} from './generate.js';
import { s3Pack } from './pack.js';
import { formatConstraints, formatRules, S3_FILES } from './store.js';

const registry = createRegistry(S3_CHECKS);

const head = (id: string, type: string, stage: number, title: string) => `---
sdlc: 1
id: ${id}
type: ${type}
stage: ${stage}
title: ${title}
language: vi
version: "0.1"
---
# ${title}

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 01/12/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |
`;

const SRS = `${head('SRS-MAU', 'SRS', 2, 'SRS mẫu')}
## 1. Chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | Ưu tiên | Pha |
|---|---|---|---|
| FR-AB-01 | Hệ thống lưu ràng buộc kỹ thuật | Bắt buộc | 1 |
| FR-AB-02 | Hệ thống xuất báo cáo kiến trúc | Nên có | 3 |

## 2. Use case

<!-- sdlc:table declares=UC -->
| Mã | Tên | FR chính |
|---|---|---|
| UC-1.1 | Lưu ràng buộc | FR-AB-01 |
| UC-1.2 | Xuất báo cáo | FR-AB-02 |

## 3. Yêu cầu phi chức năng

<!-- sdlc:table declares=NFR -->
| Mã | Yêu cầu | Chỉ tiêu đo | Pha |
|---|---|---|---|
| NFR-AB-01 | Lưu nhanh | Tối đa 2 giây | 1 |

## 4. Mã lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện phát sinh | Thông báo |
|---|---|---|
| ERR-AB-01 | Tên trống | Chưa nhập tên công nghệ |

## 5. API

<!-- sdlc:table declares=API -->
| Mã | Tên | FR |
|---|---|---|
| API-01 | Lưu ràng buộc | FR-AB-01 |

### 5.1. API-01 Lưu ràng buộc

| Mục | Nội dung |
|---|---|
| FR liên quan | FR-AB-01 |
| Đầu vào | Tên công nghệ |
| Đầu ra | Kết quả lưu |
| Mã lỗi | ERR-AB-01 |
`;

interface Fixture {
  readonly frCmp?: string;
  readonly cmp2Kind?: string;
  readonly cmp2Adr?: string;
  readonly techName?: string;
  readonly techVersion?: string;
  readonly techAdr?: string;
  readonly adrNfr?: string;
  readonly nfrHow?: string;
  readonly mitigation?: string;
  readonly sequences?: readonly string[];
  readonly dddField?: string;
  readonly dddErrors?: readonly string[];
  readonly entityCmp?: string;
  readonly entityUsed?: boolean;
}

function tsd(f: Fixture): string {
  return `${head('TSD-MAU', 'TSD', 3, 'TSD mẫu')}
## 1. ADR

<!-- sdlc:table declares=ADR -->
| Mã | Tiêu đề | Trạng thái | NFR liên quan | ADR thay thế |
|---|---|---|---|---|
| ADR-001 | Kiểu kiến trúc | Đã chọn | ${f.adrNfr ?? 'NFR-AB-01'} | |
| ADR-002 | Lưu bằng tệp | Bị thay thế | NFR-AB-01 | ADR-001 |

## 2. Thành phần

<!-- sdlc:table declares=CMP -->
| Mã | Tên | Trách nhiệm | Loại | Vị trí mã nguồn | ADR |
|---|---|---|---|---|---|
| CMP-01 | Lõi | Lưu ràng buộc | Nghiệp vụ | packages/core | ADR-001 |
| CMP-02 | Cổng git | Ghi repo | ${f.cmp2Kind ?? 'Hạ tầng dùng chung'} | packages/git | ${f.cmp2Adr ?? 'ADR-001'} |

## 3. Công nghệ

| Tên | Phiên bản | Giấy phép | Lý do chọn | ADR |
|---|---|---|---|---|
| ${f.techName ?? 'Node.js'} | ${f.techVersion ?? '24'} | MIT | Chạy máy chủ | ${f.techAdr ?? 'ADR-001'} |

## 4. Gán NFR

| NFR | CMP | ADR | Cách đáp ứng |
|---|---|---|---|
| NFR-AB-01 | CMP-01 | ADR-001 | ${f.nfrHow ?? 'Ghi một tệp YAML'} |

## 5. Gán FR

| FR | Pha | CMP chính | CMP cùng tham gia | Tóm tắt yêu cầu |
|---|---|---|---|---|
| FR-AB-01 | 1 | ${f.frCmp ?? 'CMP-01'} | | Lưu ràng buộc kỹ thuật |

## 6. Mối đe dọa

| STT | Tài sản | Ranh giới | Mối đe dọa | Biện pháp | NFR hoặc CMP |
|---|---|---|---|---|---|
| 1 | Repo | Máy chủ web | Ghi trái phép | ${f.mitigation ?? 'Kiểm quyền trước khi ghi'} | CMP-01 |

## 7. Sơ đồ ngữ cảnh

${diagram('context', 'Hệ thống', 'flowchart LR\n    A --> B')}`;
}

const diagram = (type: string, ref: string, body: string) =>
  `<!-- sdlc:diagram type=${type} ref=${ref} -->\n\`\`\`mermaid\n${body}\n\`\`\`\n`;

function dddRaw(f: Fixture): string {
  return `${head('DDD-03', 'DDD', 3, 'DDD mẫu')}
## 3. Thực thể

<!-- GEN:ENTITIES:BEGIN -->
<!-- GEN:ENTITIES:END -->

<!-- GEN:ER:BEGIN -->
<!-- GEN:ER:END -->

## 6. Điểm cuối

<!-- GEN:ENDPOINTS:BEGIN -->
<!-- GEN:ENDPOINTS:END -->

## 7. Sơ đồ tuần tự

${(f.sequences ?? ['UC-1.1']).map((r) => diagram('sequence', r, 'sequenceDiagram\n    A->>B: lưu')).join('\n')}
## 8. Sơ đồ trạng thái

${diagram('state', 'Ràng buộc', 'stateDiagram-v2\n    [*] --> Moi')}`;
}

function entities(f: Fixture): DddEntity[] {
  return [
    {
      name: 'Constraint',
      title: 'Ràng buộc kỹ thuật',
      doc: 'DDD-03',
      store: '`docs/TSD/_data/constraints.yaml`',
      cmp: f.entityCmp ?? 'CMP-01',
      fields: [{ name: 'name', type: 'string', required: true, description: 'Tên công nghệ' }],
    },
  ];
}

function endpoints(f: Fixture): DddEndpoint[] {
  return [
    {
      doc: 'DDD-03',
      group: 'Ràng buộc',
      method: 'PUT',
      path: '/projects/{projectId}/s3/constraints',
      operation: 'saveConstraints',
      summary: 'Lưu ràng buộc kỹ thuật',
      fr: 'FR-AB-01',
      cmp: 'CMP-01',
      input: '{name:string!}',
      ...(f.entityUsed === false ? {} : { output: 'Constraint' }),
      errors: 'ERR-AB-01',
    },
  ];
}

function integrations(f: Fixture): string {
  return stringifyYaml({
    contractVersion: '0.1.0',
    schemaDialect: 'https://json-schema.org/draft/2020-12/schema',
    contracts: [
      {
        'x-srs-api': 'API-01',
        name: 'Lưu ràng buộc',
        component: 'CMP-01',
        transport: 'HTTP',
        errors: f.dddErrors ?? ['ERR-AB-01'],
        operations: [
          {
            operationId: 'constraints.save',
            input: {
              type: 'object',
              properties: {
                name: { type: 'string', 'x-srs-field': f.dddField ?? 'Tên công nghệ' },
              },
            },
            output: {
              type: 'object',
              properties: { result: { type: 'string', 'x-srs-field': 'Kết quả lưu' } },
            },
          },
        ],
      },
    ],
  });
}

const DDD_PATH = 'docs/DDD/ddd-03-mau.vi.md';

/** Bộ tệp bỏ các đường dẫn `paths`. */
const without = (content: Record<string, string>, ...paths: string[]) =>
  Object.fromEntries(Object.entries(content).filter(([p]) => !paths.includes(p)));

/** Bộ tài liệu mẫu: SRS (đầu vào), TSD, DDD có phần sinh đúng đầu ra của bộ sinh, đặc tả API. */
function files(f: Fixture = {}): Record<string, string> {
  const ents = entities(f);
  const eps = endpoints(f);
  return {
    'docs/SRS/srs-mau.vi.md': SRS,
    'docs/TSD/tsd-mau.vi.md': tsd(f),
    [DDD_PATH]: injectGenerated(dddRaw(f), 'DDD-03', ents, eps),
    [DDD_FILES.entities]: stringifyYaml({ entities: ents }),
    [DDD_FILES.endpoints]: stringifyYaml({ endpoints: eps }),
    [DDD_FILES.openapi]: formatOpenApi(genOpenApi(ents, eps)),
    [API_SPEC_FILES.integrations]: integrations(f),
    [STATEFUL_OBJECTS_FILE]: stringifyYaml({ items: [{ name: 'Ràng buộc', source: 'SRS-MAU' }] }),
  };
}

let t: TempRepo;
beforeEach(async () => {
  t = await createTempRepo();
});
afterEach(() => t.dispose());

async function snapshotOf(content: Record<string, string>): Promise<GateSnapshot> {
  await t.write(content);
  const snap = await buildGateSnapshot(t.repo, 'HEAD', 3);
  if (!snap.ok) throw new Error(JSON.stringify(snap.error));
  return snap.value;
}

async function gate(content: Record<string, string> = files(), currentPhase = 1) {
  return runGate(await snapshotOf(content), { gate: 3, currentPhase, domain: {} }, registry);
}

const failing = (rs: CheckResult[]) =>
  Object.fromEntries(
    rs
      .filter((r) => r.outcome === 'fail')
      .map((r) => [r.check, r.violations.map((v) => v.message)]),
  );

const messages = (rs: CheckResult[], check: string) =>
  rs.find((r) => r.check === check)?.violations.map((v) => v.message) ?? [];

/** Phần bảng gán của tệp TSD mẫu: thay mục 5 (bảng gán FR) bằng `body`. */
const withAssignment = (content: Record<string, string>, body: string) => ({
  ...content,
  'docs/TSD/tsd-mau.vi.md': (content['docs/TSD/tsd-mau.vi.md'] ?? '').replace(
    /## 5\. Gán FR[\s\S]*?(?=## 6\.)/,
    `## 5. Gán FR\n\n${body}\n\n`,
  ),
});

/** Đầu ra của bộ sinh cho SRS mẫu với `RULES`: bảng gán FR và bảng yêu cầu của từng CMP. */
const RULES = formatRules({
  defaults: [{ group: 'AB', cmps: ['CMP-01'] }],
  overrides: [{ fr: 'FR-AB-02', mode: 'add', cmps: ['CMP-02'] }],
});
const FR_TABLE = [
  '### SRS-MAU',
  '',
  '| FR | Pha | CMP chính | CMP cùng tham gia | Tóm tắt yêu cầu |',
  '|---|---|---|---|---|',
  '| FR-AB-01 | 1 | CMP-01 |  | Hệ thống lưu ràng buộc kỹ thuật |',
  '| FR-AB-02 | 3 | CMP-01 | CMP-02 | Hệ thống xuất báo cáo kiến trúc |',
];
const CMP_TABLE = [
  '### Yêu cầu của từng CMP',
  '',
  '| CMP | Tên | Số FR | FR | NFR |',
  '|---|---|---|---|---|',
  '| CMP-01 | Lõi | 2 | FR-AB-01, FR-AB-02 | NFR-AB-01 |',
  '| CMP-02 | Cổng git | 1 | FR-AB-02 |  |',
];

describe('12 CHK-S3 của cổng 3 (TSK-092)', () => {
  it('bộ mẫu đạt mọi CHK chặn; CHK-S3-10, 11 đếm; CHK-S3-12 thống kê sơ đồ của TSD và DDD', async () => {
    const snap = await snapshotOf(files());
    // Ảnh chụp có văn bản của tệp đặc tả API (mở rộng của TSK-092 ở lõi).
    expect(snap.texts.has(DDD_FILES.openapi)).toBe(true);
    expect(snap.texts.has(API_SPEC_FILES.integrations)).toBe(true);
    const rs = runGate(snap, { gate: 3, currentPhase: 1, domain: {} }, registry);
    expect(rs.map((r) => r.check)).toEqual(S3_CHECKS.map((c) => c.code));
    // openapi.yaml do genOpenApi sinh đạt sdlc-schema-ref (Error có x-cmp), nên CHK-S3-03 đạt.
    expect(failing(rs)).toEqual({});
    expect(rs.find((r) => r.check === 'CHK-S3-10')).toMatchObject({ kind: 'flag', value: '1' });
    expect(rs.find((r) => r.check === 'CHK-S3-11')).toMatchObject({ kind: 'flag', value: '1' });
    expect(rs.find((r) => r.check === 'CHK-S3-12')).toMatchObject({
      outcome: 'stat',
      value:
        'ADR: Đề xuất 0, Đã chọn 1, Bị thay thế 1; CMP 2; công nghệ 1; thực thể 1; ' +
        'điểm cuối 1; sơ đồ: context 1, sequence 1, state 1',
    });
  });

  it('tiêu chí 3 của SRS-03: 1 trường khác, 1 FR chưa gán, 1 công nghệ không ADR: đúng 3 vi phạm', async () => {
    const rs = await gate(files({ dddField: 'Tên khác', frCmp: '', techAdr: '' }));
    const blocking = rs.filter((r) => r.kind === 'block' && r.outcome === 'fail');
    expect(
      blocking.flatMap((r) => r.violations.map((v) => [r.check, v.code ?? '', v.message])),
    ).toEqual([
      ['CHK-S3-01', 'FR-AB-01', 'FR-AB-01 (pha 1) chưa được gán vào CMP nào có trong TSD'],
      ['CHK-S3-04', 'API-01', 'API-01: thiếu trường "Tên công nghệ" của SRS trong DDD'],
      ['CHK-S3-05', '', 'Node.js: cột ADR không có mã ADR'],
    ]);
    expect(gateResult(rs)).toBe('fail');
  });

  it('CHK-S3-01 (BR-S3-01, BR-S3-24): CMP không có trong TSD; FR của pha sau chỉ tính từ pha đó', async () => {
    const content = files({ frCmp: 'CMP-09' });
    expect(messages(await gate(content), 'CHK-S3-01')).toEqual([
      'FR-AB-01 (pha 1) chưa được gán vào CMP nào có trong TSD (CMP-09 không có trong TSD)',
    ]);
    // FR-AB-02 (pha 3) không có dòng gán: không chặn ở pha 1, chặn ở pha 3.
    const rs = await gate(files(), 3);
    expect(messages(rs, 'CHK-S3-01')).toEqual([
      'FR-AB-02 (pha 3) chưa được gán vào CMP nào có trong TSD',
    ]);
    expect(rs.find((r) => r.check === 'CHK-S3-01')?.violations[0]).toMatchObject({
      docId: 'SRS-MAU',
      code: 'FR-AB-02',
    });
  });

  it('CHK-S3-01: có assignment-rules.yaml thì dùng quy tắc gán thay bảng trong văn bản', async () => {
    const content = {
      ...files({ frCmp: '' }),
      [S3_FILES.rules]: formatRules({
        defaults: [{ group: 'AB', cmps: ['CMP-01'] }],
        overrides: [],
      }),
    };
    expect(failing(await gate(content, 3))['CHK-S3-01']).toBeUndefined();
    const replaced = {
      ...content,
      [S3_FILES.rules]: formatRules({
        defaults: [{ group: 'AB', cmps: ['CMP-01'] }],
        overrides: [{ fr: 'FR-AB-02', mode: 'replace', cmps: ['CMP-77'] }],
      }),
    };
    expect(messages(await gate(replaced, 3), 'CHK-S3-01')).toEqual([
      'FR-AB-02 (pha 3) chưa được gán vào CMP nào có trong TSD (CMP-77 không có trong TSD)',
    ]);
  });

  it('CHK-S3-02 (BR-S3-02): CMP không có yêu cầu; hạ tầng dùng chung cần ADR tồn tại', async () => {
    expect(messages(await gate(files({ cmp2Kind: 'Nghiệp vụ' })), 'CHK-S3-02')).toEqual([
      'CMP-02 chưa có FR, NFR nào gán tới, cũng không phải hạ tầng dùng chung có ADR',
    ]);
    expect(messages(await gate(files({ cmp2Adr: 'ADR-099' })), 'CHK-S3-02')).toEqual([
      'CMP-02 là hạ tầng dùng chung nhưng cột ADR không có mã ADR tồn tại, và chưa có FR, NFR nào gán tới',
    ]);
  });

  it('CHK-S3-03: khối GEN và openapi.yaml bị sửa tay', async () => {
    const content = files();
    content[DDD_PATH] = (content[DDD_PATH] ?? '').replace(
      '| `name` | string | M |',
      '| `name` | string | O |',
    );
    content[DDD_FILES.openapi] = (content[DDD_FILES.openapi] ?? '').replace(
      'summary: Lưu ràng buộc kỹ thuật',
      'summary: Lưu ràng buộc',
    );
    const rs = await gate(content);
    // Bộ máy cổng sắp vi phạm theo tài liệu, dòng, mã, thông báo; vi phạm của tệp đặc tả không có
    // mã tài liệu nên đứng trước.
    expect(messages(rs, 'CHK-S3-03')).toEqual([
      'docs/DDD/api/openapi.yaml: khác đầu ra của bộ sinh tại /paths/~1api~1v1~1projects~1{projectId}~1s3~1constraints/put/summary',
      'khối GEN:ENTITIES khác đầu ra của bộ sinh (sửa tay, hoặc chưa chạy lại bộ sinh)',
    ]);
    const drift = rs
      .find((r) => r.check === 'CHK-S3-03')
      ?.violations.find((v) => v.message.startsWith('khối GEN'));
    expect(drift).toMatchObject({ docId: 'DDD-03' });
    expect(drift?.line).toBeGreaterThan(0);
  });

  it('CHK-S3-03: đặc tả không đọc được là ERR-S3-03; integrations.yaml thiếu nhãn trường', async () => {
    const content = files();
    content[DDD_FILES.openapi] = 'openapi: [3.1.0';
    content[API_SPEC_FILES.integrations] = (content[API_SPEC_FILES.integrations] ?? '').replace(
      /'?x-srs-field'?: Kết quả lưu/,
      'description: Kết quả',
    );
    const out = (await gate(content)).find((r) => r.check === 'CHK-S3-03');
    // Tệp không đọc được chỉ là một vi phạm (không thêm dòng lệch đầu ra của bộ sinh).
    expect(out?.violations.map((v) => [v.code ?? '', v.message.split(':')[0]])).toEqual([
      ['API-01', 'integrations.yaml, contracts.0.operations.0.output.properties.result'],
      ['ERR-S3-03', 'docs/DDD/api/openapi.yaml không đọc được (ERR-S3-03)'],
    ]);
  });

  it('CHK-S3-03: dữ liệu nguồn của bộ sinh sai; chưa có dữ liệu nguồn', async () => {
    const content = files();
    content[DDD_FILES.endpoints] = (content[DDD_FILES.endpoints] ?? '').replace(
      'output: Constraint',
      'output: Nope',
    );
    expect(messages(await gate(content), 'CHK-S3-03')).toEqual([
      `Dữ liệu nguồn của bộ sinh sai (${DDD_FILES.endpoints} /endpoints/0/output): thực thể không có: Nope`,
    ]);
    t.dispose();
    t = await createTempRepo();
    const bare = without(files(), DDD_FILES.entities, DDD_FILES.endpoints);
    expect(messages(await gate(bare), 'CHK-S3-03')).toEqual([
      'Chưa có docs/DDD/_data/entities.yaml, docs/DDD/_data/endpoints.yaml: không chạy được bộ sinh để so với docs/DDD/api/openapi.yaml và bảng sinh trong DDD',
    ]);
  });

  it('CHK-S3-03: bản dịch của tệp DDD không được sinh lại (bảng sinh ra được dịch như văn bản)', async () => {
    const content = files();
    const translated = (content[DDD_PATH] ?? '')
      .replace('language: vi', 'language: en\ntranslationOf: DDD-03')
      .replace('| Thuộc tính | Kiểu |', '| Attribute | Type |');
    content['docs/DDD/ddd-03-mau.en.md'] = translated;
    const snap = await snapshotOf(content);
    expect(snap.docs.some((d) => d.meta.translationOf === 'DDD-03')).toBe(true);
    expect(
      failing(runGate(snap, { gate: 3, currentPhase: 1, domain: {} }, registry))['CHK-S3-03'],
    ).toBeUndefined();
  });

  it('CHK-S3-03 (mục 5.3, 5.5 của DDD-03): có quy tắc gán thì bảng gán trong TSD phải bằng đầu ra của bộ sinh', async () => {
    const base = { ...files(), [S3_FILES.rules]: RULES };
    // Bảng đúng đầu ra của bộ sinh: đạt.
    const good = withAssignment(base, [...FR_TABLE, '', ...CMP_TABLE].join('\n'));
    expect(failing(await gate(good))).toEqual({});
    t.dispose();
    t = await createTempRepo();
    // Sửa tay CMP chính của FR-AB-01: CHK-S3-01 vẫn đạt (CMP tính từ quy tắc gán), CHK-S3-03 bắt được.
    const edited = withAssignment(
      base,
      [...FR_TABLE, '', ...CMP_TABLE]
        .join('\n')
        .replace('| FR-AB-01 | 1 | CMP-01 |', '| FR-AB-01 | 1 | CMP-02 |'),
    );
    const rs = await gate(edited);
    expect(Object.keys(failing(rs))).toEqual(['CHK-S3-03']);
    expect(rs.find((r) => r.check === 'CHK-S3-03')?.violations).toEqual([
      expect.objectContaining({
        docId: 'TSD-MAU',
        code: 'FR-AB-01',
        line: expect.any(Number) as number,
        message:
          'bảng gán FR: dòng FR-AB-01 khác đầu ra của bộ sinh: CMP chính "CMP-02", bộ sinh "CMP-01" (sửa tay, hoặc chưa chạy lại bộ sinh)',
      }),
    ]);
    t.dispose();
    t = await createTempRepo();
    // Thiếu dòng, dòng thừa, chưa có bảng yêu cầu của CMP.
    const stale = withAssignment(
      base,
      [...FR_TABLE.slice(0, 4), '| FR-AB-09 | 1 | CMP-01 |  | Cũ |', FR_TABLE[4] ?? ''].join('\n'),
    );
    expect(messages(await gate(stale), 'CHK-S3-03')).toEqual([
      'TSD chưa có bảng "Yêu cầu của từng CMP" do bộ sinh viết từ quy tắc gán (sửa tay, hoặc chưa chạy lại bộ sinh)',
      'bảng gán FR: thiếu dòng FR-AB-02 của đầu ra của bộ sinh (sửa tay, hoặc chưa chạy lại bộ sinh)',
      'bảng gán FR: dòng FR-AB-09 không có trong đầu ra của bộ sinh (sửa tay, hoặc chưa chạy lại bộ sinh)',
    ]);
  });

  it('CHK-S3-03: assignment-rules.yaml sai lược đồ là vi phạm của dữ liệu nguồn', async () => {
    const content = { ...files(), [S3_FILES.rules]: 'defaults: 1\n' };
    const out = messages(await gate(content), 'CHK-S3-03');
    expect(out).toHaveLength(1);
    expect(out[0]).toMatch(
      /^Dữ liệu nguồn của bộ sinh sai \(docs\/TSD\/_data\/assignment-rules\.yaml /,
    );
  });

  it('CHK-S3-04 (BR-S3-03, BR-S3-21): mã lỗi lệch; chưa có integrations.yaml', async () => {
    expect(messages(await gate(files({ dddErrors: ['ERR-AB-02'] })), 'CHK-S3-04').sort()).toEqual([
      'API-01: mã lỗi ERR-AB-01 có ở SRS nhưng DDD không có',
      'API-01: mã lỗi ERR-AB-02 có ở DDD nhưng SRS không ghi',
    ]);
    t.dispose();
    t = await createTempRepo();
    const content = without(files(), API_SPEC_FILES.integrations);
    const rs = await gate(content);
    expect(messages(rs, 'CHK-S3-04')).toEqual([
      'API-01 chưa có đặc tả chi tiết (không có hợp đồng x-srs-api: API-01 trong integrations.yaml)',
    ]);
    expect(rs.find((r) => r.check === 'CHK-S3-04')?.violations[0]).toMatchObject({
      docId: 'SRS-MAU',
      code: 'API-01',
    });
  });

  it('CHK-S3-04: integrations.yaml sai lược đồ thì không chạy đối chiếu', async () => {
    const content = files();
    content[API_SPEC_FILES.integrations] = 'contracts: []\n';
    const r = (await gate(content)).find((x) => x.check === 'CHK-S3-04');
    expect(r).toMatchObject({ kind: 'block', outcome: 'fail' });
    expect(r?.violations[0]?.message).toMatch(/^CHK không chạy được: .*ERR-S3-03/);
  });

  it('CHK-S3-05 (BR-S3-04): thiếu phiên bản, ADR không có trong sổ', async () => {
    expect(
      messages(await gate(files({ techVersion: '', techAdr: 'ADR-009' })), 'CHK-S3-05'),
    ).toEqual(['Node.js: thiếu phiên bản; ADR ADR-009 không có trong sổ ADR']);
  });

  it('CHK-S3-06 (BR-S3-05): NFR chỉ có ADR Bị thay thế và không có cách đáp ứng', async () => {
    expect(messages(await gate(files({ adrNfr: '', nfrHow: '' })), 'CHK-S3-06')).toEqual([
      'NFR-AB-01 chưa có ADR còn hiệu lực ghi là NFR liên quan, cũng chưa có cách đáp ứng ở bảng gán NFR',
    ]);
    // Một trong hai là đủ.
    expect(failing(await gate(files({ adrNfr: '' })))['CHK-S3-06']).toBeUndefined();
  });

  it('CHK-S3-07 (BR-S3-06): công nghệ trùng dòng must_not_use sau chuẩn hóa', async () => {
    const content = {
      ...files({ techName: 'Node.js' }),
      [S3_FILES.constraints]: formatConstraints([
        { kind: 'must_not_use', name: '  node.JS ' },
        { kind: 'must_use', name: 'Git' },
      ]),
    };
    expect(messages(await gate(content), 'CHK-S3-07')).toEqual([
      'Công nghệ "Node.js" thuộc danh sách không được dùng của ràng buộc kỹ thuật',
    ]);
  });

  it('CHK-S3-08: UC thiếu hoặc thừa sơ đồ tuần tự; đối tượng có trạng thái thiếu sơ đồ', async () => {
    expect(messages(await gate(files({ sequences: [] })), 'CHK-S3-08')).toEqual([
      'UC-1.1 chưa có sơ đồ tuần tự trong DDD',
    ]);
    expect(messages(await gate(files({ sequences: ['UC-1.1', 'UC-1.1'] })), 'CHK-S3-08')).toEqual([
      'UC-1.1 có 2 sơ đồ tuần tự trong DDD; cần đúng một',
    ]);
    const content = {
      ...files(),
      [STATEFUL_OBJECTS_FILE]: stringifyYaml({
        items: [
          { name: 'ràng  buộc' },
          { name: 'Báo cáo', source: 'SRS-MAU', phase: 1 },
          { name: 'Bản phát hành', phase: 5 },
        ],
      }),
    };
    const rs = await gate(content);
    expect(messages(rs, 'CHK-S3-08')).toEqual([
      'Đối tượng có trạng thái "Báo cáo" (SRS-MAU) chưa có sơ đồ trạng thái trong DDD (sdlc:diagram type=state ref=Báo cáo)',
    ]);
    // UC-1.2 thuộc pha 3 (theo FR-AB-02): chỉ đòi sơ đồ từ pha 3.
    expect(messages(await gate(content, 5), 'CHK-S3-08')).toEqual([
      'Đối tượng có trạng thái "Báo cáo" (SRS-MAU) chưa có sơ đồ trạng thái trong DDD (sdlc:diagram type=state ref=Báo cáo)',
      'Đối tượng có trạng thái "Bản phát hành" chưa có sơ đồ trạng thái trong DDD (sdlc:diagram type=state ref=Bản phát hành)',
      'UC-1.2 chưa có sơ đồ tuần tự trong DDD',
    ]);
  });

  it('CHK-S3-08: chưa có stateful-objects.yaml là một vi phạm (không kiểm được sơ đồ trạng thái)', async () => {
    const rs = await gate(without(files(), STATEFUL_OBJECTS_FILE));
    expect(rs.find((r) => r.check === 'CHK-S3-08')).toMatchObject({
      kind: 'block',
      outcome: 'fail',
    });
    expect(messages(rs, 'CHK-S3-08')).toEqual([
      'Chưa có danh sách đối tượng có trạng thái (docs/DDD/_data/stateful-objects.yaml, do tác tử lập từ sơ đồ và bảng trạng thái của SRS, người soạn duyệt): chưa kiểm được sơ đồ trạng thái trong DDD',
    ]);
  });

  it('CHK-S3-08: stateful-objects.yaml sai lược đồ thì CHK không chạy được', async () => {
    const content = {
      ...files(),
      [STATEFUL_OBJECTS_FILE]: stringifyYaml({ items: [{ ten: 'x' }] }),
    };
    const r = (await gate(content)).find((x) => x.check === 'CHK-S3-08');
    expect(r?.violations[0]?.message).toMatch(
      /^CHK không chạy được: docs\/DDD\/_data\/stateful-objects.yaml/,
    );
  });

  it('CHK-S3-09: thực thể có CMP không có trong TSD và không điểm cuối nào tham chiếu', async () => {
    // CMP-09 không có trong TSD nhưng điểm cuối trả Constraint: đạt.
    expect(failing(await gate(files({ entityCmp: 'CMP-09' })))['CHK-S3-09']).toBeUndefined();
    const rs = await gate(files({ entityCmp: 'CMP-09', entityUsed: false }));
    expect(messages(rs, 'CHK-S3-09')).toEqual([
      'Thực thể Constraint: CMP-09 không có trong TSD và không điểm cuối nào tham chiếu (docs/DDD/_data/entities.yaml)',
    ]);
    expect(rs.find((r) => r.check === 'CHK-S3-09')?.violations[0]?.docId).toBe('DDD-03');
  });

  it('CHK-S3-10 (gắn cờ): mối đe dọa không có biện pháp; không chặn cổng', async () => {
    const rs = await gate(files({ mitigation: '-' }));
    expect(rs.find((r) => r.check === 'CHK-S3-10')).toMatchObject({
      kind: 'flag',
      outcome: 'fail',
      value: '1',
    });
    expect(messages(rs, 'CHK-S3-10')).toEqual(['Mối đe dọa 1 "Ghi trái phép" chưa có biện pháp']);
  });

  it('readFrAssignment: CMP chính rồi CMP cùng tham gia, bỏ trùng', () => {
    const text = [
      '| FR | Pha | CMP chính | CMP cùng tham gia | Tóm tắt |',
      '|---|---|---|---|---|',
      '| FR-AB-01 | 1 | CMP-01 | CMP-02, CMP-01 | x |',
      '| (không) | 1 | CMP-01 | | |',
    ].join('\n');
    expect(readFrAssignment(text)).toEqual([
      { fr: 'FR-AB-01', cmps: ['CMP-01', 'CMP-02'], line: 3 },
    ]);
  });

  it('gói giai đoạn 3: loại tài liệu TSD, DDD; tầng CMP, ADR; 12 CHK', () => {
    const p = s3Pack();
    expect(p).toMatchObject({
      stage: 3,
      docTypes: ['TSD', 'DDD'],
      layers: ['CMP', 'ADR'],
      collectors: {},
    });
    expect(p.checks.map((c) => [c.code, c.kind(3)])).toEqual([
      ['CHK-S3-01', 'block'],
      ['CHK-S3-02', 'block'],
      ['CHK-S3-03', 'block'],
      ['CHK-S3-04', 'block'],
      ['CHK-S3-05', 'block'],
      ['CHK-S3-06', 'block'],
      ['CHK-S3-07', 'block'],
      ['CHK-S3-08', 'block'],
      ['CHK-S3-09', 'block'],
      ['CHK-S3-10', 'flag'],
      ['CHK-S3-11', 'flag'],
      ['CHK-S3-12', 'stat'],
    ]);
    expect(p.checks.every((c) => c.gates !== 'all' && c.gates.includes(3))).toBe(true);
  });
});

// ---------------------------------------------------------------- bộ tài liệu của SDLC-Studio

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const walk = (dir: string): string[] =>
  readdirSync(root + dir).flatMap((n) => {
    const p = `${dir}/${n}`;
    return statSync(root + p).isDirectory() ? walk(p) : [p];
  });

/** Tài liệu BRD, SRS, TSD, DDD của cây làm việc, kèm `_data` và `docs/DDD/api`. */
function workingTree(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const d of ['docs/BRD', 'docs/SRS', 'docs/TSD', 'docs/DDD'])
    for (const p of walk(d)) out[p] = readFileSync(root + p, 'utf8').replaceAll('\r\n', '\n');
  return out;
}

const summary = (rs: CheckResult[]) =>
  Object.fromEntries(
    rs.map((r) => [
      r.check,
      `${r.outcome} ${r.violations.length}${r.value === undefined ? '' : ` (${r.value})`}`,
    ]),
  );

describe('cổng 3 trên bộ TSD, DDD của SDLC-Studio ở cây làm việc (mốc của TSK-111)', () => {
  it('Pha 2: CHK-S3-03 có 37 vi phạm, CHK-S3-04 có 13, CHK-S3-08 có 1; các CHK chặn khác đạt', async () => {
    const snap = await snapshotOf(workingTree());
    const rs = runGate(snap, { gate: 3, currentPhase: 2, domain: {} }, registry);
    expect(summary(rs)).toEqual({
      'CHK-S3-01': 'pass 0',
      'CHK-S3-02': 'pass 0',
      'CHK-S3-03': 'fail 37',
      'CHK-S3-04': 'fail 13',
      'CHK-S3-05': 'pass 0',
      'CHK-S3-06': 'pass 0',
      'CHK-S3-07': 'pass 0',
      // Repo chưa có docs/DDD/_data/stateful-objects.yaml (TSK-093 lập).
      'CHK-S3-08': 'fail 1',
      'CHK-S3-09': 'pass 0',
      'CHK-S3-10': 'pass 0 (16)',
      'CHK-S3-11': 'pass 0 (20)',
      'CHK-S3-12':
        'stat 0 (ADR: Đề xuất 23, Đã chọn 0, Bị thay thế 0; CMP 28; công nghệ 39; thực thể 105; ' +
        'điểm cuối 175; sơ đồ: component 2, container 1, context 1, er 9, sequence 68, state 23)',
    });
    // CHK-S3-03: openapi.yaml của repo là đầu ra cũ của gen.py, có 28 chỗ bị sửa tay và 5 chỗ khác bộ
    // sinh hiện nay (Error có x-cmp, bỏ 4 lược đồ không thao tác nào dùng; báo cáo của generate.ts),
    // và 4 vi phạm sdlc-schema-ref mà bộ sinh hiện nay không còn tạo ra. Sinh lại tệp thì còn 28.
    const c3 = messages(rs, 'CHK-S3-03');
    expect(c3.filter((m) => m.startsWith('docs/DDD/api/openapi.yaml: khác đầu ra'))).toHaveLength(
      33,
    );
    expect(c3.filter((m) => m.startsWith('openapi.yaml, '))).toEqual([
      'openapi.yaml, components.schemas.Error: [sdlc-schema-ref] Lược đồ "Error" thiếu x-cmp',
      'openapi.yaml, components.schemas.InstallConfig: [sdlc-schema-ref] Lược đồ "InstallConfig" không được thao tác hay lược đồ nào tham chiếu',
      'openapi.yaml, components.schemas.Link: [sdlc-schema-ref] Lược đồ "Link" không được thao tác hay lược đồ nào tham chiếu',
      'openapi.yaml, components.schemas.ModelCallLog: [sdlc-schema-ref] Lược đồ "ModelCallLog" không được thao tác hay lược đồ nào tham chiếu',
    ]);
    // CHK-S3-04: 11 trường SRS chưa có trong DDD, 2 mã lỗi DDD thừa (API-01 đến API-07).
    const c4 = messages(rs, 'CHK-S3-04');
    expect(c4.filter((m) => m.includes('thiếu trường'))).toHaveLength(11);
    expect(c4.filter((m) => m.includes('mã lỗi'))).toEqual([
      'API-04: mã lỗi ERR-TRC-01 có ở DDD nhưng SRS không ghi',
      'API-05: mã lỗi ERR-AIC-01 có ở DDD nhưng SRS không ghi',
    ]);
    expect(gateResult(rs)).toBe('fail');
  });

  it('quy tắc gán chuyển từ gen.py (__fixtures__/assignment-rules.yaml): cùng kết quả CHK-S3-01, 02; bảng gán lệch đúng 1 dòng', async () => {
    const content = {
      ...workingTree(),
      [S3_FILES.rules]: readFileSync(
        fileURLToPath(new URL('./__fixtures__/assignment-rules.yaml', import.meta.url)),
        'utf8',
      ),
    };
    const snap = await snapshotOf(content);
    for (const currentPhase of [2, 4]) {
      const rs = runGate(snap, { gate: 3, currentPhase, domain: {} }, registry);
      expect([messages(rs, 'CHK-S3-01'), messages(rs, 'CHK-S3-02')]).toEqual([[], []]);
      // Bảng gán của TSD-GAN-YEU-CAU (gen.py sinh) bằng đầu ra của bộ sinh, trừ FR-CHG-01: dòng FR của
      // SRS-00 đã đổi (thêm câu về pha, cột Pha thành 1) sau lần sinh bảng cuối.
      expect(
        rs
          .find((r) => r.check === 'CHK-S3-03')
          ?.violations.filter((v) => v.docId === 'TSD-GAN-YEU-CAU')
          .map((v) => [v.code, v.message.split(':')[0]]),
      ).toEqual([['FR-CHG-01', 'bảng gán FR']]);
    }
  });
});
