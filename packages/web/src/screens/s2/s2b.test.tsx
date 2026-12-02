// @vitest-environment jsdom
import type { ReactElement } from 'react';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ExampleResult } from '../../api/s2.js';
import { renderScreen, SESSION, type Handlers } from '../../test/render.js';
import { Apis } from './Apis.js';
import { Diagrams } from './Diagrams.js';
import { declaredText, exampleText, outcomeOf, Quality, sentenceOf } from './Quality.js';
import {
  diagramBlocks,
  fieldTables,
  frRows,
  itemTables,
  nfrRows,
  sectionAt,
  tablesOf,
} from './s2-text.js';
import { Screens } from './Screens.js';
import { filterSpec, priorityKey, SpecTables, specRows } from './SpecTables.js';

vi.mock('../../lib/mermaid-client.js', () => ({
  renderMermaid: vi.fn(async () => ({ svg: '<svg></svg>', css: '' })),
}));

afterEach(cleanup);

const API = '/projects/SDLC-STUDIO';
const P = '/p/SDLC-STUDIO/stage/2';

const SRS = `---
sdlc: 1
id: SRS-04
type: SRS
---
# SRS-04. Thiết kế UI/UX

## 4. Yêu cầu chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-S4-01 | Bộ quy chuẩn giao diện có tên cho mỗi giá trị | BRQ-S4-11 | Bắt buộc | 2 |
| FR-S4-14 | Mỗi nhận xét có một nhãn phân loại |  | Nên có | 2 |
| FR-S4-15 | Xuất ảnh chụp | BRQ-S4-12 | Cao | 1, 2 |

## 5. Quy tắc nghiệp vụ

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-S4-21 | Số mức quyền | Phạm vi: FR-S4-01. KHI đếm THÌ 4 + 2 | 6 |

<!-- sdlc:table declares=NFR -->
| Mã | Yêu cầu | Chỉ tiêu đo | Cách kiểm chứng | Pha |
|---|---|---|---|---|
| NFR-18 | Khả năng truy cập | 0 vi phạm mức nghiêm trọng | Công cụ tự động | 2 |
| NFR-21 | Dễ dùng trên điện thoại | Dễ dùng | Người dùng thử | 2 |

## 7. Màn hình

<!-- sdlc:table declares=SCR -->
| Mã | Tên | Mục đích và nội dung chính | FR | Quyền |
|---|---|---|---|---|
| SCR-50 | Prototype và nhận xét | Khung chạy prototype; ô nhận xét | FR-S4-14 | Nhận xét: Người soạn |
| SCR-51 | Thư viện ảnh chụp | Ảnh theo kích thước | FR-S4-15 | Mọi quyền |

SCR-50 Prototype và nhận xét:

| STT | Trường | Loại | Bắt buộc | Kiểm tra |
|---|---|---|---|---|
| 1 | Nội dung nhận xét | Văn bản nhiều dòng | M | 5 đến 2.000 ký tự |
| 2 | Cách xử lý | Chọn một | M | Yêu cầu sửa; Không sửa |

\`\`\`mermaid
flowchart LR
  T[SCR-50 thanh trên] --> K[Khung prototype]
\`\`\`

## 8. Tích hợp

<!-- sdlc:table declares=API -->
| Mã | Tên | Chiều | FR liên quan | Pha |
|---|---|---|---|---|
| API-07 | Tự động hóa trình duyệt | SDLC Studio gọi ra | FR-S4-15 | 2 |

## 9. Mã lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện phát sinh | Thông báo cho người dùng | Màn hình |
|---|---|---|---|
| ERR-S4-02 | Nhận xét dưới 5 ký tự | Cần nhập nội dung nhận xét | SCR-50 |

## 10. Quy trình

\`\`\`mermaid
sequenceDiagram
  A->>B: chụp
\`\`\`

\`\`\`mermaid
erDiagram
  SCR ||--o{ COMMENT : has
\`\`\`
`;

