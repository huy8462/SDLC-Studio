// @vitest-environment jsdom
import type { ReactElement } from 'react';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderScreen, SESSION, type Handlers } from '../../test/render.js';
import { CrDetail } from '../CrDetail.js';
import { ApiSpec, endpointRows, filterEndpoints, specErrorAt } from './ApiSpec.js';
import { ApiError } from '../../api/client.js';
import {
  Architecture,
  cmpItems,
  codesIn,
  crLink,
  levelDiagrams,
  markdownTables,
  techItems,
} from './Architecture.js';
import {
  Assignment,
  assignmentCounts,
  matrixOf,
  toggleCmp,
  type AssignmentTable,
} from './Assignment.js';
import { DataModel, erDiagram, type DataEntity } from './DataModel.js';
import { assetBoundaries, Threats, type Threat } from './Threats.js';

vi.mock('../../lib/mermaid-client.js', () => ({
  renderMermaid: vi.fn(async () => ({ svg: '<svg></svg>', css: '' })),
}));

afterEach(cleanup);

const API = '/projects/SDLC-STUDIO';
const P = '/p/SDLC-STUDIO/stage/3';

const TSD = `---
sdlc: 1
id: TSD-MAU
type: TSD
---
# TSD dự án mẫu

## 5. Sơ đồ kiến trúc

<!-- sdlc:diagram type=context ref=Mẫu -->
\`\`\`mermaid
flowchart LR
  ND[Người dùng] --> HT[Hệ thống mẫu]
\`\`\`

<!-- sdlc:diagram type=container ref=Mẫu -->

\`\`\`mermaid
flowchart LR
  Web --> Api
\`\`\`

\`\`\`mermaid
flowchart LR
  KhongChiThi --> X
\`\`\`

## 6. Danh sách thành phần

<!-- sdlc:table declares=CMP -->
| Mã | Tên | Trách nhiệm | Loại | Gói mã nguồn | ADR | Pha đầu tiên |
|---|---|---|---|---|---|---|
| CMP-02 | Báo cáo | Xuất báo cáo | Nghiệp vụ | \`packages/report\` | ADR-002 | 1 |
| CMP-01 | Lõi | Lưu ràng buộc | Nghiệp vụ | \`packages/core\` | ADR-002 | 0 |

## 7. Công nghệ

| Tên | Phiên bản | Giấy phép | Lý do chọn | ADR |
|---|---|---|---|---|
| Fastify | 5 | MIT | Máy chủ cục bộ | ADR-009 |

| Tên | Mô tả |
|---|---|
| Không phải công nghệ | Bảng khác |
`;

const DDD = `---
sdlc: 1
id: DDD-03
type: DDD
---
# DDD-03

## 6. Điểm cuối

| Phương thức và đường dẫn | Thao tác | Mô tả | SCR | FR | CMP | Đầu vào | Đầu ra | Mã lỗi |
|---|---|---|---|---|---|---|---|---|
| **Giai đoạn 3** | | | | | | | | |
| \`GET /projects/{projectId}/s3/constraints\` | \`listConstraints\` | Ràng buộc | SCR-39 | FR-S3-01 | CMP-23 |  | \`TechConstraint[]\` |  |
| \`PUT /projects/{projectId}/s3/constraints\` | \`saveConstraints\` | Lưu | SCR-39, SCR-40 | FR-S3-01 | CMP-23 | x | y | ERR-S3-02 |
`;

const meta = (docId: string, type: string) => ({
  docId,
  type,
  stage: 3,
  language: 'vi',
  version: '0.1',
  title: docId,
  status: 'draft',
  contentCommit: 'c1',
});
const view = (docId: string, type: string, source: string) => ({
  status: 200,
  body: {
    document: meta(docId, type),
    sections: [],
    blob: 'b',
    violationCounts: {},
    openItems: [],
    source,
  },
});
const DOCS = {
  status: 200,
  body: [
    meta('TSD-MAU', 'TSD'),
    { ...meta('TSD-MAU', 'TSD'), language: 'en', translationOf: 'TSD-MAU' },
    meta('DDD-03', 'DDD'),
  ],
};
const PROJECT = {
  status: 200,
  body: {
    code: 'SDLC-STUDIO',
    name: 'SDLC Studio',
    currentPhase: 2,
    sourceLanguage: 'vi',
    gates: [],
  },
};

