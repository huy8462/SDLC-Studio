// @vitest-environment jsdom
/**
 * SCR-77 Hướng dẫn sử dụng, SCR-78 Thư viện ảnh chụp, SCR-79 Release notes, SCR-80 Mục cần cập nhật
 * (TSK-175): hàm thuần, luồng chính trên máy chủ giả, kiểm axe-core ở trạng thái có dữ liệu.
 */
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import axe from 'axe-core';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import type { DocumentMeta } from '../../api/endpoints.js';
import type { Environment, Release } from '../../api/s7.js';
import type {
  CaptureStepFailure,
  GuideShot,
  ReleaseNotes as Notes,
  UgCoverage,
  UgItem,
  UpdateItem,
} from '../../api/s8.js';
import { renderScreen, SESSION, type Handlers } from '../../test/render.js';
import { Gallery } from './Gallery.js';
import { ReleaseNotes } from './ReleaseNotes.js';
import {
  changedCodes,
  codeKind,
  codeList,
  failuresOf,
  reasonOk,
  shotGroups,
  updateStats,
  updateTargetPath,
} from './s8-text.js';
import { Updates } from './Updates.js';
import { itemsByGuide, UserGuide } from './UserGuide.js';

afterEach(cleanup);

const API = '/projects/SDLC-STUDIO';
const S8 = `${API}/s8`;
const P = '/p/SDLC-STUDIO/stage/8';
const GATES = [{ gate: 8, required: true, signRoles: ['Vận hành', 'Đơn vị nghiệp vụ'] }];

const USERS = (permissions: string[], signRoles: string[] = []) => ({
  status: 200,
  body: {
    users: [{ id: 'minh-an', displayName: 'Minh An', uiLanguage: 'vi' }],
    roles: [{ userId: 'minh-an', permissions, signRoles }],
  },
});

const ug = (code: string, guide: string, extra: Partial<UgItem> = {}): UgItem => ({
  code,
  title: `Mục ${code}`,
  file: `docs/UG/huong-dan-${guide}.vi.md`,
  line: 10,
  guide,
  ucs: ['UC-14.4'],
  roles: ['Người soạn'],
  scrs: ['SCR-50'],
  frs: ['FR-S4-09'],
  steps: [
    { no: 1, action: 'Mở prototype', scrs: ['SCR-50'], image: 'images/a.png', line: 12 },
    { no: 2, action: 'Bấm Gửi', scrs: ['SCR-50'], line: 13 },
  ],
  hash: `h-${code}`,
  ...extra,
});
const UG_ITEMS: UgItem[] = [
  ug('UG-12', 'Người soạn', { title: 'Nộp tài liệu vào cổng' }),
  ug('UG-31', 'Người soạn', { title: 'Ghi nhận xét trên prototype' }),
  ug('UG-14', 'Người ký', { title: 'Ký duyệt hoặc trả lại', roles: ['Người ký'] }),
];
const COVERAGE: UgCoverage = {
  missingScreens: ['SCR-51', 'SCR-52'],
  missingErrors: ['ERR-S4-05'],
  errorHelp: [
    {
      err: 'ERR-S4-02',
      message: 'Cần nhập nội dung nhận xét',
      cause: 'Nhận xét dưới 5 ký tự',
      fix: 'Nhập ít nhất 5 ký tự',
      ug: 'UG-90',
    },
  ],
  itemIssues: [
    {
      kind: 'rule',
      check: 'CHK-S8-05',
      code: 'UG-31',
      docId: 'UG-HD',
      message: 'Bước 2 của UG-31 chưa có ảnh',
    },
  ],
};

const DOCS: DocumentMeta[] = [
  {
    docId: 'UG-HD',
    type: 'UG',
    stage: 8,
    language: 'vi',
    version: '0.1',
    title: 'Hướng dẫn sử dụng',
    status: 'draft',
    contentCommit: 'abc1234',
  },
  {
    docId: 'UG-HD-EN',
    type: 'UG',
    stage: 8,
    language: 'en',
    translationOf: 'UG-HD',
    version: '0.1',
    title: 'User guide',
    status: 'draft',
    contentCommit: 'abc1234',
  },
];