const lineOf = (needle: string) => SRS.split('\n').findIndex((l) => l.startsWith(needle)) + 1;
const END = SRS.split('\n').length;
const SECTIONS = [
  ['4', '4. Yêu cầu chức năng', '## 4.'],
  ['5', '5. Quy tắc nghiệp vụ', '## 5.'],
  ['7', '7. Màn hình', '## 7.'],
  ['8', '8. Tích hợp', '## 8.'],
  ['9', '9. Mã lỗi', '## 9.'],
  ['10', '10. Quy trình', '## 10.'],
].map(([id, title, h], i, all) => ({
  id: id ?? '',
  title: title ?? '',
  level: 2,
  lineStart: lineOf(h ?? ''),
  lineEnd: i + 1 < all.length ? lineOf(all[i + 1]?.[2] ?? '') - 1 : END,
  hash: 'h',
}));

const META = {
  docId: 'SRS-04',
  type: 'SRS',
  stage: 2,
  language: 'vi',
  version: '0.1',
  title: 'Thiết kế UI/UX',
  status: 'draft',
  contentCommit: 'c1',
};
const DOCS = {
  status: 200,
  body: [META, { ...META, language: 'en', translationOf: 'SRS-04' }],
};
const VIEW = {
  status: 200,
  body: {
    document: META,
    sections: SECTIONS,
    blob: 'b',
    violationCounts: {},
    openItems: [],
    source: SRS,
  },
};
const RUN = {
  runId: 'run-9',
  stage: 2,
  agentType: 'rewrite',
  startedAt: '2026-11-30T08:00:00Z',
  startedBy: 'minh-an',
  outcome: 'running',
};

function open(ui: ReactElement, path: string, handlers: Handlers = {}) {
  return renderScreen(ui, {
    path: `${P}/${path}`,
    route: `/p/:projectId/stage/2/${path}`,
    handlers: {
      'GET /session': SESSION,
      [`GET ${API}/documents`]: DOCS,
      [`GET ${API}/documents/SRS-04`]: VIEW,
      ...handlers,
    },
  });
}

describe('đọc văn bản SRS (s2-text)', () => {
  it('bảng khai báo kèm số dòng; FR thiếu BRQ, ưu tiên, pha; NFR thiếu chỉ tiêu', () => {
    expect(tablesOf('SRS-04', SRS, 'FR')[0]?.line).toBe(lineOf('| Mã | Yêu cầu | BRQ'));
    const fr = frRows('SRS-04', SRS);
    expect(fr.map((r) => [r.code, r.problems])).toEqual([
      ['FR-S4-01', []],
      ['FR-S4-14', ['noBrq']],
      ['FR-S4-15', ['priority', 'phase']],
    ]);
    expect(fr[0]?.line).toBe(lineOf('| FR-S4-01'));
    expect(nfrRows('SRS-04', SRS).map((r) => [r.code, r.noTarget])).toEqual([
      ['NFR-18', false],
      ['NFR-21', true],
    ]);
  });

  it('bảng trường theo dòng dẫn SCR, khối sơ đồ theo loại, mục chứa một dòng', () => {
    const f = fieldTables('SRS-04', SRS);
    expect(f.map((t) => [t.scr, t.rows.length])).toEqual([['SCR-50', 2]]);
    expect(diagramBlocks('SRS-04', SRS).map((b) => [b.kind, b.heading])).toEqual([
      ['flowchart', '7. Màn hình'],
      ['sequence', '10. Quy trình'],
      ['er', '10. Quy trình'],
    ]);
    expect(sectionAt(SECTIONS, lineOf('| BR-S4-21'))?.id).toBe('5');
  });

  it('lọc theo pha, ưu tiên; khóa ưu tiên nhận cả tiếng Anh', () => {
    const rows = specRows([VIEW.body as never]);
    expect(priorityKey('Nên có')).toBe('should');
    expect(priorityKey('Could')).toBe('could');
    expect(priorityKey('Cao')).toBeUndefined();
    const f = filterSpec(rows, { doc: '', phase: '2', priority: 'must' });
    expect(f.fr.map((r) => r.code)).toEqual(['FR-S4-01']);
    expect(f.br).toHaveLength(1);
    expect(f.nfr).toHaveLength(2);
  });

  it('ví dụ số: kết quả và văn bản; câu chứa từ mơ hồ (DEF-P4-062: định dạng kết quả khai báo)', () => {
    const ex: ExampleResult = {
      br: 'BR-ORD-01',
      matches: false,
      computed: '95.1',
      example: {
        br: 'BR-ORD-01',
        expression: 'A ÷ B × 100',
        variables: { A: 39, B: 41 },
        rounding: 'truncate',
        decimals: 1,
        result: '95,2',
      },
    };
    expect(outcomeOf(ex)).toBe('mismatch');
    expect(outcomeOf({ br: 'BR-1', matches: false, problem: 'ERR-S2-02' })).toBe('incomplete');
    expect(exampleText(ex)).toBe('A ÷ B × 100 (A = 39, B = 41)');
    // DEF-P4-062: kết quả khai báo cùng định dạng số với cột Tính lại
    expect(declaredText(ex, 'vi')).toBe('95,2');
    const dot: ExampleResult = {
      ...ex,
      example: { ...(ex.example as NonNullable<ExampleResult['example']>), result: '95.2' },
    };
    expect(declaredText(dot, 'vi')).toBe('95,2');
    expect(declaredText(dot, 'en')).toBe('95.2');
    expect(sentenceOf('| FR-TRC-01 | Kiểm tra truy vết nhanh | BRQ-1 |', 'nhanh')).toBe(
      'Kiểm tra truy vết nhanh',
    );
    expect(sentenceOf('Hệ thống chạy nhanh.', 'nhanh')).toBe('Hệ thống chạy nhanh.');
  });
});

