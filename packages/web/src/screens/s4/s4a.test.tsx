// @vitest-environment jsdom
import type { ReactNode } from 'react';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderMermaid } from '../../lib/mermaid-client.js';
import { renderScreen, SESSION, type Call, type Handlers } from '../../test/render.js';
import {
  colorFamilies,
  cssValue,
  designLeadRoles,
  DesignTokens,
  shortHash,
  tokenRows,
  tokensEmpty,
  tokenText,
  typographyStyle,
  type ScreenDesignView,
  type ScreenFlow,
} from './DesignTokens.js';
import { filterFlows, flowMermaid, mermaidLabel, ScreenFlows, screenNames } from './ScreenFlows.js';
import {
  countByScr,
  countedShot,
  ScreenList,
  screenRows,
  screenStats,
  viewportCount,
  type Screenshot,
} from './ScreenList.js';

vi.mock('../../lib/mermaid-client.js', () => ({
  renderMermaid: vi.fn(async () => ({ svg: '<svg></svg>', css: '' })),
}));

afterEach(cleanup);

const API = '/projects/SDLC-STUDIO';
const S4 = `${API}/s4`;
const HASH = `8c1f${'0'.repeat(56)}e2a0`;

const TOKENS = {
  colors: {
    white: { $value: '#ffffff', $type: 'color' },
    primary: {
      $type: 'color',
      '0': { $value: '#e8f4fa' },
      '6': { $value: '#13699b' },
    },
    gray: { '0': { $value: '#f6f8fa', $type: 'color' } },
  },
  typography: {
    'font-size': { xs: { $value: '0.75rem' }, md: { $value: '1rem' } },
    'font-weight': { bold: { $value: 700 } },
  },
  spacing: { xs: { $value: '0.5rem' }, md: { $value: { value: 1, unit: 'rem' } } },
  components: ['AppShell', 'Button'],
};
const APPROVAL = {
  approvedBy: 'quoc-bao',
  approvedAt: '2026-11-26T07:30:00Z',
  tokensHash: HASH,
};
const EMPTY_TOKENS = { colors: {}, typography: {}, spacing: {}, components: [] };

const USERS = (permissions: string[], signRoles: string[] = []) => ({
  status: 200,
  body: {
    users: [
      { id: 'minh-an', displayName: 'Minh An' },
      { id: 'quoc-bao', displayName: 'Quốc Bảo' },
    ],
    roles: [
      { userId: 'minh-an', permissions, signRoles },
      { userId: 'quoc-bao', permissions: ['signer'], signRoles: ['Trưởng thiết kế'] },
    ],
  },
});
const PROJECT = {
  status: 200,
  body: {
    code: 'SDLC-STUDIO',
    name: 'SDLC Studio',
    currentPhase: 2,
    gates: [{ gate: 4, signRoles: ['Trưởng thiết kế', 'Đơn vị nghiệp vụ'] }],
    params: {
      maxDataAgeDays: 90,
      viewports: [
        { name: 'may-tinh', width: 1440, height: 900 },
        { name: 'dien-thoai', width: 390, height: 844 },
      ],
    },
  },
};
const NEVER = () => new Promise<Response>(() => undefined);

const FLOWS: ScreenFlow[] = [
  {
    uc: 'UC-14.1',
    name: 'Soạn và duyệt bộ quy chuẩn giao diện',
    nodes: ['SCR-47', 'SCR-48'],
    edges: [{ from: 'SCR-47', to: 'SCR-48', action: 'Sang luồng màn hình' }],
  },
  {
    uc: 'UC-14.4',
    name: 'Dùng thử prototype và ghi nhận xét',
    nodes: ['SCR-49', 'SCR-50', 'SCR-16'],
    edges: [
      { from: 'SCR-49', to: 'SCR-50', action: 'Mở prototype' },
      { from: 'SCR-50', to: 'SCR-16', action: 'Chuyển thành CR' },
    ],
  },
];

const design = (
  scr: string,
  state: string,
  extra: Partial<ScreenDesignView> = {},
): ScreenDesignView => ({
  scr,
  state,
  file: `prototype/${scr}/${state}.html`,
  fields: [],
  noDataLoad: false,
  designed: true,
  fileExists: true,
  designStatus: 'complete',
  requiredStates: ['default', 'loading', 'empty', 'error'],
  missingStates: [],
  missingFields: [],
  extraFields: [],
  ...extra,
});

