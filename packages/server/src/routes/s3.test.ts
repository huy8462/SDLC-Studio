/** Điểm cuối giai đoạn 3 (TSK-094): 10 điểm cuối theo hợp đồng openapi.yaml. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { gitText } from '@sdlc-studio/core/git';
import { parseYamlValue, stringifyYaml } from '@sdlc-studio/core/kernel';
import type { TempRepo } from '@sdlc-studio/core/testing';
import { readAdrDetails, readAdrRows, S3_FILES } from '@sdlc-studio/stage-s3';
import { afterEach, describe, expect, it } from 'vitest';

import {
  createTestServer,
  matchesContract,
  setupProject,
  type TestServer,
} from '../__fixtures__/server.js';
import { ROUTES } from './index.js';

let server: TestServer;
const repos: TempRepo[] = [];
afterEach(async () => {
  await server.dispose();
  for (const r of repos.splice(0)) r.dispose();
});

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
| FR-AB-01 | Hệ thống lưu ràng buộc kỹ thuật | Bắt buộc | 0 |
| FR-AB-02 | Hệ thống xuất báo cáo kiến trúc | Nên có | 3 |

## 2. Yêu cầu phi chức năng

<!-- sdlc:table declares=NFR -->
| Mã | Yêu cầu | Chỉ tiêu đo | Pha |
|---|---|---|---|
| NFR-AB-01 | Lưu nhanh | Tối đa 2 giây | 0 |
| NFR-AB-02 | Dễ cài | Một lệnh | 0 |

## 3. Mã lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện phát sinh | Thông báo |
|---|---|---|
| ERR-AB-01 | Tên trống | Chưa nhập tên công nghệ |

## 4. API

<!-- sdlc:table declares=API -->
| Mã | Tên | FR |
|---|---|---|
| API-01 | Lưu ràng buộc | FR-AB-01 |

### 4.1. API-01 Lưu ràng buộc

| Mục | Nội dung |
|---|---|
| FR liên quan | FR-AB-01 |
| Đầu vào | Tên công nghệ |
| Đầu ra | Kết quả lưu |
| Mã lỗi | ERR-AB-01 |
`;

const TSD_PATH = 'docs/TSD/tsd-mau.vi.md';

const TSD = `${head('TSD-MAU', 'TSD', 3, 'TSD mẫu')}
## 1. ADR

<!-- sdlc:table declares=ADR -->
| Mã | Tiêu đề | Trạng thái | NFR liên quan | ADR thay thế |
|---|---|---|---|---|
| ADR-001 | Lưu bằng tệp | Bị thay thế | NFR-AB-01 | ADR-002 |
| ADR-002 | Lưu bằng git | Đã chọn | NFR-AB-01 | |

## 2. Thành phần

<!-- sdlc:table declares=CMP -->
| Mã | Tên | Trách nhiệm | Loại | Vị trí mã nguồn | ADR |
|---|---|---|---|---|---|
| CMP-01 | Lõi | Lưu ràng buộc | Nghiệp vụ | packages/core | ADR-002 |
| CMP-02 | Báo cáo | Xuất báo cáo | Nghiệp vụ | packages/report | ADR-002 |

## 3. Gán NFR

| NFR | CMP | ADR | Cách đáp ứng |
|---|---|---|---|
| NFR-AB-01 | CMP-01 | ADR-002 | Ghi một tệp YAML |

## 4. Gán FR

| FR | Pha | CMP chính | CMP cùng tham gia | Tóm tắt yêu cầu |
|---|---|---|---|---|
| FR-AB-01 | 0 | CMP-01 | | Lưu ràng buộc kỹ thuật |

## 5. Mối đe dọa

| STT | Tài sản | Ranh giới | Mối đe dọa | Biện pháp | NFR hoặc CMP |
|---|---|---|---|---|---|
| 1 | Repo | Máy chủ web | Ghi trái phép | Kiểm quyền trước khi ghi | CMP-01 |
| 2 | Khóa API | Máy người dùng | Lộ khóa | | NFR-AB-02 |
`;

const ENTITIES = {
  entities: [
    {
      name: 'Constraint',
      title: 'Ràng buộc kỹ thuật',
      doc: 'DDD-03',
      store: 'constraints.yaml',
      cmp: 'CMP-01',
      fields: [{ name: 'name', type: 'string', required: true, description: 'Tên công nghệ' }],
    },
    {
      name: 'Orphan',
      title: 'Thực thể thừa',
      doc: 'DDD-03',
      store: 'orphan.yaml',
      cmp: 'CMP-09',
      fields: [{ name: 'id', type: 'string', required: true, description: 'Mã' }],
    },
  ],
};

const ENDPOINTS = {
  endpoints: [
    {
      doc: 'DDD-03',
      group: 'Ràng buộc',
      method: 'PUT',
      path: '/projects/{projectId}/s3/constraints',
      operation: 'saveConstraints',
      summary: 'Lưu ràng buộc kỹ thuật',
      cmp: 'CMP-01',
      input: '{name:string!}',
      output: 'Constraint[]',
    },
  ],
};

const INTEGRATIONS = stringifyYaml({
  contractVersion: '0.1.0',
  schemaDialect: 'https://json-schema.org/draft/2020-12/schema',
  contracts: [
    {
      'x-srs-api': 'API-01',
      name: 'Lưu ràng buộc',
      component: 'CMP-01',
      transport: 'HTTP',
      errors: ['ERR-AB-01', 'ERR-AB-02'],
      operations: [
        {
          operationId: 'constraints.save',
          input: {
            type: 'object',
            properties: { name: { type: 'string', 'x-srs-field': 'Tên công nghệ' } },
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

const rating = (nfr: string, level = 'meets') => ({ nfr, level, reason: `Lý do ${nfr}` });

const OPTIONS = stringifyYaml({
  decisions: [
    { key: 'style', title: 'Kiểu kiến trúc', context: 'Một người dùng, tự cài' },
    { key: 'storage', title: 'Nơi lưu' },
  ],
  items: [
    {
      decisionKey: 'style',
      name: 'Một khối',
      description: 'Lõi là thư viện.',
      pros: 'Một ngôn ngữ',
      cons: 'Khó mở rộng',
      ratings: [rating('NFR-AB-01'), rating('NFR-AB-02', 'partial')],
      chosen: false,
    },
    {
      decisionKey: 'style',
      name: 'Nhiều dịch vụ',
      description: 'Mỗi CMP một tiến trình.',
      pros: 'Mở rộng dễ',
      cons: 'Phải cài container',
      ratings: [rating('NFR-AB-01')],
      chosen: false,
    },
    {
      decisionKey: 'storage',
      name: 'Git',
      description: 'Lưu trong repo.',
      pros: 'Có lịch sử',
      cons: 'Chậm với tệp lớn',
      ratings: [rating('NFR-AB-01'), rating('NFR-AB-02')],
      chosen: false,
    },
  ],
});

const FILES = {
  'docs/SRS/srs-mau.vi.md': SRS,
  [TSD_PATH]: TSD,
  'docs/DDD/_data/entities.yaml': stringifyYaml(ENTITIES),
  'docs/DDD/_data/endpoints.yaml': stringifyYaml(ENDPOINTS),
  'docs/DDD/api/integrations.yaml': INTEGRATIONS,
  [S3_FILES.options]: OPTIONS,
};

const P = '/api/v1/projects/SDLC-STUDIO/s3';

type Method = 'GET' | 'POST' | 'PUT';

async function call(op: string, method: Method, url: string, payload?: object, status = 200) {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  const body: unknown = r.body === '' ? undefined : r.json();
  expect(r.statusCode, `${op}: ${r.body}`).toBe(status);
  expect(matchesContract(op, r.statusCode, body).errors, `${op}: ${r.body}`).toBe('');
  return body as Record<string, unknown> & Record<string, unknown>[];
}

async function fails(method: Method, url: string, payload?: object) {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  const body = r.json() as { code: string; details?: Record<string, unknown> };
  return { status: r.statusCode, code: body.code, details: body.details };
}

const REASON = 'Đáp ứng đủ NFR của pha 0';

async function start(files: Record<string, string> = FILES): Promise<TempRepo> {
  server = await createTestServer({}, ROUTES);
  const t = await setupProject(server, files);
  repos.push(t);
  return t;
}

describe('điểm cuối giai đoạn 3 (TSK-094)', () => {
  it('ràng buộc kỹ thuật: danh sách rỗng khi chưa có tệp, lưu, ERR-S3-02, SYS-02', async () => {
    // Bảng `ROUTES` mà máy chủ thật (lệnh `serve`) nạp phải có đủ 10 điểm cuối giai đoạn 3.
    expect(Object.keys(ROUTES)).toEqual(
      expect.arrayContaining([
        'listConstraints',
        'saveConstraints',
        'listArchOptions',
        'saveOptionRatings',
        'chooseArchOption',
        'supersedeAdr',
        'getAssignment',
        'getDataModel',
        'compareApiSpec',
        'listThreats',
        'listIntegrationApis',
      ]),
    );
    const t = await start();
    expect(await call('listConstraints', 'GET', `${P}/constraints`)).toEqual([]);
    const constraints = [
      { kind: 'must_use', name: 'Node.js', version: '24' },
      { kind: 'must_not_use', name: 'Docker', note: 'Người dùng không cài container' },
      { kind: 'available', name: 'Git' },
    ];
    const saved = await call('saveConstraints', 'PUT', `${P}/constraints`, {
      constraints: [{ ...constraints[0], name: '  Node.js ' }, ...constraints.slice(1)],
    });
    expect(saved).toEqual({ constraints });
    expect(readFileSync(join(t.repo.root, S3_FILES.constraints), 'utf8')).toContain('Docker');
    expect(await call('listConstraints', 'GET', `${P}/constraints`)).toEqual(constraints);
    const conflict = await fails('PUT', `${P}/constraints`, {
      constraints: [...constraints, { kind: 'must_use', name: 'docker' }],
    });
    expect(conflict).toMatchObject({ status: 422, code: 'ERR-S3-02', details: { name: 'Docker' } });
    expect(
      matchesContract('saveConstraints', 422, { code: 'ERR-S3-02', message: 'x' }).errors,
    ).toBe('');
    expect(
      await fails('PUT', `${P}/constraints`, {
        constraints: [{ kind: 'must_use', name: 'x'.repeat(101) }],
      }),
    ).toMatchObject({ status: 400, code: 'SYS-02' });
    // Lần lưu bị từ chối không đổi dữ liệu.
    expect(await call('listConstraints', 'GET', `${P}/constraints`)).toEqual(constraints);
  });

  it('phương án, mức đáp ứng, chọn phương án tạo ADR, thay ADR', async () => {
    const t = await start();
    const options = await call('listArchOptions', 'GET', `${P}/options`);
    expect(options.map((o) => [o['decisionKey'], o['name'], o['chosen']])).toEqual([
      ['style', 'Một khối', false],
      ['style', 'Nhiều dịch vụ', false],
      ['storage', 'Git', false],
    ]);

    // Chọn: một phương án là ERR-S3-01; còn ô trống là ERR-S3-04; lý do ngắn là SYS-02.
    const url = (id: string) => `${P}/options/${id}/choose`;
    expect(await fails('POST', url('storage.1'), { reason: REASON })).toMatchObject({
      status: 422,
      code: 'ERR-S3-01',
    });
    expect(await fails('POST', url('style.2'), { reason: REASON })).toMatchObject({
      status: 422,
      code: 'ERR-S3-04',
      details: { nfrs: 'NFR-AB-02' },
    });
    expect(await fails('POST', url('style.1'), { reason: 'ngắn' })).toMatchObject({
      status: 400,
      code: 'SYS-02',
    });
    expect(await fails('POST', url('none.1'), { reason: REASON })).toMatchObject({
      status: 404,
      code: 'SYS-03',
    });

    // Sửa mức đáp ứng (BR-S3-23).
    const ratings = [rating('NFR-AB-01', 'partial'), rating('NFR-AB-02', 'fails')];
    const rated = await call('saveOptionRatings', 'PUT', `${P}/options/style.2/ratings`, {
      ratings,
    });
    expect(rated).toMatchObject({ decisionKey: 'style', name: 'Nhiều dịch vụ', ratings });
    expect(await fails('PUT', `${P}/options/style.9/ratings`, { ratings: [] })).toMatchObject({
      status: 404,
      code: 'SYS-03',
    });
    expect(
      await fails('PUT', `${P}/options/style.2/ratings`, {
        ratings: [rating('NFR-AB-01'), rating('NFR-AB-01')],
      }),
    ).toMatchObject({ status: 400, code: 'SYS-02' });

    // Chọn style.1: cấp ADR-003, một commit cho options.yaml và sổ ADR.
    const chosen = await call('chooseArchOption', 'POST', url('style.1'), { reason: REASON }, 201);
    expect(chosen).toEqual({ adr: 'ADR-003' });
    const after = await call('listArchOptions', 'GET', `${P}/options`);
    expect(after.map((o) => o['chosen'])).toEqual([true, false, false]);
    let tsd = readFileSync(join(t.repo.root, TSD_PATH), 'utf8');
    expect(readAdrRows(tsd).map((r) => [r.code, r.status])).toEqual([
      ['ADR-001', 'superseded'],
      ['ADR-002', 'chosen'],
      ['ADR-003', 'chosen'],
    ]);
    const detail = readAdrDetails(tsd).find((d) => d.code === 'ADR-003');
    expect(detail).toMatchObject({
      context: 'Một người dùng, tự cài',
      rejected: 'Nhiều dịch vụ: Phải cài container',
      nfrs: 'NFR-AB-01, NFR-AB-02',
    });
    expect(detail?.decision).toContain(`Lý do chọn: ${REASON}`);
    const log = await gitText(t.repo.root, ['log', '-2', '--format=%s']);
    expect(log.ok && log.value.trim().split('\n')).toEqual([
      'Chọn phương án style.1: ADR-003',
      'Cấp mã ADR-003',
    ]);

    // Thay ADR (BR-S3-22).
    const sup = (adr: string) => `${P}/adrs/${adr}/supersede`;
    const replaced = await call('supersedeAdr', 'POST', sup('ADR-002'), { reason: REASON }, 201);
    expect(replaced).toEqual({ adr: 'ADR-004' });
    tsd = readFileSync(join(t.repo.root, TSD_PATH), 'utf8');
    expect(readAdrRows(tsd).find((r) => r.code === 'ADR-002')).toMatchObject({
      status: 'superseded',
      replacedBy: 'ADR-004',
    });
    expect(readAdrRows(tsd).find((r) => r.code === 'ADR-004')).toMatchObject({
      status: 'chosen',
      nfrs: ['NFR-AB-01'],
    });
    expect(await fails('POST', sup('ADR-001'), { reason: REASON })).toMatchObject({
      status: 400,
      code: 'SYS-02',
    });
    expect(await fails('POST', sup('ADR-099'), { reason: REASON })).toMatchObject({
      status: 404,
      code: 'SYS-03',
    });
    expect(await fails('POST', sup('adr-1'), { reason: REASON })).toMatchObject({
      status: 400,
      code: 'SYS-02',
    });

    // Chọn lại trong quyết định đã có lựa chọn: cùng phương án là SYS-02; phương án khác thì ADR của
    // lựa chọn trước chuyển Bị thay thế trong cùng commit (BR-S3-22), mỗi quyết định một ADR Đã chọn.
    expect(await fails('POST', url('style.1'), { reason: REASON })).toMatchObject({
      status: 400,
      code: 'SYS-02',
    });
    const again = await call('chooseArchOption', 'POST', url('style.2'), { reason: REASON }, 201);
    expect(again).toEqual({ adr: 'ADR-005' });
    const now = await call('listArchOptions', 'GET', `${P}/options`);
    expect(now.map((o) => o['chosen'])).toEqual([false, true, false]);
    tsd = readFileSync(join(t.repo.root, TSD_PATH), 'utf8');
    expect(readAdrRows(tsd).map((r) => [r.code, r.status, r.replacedBy ?? null])).toEqual([
      ['ADR-001', 'superseded', 'ADR-002'],
      ['ADR-002', 'superseded', 'ADR-004'],
      ['ADR-003', 'superseded', 'ADR-005'],
      ['ADR-004', 'chosen', null],
      ['ADR-005', 'chosen', null],
    ]);
    expect(readAdrDetails(tsd).find((d) => d.code === 'ADR-005')?.context).toBe(
      'Thay ADR-003. Một người dùng, tự cài',
    );
    // Lý do có CR đơn lẻ được chuẩn hóa thành dấu cách, không vỡ bảng ADR.
    const cr = await call(
      'supersedeAdr',
      'POST',
      sup('ADR-005'),
      { reason: 'Lý do hợp lệ\rTrạng thái' },
      201,
    );
    tsd = readFileSync(join(t.repo.root, TSD_PATH), 'utf8');
    expect(tsd).not.toContain('\r');
    expect(readAdrDetails(tsd).find((d) => d.code === cr['adr'])?.decision).toBe(
      'Lý do hợp lệ Trạng thái',
    );
  });

  it('chọn phương án, thay ADR cần vai trò ký Kiến trúc sư của cổng 3 (403 ERR-PRJ-05)', async () => {
    const t = await start();
    const path = '.sdlc/project/users.yaml';
    const users = parseYamlValue(readFileSync(join(t.repo.root, path), 'utf8'), path);
    if (!users.ok) throw new Error(users.error.code);
    const u = users.value as { roles: { signRoles: string[] }[] };
    for (const r of u.roles) r.signRoles = r.signRoles.filter((x) => x !== 'Kiến trúc sư trưởng');
    await t.write({ [path]: stringifyYaml(u) });
    const denied = await call(
      'chooseArchOption',
      'POST',
      `${P}/options/style.1/choose`,
      { reason: REASON },
      403,
    );
    expect(denied['code']).toBe('ERR-PRJ-05');
    expect(await fails('POST', `${P}/adrs/ADR-002/supersede`, { reason: REASON })).toMatchObject({
      status: 403,
      code: 'ERR-PRJ-05',
    });
    // Người soạn vẫn sửa được mức đáp ứng.
    await call('saveOptionRatings', 'PUT', `${P}/options/style.1/ratings`, {
      ratings: [rating('NFR-AB-01')],
    });
  });

  it('DEF-P4-043: sửa gán một FR trên SCR-43 ghi quy tắc gán; FR khác giữ nguyên; kiểm FR, CMP', async () => {
    const t = await start();
    const saved = await call('saveFrAssignment', 'PUT', `${P}/assignment/FR-AB-02`, {
      cmps: ['CMP-02', 'CMP-01'],
    });
    expect((saved['rows'] as Record<string, unknown>[]).map((r) => [r['code'], r['cmps']])).toEqual(
      [
        ['FR-AB-01', ['CMP-01']],
        ['FR-AB-02', ['CMP-02', 'CMP-01']],
        ['NFR-AB-01', ['CMP-01']],
        ['NFR-AB-02', []],
      ],
    );
    const a = await call('getAssignment', 'GET', `${P}/assignment`);
    expect(a['rows']).toEqual(saved['rows']);
    expect(readFileSync(join(t.repo.root, S3_FILES.rules), 'utf8')).toContain('fr: FR-AB-02');
    expect(await fails('PUT', `${P}/assignment/FR-AB-99`, { cmps: ['CMP-01'] })).toMatchObject({
      status: 404,
      code: 'SYS-03',
    });
    expect(await fails('PUT', `${P}/assignment/FR-AB-01`, { cmps: ['CMP-09'] })).toMatchObject({
      status: 400,
      code: 'SYS-02',
    });
  });

  it('bảng gán, mô hình dữ liệu, đối chiếu API, mối đe dọa', async () => {
    const t = await start();

    // Bảng gán (FR-S3-06): FR-AB-02 thuộc pha 3 chỉ tính khi phase >= 3.
    const a = await call('getAssignment', 'GET', `${P}/assignment`);
    expect((a['rows'] as Record<string, unknown>[]).map((r) => [r['code'], r['cmps']])).toEqual([
      ['FR-AB-01', ['CMP-01']],
      ['FR-AB-02', []],
      ['NFR-AB-01', ['CMP-01']],
      ['NFR-AB-02', []],
    ]);
    expect(a['stats']).toEqual({
      unassignedRequirements: ['NFR-AB-02'],
      emptyComponents: ['CMP-02'],
    });
    const later = await call('getAssignment', 'GET', `${P}/assignment?phase=3`);
    expect(later['stats']).toMatchObject({ unassignedRequirements: ['FR-AB-02', 'NFR-AB-02'] });
    expect(await fails('GET', `${P}/assignment?phase=x`)).toMatchObject({
      status: 400,
      code: 'SYS-02',
    });

    // Mô hình dữ liệu (FR-S3-07): Orphan không có CMP quản lý, không điểm cuối nào tham chiếu.
    const model = await call('getDataModel', 'GET', `${P}/data-model`);
    expect(model['unused']).toEqual(['Orphan']);
    expect(
      (model['entities'] as Record<string, unknown>[]).map((e) => [e['name'], e['usedBy']]),
    ).toEqual([
      ['Constraint', ['saveConstraints']],
      ['Orphan', []],
    ]);

    // Đối chiếu API (FR-S3-09): mã lỗi thừa ở DDD.
    const diffs = await call('compareApiSpec', 'POST', `${P}/api-diff`);
    expect(diffs).toEqual([
      {
        api: 'API-01',
        subject: 'error',
        name: 'ERR-AB-02',
        attribute: 'extra_in_ddd',
        dddValue: 'ERR-AB-02',
      },
    ]);

    // Mối đe dọa (FR-S3-11).
    const threats = await call('listThreats', 'GET', `${P}/threats`);
    expect(threats['threats']).toEqual([
      expect.objectContaining({
        no: '1',
        threat: 'Ghi trái phép',
        mitigation: 'Kiểm quyền trước khi ghi',
        owners: ['CMP-01'],
        docId: 'TSD-MAU',
      }),
      expect.objectContaining({ no: '2', mitigation: '', owners: ['NFR-AB-02'] }),
    ]);

    // DEF-P4-044: hợp đồng tích hợp theo mã API của SRS, kèm thao tác.
    expect(await call('listIntegrationApis', 'GET', `${P}/integrations`)).toEqual({
      contracts: [
        {
          api: 'API-01',
          name: 'Lưu ràng buộc',
          component: 'CMP-01',
          transport: 'HTTP',
          operations: ['constraints.save'],
        },
      ],
    });

    // Đặc tả không đọc được: ERR-S3-03.
    await t.write({ 'docs/DDD/api/integrations.yaml': 'contracts: [\n' });
    const bad = await call('compareApiSpec', 'POST', `${P}/api-diff`, undefined, 422);
    expect(bad['code']).toBe('ERR-S3-03');
    expect(await fails('GET', `${P}/integrations`)).toMatchObject({
      status: 422,
      code: 'ERR-S3-03',
    });
    await t.write({ 'docs/DDD/api/integrations.yaml': 'contracts: 1\n' });
    expect(await fails('POST', `${P}/api-diff`)).toMatchObject({ status: 422, code: 'ERR-S3-03' });
  });

  it('chưa có tệp dữ liệu: danh sách rỗng, không lỗi', async () => {
    await start({ 'docs/SRS/srs-mau.vi.md': SRS });
    expect(await call('listConstraints', 'GET', `${P}/constraints`)).toEqual([]);
    expect(await call('listArchOptions', 'GET', `${P}/options`)).toEqual([]);
    expect(await call('getDataModel', 'GET', `${P}/data-model`)).toEqual({
      entities: [],
      unused: [],
    });
    expect(await call('listThreats', 'GET', `${P}/threats`)).toEqual({ threats: [] });
    const a = await call('getAssignment', 'GET', `${P}/assignment`);
    expect(a['stats']).toEqual({
      unassignedRequirements: ['FR-AB-01', 'NFR-AB-01', 'NFR-AB-02'],
      emptyComponents: [],
    });
    // Chưa có sổ ADR: không cấp mã.
    expect(await fails('POST', `${P}/adrs/ADR-001/supersede`, { reason: REASON })).toMatchObject({
      status: 404,
      code: 'SYS-03',
    });
  });
});