const ASSIGNMENT: AssignmentTable = {
  rows: [
    { code: 'FR-S3-01', kind: 'FR', phase: 2, cmps: ['CMP-01'], statement: 'Lưu ràng buộc' },
    { code: 'FR-S3-02', kind: 'FR', phase: 2, cmps: [], statement: 'Nêu phương án' },
    { code: 'FR-S3-09', kind: 'FR', phase: 3, cmps: [], statement: 'Đối chiếu sau' },
    {
      code: 'NFR-07',
      kind: 'NFR',
      phase: 2,
      cmps: ['CMP-01', 'CMP-03'],
      statement: 'Giấy phép',
      how: 'Kiểm khi build',
    },
  ],
  stats: { unassignedRequirements: ['FR-S3-02'], emptyComponents: ['CMP-02'] },
};

const ENTITIES: DataEntity[] = [
  {
    name: 'ArchOption',
    title: 'Phương án kiến trúc',
    doc: 'DDD-03',
    store: 'docs/TSD/_data/options.yaml',
    cmp: 'CMP-23',
    fields: [
      { name: 'name', type: 'string', required: true, description: 'Tên' },
      { name: 'ratings', type: 'list:NfrRating', required: true, description: 'Mức đáp ứng' },
    ],
    usedBy: ['listArchOptions', 'saveOptionRatings'],
  },
  {
    name: 'NfrRating',
    title: 'Mức đáp ứng NFR',
    doc: 'DDD-03',
    store: 'Trong ArchOption',
    cmp: 'CMP-23',
    fields: [
      {
        name: 'reason',
        type: 'string',
        required: true,
        constraint: '1..500 ký tự',
        description: 'Lý do',
      },
    ],
    usedBy: [],
  },
  {
    name: 'Orphan',
    title: 'Thực thể thừa',
    doc: 'DDD-05',
    store: 'orphan.yaml',
    cmp: 'CMP-99',
    fields: [{ name: 'id', type: 'ref:ArchOption', required: false, description: 'Mã' }],
    usedBy: [],
  },
];

const DIFFS = [
  {
    api: 'API-07',
    operation: 'saveConstraints',
    subject: 'field',
    name: 'label',
    attribute: 'missing_in_ddd',
    srsValue: 'string',
  },
  {
    api: 'API-08',
    subject: 'error',
    name: 'ERR-S3-09',
    attribute: 'extra_in_ddd',
    dddValue: 'ERR-S3-09',
  },
];

const THREATS: Threat[] = [
  {
    no: '1',
    asset: 'Khóa API',
    boundary: 'Kho bí mật',
    threat: 'Khóa lộ qua nhật ký',
    mitigation: 'Che bí mật',
    owners: ['NFR-13', 'CMP-14'],
    line: 40,
    docId: 'TSD-MAU',
  },
  {
    no: '2',
    asset: 'Khóa API',
    boundary: 'Kho bí mật',
    threat: 'Tải tài nguyên từ mạng',
    mitigation: '',
    owners: [],
    line: 41,
    docId: 'TSD-MAU',
  },
  {
    no: '3',
    asset: 'Hồ sơ ký',
    boundary: 'Lịch sử git',
    threat: 'Sửa tay',
    mitigation: 'Đối chiếu lịch sử',
    owners: [],
    line: 42,
    docId: 'TSD-MAU',
  },
];

function open(ui: ReactElement, path: string, handlers: Handlers = {}) {
  return renderScreen(ui, {
    path: `${P}/${path}`,
    route: `/p/:projectId/stage/3/${path}`,
    handlers: {
      'GET /session': SESSION,
      [`GET ${API}`]: PROJECT,
      [`GET ${API}/documents`]: DOCS,
      [`GET ${API}/documents/TSD-MAU`]: view('TSD-MAU', 'TSD', TSD),
      [`GET ${API}/documents/DDD-03`]: view('DDD-03', 'DDD', DDD),
      ...handlers,
    },
    extraRoutes: { '/p/:projectId/cr/new': <CrDetail /> },
  });
}