const DESIGNS: ScreenDesignView[] = [
  ...['default', 'loading', 'empty', 'error'].map((s) =>
    design('SCR-47', s, { name: 'Bộ quy chuẩn giao diện' }),
  ),
  ...['default', 'loading', 'empty', 'error'].map((s) =>
    design('SCR-50', s, {
      name: 'Prototype và nhận xét',
      designStatus: 'field_mismatch',
      extraFields: ['Nhãn'],
      missingFields: ['Cách xử lý'],
    }),
  ),
  ...['default', 'loading', 'empty'].map((s) =>
    design('SCR-51', s, {
      name: 'Thư viện ảnh chụp',
      designStatus: 'missing_states',
      requiredStates: ['default', 'loading', 'empty', 'error', 'role:Người soạn'],
      missingStates: ['error', 'role:Người soạn'],
    }),
  ),
  design('SCR-52', 'default', {
    name: 'Kết quả khả năng truy cập',
    designed: false,
    fileExists: false,
    designStatus: 'not_designed',
    missingStates: ['default', 'loading', 'empty', 'error'],
  }),
];

const shot = (scr: string, state: string, viewport: string, extra: Partial<Screenshot> = {}) => ({
  scr,
  state,
  viewport,
  file: `${scr}/${state}-${viewport}.png`,
  takenAt: '2026-11-26T07:30:00Z',
  commit: 'a'.repeat(40),
  current: true,
  url: `/api/v1/x/${scr}/${state}-${viewport}.png`,
  ...extra,
});
const SHOTS = [
  shot('SCR-47', 'default', 'may-tinh'),
  shot('SCR-47', 'default', 'dien-thoai'),
  shot('SCR-47', 'loading', 'may-tinh'),
  shot('SCR-50', 'default', 'may-tinh', { current: false }),
  shot('SCR-50', 'default', 'dien-thoai'),
];
const VIOLATIONS = [
  {
    scr: 'SCR-51',
    state: 'default',
    rule: 'color-contrast',
    impact: 'serious',
    element: '.dim',
    commit: 'a'.repeat(40),
  },
  {
    scr: 'SCR-51',
    state: 'empty',
    rule: 'region',
    impact: 'moderate',
    element: 'p',
    commit: 'a'.repeat(40),
  },
];
const COMMENTS = [
  {
    id: 1,
    scr: 'SCR-50',
    content: 'Nút quá nhỏ',
    author: 'minh-an',
    at: '2026-11-26T07:30:00Z',
    status: 'new',
  },
  {
    id: 2,
    scr: 'SCR-50',
    content: 'Thiếu nhãn',
    author: 'minh-an',
    at: '2026-11-26T07:30:00Z',
    status: 'new',
  },
];

function open(ui: ReactNode, path: string, route: string, handlers: Handlers) {
  return renderScreen(ui, {
    path: `/p/SDLC-STUDIO/stage/4/${path}`,
    route: `/p/:projectId/stage/4/${route}`,
    handlers: { 'GET /session': SESSION, [`GET ${API}`]: PROJECT, ...handlers },
  });
}

const openTokens = (handlers: Handlers) =>
  open(<DesignTokens />, 'tokens', 'tokens', {
    [`GET ${API}/users`]: USERS(['author', 'signer'], ['Trưởng thiết kế']),
    ...handlers,
  });
const openFlows = (handlers: Handlers, path = 'flows') =>
  open(<ScreenFlows />, path, 'flows', {
    [`GET ${S4}/screens`]: { status: 200, body: DESIGNS },
    ...handlers,
  });
const openList = (handlers: Handlers, path = 'screens') =>
  open(<ScreenList />, path, 'screens', {
    [`GET ${S4}/screenshots`]: { status: 200, body: SHOTS },
    [`GET ${S4}/a11y`]: { status: 200, body: VIOLATIONS },
    [`GET ${S4}/comments`]: { status: 200, body: COMMENTS },
    ...handlers,
  });