const RELEASES: Release[] = [
  {
    code: 'REL-1.0.0',
    build: '1.0.0-rc.3',
    frCodes: ['FR-S4-09'],
    defCodes: ['DEF-0030', 'DEF-0031'],
    status: 'planned',
  },
  {
    code: 'REL-0.9.0',
    build: '0.9.0',
    frCodes: [],
    status: 'deployed',
    deployedAt: '2026-11-20T10:00:00Z',
  },
];

const shot = (
  scr: string,
  ug: string,
  step: number,
  lang: 'vi' | 'en',
  extra: Partial<GuideShot> = {},
): GuideShot => ({
  scr,
  viewport: '1440x900',
  build: '1.0.0-rc.3',
  uiLanguage: lang,
  ug,
  step,
  rel: 'REL-1.0.0',
  file: `docs/UG/images/REL-1.0.0/${lang}/${ug}-${String(step)}.png`,
  takenAt: '2026-12-01T08:00:00Z',
  environment: 'sit-local',
  ...extra,
});
const SHOTS: GuideShot[] = [
  shot('SCR-50', 'UG-31', 1, 'vi'),
  shot('SCR-50', 'UG-31', 1, 'en'),
  shot('SCR-12', 'UG-12', 2, 'vi'),
];
const FAILURES: CaptureStepFailure[] = [
  {
    ug: 'UG-14',
    step: 4,
    build: '1.0.0-rc.3',
    uiLanguage: 'vi',
    error: 'ERR-S8-05: không tìm thấy nút «Trả lại» sau 1 lần gọi lại',
  },
  {
    ug: 'UG-14',
    step: 5,
    build: '1.0.0-rc.3',
    uiLanguage: 'en',
    error: 'ERR-S8-05: timeout',
  },
];

const ENVS: Environment[] = [
  {
    name: 'sit-local',
    kind: 'sit',
    address: 'http://127.0.0.1:4318',
    isProduction: false,
    usesSampleData: true,
  },
  {
    name: 'staging',
    kind: 'performance',
    address: 'http://127.0.0.1:4700',
    isProduction: false,
    usesSampleData: false,
  },
  {
    name: 'production',
    kind: 'production',
    address: 'https://vidu.test',
    isProduction: true,
    usesSampleData: false,
  },
];

const NOTES: Notes = {
  rel: 'REL-1.0.0',
  language: 'vi',
  frCodes: ['FR-S4-09'],
  defCodes: ['DEF-0030'],
  content:
    '## Tính năng mới\n\n- Ghi nhận xét trên prototype (FR-S4-09)\n\n## Lỗi đã sửa\n\n- Nhận xét 4 ký tự vẫn được lưu (DEF-0030)\n',
  missing: ['DEF-0031'],
};

const upd = (target: string, cause: string[], extra: Partial<UpdateItem> = {}): UpdateItem => ({
  rel: 'REL-1.0.0',
  target,
  cause,
  status: 'pending',
  baseHash: 'h0',
  ...extra,
});
const UPDATES: UpdateItem[] = [
  upd('UG-31', ['SCR-50']),
  upd('OPS-11', ['CMP-24']),
  upd('UG-90', ['SCR-50', 'FR-S4-14'], { status: 'no_change', noChangeReason: 'Chỉ đổi nhãn' }),
];

function open(
  ui: ReactNode,
  path: string,
  handlers: Handlers = {},
  users = USERS(['author', 'signer'], ['Vận hành']),
) {
  return renderScreen(ui, {
    path: `${P}/${path}`,
    route: `/p/:projectId/stage/8/${path.split('?')[0] ?? ''}`,
    handlers: {
      'GET /session': SESSION,
      [`GET ${API}`]: {
        status: 200,
        body: { code: 'SDLC-STUDIO', name: 'SDLC Studio', currentPhase: 4, gates: GATES },
      },
      [`GET ${API}/users`]: users,
      [`GET ${API}/documents`]: { status: 200, body: DOCS },
      [`GET ${S8}/ug-items`]: { status: 200, body: UG_ITEMS },
      [`GET ${S8}/ug-coverage`]: { status: 200, body: COVERAGE },
      [`GET ${S8}/screenshots`]: { status: 200, body: { screenshots: SHOTS, failures: FAILURES } },
      [`GET ${S8}/release-notes/REL-1.0.0`]: { status: 200, body: NOTES },
      [`GET ${S8}/updates/REL-1.0.0`]: { status: 200, body: UPDATES },
      [`GET ${API}/s7/environments`]: { status: 200, body: ENVS },
      [`GET ${API}/s7/releases`]: { status: 200, body: RELEASES },
      ...handlers,
    },
  });
}