const stateOf = () => document.querySelector('main')?.getAttribute('data-state');

describe('hàm thuần của giai đoạn 3 (SCR-42 đến SCR-46)', () => {
  it('sơ đồ theo mức cần chỉ thị; CMP theo mã; công nghệ nhận bảng không chỉ thị', () => {
    expect(
      levelDiagrams('TSD-MAU', TSD).map((d) => [d.level, d.ref, d.source.split('\n')[1]]),
    ).toEqual([
      ['context', 'Mẫu', '  ND[Người dùng] --> HT[Hệ thống mẫu]'],
      ['container', 'Mẫu', '  Web --> Api'],
    ]);
    const views = [view('TSD-MAU', 'TSD', TSD).body as never];
    expect(cmpItems(views).map((c) => [c.code, c.name, c.location, c.phase])).toEqual([
      ['CMP-01', 'Lõi', 'packages/core', '0'],
      ['CMP-02', 'Báo cáo', 'packages/report', '1'],
    ]);
    expect(techItems(views).map((x) => [x.name, x.version, x.license, x.reason, x.adrs])).toEqual([
      ['Fastify', '5', 'MIT', 'Máy chủ cục bộ', ['ADR-009']],
    ]);
    expect(markdownTables('X', '```\n| a | b |\n|---|---|\n```\n')).toEqual([]);
    expect(codesIn('SCR-39, SCR-40 và SCR-39')).toEqual(['SCR-39', 'SCR-40']);
    expect(crLink('/p/A', 'FR-S3-01')).toBe('/p/A/cr/new?code=FR-S3-01');
  });

  it('bảng gán: đếm theo pha, lọc loại, chưa gán và cột CMP', () => {
    const c = assignmentCounts(ASSIGNMENT, ['CMP-01', 'CMP-02'], 2);
    expect(c).toEqual({
      total: 3,
      assigned: 2,
      unassigned: ['FR-S3-02'],
      emptyCmps: ['CMP-02'],
      cmps: ['CMP-01', 'CMP-02', 'CMP-03'],
    });
    expect(assignmentCounts(ASSIGNMENT, [], undefined).total).toBe(4);
    const m = matrixOf(ASSIGNMENT, c.cmps, { kind: 'FR', onlyUnassigned: true, cmps: ['CMP-03'] });
    expect([m.rows.map((r) => r.code), m.cmps]).toEqual([['FR-S3-02'], ['CMP-03']]);
    expect(
      matrixOf(ASSIGNMENT, c.cmps, { kind: 'NFR', onlyUnassigned: false, cmps: [] }).cmps,
    ).toHaveLength(3);
  });

  it('sơ đồ quan hệ như bộ sinh DDD; điểm cuối từ bảng DDD; cặp tài sản và ranh giới', () => {
    const names = new Set(ENTITIES.map((e) => e.name));
    expect(erDiagram(ENTITIES.slice(0, 2), names)).toBe(
      'erDiagram\n    ArchOption }o--o{ NfrRating : ratings',
    );
    expect(erDiagram([ENTITIES[2] as DataEntity], names)).toBe(
      'erDiagram\n    Orphan }o--|| ArchOption : id',
    );
    const eps = endpointRows([view('DDD-03', 'DDD', DDD).body as never]);
    expect(eps.map((e) => [e.route, e.operation, e.scr, e.errors])).toEqual([
      ['GET /projects/{projectId}/s3/constraints', 'listConstraints', ['SCR-39'], []],
      [
        'PUT /projects/{projectId}/s3/constraints',
        'saveConstraints',
        ['SCR-39', 'SCR-40'],
        ['ERR-S3-02'],
      ],
    ]);
    expect(filterEndpoints(eps, 'err-s3-02').map((e) => e.operation)).toEqual(['saveConstraints']);
    expect(
      specErrorAt(new ApiError('ERR-S3-03', 422, 'ERR-S3-03', { file: 'a.yaml', line: 3 })),
    ).toBe('a.yaml:3');
    expect(assetBoundaries(THREATS)).toEqual([
      { asset: 'Khóa API', boundary: 'Kho bí mật', threats: 2, open: 1 },
      { asset: 'Hồ sơ ký', boundary: 'Lịch sử git', threats: 1, open: 0 },
    ]);
  });
});