const main = () => screen.getByRole('main');
const stateOf = () => main().getAttribute('data-state');
const posts = (calls: readonly Call[]) => calls.filter((c) => c.method === 'POST');
const errCode = () => document.querySelector('[data-err]')?.getAttribute('data-err');

describe('quy tắc của SCR-47 đến SCR-49', () => {
  it('bộ quy chuẩn: mục theo thứ tự, họ màu, giá trị hiện, giá trị CSS an toàn', () => {
    const colors = tokenRows(TOKENS.colors);
    expect(colors.map((r) => [r.name, r.type])).toEqual([
      ['white', 'color'],
      ['primary.0', 'color'],
      ['primary.6', 'color'],
      ['gray.0', 'color'],
    ]);
    expect(colorFamilies(colors).map((f) => [f.family, f.rows.length])).toEqual([
      ['', 1],
      ['primary', 2],
      ['gray', 1],
    ]);
    expect(tokenRows(TOKENS.spacing, ['spacing']).map((r) => r.name)).toEqual([
      'spacing.xs',
      'spacing.md',
    ]);
    expect(tokenText({ value: 1, unit: 'rem' })).toBe('1rem');
    expect(tokenText({ colorSpace: 'srgb', hex: '#ffffff' })).toBe('#ffffff');
    expect(tokenText(700)).toBe('700');
    expect(cssValue('#13699b')).toBe('#13699b');
    expect(cssValue({ value: 1, unit: 'rem' })).toBe('1rem');
    expect(cssValue(['Inter', 'sans-serif'])).toBe('Inter, sans-serif');
    expect(cssValue('url(https://example.com/x.png)')).toBeUndefined();
    expect(cssValue('red; background: blue')).toBeUndefined();
    expect(cssValue({ a: 1 })).toBeUndefined();
    expect(cssValue(null)).toBeUndefined();
    const [xs] = tokenRows(TOKENS.typography);
    expect(xs && typographyStyle(xs)).toEqual({ fontSize: '0.75rem' });
    const bold = tokenRows(TOKENS.typography).find((r) => r.name === 'font-weight.bold');
    expect(bold && typographyStyle(bold)).toEqual({ fontWeight: '700' });
    expect(shortHash(HASH)).toBe('sha256:8c1f…e2a0');
    expect(tokensEmpty(EMPTY_TOKENS)).toBe(true);
    expect(tokensEmpty({ ...EMPTY_TOKENS, components: ['Button'] })).toBe(false);
  });

  it('vai trò duyệt: Trưởng thiết kế của cổng 4, không có thì mọi vai trò ký của cổng 4', () => {
    expect(designLeadRoles(PROJECT.body.gates)).toEqual(['Trưởng thiết kế']);
    expect(designLeadRoles([{ gate: 4, signRoles: ['A', 'B'] }])).toEqual(['A', 'B']);
    expect(designLeadRoles([{ gate: 3, signRoles: ['Design lead'] }])).toEqual([]);
  });

  it('luồng: mã Mermaid có nút, tên SCR, cạnh mang thao tác; nhãn được thoát; lọc', () => {
    const names = screenNames(DESIGNS);
    expect(names.get('SCR-50')).toBe('Prototype và nhận xét');
    const code = flowMermaid(FLOWS[1] as ScreenFlow, names);
    expect(code.split('\n')).toEqual([
      'flowchart LR',
      '  n0["SCR-49"]',
      '  n1["SCR-50<br/>Prototype và nhận xét"]',
      '  n2["SCR-16"]',
      '  n0 -->|"Mở prototype"| n1',
      '  n1 -->|"Chuyển thành CR"| n2',
    ]);
    expect(mermaidLabel('A "b" <c> | d\n e')).toBe('A #quot;b#quot; #lt;c#gt; #124; d e');
    // Nút chỉ có trong cạnh vẫn được vẽ.
    expect(
      flowMermaid({ uc: 'UC-1', nodes: [], edges: [{ from: 'SCR-01', to: 'SCR-02', action: '' }] }),
    ).toBe('flowchart LR\n  n0["SCR-01"]\n  n1["SCR-02"]\n  n0 --> n1');
    expect(filterFlows(FLOWS, 'scr-16').map((f) => f.uc)).toEqual(['UC-14.4']);
    expect(filterFlows(FLOWS, 'quy chuẩn').map((f) => f.uc)).toEqual(['UC-14.1']);
    expect(filterFlows(FLOWS, ' ')).toHaveLength(2);
  });

  it('danh sách SCR: gộp theo SCR, số trạng thái, khác biệt trường, số ảnh, chỉ số', () => {
    const rows = screenRows(DESIGNS);
    expect(rows.map((r) => [r.scr, r.status, r.present, r.required])).toEqual([
      ['SCR-47', 'complete', 4, 4],
      ['SCR-50', 'field_mismatch', 4, 4],
      ['SCR-51', 'missing_states', 3, 5],
      ['SCR-52', 'not_designed', 0, 4],
    ]);
    expect(rows[1]?.missingFields).toEqual(['Cách xử lý']);
    expect(rows[1]?.extraFields).toEqual(['Nhãn']);
    expect(screenStats(rows)).toEqual({ total: 4, complete: 2, fieldMismatch: 1 });
    // Dòng chỉ có phần của hợp đồng: đếm trạng thái có dòng.
    const plain = screenRows([
      { scr: 'SCR-09', state: 'default', file: 'a', fields: [], noDataLoad: false },
      { scr: 'SCR-09', state: 'error', file: 'b', fields: [], noDataLoad: false },
    ]);
    expect(plain).toEqual([
      {
        scr: 'SCR-09',
        status: 'complete',
        designed: true,
        present: 2,
        required: undefined,
        missingStates: [],
        missingFields: [],
        extraFields: [],
      },
    ]);
    expect([...countByScr(SHOTS, countedShot)]).toEqual([
      ['SCR-47', 3],
      ['SCR-50', 1],
    ]);
    expect(viewportCount(PROJECT.body.params.viewports, [])).toBe(2);
    expect(viewportCount(undefined, SHOTS)).toBe(2);
    expect(viewportCount([], undefined)).toBe(0);
  });
});