const main = () => screen.getByRole('main');
const stateIs = (s: string) => waitFor(() => expect(main().getAttribute('data-state')).toBe(s));

/** Vi phạm axe-core trong phần `main` (jsdom không tính được độ tương phản màu). */
async function axeViolations(): Promise<string[]> {
  const r = await axe.run(main(), { rules: { 'color-contrast': { enabled: false } } });
  expect(r.passes.length).toBeGreaterThan(10);
  return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

const row = (attr: string, value: string) =>
  document.querySelector(`tr[${attr}="${value}"]`) as HTMLElement;

describe('hàm thuần (TSK-175)', () => {
  it('mục UG theo vai trò; ảnh theo SCR và ngôn ngữ; bước lỗi theo ngôn ngữ; danh sách mã', () => {
    expect(itemsByGuide(UG_ITEMS).map(([g, l]) => [g, l.length])).toEqual([
      ['Người soạn', 2],
      ['Người ký', 1],
    ]);
    expect(shotGroups(SHOTS, '').map((g) => [g.scr, g.shots.length])).toEqual([
      ['SCR-12', 1],
      ['SCR-50', 2],
    ]);
    expect(shotGroups(SHOTS, 'en').map((g) => g.scr)).toEqual(['SCR-50']);
    expect(failuresOf(FAILURES, 'en').map((f) => f.step)).toEqual([5]);
    expect(failuresOf(FAILURES, '')).toHaveLength(2);
    expect(codeList(' ug-12, UG-31\nUG-12 ')).toEqual(['UG-12', 'UG-31']);
  });

  it('loại mã, mục cần cập nhật, lý do "Không cần"', () => {
    expect(codeKind('DEF-0031')).toBe('DEF');
    expect(codeKind('FR-S4-09')).toBe('FR');
    expect(changedCodes(UPDATES)).toEqual(['SCR-50', 'CMP-24', 'FR-S4-14']);
    expect(updateStats(UPDATES)).toEqual({ pending: 2, updated: 0, noChange: 1 });
    expect(updateTargetPath('OPS-11')).toBe('ops');
    expect(updateTargetPath('UG-31')).toBe('user-guide');
    expect(reasonOk('abcd')).toBe(false);
    expect(reasonOk('  abcde ')).toBe(true);
    expect(reasonOk('x'.repeat(501))).toBe(false);
  });
});

describe('SCR-77 Hướng dẫn sử dụng', () => {
  it('mục lục theo vai trò; độ phủ: SCR, ERR chưa có mục, mục xử lý lỗi, vấn đề; axe không có vi phạm', async () => {
    open(<UserGuide />, 'user-guide');
    await stateIs('default');
    expect(screen.getByRole('heading', { name: 'Hướng dẫn cho Người soạn' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Hướng dẫn cho Người ký' })).toBeTruthy();
    expect(within(row('data-ug', 'UG-31')).getByText('1/2 bước có ảnh')).toBeTruthy();
    expect(screen.getByTestId('missing-count').textContent).toBe('2 SCR chưa có mục UG');
    const scrs = screen.getByTestId('missing-screens');
    expect(within(scrs).getByRole('link', { name: 'SCR-51' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/trace/codes/SCR-51',
    );
    expect(within(scrs).getByRole('link', { name: 'SCR-52' })).toBeTruthy();
    expect(screen.getByTestId('missing-errors').textContent).toContain('ERR-S4-05');
    const help = row('data-err-help', 'ERR-S4-02');
    expect(within(help).getByText('Nhập ít nhất 5 ký tự')).toBeTruthy();
    expect(within(help).getByText('UG-90')).toBeTruthy();
    expect(
      within(screen.getByTestId('violations')).getByText('Bước 2 của UG-31 chưa có ảnh'),
    ).toBeTruthy();
    // Chỉ tài liệu nguồn, không có bản dịch.
    await screen.findByRole('link', { name: 'Mở UG-HD · 0.1' });
    expect(screen.queryByRole('link', { name: /UG-HD-EN/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'Xuất HTML, DOCX' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/export',
    );
    expect(await axeViolations()).toEqual([]);
  });

  it('chưa có mục UG: trạng thái rỗng, vẫn báo SCR chưa có mục UG', async () => {
    open(<UserGuide />, 'user-guide', { [`GET ${S8}/ug-items`]: { status: 200, body: [] } });
    await stateIs('empty');
    expect(screen.getByText('Chưa có hướng dẫn sử dụng')).toBeTruthy();
    expect(screen.getByTestId('missing-count')).toBeTruthy();
  });
});

describe('SCR-78 Thư viện ảnh chụp', () => {
  it('ảnh theo SCR của REL đang chọn, lọc REL và ngôn ngữ, bước không chụp được; axe không có vi phạm', async () => {
    const r = open(<Gallery />, 'gallery');
    await stateIs('default');
    expect(r.server.urls).toContain('GET /projects/SDLC-STUDIO/s8/screenshots?rel=REL-1.0.0');
    const g50 = document.querySelector('[data-scr-group="SCR-50"]') as HTMLElement;
    expect(within(g50).getAllByText('UG-31 · bước 1')).toHaveLength(2);
    expect(within(g50).getByText('docs/UG/images/REL-1.0.0/en/UG-31-1.png')).toBeTruthy();
    // CR-016: ảnh hiện qua downloadGuideScreenshot.
    expect(within(g50).getAllByRole('img', { name: 'Ảnh SCR-50, bước 1' })).toHaveLength(2);
    expect([...g50.querySelectorAll('img')].map((i) => i.getAttribute('src'))).toContain(
      `/api/v1/projects/SDLC-STUDIO/s8/screenshots/file?path=${encodeURIComponent('docs/UG/images/REL-1.0.0/en/UG-31-1.png')}`,
    );
    const failures = screen.getByTestId('failures');
    expect(within(failures).getAllByRole('row')).toHaveLength(3);
    expect(
      within(row('data-failure', 'UG-14-4')).getByText(/không tìm thấy nút «Trả lại»/),
    ).toBeTruthy();
    expect(await axeViolations()).toEqual([]);

    fireEvent.change(screen.getByLabelText('Ngôn ngữ giao diện'), { target: { value: 'en' } });
    await waitFor(() => expect(document.querySelector('[data-scr-group="SCR-12"]')).toBeNull());
    expect(
      within(document.querySelector('[data-scr-group="SCR-50"]') as HTMLElement).getAllByText(
        'UG-31 · bước 1',
      ),
    ).toHaveLength(1);
    expect(row('data-failure', 'UG-14-4')).toBeNull();
    expect(row('data-failure', 'UG-14-5')).not.toBeNull();

    fireEvent.change(screen.getByLabelText('Bản phát hành'), { target: { value: 'REL-0.9.0' } });
    await waitFor(() =>
      expect(r.server.urls).toContain('GET /projects/SDLC-STUDIO/s8/screenshots?rel=REL-0.9.0'),
    );
  });

  it('chụp ảnh: chỉ môi trường dùng dữ liệu mẫu, không production; gửi rel, môi trường, mục UG', async () => {
    const r = open(<Gallery />, 'gallery', {
      [`POST ${S8}/capture`]: {
        status: 201,
        body: { screenshots: [SHOTS[0]], failures: [FAILURES[0]] },
      },
    });
    await stateIs('default');
    fireEvent.click(screen.getByRole('button', { name: 'Chụp ảnh' }));
    await screen.findByRole('option', { name: 'sit-local' });
    const env = screen.getByLabelText(/^Môi trường/) as HTMLSelectElement;
    expect([...env.options].map((o) => o.value)).toEqual(['sit-local']);
    expect((screen.getByLabelText(/^Bản build/) as HTMLInputElement).value).toBe('1.0.0-rc.3');
    fireEvent.change(screen.getByLabelText(/^Mục UG/), { target: { value: 'UG-31, bad' } });
    fireEvent.click(screen.getByRole('button', { name: 'Chụp' }));
    expect(await screen.findByText('Mỗi mục có dạng UG-12')).toBeTruthy();
    expect(r.server.calls.some((c) => c.method === 'POST')).toBe(false);
    fireEvent.change(screen.getByLabelText(/^Mục UG/), { target: { value: 'ug-31' } });
    fireEvent.click(screen.getByRole('button', { name: 'Chụp' }));
    await screen.findByText('Đã chụp 1 ảnh; 1 bước không chụp được.');
    expect(r.server.calls.find((c) => c.method === 'POST')?.body).toEqual({
      rel: 'REL-1.0.0',
      environment: 'sit-local',
      ugCodes: ['UG-31'],
    });
  });

  it('chưa có ảnh: trạng thái rỗng; ERR-S8-03 của lần chụp hiện kèm cách xử lý', async () => {
    open(<Gallery />, 'gallery', {
      [`GET ${S8}/screenshots`]: { status: 200, body: { screenshots: [], failures: [] } },
      [`POST ${S8}/capture`]: {
        status: 422,
        body: { code: 'ERR-S8-03', message: 'env', details: { environment: 'sit-local' } },
      },
    });
    await stateIs('empty');
    expect(screen.getByText('Chưa có ảnh hướng dẫn nào')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Chụp ảnh' }));
    await screen.findByRole('option', { name: 'sit-local' });
    fireEvent.click(screen.getByRole('button', { name: 'Chụp' }));
    const err = await screen.findByRole('alert');
    expect(err.querySelector('[data-err="ERR-S8-03"]')?.textContent).toBe(
      'Chỉ chụp ảnh trên môi trường dùng dữ liệu mẫu',
    );
  });
});

describe('SCR-79 Release notes', () => {
  it('nội dung, FR và DEF chưa được nêu, đổi ngôn ngữ; axe không có vi phạm', async () => {
    const r = open(<ReleaseNotes />, 'release-notes');
    await stateIs('default');
    expect(r.server.urls).toContain(
      'GET /projects/SDLC-STUDIO/s8/release-notes/REL-1.0.0?language=vi',
    );
    expect(screen.getByTestId('missing-count').textContent).toBe('1 mục chưa được nêu');
    expect(within(row('data-missing', 'DEF-0031')).getByText('DEF')).toBeTruthy();
    expect(screen.getByTestId('notes-content').textContent).toContain('(DEF-0030)');
    expect(screen.getByTestId('fr-codes').textContent).toBe('FR-S4-09');
    expect(within(row('data-rel', 'REL-0.9.0')).getByText('Đã triển khai')).toBeTruthy();
    expect(await axeViolations()).toEqual([]);
    fireEvent.change(screen.getByLabelText('Ngôn ngữ'), { target: { value: 'en' } });
    await waitFor(() =>
      expect(r.server.urls).toContain(
        'GET /projects/SDLC-STUDIO/s8/release-notes/REL-1.0.0?language=en',
      ),
    );
  });

  it('soạn bằng tác tử: composeReleaseNotes rồi liên kết tới lần chạy; REL chưa soạn: trạng thái rỗng', async () => {
    const r = open(<ReleaseNotes />, 'release-notes?rel=REL-0.9.0', {
      [`GET ${S8}/release-notes/REL-0.9.0`]: {
        status: 404,
        body: { code: 'SYS-03', message: 'not found' },
      },
      [`POST ${S8}/release-notes/REL-0.9.0`]: {
        status: 201,
        body: { runId: 'R20261202-090000-abcd', stage: 8, agentType: 'release-notes' },
      },
    });
    await stateIs('empty');
    expect(screen.getByText('Chưa có release notes')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Soạn bằng tác tử' }));
    const started = await screen.findByTestId('run-started');
    expect(within(started).getByRole('link').getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/runs/R20261202-090000-abcd',
    );
    expect(r.server.calls.find((c) => c.method === 'POST')?.path).toBe(
      `${S8}/release-notes/REL-0.9.0`,
    );
  });

  it('chưa có REL: trạng thái rỗng, không soạn được', async () => {
    open(<ReleaseNotes />, 'release-notes', {
      [`GET ${API}/s7/releases`]: { status: 200, body: [] },
    });
    await stateIs('empty');
    expect(screen.getByText('Chưa có bản phát hành')).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Soạn bằng tác tử' }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });
});

describe('SCR-80 Mục cần cập nhật', () => {
  it('mã đã đổi, mục cần cập nhật kèm lý do và trạng thái; axe không có vi phạm', async () => {
    open(<Updates />, 'updates');
    await stateIs('default');
    expect(screen.getByTestId('stat-changed').textContent).toContain('3');
    expect(screen.getByTestId('stat-pending').textContent).toContain('2');
    const changed = screen.getByTestId('changed');
    expect(within(changed).getByText('CMP-24')).toBeTruthy();
    const u90 = row('data-item', 'UG-90');
    expect(within(u90).getByText('Không cần', { selector: '.badge' })).toBeTruthy();
    expect(within(u90).getByText('Lý do: Chỉ đổi nhãn')).toBeTruthy();
    expect(
      within(row('data-item', 'OPS-11')).getByRole('link', { name: 'Mở tài liệu vận hành' }),
    ).toBeTruthy();
    expect(await axeViolations()).toEqual([]);
  });

  it('"Không cần" cần lý do 5 đến 500 ký tự; "Đã cập nhật" gửi không kèm lý do', async () => {
    const r = open(<Updates />, 'updates', {
      [`PUT ${S8}/updates/REL-1.0.0/UG-31`]: (body: unknown) => ({
        status: 200,
        body: { ...UPDATES[0], ...(body as object) },
      }),
      [`PUT ${S8}/updates/REL-1.0.0/OPS-11`]: (body: unknown) => ({
        status: 200,
        body: { ...UPDATES[1], ...(body as object) },
      }),
    });
    await stateIs('default');
    const u31 = row('data-item', 'UG-31');
    const save31 = () => within(u31).getByRole('button', { name: 'Lưu' }) as HTMLButtonElement;
    expect(save31().disabled).toBe(true);
    fireEvent.change(within(u31).getByLabelText('Trạng thái của UG-31'), {
      target: { value: 'no_change' },
    });
    fireEvent.change(within(u31).getByLabelText(/^Lý do không cần đổi/), {
      target: { value: 'abc' },
    });
    fireEvent.click(save31());
    expect(await within(u31).findByText('Nhập lý do từ 5 đến 500 ký tự')).toBeTruthy();
    expect(r.server.calls.some((c) => c.method === 'PUT')).toBe(false);
    fireEvent.change(within(u31).getByLabelText(/^Lý do không cần đổi/), {
      target: { value: ' Chỉ đổi màu nút ' },
    });
    fireEvent.click(save31());
    await waitFor(() => expect(r.server.calls.some((c) => c.method === 'PUT')).toBe(true));
    expect(r.server.calls.find((c) => c.method === 'PUT')?.body).toEqual({
      status: 'no_change',
      noChangeReason: 'Chỉ đổi màu nút',
    });

    const o11 = row('data-item', 'OPS-11');
    fireEvent.change(within(o11).getByLabelText('Trạng thái của OPS-11'), {
      target: { value: 'updated' },
    });
    fireEvent.click(within(o11).getByRole('button', { name: 'Lưu' }));
    await waitFor(() =>
      expect(r.server.calls.filter((c) => c.method === 'PUT').map((c) => c.path)).toContain(
        `${S8}/updates/REL-1.0.0/OPS-11`,
      ),
    );
    expect(
      r.server.calls.find((c) => c.method === 'PUT' && c.path.endsWith('OPS-11'))?.body,
    ).toEqual({ status: 'updated' });
  });

  it('không có mục: trạng thái rỗng; không phải Người soạn thì không đổi được trạng thái', async () => {
    open(<Updates />, 'updates', {
      [`GET ${S8}/updates/REL-1.0.0`]: { status: 200, body: [] },
    });
    await stateIs('empty');
    expect(screen.getByText('Không có mục nào cần cập nhật')).toBeTruthy();
    cleanup();
    open(<Updates />, 'updates', {}, USERS(['signer'], ['Vận hành']));
    await stateIs('default');
    await screen.findByTestId('role-notice');
    expect(screen.queryByLabelText('Trạng thái của UG-31')).toBeNull();
  });
});