describe('SCR-42 Sơ đồ kiến trúc và CMP', () => {
  it('ba mức sơ đồ, bảng CMP và công nghệ; chỉ đọc bản gốc', async () => {
    const { server } = open(<Architecture />, 'architecture');
    const cmps = await screen.findByRole('region', { name: 'Thành phần (CMP)' });
    expect(screen.getByRole('main').getAttribute('data-scr')).toBe('SCR-42');
    expect(
      [...cmps.querySelectorAll('tr[data-code]')].map((r) => r.getAttribute('data-code')),
    ).toEqual(['CMP-01', 'CMP-02']);
    expect(within(cmps).getByText('packages/core')).toBeTruthy();
    const techs = screen.getByRole('region', { name: 'Công nghệ' });
    expect(within(techs).getByText('Fastify')).toBeTruthy();
    expect(within(techs).queryByText('Không phải công nghệ')).toBeNull();
    expect(screen.getByRole('region', { name: 'Sơ đồ ngữ cảnh hệ thống' })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Mức 2: khối triển khai' }));
    expect(await screen.findByRole('region', { name: 'Sơ đồ khối triển khai' })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Mức 3: thành phần' }));
    expect(await screen.findByText('TSD chưa có sơ đồ ở mức này.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Xem bảng gán yêu cầu' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/stage/3/assignment',
    );
    expect(server.calls.filter((c) => c.path.startsWith(`${API}/documents/`))).toHaveLength(1);
  });

  it('chưa có TSD thì rỗng, dẫn tới SCR-40; lỗi tải là ERR-PRJ-06 có Thử lại', async () => {
    open(<Architecture />, 'architecture', { [`GET ${API}/documents`]: { status: 200, body: [] } });
    expect(await screen.findByText('Chưa có sơ đồ kiến trúc')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Mở so sánh phương án' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/stage/3/options',
    );
    cleanup();
    const { server } = open(<Architecture />, 'architecture', {
      [`GET ${API}/documents/TSD-MAU`]: { status: 500 },
    });
    await waitFor(() => expect(stateOf()).toBe('error'));
    expect(document.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-PRJ-06');
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() =>
      expect(
        server.calls.filter((c) => c.path === `${API}/documents/TSD-MAU`).length,
      ).toBeGreaterThan(1),
    );
  });
});

describe('SCR-43 Bảng gán FR, NFR vào CMP', () => {
  it('thống kê, ma trận có tên CMP, dòng chưa gán tô đỏ, lọc; mở CR trên SRS đã điền mã FR', async () => {
    const { server } = open(<Assignment />, 'assignment', {
      [`GET ${API}/s3/assignment`]: { status: 200, body: ASSIGNMENT },
      [`POST ${API}/crs/impact-preview`]: { status: 200, body: { impact: [] } },
    });
    const stats = await screen.findByTestId('assign-stats');
    expect(stats.textContent).toContain('2 / 3');
    expect(stats.textContent).toContain('FR-S3-02');
    expect(stats.textContent).toContain('CMP-02');
    expect(screen.getByText('1 yêu cầu chưa gán')).toBeTruthy();
    const matrix = screen.getByRole('region', { name: 'Ma trận yêu cầu và CMP' });
    expect(within(matrix).getByText('Hiện 4 yêu cầu và 3 trên 3 CMP')).toBeTruthy();
    expect(within(matrix).getByRole('columnheader', { name: 'CMP-01 Lõi' })).toBeTruthy();
    expect(within(matrix).getByRole('columnheader', { name: 'CMP-03' })).toBeTruthy();
    const cell = within(matrix).getByLabelText('NFR-07 gán vào CMP-03') as HTMLInputElement;
    expect([cell.checked, cell.disabled]).toEqual([true, true]);
    expect(
      [...matrix.querySelectorAll('tr[data-code]')].map((r) => [
        r.getAttribute('data-code'),
        r.className,
      ]),
    ).toEqual([
      ['FR-S3-01', ''],
      ['FR-S3-02', 'bad'],
      ['FR-S3-09', ''],
      ['NFR-07', ''],
    ]);
    fireEvent.click(screen.getByLabelText('Chỉ yêu cầu chưa gán'));
    expect(
      [...matrix.querySelectorAll('tr[data-code]')].map((r) => r.getAttribute('data-code')),
    ).toEqual(['FR-S3-02']);
    fireEvent.click(screen.getByRole('button', { name: 'Tạo CR trên SRS cho FR-S3-02' }));
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe('/p/SDLC-STUDIO/cr/new'),
    );
    await waitFor(() =>
      expect(server.calls.find((c) => c.path.endsWith('/impact-preview'))?.body).toEqual({
        changedCodes: ['FR-S3-02'],
      }),
    );
  });

  it('DEF-P4-043: bấm ô gán của FR gọi saveFrAssignment với CMP mới và hiện bảng trả về', async () => {
    const after: AssignmentTable = {
      rows: ASSIGNMENT.rows.map((r) => (r.code === 'FR-S3-02' ? { ...r, cmps: ['CMP-02'] } : r)),
      stats: { unassignedRequirements: [], emptyComponents: [] },
    };
    const { server } = open(<Assignment />, 'assignment', {
      [`GET ${API}/s3/assignment`]: { status: 200, body: ASSIGNMENT },
      [`PUT ${API}/s3/assignment/FR-S3-02`]: { status: 200, body: after },
    });
    const matrix = await screen.findByRole('region', { name: 'Ma trận yêu cầu và CMP' });
    const cell = within(matrix).getByLabelText('FR-S3-02 gán vào CMP-02') as HTMLInputElement;
    expect([cell.checked, cell.disabled]).toEqual([false, false]);
    fireEvent.click(cell);
    await waitFor(() =>
      expect(server.calls.find((c) => c.method === 'PUT')?.body).toEqual({ cmps: ['CMP-02'] }),
    );
    await waitFor(() =>
      expect(
        (within(matrix).getByLabelText('FR-S3-02 gán vào CMP-02') as HTMLInputElement).checked,
      ).toBe(true),
    );
    expect(toggleCmp(['CMP-01', 'CMP-02'], 'CMP-01')).toEqual(['CMP-02']);
  });

  it('rỗng khi chưa có dòng gán; lỗi tải hiện lỗi', async () => {
    open(<Assignment />, 'assignment', {
      [`GET ${API}/s3/assignment`]: {
        status: 200,
        body: { rows: [], stats: { unassignedRequirements: [], emptyComponents: [] } },
      },
    });
    expect(await screen.findByText('Chưa gán yêu cầu vào thành phần')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Xem sơ đồ kiến trúc' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/stage/3/architecture',
    );
    cleanup();
    open(<Assignment />, 'assignment', { [`GET ${API}/s3/assignment`]: { status: 500 } });
    await waitFor(() => expect(stateOf()).toBe('error'));
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeTruthy();
  });
});

describe('SCR-44 Mô hình dữ liệu', () => {
  it('sơ đồ quan hệ theo DDD, thuộc tính và nơi sử dụng; thực thể không dùng có nhãn', async () => {
    open(<DataModel />, 'data-model', {
      [`GET ${API}/s3/data-model`]: {
        status: 200,
        body: { entities: ENTITIES, unused: ['Orphan'] },
      },
    });
    const fields = await screen.findByTestId('entity-fields');
    expect(within(fields).getByRole('heading', { name: 'Thuộc tính của ArchOption' })).toBeTruthy();
    expect(within(fields).getByText('list:NfrRating')).toBeTruthy();
    const usage = screen.getByTestId('entity-usage');
    expect(within(usage).getByText('saveOptionRatings')).toBeTruthy();
    expect(within(usage).getByRole('link', { name: 'CMP-23' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Sơ đồ quan hệ thực thể của DDD-03' })).toBeTruthy();
    expect(screen.getByText('1 thực thể chưa được sử dụng')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Xem đặc tả API' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/stage/3/api-spec',
    );
  });

  it('chưa có thực thể thì rỗng', async () => {
    open(<DataModel />, 'data-model', {
      [`GET ${API}/s3/data-model`]: { status: 200, body: { entities: [], unused: [] } },
    });
    expect(await screen.findByText('Chưa có mô hình dữ liệu')).toBeTruthy();
    expect(stateOf()).toBe('empty');
  });
});

describe('SCR-45 Đặc tả API và đối chiếu', () => {
  it('điểm cuối từ DDD, bảng khác biệt; mở đặc tả; tạo CR trên SRS đã điền mã API; chạy lại', async () => {
    const { server } = open(<ApiSpec />, 'api-spec', {
      [`POST ${API}/s3/api-diff`]: { status: 200, body: DIFFS },
      [`POST ${API}/crs/impact-preview`]: { status: 200, body: { impact: [] } },
    });
    const stats = await screen.findByTestId('api-stats');
    expect(stats.textContent).toBe('Điểm cuối2API của SRS có khác biệt2Khác biệt với SRS2');
    expect(screen.getByText('2 khác biệt')).toBeTruthy();
    const list = screen.getByRole('region', { name: 'Điểm cuối theo mã API' });
    expect(list.querySelectorAll('tr[data-operation]')).toHaveLength(2);
    fireEvent.change(screen.getByLabelText('Lọc điểm cuối'), { target: { value: 'ERR-S3-02' } });
    expect(list.querySelectorAll('tr[data-operation]')).toHaveLength(1);
    const diffs = screen.getByRole('region', { name: 'Khác biệt với SRS' });
    const rows = [...diffs.querySelectorAll('tr[data-api]')];
    expect(rows.map((r) => [r.getAttribute('data-api'), r.className])).toEqual([
      ['API-07', 'bad'],
      ['API-08', 'flag'],
    ]);
    expect(within(diffs).getByText('Thiếu ở đặc tả')).toBeTruthy();
    expect(within(diffs).getByText('Thừa ở đặc tả')).toBeTruthy();
    expect(
      within(diffs)
        .getByRole('link', { name: 'Mở đặc tả của saveConstraints' })
        .getAttribute('href'),
    ).toBe('/p/SDLC-STUDIO/doc/DDD-03');
    fireEvent.click(screen.getByRole('button', { name: 'Chạy đối chiếu' }));
    await waitFor(() =>
      expect(server.calls.filter((c) => c.path === `${API}/s3/api-diff`)).toHaveLength(2),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Tạo CR trên SRS cho API-08' }));
    await waitFor(() =>
      expect(server.calls.find((c) => c.path.endsWith('/impact-preview'))?.body).toEqual({
        changedCodes: ['API-08'],
      }),
    );
  });

  it('DEF-P4-044: liệt kê hợp đồng tích hợp theo mã API của SRS kèm thao tác; lọc theo mã API', async () => {
    open(<ApiSpec />, 'api-spec', {
      [`POST ${API}/s3/api-diff`]: { status: 200, body: [] },
      [`GET ${API}/s3/integrations`]: {
        status: 200,
        body: {
          contracts: [
            {
              api: 'API-05',
              name: 'Chấm bộ đề',
              component: 'CMP-12',
              transport: 'CLI',
              operations: ['eval.run'],
            },
            {
              api: 'API-91',
              name: 'Tạo giao dịch',
              component: 'CMP-02',
              transport: 'HTTP',
              operations: ['mau.taoGiaoDich', 'mau.huyGiaoDich'],
            },
          ],
        },
      },
    });
    const table = await screen.findByRole('region', {
      name: 'Hợp đồng tích hợp theo mã API của SRS',
    });
    expect(
      [...table.querySelectorAll('tr[data-api]')].map((r) => r.getAttribute('data-api')),
    ).toEqual(['API-05', 'API-91']);
    expect(table.querySelector('tr[data-api="API-91"]')?.textContent).toContain(
      'mau.taoGiaoDich, mau.huyGiaoDich',
    );
    fireEvent.change(screen.getByLabelText('Lọc điểm cuối'), { target: { value: 'API-91' } });
    expect(table.querySelectorAll('tr[data-api]')).toHaveLength(1);
  });

  it('ERR-S3-03 kèm vị trí, vẫn hiện điểm cuối; lỗi khác là ERR-PRJ-06; rỗng khi chưa có đặc tả', async () => {
    open(<ApiSpec />, 'api-spec', {
      [`POST ${API}/s3/api-diff`]: {
        status: 422,
        body: {
          code: 'ERR-S3-03',
          message: 'Đặc tả không đọc được',
          details: { file: 'docs/DDD/api/integrations.yaml', line: 2 },
        },
      },
    });
    const alert = await screen.findByRole('alert');
    expect(alert.getAttribute('data-err')).toBe('ERR-S3-03');
    expect(alert.textContent).toContain('docs/DDD/api/integrations.yaml:2');
    expect(
      screen.getByText('Chưa đối chiếu được vì đặc tả API chi tiết không đọc được.'),
    ).toBeTruthy();
    expect(stateOf()).toBe('default');
    cleanup();
    open(<ApiSpec />, 'api-spec', { [`POST ${API}/s3/api-diff`]: { status: 500 } });
    await waitFor(() => expect(stateOf()).toBe('error'));
    expect(document.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-PRJ-06');
    cleanup();
    open(<ApiSpec />, 'api-spec', {
      [`GET ${API}/documents`]: { status: 200, body: [] },
      [`POST ${API}/s3/api-diff`]: { status: 200, body: [] },
    });
    expect(await screen.findByText('Chưa có đặc tả API chi tiết')).toBeTruthy();
  });
});

describe('SCR-46 Mô hình mối đe dọa', () => {
  it('tài sản và ranh giới, mối đe dọa chưa có biện pháp bị gắn cờ', async () => {
    open(<Threats />, 'threats', {
      [`GET ${API}/s3/threats`]: { status: 200, body: { threats: THREATS } },
    });
    expect(await screen.findByText('1 mối đe dọa chưa có biện pháp')).toBeTruthy();
    const assets = screen.getByRole('region', { name: 'Tài sản và ranh giới tin cậy' });
    expect(assets.querySelectorAll('tbody tr')).toHaveLength(2);
    const list = screen.getByRole('region', { name: 'Mối đe dọa và biện pháp' });
    expect(
      [...list.querySelectorAll('tr[data-threat]')].map((r) => [
        r.getAttribute('data-threat'),
        r.className,
      ]),
    ).toEqual([
      ['1', ''],
      ['2', 'bad'],
      ['3', ''],
    ]);
    expect(within(list).getByText('Chưa có biện pháp')).toBeTruthy();
    expect(within(list).getByText('Chưa ghi NFR hoặc CMP')).toBeTruthy();
    expect(within(list).getByRole('link', { name: 'NFR-13' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/trace/codes/NFR-13',
    );
  });

  it('rỗng, lỗi tải; chuỗi tiếng Anh', async () => {
    open(<Threats />, 'threats', {
      [`GET ${API}/s3/threats`]: { status: 200, body: { threats: [] } },
    });
    expect(await screen.findByText('Chưa có mô hình mối đe dọa')).toBeTruthy();
    cleanup();
    open(<Threats />, 'threats', { [`GET ${API}/s3/threats`]: { status: 503 } });
    await waitFor(() => expect(stateOf()).toBe('error'));
    cleanup();
    renderScreen(<Threats />, {
      path: `${P}/threats`,
      route: '/p/:projectId/stage/3/threats',
      lang: 'en',
      handlers: {
        'GET /session': SESSION,
        [`GET ${API}/s3/threats`]: { status: 200, body: { threats: THREATS } },
      },
    });
    expect(await screen.findByText('Threats without a mitigation: 1')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Threat model' })).toBeTruthy();
  });
});