describe('SCR-47 Bộ quy chuẩn giao diện', () => {
  it('đã duyệt: bốn nhóm, trạng thái duyệt kèm người duyệt và dấu nội dung; nút duyệt tắt', async () => {
    openTokens({
      [`GET ${S4}/tokens`]: { status: 200, body: { tokens: TOKENS, approval: APPROVAL } },
    });
    await screen.findByRole('region', { name: 'Kiểu chữ' });
    expect(main().getAttribute('data-scr')).toBe('SCR-47');
    expect(stateOf()).toBe('default');
    const swatches = [...document.querySelectorAll('.swatches')];
    expect(swatches.map((s) => s.getAttribute('data-family'))).toEqual(['', 'primary', 'gray']);
    const chip = document.querySelector('[data-token="primary.6"] .chip') as HTMLElement;
    expect(chip.style.background).not.toBe('');
    expect(
      within(screen.getByRole('region', { name: 'Kiểu chữ' })).getAllByRole('row'),
    ).toHaveLength(4);
    expect(
      within(screen.getByRole('region', { name: 'Khoảng cách' })).getByText('spacing.md'),
    ).toBeTruthy();
    expect(
      within(screen.getByRole('region', { name: 'Khoảng cách' })).getByText('1rem'),
    ).toBeTruthy();
    expect(
      within(screen.getByRole('region', { name: 'Thành phần dùng lại' })).getByText('AppShell'),
    ).toBeTruthy();
    expect(screen.getByTestId('approval-status').textContent).toBe('Đã duyệt');
    await waitFor(() =>
      expect(screen.getByTestId('approver').textContent).toBe('Quốc Bảo · Trưởng thiết kế'),
    );
    expect(screen.getByText('sha256:8c1f…e2a0')).toBeTruthy();
    expect(document.querySelector('[data-field="Tệp nhận diện"]')).not.toBeNull();
    const approve = screen.getByRole('button', { name: 'Duyệt bộ quy chuẩn' });
    expect((approve as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByTestId('role-notice')).toBeNull();
    expect(screen.getByRole('link', { name: 'Sang luồng màn hình' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/stage/4/flows',
    );
  });

  it('chờ duyệt: Trưởng thiết kế bấm duyệt, nhãn đổi sang Đã duyệt', async () => {
    const { server } = openTokens({
      [`GET ${S4}/tokens`]: { status: 200, body: { tokens: TOKENS } },
      [`POST ${S4}/tokens/approve`]: { status: 201, body: { ...APPROVAL, approvedBy: 'minh-an' } },
    });
    await screen.findByRole('region', { name: 'Kiểu chữ' });
    expect(screen.getByTestId('approval-status').textContent).toBe('Chờ duyệt');
    const approve = screen.getByRole('button', { name: 'Duyệt bộ quy chuẩn' });
    await waitFor(() => expect((approve as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(approve);
    await waitFor(() => expect(screen.getByTestId('approval-status').textContent).toBe('Đã duyệt'));
    expect(posts(server.calls).map((c) => c.path)).toEqual([`${S4}/tokens/approve`]);
    expect(screen.getByTestId('approver').textContent).toBe('Minh An · Trưởng thiết kế');
  });

  it('Người soạn không duyệt được: hộp báo quyền, nút duyệt khóa; soạn lại chạy tác tử tokens', async () => {
    const { server } = openTokens({
      [`GET ${API}/users`]: USERS(['author']),
      [`GET ${S4}/tokens`]: { status: 200, body: { tokens: TOKENS } },
      [`POST ${API}/runs`]: (body) => ({
        status: 201,
        body: { runId: 'run-1', ...(body as object), status: 'running' },
      }),
    });
    await screen.findByTestId('role-notice');
    expect(screen.getByTestId('role-notice').textContent).toContain(
      'Sửa: Người soạn; duyệt: Trưởng thiết kế',
    );
    const approve = screen.getByRole('button', { name: 'Duyệt bộ quy chuẩn' });
    expect(approve.getAttribute('aria-disabled')).toBe('true');
    expect(approve.getAttribute('title')).toBe('Bạn không có quyền thực hiện thao tác này');
    fireEvent.click(approve);
    fireEvent.click(screen.getByRole('button', { name: 'Soạn lại bằng tác tử' }));
    await screen.findByTestId('run-started');
    expect(posts(server.calls)).toEqual([
      { method: 'POST', path: `${API}/runs`, body: { stage: 4, agentType: 'tokens' } },
    ]);
    expect(screen.getByRole('link', { name: 'Xem tiến độ tác tử' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/runs/run-1',
    );
  });

  it('Trưởng thiết kế không soạn lại được; duyệt lỗi quyền hiện ERR-PRJ-05', async () => {
    const { server } = openTokens({
      [`GET ${API}/users`]: USERS(['signer'], ['Trưởng thiết kế']),
      [`GET ${S4}/tokens`]: { status: 200, body: { tokens: TOKENS } },
      [`POST ${S4}/tokens/approve`]: {
        status: 403,
        body: { code: 'ERR-PRJ-05', message: 'forbidden' },
      },
    });
    await screen.findByTestId('role-notice');
    const redraft = screen.getByRole('button', { name: 'Soạn lại bằng tác tử' });
    expect(redraft.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(redraft);
    fireEvent.click(screen.getByRole('button', { name: 'Duyệt bộ quy chuẩn' }));
    await waitFor(() => expect(errCode()).toBe('ERR-PRJ-05'));
    expect(posts(server.calls).map((c) => c.path)).toEqual([`${S4}/tokens/approve`]);
  });

  it('rỗng, đang tải, lỗi ERR-PRJ-06 có Thử lại', async () => {
    openTokens({ [`GET ${S4}/tokens`]: { status: 200, body: { tokens: EMPTY_TOKENS } } });
    await screen.findByText('Chưa có bộ quy chuẩn giao diện');
    expect(stateOf()).toBe('empty');
    expect(
      (screen.getByRole('button', { name: 'Duyệt bộ quy chuẩn' }) as HTMLButtonElement).disabled,
    ).toBe(true);
    cleanup();

    openTokens({ [`GET ${S4}/tokens`]: NEVER });
    expect(stateOf()).toBe('loading');
    expect(screen.getByRole('status').textContent).toBe('Đang tải dữ liệu');
    cleanup();

    let n = 0;
    openTokens({
      [`GET ${S4}/tokens`]: () =>
        ++n === 1 ? { status: 500 } : { status: 200, body: { tokens: TOKENS, approval: APPROVAL } },
    });
    await waitFor(() => expect(stateOf()).toBe('error'));
    expect(errCode()).toBe('ERR-PRJ-06');
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(stateOf()).toBe('default'));
  });
});

describe('SCR-48 Luồng màn hình', () => {
  it('bảng luồng, sơ đồ Mermaid của luồng đang chọn, nút mở thiết kế từng SCR', async () => {
    openFlows({ [`GET ${S4}/flows`]: { status: 200, body: FLOWS } });
    const card = await screen.findByTestId('flow-card');
    expect(main().getAttribute('data-scr')).toBe('SCR-48');
    expect(stateOf()).toBe('default');
    expect(screen.getByText('Hiện 2 trên 2 luồng')).toBeTruthy();
    expect(card.getAttribute('data-uc')).toBe('UC-14.1');
    expect(within(card).getByRole('heading').textContent).toBe(
      'UC-14.1: Soạn và duyệt bộ quy chuẩn giao diện',
    );
    expect(screen.getByRole('region', { name: 'Luồng màn hình của UC-14.1' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Xem danh sách SCR' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/stage/4/screens',
    );

    fireEvent.click(screen.getByRole('button', { name: 'UC-14.4' }));
    await waitFor(() =>
      expect(screen.getByTestId('flow-card').getAttribute('data-uc')).toBe('UC-14.4'),
    );
    expect(screen.getByRole('button', { name: 'UC-14.4' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByRole('link', { name: 'Mở thiết kế của SCR-50' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/stage/4/prototype/SCR-50',
    );
    await waitFor(() =>
      expect(vi.mocked(renderMermaid)).toHaveBeenCalledWith(
        expect.stringContaining('n1["SCR-50<br/>Prototype và nhận xét"]'),
      ),
    );
    await waitFor(() =>
      expect(document.querySelector('[data-testid="mermaid"] svg')).not.toBeNull(),
    );

    fireEvent.change(screen.getByLabelText('Lọc theo UC, tên hoặc SCR'), {
      target: { value: 'không có' },
    });
    await screen.findByText('Không có luồng nào khớp bộ lọc');
    expect(screen.getByText('Hiện 0 trên 2 luồng')).toBeTruthy();
  });

  it('chọn luồng theo địa chỉ ?uc=', async () => {
    openFlows({ [`GET ${S4}/flows`]: { status: 200, body: FLOWS } }, 'flows?uc=UC-14.4');
    const card = await screen.findByTestId('flow-card');
    expect(card.getAttribute('data-uc')).toBe('UC-14.4');
  });

  it('rỗng dẫn tới SCR-47; đang tải; lỗi ERR-PRJ-06 có Thử lại', async () => {
    openFlows({ [`GET ${S4}/flows`]: { status: 200, body: [] } });
    await screen.findByText('Chưa có luồng màn hình');
    expect(stateOf()).toBe('empty');
    expect(
      screen.getByRole('link', { name: 'Mở bộ quy chuẩn giao diện' }).getAttribute('href'),
    ).toBe('/p/SDLC-STUDIO/stage/4/tokens');
    cleanup();

    openFlows({ [`GET ${S4}/flows`]: NEVER });
    expect(stateOf()).toBe('loading');
    cleanup();

    let n = 0;
    openFlows({
      [`GET ${S4}/flows`]: () => (++n === 1 ? { status: 500 } : { status: 200, body: FLOWS }),
    });
    await waitFor(() => expect(stateOf()).toBe('error'));
    expect(errCode()).toBe('ERR-PRJ-06');
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    await screen.findByTestId('flow-card');
  });
});

describe('SCR-49 Danh sách SCR và trạng thái thiết kế', () => {
  it('mỗi dòng một SCR: trạng thái đã có, trường thiếu và thừa, ảnh, vi phạm, nhận xét Mới', async () => {
    openList({ [`GET ${S4}/screens`]: { status: 200, body: DESIGNS } });
    await screen.findByText('Hiện 4 trên 4 SCR');
    expect(main().getAttribute('data-scr')).toBe('SCR-49');
    expect(stateOf()).toBe('default');
    const row = (scr: string) => document.querySelector(`tr[data-scr="${scr}"]`) as HTMLElement;
    const cells = (scr: string) =>
      [...row(scr).querySelectorAll('td')].map((td) => td.textContent ?? '');
    await waitFor(() => expect(cells('SCR-50')[7]).toBe('2'));
    expect(cells('SCR-47')).toEqual([
      'SCR-47',
      'Bộ quy chuẩn giao diện',
      '4 / 4',
      '',
      '',
      '3 / 8',
      '0',
      '0',
    ]);
    expect(cells('SCR-50')).toEqual([
      'SCR-50',
      'Prototype và nhận xét Lệch bảng trường',
      '4 / 4',
      'Cách xử lý',
      'Nhãn',
      '1 / 8',
      '0',
      '2',
    ]);
    expect(row('SCR-50').className).toBe('bad');
    expect(row('SCR-51').className).toBe('flag');
    expect(cells('SCR-51')[2]).toBe('3 / 5');
    expect(row('SCR-51').querySelectorAll('td')[2]?.getAttribute('title')).toBe(
      'Còn thiếu: error, role:Người soạn',
    );
    expect(cells('SCR-51')[6]).toBe('2');
    expect(cells('SCR-52')[1]).toBe('Kết quả khả năng truy cập Chưa thiết kế');
    expect(cells('SCR-52')[6]).toBe('');
    expect(screen.getByTestId('stat-complete').textContent).toContain('2 / 4');
    expect(screen.getByTestId('stat-fields').textContent).toContain('1');
    expect(screen.getByTestId('stat-severe').textContent).toContain('1');
    expect(screen.getByTestId('stat-comments').textContent).toContain('2');
    expect(within(row('SCR-47')).getByRole('link', { name: 'SCR-47' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/stage/4/prototype/SCR-47',
    );
    expect(screen.getByRole('link', { name: 'Mở prototype' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/stage/4/prototype',
    );
    expect(screen.getByRole('link', { name: 'Xem luồng màn hình' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/stage/4/flows',
    );

    fireEvent.change(screen.getByLabelText('Trạng thái thiết kế'), {
      target: { value: 'missing_states' },
    });
    await screen.findByText('Hiện 1 trên 4 SCR');
    expect(document.querySelectorAll('tbody tr')).toHaveLength(1);
  });

  it('cột đọc riêng chưa xong thì hiện "…", đọc lỗi thì để trống', async () => {
    openList({
      [`GET ${S4}/screens`]: { status: 200, body: DESIGNS },
      [`GET ${S4}/screenshots`]: NEVER,
      [`GET ${S4}/a11y`]: { status: 500 },
    });
    await screen.findByText('Hiện 4 trên 4 SCR');
    const tds = () => [...document.querySelectorAll('tr[data-scr="SCR-47"] td')];
    expect(tds()[5]?.textContent).toBe('…');
    await waitFor(() => expect(tds()[6]?.textContent).toBe(''));
    expect(stateOf()).toBe('default');
  });

  it('rỗng khi chưa SCR nào có thiết kế; đang tải; lỗi ERR-PRJ-06 có Thử lại', async () => {
    openList({
      [`GET ${S4}/screens`]: {
        status: 200,
        body: DESIGNS.filter((d) => d.scr === 'SCR-52'),
      },
    });
    await screen.findByText('Chưa có thiết kế màn hình nào');
    expect(stateOf()).toBe('empty');
    expect(screen.getByRole('link', { name: 'Về không gian giai đoạn' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/stage/4',
    );
    cleanup();

    openList({ [`GET ${S4}/screens`]: NEVER });
    expect(stateOf()).toBe('loading');
    cleanup();

    let n = 0;
    openList({
      [`GET ${S4}/screens`]: () => (++n === 1 ? { status: 500 } : { status: 200, body: DESIGNS }),
    });
    await waitFor(() => expect(stateOf()).toBe('error'));
    expect(errCode()).toBe('ERR-PRJ-06');
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    await screen.findByText('Hiện 4 trên 4 SCR');
  });
});