describe('SCR-33 Bảng FR, BR, NFR', () => {
  it('ba bảng, tô dòng cần sửa, lọc theo ưu tiên, chỉ đọc bản gốc', async () => {
    const { server } = open(<SpecTables />, 'spec');
    expect(await screen.findByText('3 dòng cần sửa')).toBeTruthy();
    expect(screen.getByRole('main').getAttribute('data-scr')).toBe('SCR-33');
    const fr = screen.getByRole('region', { name: 'Yêu cầu chức năng (FR)' });
    const rows = [...fr.querySelectorAll('tr[data-code]')];
    expect(rows.map((r) => [r.getAttribute('data-code'), r.className])).toEqual([
      ['FR-S4-01', ''],
      ['FR-S4-14', 'bad'],
      ['FR-S4-15', 'bad'],
    ]);
    expect(within(fr).getByText('Thiếu BRQ nguồn')).toBeTruthy();
    expect(within(fr).getByText('Ưu tiên sai: Cao')).toBeTruthy();
    const nfr = screen.getByRole('region', { name: 'Yêu cầu phi chức năng (NFR)' });
    expect(within(nfr).getByText('Thiếu chỉ tiêu')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Ưu tiên'), { target: { value: 'should' } });
    expect(
      [...fr.querySelectorAll('tr[data-code]')].map((r) => r.getAttribute('data-code')),
    ).toEqual(['FR-S4-14']);
    expect(server.calls.filter((c) => c.path.startsWith(`${API}/documents/`))).toHaveLength(1);
  });

  it('viết lại mục: chỉ dẫn 10 đến 2.000 ký tự, chạy tác tử rồi sang SCR-22', async () => {
    const { server } = open(<SpecTables />, 'spec', {
      [`POST ${API}/s2/sections/5/rewrite`]: { status: 201, body: RUN },
    });
    await screen.findByText('3 dòng cần sửa');
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Viết lại mục chứa BR-S4-21 (SRS-04, mục 5. Quy tắc nghiệp vụ)',
      }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Mục được chọn: 5. Quy tắc nghiệp vụ (SRS-04)')).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText(/Chỉ dẫn viết lại/), {
      target: { value: 'ngắn' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Chạy tác tử viết lại' }));
    expect(await within(dialog).findByText('Nhập từ 10 đến 2.000 ký tự')).toBeTruthy();
    expect(server.calls.some((c) => c.method === 'POST')).toBe(false);
    fireEvent.change(within(dialog).getByLabelText(/Chỉ dẫn viết lại/), {
      target: { value: 'Tách BR-S4-21 thành hai quy tắc' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Chạy tác tử viết lại' }));
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe('/p/SDLC-STUDIO/runs/run-9'),
    );
    expect(server.calls.find((c) => c.method === 'POST')?.body).toEqual({
      docId: 'SRS-04',
      instruction: 'Tách BR-S4-21 thành hai quy tắc',
    });
  });

  it('chưa có SRS thì rỗng; lỗi đọc thì báo lỗi', async () => {
    open(<SpecTables />, 'spec', { [`GET ${API}/documents`]: { status: 200, body: [] } });
    expect(await screen.findByText('Chưa có bảng FR, BR, NFR')).toBeTruthy();
    cleanup();
    open(<SpecTables />, 'spec', { [`GET ${API}/documents/SRS-04`]: { status: 500 } });
    await waitFor(() =>
      expect(document.querySelector('main')?.getAttribute('data-state')).toBe('error'),
    );
  });
});

describe('SCR-34 Màn hình và wireframe', () => {
  it('danh sách SCR với số trường; chọn SCR thì hiện bảng trường và wireframe', async () => {
    open(<Screens />, 'screens');
    const list = await screen.findByRole('region', { name: 'Danh sách màn hình' });
    const rows = [...list.querySelectorAll('tr[data-code]')];
    expect(rows.map((r) => r.querySelectorAll('td')[4]?.textContent)).toEqual([
      '2 trường',
      'Chưa có',
    ]);
    const detail = screen.getByTestId('screen-detail');
    expect(within(detail).getByText('Khung chạy prototype; ô nhận xét')).toBeTruthy();
    expect(within(detail).getByText('Nội dung nhận xét')).toBeTruthy();
    expect(within(detail).getByTestId('mermaid')).toBeTruthy();
    fireEvent.click(within(list).getByRole('button', { name: 'Thư viện ảnh chụp' }));
    expect(
      within(screen.getByTestId('screen-detail')).getByText('SCR chưa có bảng trường.'),
    ).toBeTruthy();
    expect(screen.getByText('Mục của SCR chưa có sơ đồ bố cục vùng.')).toBeTruthy();
  });
});

describe('SCR-35 Bảng API và mã lỗi', () => {
  it('đếm API, EVT, ERR; bảng giữ cột của tài liệu', async () => {
    open(<Apis />, 'api');
    expect((await screen.findByTestId('api-counts')).textContent).toBe('API 1EVT 0ERR 1');
    const api = screen.getByRole('region', { name: 'Danh sách API' });
    expect(within(api).getByText('Tự động hóa trình duyệt')).toBeTruthy();
    expect(within(api).getByRole('columnheader', { name: 'Chiều' })).toBeTruthy();
    const err = screen.getByRole('region', { name: 'Mã lỗi' });
    expect(within(err).getByText('Cần nhập nội dung nhận xét')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Danh sách sự kiện' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Xuất XLSX' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/export',
    );
  });
});

describe('SCR-35 đầu vào, đầu ra của API (DEF-P4-039)', () => {
  it('DEF-P4-039: hiện bảng Đầu vào, Đầu ra của API đang chọn từ mục API của SRS', async () => {
    const item = [
      '<!-- sdlc:item code=API-07 -->',
      '### 8.1. API-07 Tự động hóa trình duyệt',
      '',
      'Đầu vào:',
      '',
      '| Trường | Bắt buộc | Kiểu | Ví dụ |',
      '|---|---|---|---|',
      '| soTien | M | Số | 100000 |',
      '',
      'Đầu ra:',
      '',
      '| Kết quả | Phản ứng của hệ thống |',
      '|---|---|',
      '| Thành công | Hiện SCR-50 |',
      '',
    ].join('\n');
    const source = SRS.replace('## 9. Mã lỗi', `${item}\n## 9. Mã lỗi`);
    expect(itemTables('SRS-04', source, 'API-07').map((t) => t.header[0])).toEqual([
      'Trường',
      'Kết quả',
    ]);
    expect(itemTables('SRS-04', source, 'API-0')).toEqual([]);
    open(<Apis />, 'api', {
      [`GET ${API}/documents/SRS-04`]: { status: 200, body: { ...VIEW.body, source } },
    });
    const card = await screen.findByRole('region', { name: 'Đầu vào, đầu ra của API' });
    const tables = within(card).getAllByTestId('api-io-table');
    expect(tables).toHaveLength(2);
    expect(within(tables[0] as HTMLElement).getByText('soTien')).toBeTruthy();
    expect(within(tables[0] as HTMLElement).getByText('Đầu vào')).toBeTruthy();
    expect(within(tables[1] as HTMLElement).getByText('Hiện SCR-50')).toBeTruthy();
  });

  it('DEF-P4-039: API chưa có mục thì báo chưa có bảng', async () => {
    open(<Apis />, 'api');
    expect(await screen.findByTestId('api-no-io')).toBeTruthy();
  });
});

describe('SCR-36 Sơ đồ', () => {
  it('đếm theo loại; vẽ lại qua máy chủ, lỗi cú pháp là ERR-S2-04 kèm dòng', async () => {
    let calls = 0;
    const { server } = open(<Diagrams />, 'diagrams', {
      [`POST ${API}/s2/diagrams/render`]: () => {
        calls += 1;
        return calls === 1
          ? { status: 200, body: { svg: '<svg></svg>' } }
          : {
              status: 422,
              body: {
                code: 'ERR-S2-04',
                message: 'Không vẽ được sơ đồ',
                details: { line: 2, reason: 'Parse error' },
              },
            };
      },
    });
    expect((await screen.findByTestId('diagram-counts')).textContent).toBe(
      'Lưu đồ 1Tuần tự 1Trạng thái 0Quan hệ thực thể 1',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Vẽ lại' }));
    await waitFor(() =>
      expect(
        document.querySelector(`tr[data-diagram="SRS-04:${lineOf('```mermaid')}"]`),
      ).toBeTruthy(),
    );
    expect(server.calls.find((c) => c.method === 'POST')?.body).toMatchObject({
      type: 'flowchart',
    });
    await waitFor(() => expect(screen.getAllByText('Vẽ được').length).toBeGreaterThan(0));
    const src = screen.getByLabelText(/Mô tả nguồn/);
    fireEvent.change(src, { target: { value: 'flowchart LR\n  A -->>> B' } });
    fireEvent.click(screen.getByRole('button', { name: 'Vẽ lại' }));
    const alert = await screen.findByRole('alert');
    expect(alert.getAttribute('data-err')).toBe('ERR-S2-04');
    expect(alert.textContent).toContain('dòng 2');
    // Sơ đồ quan hệ thực thể chỉ vẽ trên trình duyệt.
    fireEvent.click(screen.getAllByRole('button', { name: '10. Quy trình' })[1] as HTMLElement);
    expect((screen.getByRole('button', { name: 'Vẽ lại' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });
});

describe('SCR-37 Từ mơ hồ và ví dụ số', () => {
  const VAGUE = [
    {
      word: 'thử',
      docId: 'SRS-04',
      code: 'NFR-21',
      line: lineOf('| NFR-21'),
      suggestion: 'Nêu số người dùng và tỷ lệ hoàn thành',
    },
  ];
  const EXAMPLES = [
    {
      br: 'BR-S4-21',
      docId: 'SRS-04',
      line: 30,
      example: { br: 'BR-S4-21', expression: '4 + 2', result: '6' },
      computed: '6',
      matches: true,
    },
    { br: 'BR-S4-22', matches: false, problem: 'ERR-S2-02', missing: ['variables', 'result'] },
  ];

  it('DEF-P4-038: từ mơ hồ kèm câu và gợi ý; ví dụ số khớp và không tính lại được; quét lại', async () => {
    const { server } = open(<Quality />, 'quality', {
      [`GET ${API}/s2/vague-words`]: { status: 200, body: VAGUE },
      [`POST ${API}/s2/examples/recompute`]: { status: 200, body: EXAMPLES },
    });
    const counts = await screen.findByTestId('quality-counts');
    await waitFor(() => expect(counts.textContent).toContain('Ví dụ số 2'));
    expect(counts.textContent).toBe('Từ mơ hồ 1Ví dụ số 2Khớp 1Không khớp 0Không tính lại được 1');
    const vague = screen.getByRole('region', { name: 'Từ mơ hồ' });
    await waitFor(() => expect(within(vague).getByText('Người dùng thử')).toBeTruthy());
    expect(within(vague).getByRole('link', { name: 'Mở vị trí' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/doc/SRS-04#s-5',
    );
    const ex = screen.getByRole('region', { name: 'Ví dụ số' });
    expect(within(ex).getByText('Đạt')).toBeTruthy();
    expect(within(ex).getByText('Không tính lại được')).toBeTruthy();
    // DEF-P4-038: câu ERR-S2-02 kèm phần thiếu đã dịch, không lộ tên trường kỹ thuật.
    expect(
      within(ex).getByText(
        /Ví dụ số chưa đủ thông tin để tính lại: thiếu giá trị các biến, kết quả/,
      ),
    ).toBeTruthy();
    expect(within(ex).queryByText(/variables/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Quét lại' }));
    await waitFor(() =>
      expect(server.calls.filter((c) => c.path === `${API}/s2/examples/recompute`)).toHaveLength(2),
    );
  });
});
