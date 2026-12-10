// @vitest-environment jsdom
/**
 * SCR-68 Văn bản cho phép pentest, SCR-69 Phát hiện bảo mật, SCR-70 Checklist go-live, SCR-71
 * Rollback, SCR-72 Gói bằng chứng, SCR-73 Bản phát hành (TSK-168): hàm thuần, luồng chính trên máy chủ
 * giả, quyền theo vai trò ký của cổng 7, kiểm axe-core trên 6 màn hình ở trạng thái có dữ liệu.
 */
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import axe from 'axe-core';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import type { DocumentMeta } from '../../api/endpoints.js';
import type {
  ChecklistItem,
  Environment,
  EvidencePack as Pack,
  PentestPermit,
  Release,
  RollbackDrill,
  ScanRun,
  SecurityFinding,
} from '../../api/s7.js';
import { renderScreen, SESSION, type Handlers } from '../../test/render.js';
import { defectPrefill } from '../s6/exec-text.js';
import { Checklist } from './Checklist.js';
import { EvidencePack } from './EvidencePack.js';
import { Findings } from './Findings.js';
import {
  addressOk,
  checklistRows,
  defaultRelease,
  deploymentFlags,
  evidenceRows,
  gate7Roles,
  nextStatuses,
  OPERATIONS_ROLE,
  permitValidity,
  plannedMinutes,
  releaseMatrixHref,
  runningBuild,
  SECURITY_ROLE,
  securityDefectHref,
  splitList,
} from './golive-text.js';
import { Permits } from './Permits.js';
import { Releases } from './Releases.js';
import { Rollback } from './Rollback.js';

afterEach(cleanup);

const API = '/projects/SDLC-STUDIO';
const S7 = `${API}/s7`;
const P = '/p/SDLC-STUDIO/stage/7';
const SEC = 'An toàn thông tin';
const OPS = 'Vận hành';

const HIGH_GATES = [
  { gate: 6, required: true, signRoles: ['Trưởng nhóm kiểm thử'] },
  { gate: 7, required: true, signRoles: [OPS, SEC] },
];
const MEDIUM_GATES = [{ gate: 7, required: true, signRoles: [OPS] }];

const project = (gates = HIGH_GATES) => ({
  status: 200,
  body: { code: 'SDLC-STUDIO', name: 'SDLC Studio', currentPhase: 4, gates },
});
const USERS = (permissions: string[], signRoles: string[] = []) => ({
  status: 200,
  body: {
    users: [
      { id: 'minh-an', displayName: 'Minh An', uiLanguage: 'vi' },
      { id: 'thu-ha', displayName: 'Thu Hà', uiLanguage: 'vi' },
    ],
    roles: [{ userId: 'minh-an', permissions, signRoles }],
  },
});

const HOUR = 3_600_000;
const iso = (offset: number) => new Date(Date.now() + offset).toISOString();

const permit = (id: number, from: number, to: number, extra: Partial<PentestPermit> = {}) =>
  ({
    id,
    targetSystem: 'SDLC Studio',
    addresses: ['127.0.0.1', 'staging.sdlc.example'],
    includesProduction: false,
    startsAt: iso(from),
    endsAt: iso(to),
    grantedBy: 'Nguyễn Minh An, Chủ sản phẩm',
    file: `.sdlc/stages/S7/permits/${String(id)}.pdf`,
    ...extra,
  }) satisfies PentestPermit;
const PERMITS = [
  permit(1, -HOUR, 24 * HOUR),
  permit(2, -72 * HOUR, -48 * HOUR, { addresses: ['127.0.0.1'] }),
  permit(3, 24 * HOUR, 48 * HOUR, { includesProduction: true, addresses: ['vidu.test'] }),
];

const finding = (id: number, extra: Partial<SecurityFinding> = {}): SecurityFinding => ({
  id,
  description: 'Thiếu tiêu đề Content-Security-Policy',
  level: 'medium',
  location: 'https://staging.sdlc.example/',
  status: 'new',
  build: '1.0.0-rc.3',
  source: 'tool',
  scan: 1,
  ...extra,
});
const FINDINGS = [
  finding(12, { status: 'in_progress', def: 'DEF-0031' }),
  finding(11, {
    description: 'Đường dẫn tệp không được chuẩn hóa ở điểm cuối xuất bản',
    level: 'high',
    location: '/api/v1/projects/X/export',
    repro: 'Gửi path=../../etc/passwd',
  }),
  finding(9, { level: 'low', status: 'resolved', source: 'external_report' }),
];
const SCANS: ScanRun[] = [
  {
    id: 1,
    permit: 1,
    address: 'staging.sdlc.example',
    tool: 'zap',
    requestedBy: 'minh-an',
    requestedAt: '2026-11-28T12:30:00Z',
    outcome: 'completed',
    build: '1.0.0-rc.3',
    resolvedAddresses: ['10.0.0.5', '10.0.0.6'],
  },
  {
    id: 2,
    address: 'sdlc.example',
    tool: 'zap',
    requestedBy: 'minh-an',
    requestedAt: '2026-11-28T12:12:00Z',
    outcome: 'refused',
    refusalCode: 'ERR-S7-02',
  },
];

const rel = (code: string, status: Release['status'], extra: Partial<Release> = {}): Release => ({
  code,
  build: code.replace('REL-', ''),
  frCodes: ['FR-S4-09', 'FR-S4-10'],
  defCodes: ['DEF-0030'],
  status,
  ...extra,
});
const RELEASES = [
  rel('REL-0.9.0', 'deployed', {
    deployedAt: '2026-11-10T09:00:00Z',
    deployedBy: 'minh-an',
    result: 'Ổn định',
  }),
  rel('REL-1.0.0', 'planned', { build: '1.0.0-rc.3' }),
  rel('REL-0.10.0', 'deployed', { deployedAt: '2026-11-20T09:00:00Z', build: '0.10.0' }),
  rel('REL-0.8.1', 'rolled_back', { deployedAt: '2026-11-02T09:00:00Z' }),
];

const CHECKLIST: ChecklistItem[] = [
  { key: 'ops_docs', owner: '', done: false },
  { key: 'uat_signoff', owner: 'Thu Hà', done: true },
  { key: 'build', owner: 'Minh An', done: true, note: '1.0.0-rc.3 · c7d2f41' },
  { key: 'config', owner: 'Minh An', done: true },
  { key: 'data', owner: 'Thu Hà', done: true },
  { key: 'backup', owner: 'Minh An', done: true },
  { key: 'monitoring', owner: 'Minh An', done: false, note: 'Chờ khai báo cảnh báo' },
  { key: 'communication', owner: 'Thu Hà', done: true },
  { key: 'rollback', owner: 'Minh An', done: true },
];

const PACK: Pack = {
  rel: 'REL-1.0.0',
  commit: 'c7d2f41',
  fileHash: 'sha256:abc123',
  components: [
    { key: 'scope', present: true, source: '.sdlc/stages/S7/releases/REL-1.0.0.yaml' },
    { key: 'checklist', present: false },
    { key: 'rollback_drill', present: true, source: '.sdlc/stages/S7/drills/2.yaml' },
  ],
};

const ENVS: Environment[] = [
  { name: 'staging', kind: 'rehearsal', isProduction: false, usesSampleData: true },
  { name: 'sit-local', kind: 'sit', isProduction: false, usesSampleData: true },
  { name: 'production', kind: 'production', isProduction: true, usesSampleData: false },
];
const DRILLS: RollbackDrill[] = [
  {
    build: '1.0.0-rc.1',
    environment: 'staging',
    performedBy: 'Minh An',
    date: '2026-11-25',
    actualMinutes: 24,
    passed: false,
  },
  {
    build: '1.0.0-rc.2',
    environment: 'staging',
    performedBy: 'Minh An',
    date: '2026-11-27',
    actualMinutes: 11,
    passed: true,
  },
];
const RB_META: DocumentMeta = {
  docId: 'REL-RB',
  type: 'RELEASE',
  stage: 7,
  language: 'vi',
  version: '0.2',
  title: 'Kế hoạch rollback',
  status: 'draft',
  contentCommit: 'abc1234',
};
const RB_SOURCE = `---
id: REL-RB
---
# Kế hoạch rollback

## 3. Thời gian dự kiến

> Hướng dẫn: tổng thời gian quay lui dự kiến, bằng phút.

Tổng cộng 15 phút, gồm 5 phút kiểm tra sau khi cài lại.

## 4. Người quyết định
`;

function open(
  ui: ReactNode,
  path: string,
  handlers: Handlers,
  users = USERS(['author', 'signer'], [OPS, SEC]),
  gates = HIGH_GATES,
) {
  return renderScreen(ui, {
    path: `${P}/${path}`,
    route: `/p/:projectId/stage/7/${path.split('?')[0] ?? ''}`,
    handlers: {
      'GET /session': SESSION,
      [`GET ${API}`]: project(gates),
      [`GET ${API}/users`]: users,
      [`GET ${API}/gates`]: {
        status: 200,
        body: [
          { gate: 7, status: 'drafting', part: 'whole' },
          { gate: 8, status: 'awaiting_sign', part: 'whole' },
        ],
      },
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

const pdf = (name = 'van-ban.pdf') => new File(['%PDF-1.7'], name, { type: 'application/pdf' });
const fileInput = () => main().querySelector('input[type="file"]') as HTMLInputElement;

describe('hàm thuần (TSK-168)', () => {
  it('hiệu lực của văn bản theo BR-S7-21 gồm cả hai mốc', () => {
    const p = { startsAt: '2026-12-01T08:00:00Z', endsAt: '2026-12-03T18:00:00Z' };
    expect(permitValidity(p, new Date('2026-12-01T07:59:59Z'))).toBe('pending');
    expect(permitValidity(p, new Date('2026-12-01T08:00:00Z'))).toBe('valid');
    expect(permitValidity(p, new Date('2026-12-03T18:00:00Z'))).toBe('valid');
    expect(permitValidity(p, new Date('2026-12-03T18:00:01Z'))).toBe('expired');
  });

  it('địa chỉ trong phạm vi: tên miền, IP, dải CIDR; danh sách mỗi dòng một mục', () => {
    for (const a of [
      '127.0.0.1',
      '10.0.0.0/24',
      'staging.sdlc.example',
      'localhost',
      '::1',
      'fe80::/10',
    ])
      expect(addressOk(a), a).toBe(true);
    for (const a of ['999.1.1.1', '10.0.0', '10.0.0.0/33', 'a b', 'http://x.vn', '-x.vn', ''])
      expect(addressOk(a), a).toBe(false);
    expect(splitList(' 127.0.0.1\nstaging.sdlc.example, 127.0.0.1\n\n')).toEqual([
      '127.0.0.1',
      'staging.sdlc.example',
    ]);
  });

  it('vai trò ký của cổng 7: đúng vai trò, không có thì mọi vai trò của cổng 7', () => {
    expect(gate7Roles(HIGH_GATES, SECURITY_ROLE)).toEqual([SEC]);
    expect(gate7Roles(HIGH_GATES, OPERATIONS_ROLE)).toEqual([OPS]);
    expect(gate7Roles(MEDIUM_GATES, SECURITY_ROLE)).toEqual([OPS]);
    expect(gate7Roles([], SECURITY_ROLE)).toEqual([]);
  });

  it('phát hiện: trạng thái chuyển được; DEF điền sẵn nguồn bảo mật', () => {
    expect(nextStatuses('new')).toEqual(['in_progress', 'risk_accepted']);
    expect(nextStatuses('risk_accepted')).toEqual(['in_progress']);
    expect(nextStatuses('resolved')).toEqual([]);
    const href = securityDefectHref('SDLC-STUDIO', FINDINGS[1] as SecurityFinding);
    expect(href.startsWith('/p/SDLC-STUDIO/stage/6/defects?')).toBe(true);
    const pre = defectPrefill(new URLSearchParams(href.split('?')[1]));
    expect(pre).toMatchObject({ source: 'security', build: '1.0.0-rc.3' });
    expect(pre.reproSteps).toContain('SEC-011');
    expect(pre.reproSteps).toContain('path=../../etc/passwd');
  });

  it('checklist: 8 mục cố định theo thứ tự rồi mục dự án; gói bằng chứng đủ 9 dòng', () => {
    expect(checklistRows(CHECKLIST).map((c) => c.key)).toEqual([
      'build',
      'config',
      'data',
      'backup',
      'monitoring',
      'communication',
      'rollback',
      'ops_docs',
      'uat_signoff',
    ]);
    const rows = evidenceRows(PACK.components);
    expect(rows).toHaveLength(9);
    expect(rows.filter((r) => r.present).map((r) => r.key)).toEqual(['scope', 'rollback_drill']);
  });

  it('REL: mặc định REL Dự kiến mới nhất; bản build đang chạy; kết quả triển khai; ma trận', () => {
    expect(defaultRelease(RELEASES)?.code).toBe('REL-1.0.0');
    expect(defaultRelease(RELEASES.filter((r) => r.status !== 'planned'))?.code).toBe('REL-0.10.0');
    expect(runningBuild(RELEASES)).toBe('0.10.0');
    expect(runningBuild([])).toBeUndefined();
    expect(deploymentFlags('deployed')).toEqual({ success: true, rolledBack: false });
    expect(deploymentFlags('failed')).toEqual({ success: false, rolledBack: false });
    expect(deploymentFlags('rolled_back')).toEqual({ success: false, rolledBack: true });
    expect(releaseMatrixHref('SDLC-STUDIO', 'REL-1.0.0')).toBe(
      '/p/SDLC-STUDIO/trace/matrix?start=FR%2BNFR&end=REL&q=REL-1.0.0',
    );
  });

  it('thời gian dự kiến của kế hoạch rollback: bỏ dòng hướng dẫn', () => {
    expect(plannedMinutes(RB_SOURCE)).toBe(15);
    expect(
      plannedMinutes('# A\n\n## 3. Thời gian dự kiến\n\n> Hướng dẫn: 10 phút\n'),
    ).toBeUndefined();
    expect(plannedMinutes('## 3. Expected duration\n\nAbout 20 minutes.\n')).toBe(20);
  });
});

describe('SCR-68 Văn bản cho phép pentest', () => {
  const handlers = (extra: Handlers = {}): Handlers => ({
    [`GET ${S7}/permits`]: { status: 200, body: PERMITS },
    ...extra,
  });

  it('bảng văn bản kèm hiệu lực; không sửa, không xóa được; axe không có vi phạm', async () => {
    open(<Permits />, 'permits', handlers());
    await stateIs('default');
    const cell = (id: number) =>
      (document.querySelector(`tr[data-permit="${String(id)}"]`) as HTMLElement).lastElementChild;
    expect(cell(1)?.textContent).toBe('Còn hiệu lực');
    expect(cell(2)?.textContent).toBe('Hết hiệu lực');
    expect(cell(3)?.textContent).toBe('Chưa hiệu lực');
    expect(screen.getByText(/không sửa, không xóa được/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Sửa/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'Sang phát hiện bảo mật' }).getAttribute('href')).toBe(
      `${P}/findings`,
    );
    await screen.findByDisplayValue('SDLC Studio');
    expect(await axeViolations()).toEqual([]);
  });

  it('ghi nhận văn bản: kiểm trường rồi gửi multipart (file, meta JSON)', async () => {
    const r = open(
      <Permits />,
      'permits',
      handlers({
        [`POST ${S7}/permits`]: { status: 201, body: permit(4, 0, 48 * HOUR) },
      }),
    );
    await stateIs('default');
    fireEvent.click(await screen.findByRole('button', { name: 'Lưu văn bản' }));
    expect(await screen.findByText('Nhập ít nhất một địa chỉ.')).toBeTruthy();
    expect(screen.getByText('Chọn tệp văn bản.')).toBeTruthy();
    expect(r.server.calls.some((c) => c.method === 'POST')).toBe(false);
    fireEvent.change(screen.getByLabelText(/^Danh sách địa chỉ/), {
      target: { value: '127.0.0.1\nstaging.sdlc.example\n999.0.0.1' },
    });
    expect(await screen.findByText(/dải CIDR hợp lệ: 999\.0\.0\.1/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Danh sách địa chỉ/), {
      target: { value: '127.0.0.1\nstaging.sdlc.example' },
    });
    fireEvent.change(screen.getByLabelText(/^Thời điểm bắt đầu/), {
      target: { value: '2026-12-01T08:00' },
    });
    fireEvent.change(screen.getByLabelText(/^Thời điểm kết thúc/), {
      target: { value: '2026-12-01T07:00' },
    });
    expect(await screen.findByText('Thời điểm kết thúc phải sau thời điểm bắt đầu.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Thời điểm kết thúc/), {
      target: { value: '2026-12-03T18:00' },
    });
    fireEvent.click(screen.getByLabelText('Gồm môi trường production'));
    fireEvent.change(screen.getByLabelText(/^Người cho phép/), {
      target: { value: 'Nguyễn Minh An, Chủ sản phẩm' },
    });
    fireEvent.change(fileInput(), { target: { files: [pdf()] } });
    expect(screen.getByTestId('file-name').textContent).toBe('van-ban.pdf');
    fireEvent.click(screen.getByRole('button', { name: 'Lưu văn bản' }));
    await screen.findByText('Đã ghi nhận văn bản cho phép số 4.');
    const body = r.server.calls.find((c) => c.method === 'POST')?.body as {
      file: { name: string };
      meta: string;
    };
    expect(body.file).toEqual({ name: 'van-ban.pdf' });
    expect(JSON.parse(body.meta)).toEqual({
      targetSystem: 'SDLC Studio',
      addresses: ['127.0.0.1', 'staging.sdlc.example'],
      includesProduction: true,
      startsAt: new Date('2026-12-01T08:00').toISOString(),
      endsAt: new Date('2026-12-03T18:00').toISOString(),
      grantedBy: 'Nguyễn Minh An, Chủ sản phẩm',
    });
    // Danh sách được làm mới sau khi ghi.
    await waitFor(() =>
      expect(r.server.calls.filter((c) => c.path === `${S7}/permits`)).toHaveLength(3),
    );
  });

  it('ERR-S7-05 của máy chủ hiện thông báo', async () => {
    open(
      <Permits />,
      'permits',
      handlers({
        [`POST ${S7}/permits`]: {
          status: 422,
          body: { code: 'ERR-S7-05', message: 'x', details: { field: 'addresses' } },
        },
      }),
    );
    await stateIs('default');
    fireEvent.change(await screen.findByLabelText(/^Danh sách địa chỉ/), {
      target: { value: '127.0.0.1' },
    });
    fireEvent.change(screen.getByLabelText(/^Thời điểm bắt đầu/), {
      target: { value: '2026-12-01T08:00' },
    });
    fireEvent.change(screen.getByLabelText(/^Thời điểm kết thúc/), {
      target: { value: '2026-12-02T08:00' },
    });
    fireEvent.change(screen.getByLabelText(/^Người cho phép/), { target: { value: 'Minh An' } });
    fireEvent.change(fileInput(), { target: { files: [pdf()] } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu văn bản' }));
    expect(await screen.findByText('Thông tin văn bản cho phép chưa hợp lệ')).toBeTruthy();
  });

  it('không giữ vai trò An toàn thông tin: không có biểu mẫu, có hộp báo quyền', async () => {
    open(<Permits />, 'permits', handlers(), USERS(['signer'], [OPS]));
    await stateIs('default');
    const notice = await screen.findByTestId('role-notice');
    expect(notice.textContent).toContain(`Người ký giữ vai trò ${SEC} của cổng 7`);
    expect(screen.queryByRole('button', { name: 'Lưu văn bản' })).toBeNull();
  });

  it('dự án mức Trung bình (cổng 7 chỉ có Vận hành): người Vận hành ghi được văn bản', async () => {
    open(<Permits />, 'permits', handlers(), USERS(['signer'], [OPS]), MEDIUM_GATES);
    await stateIs('default');
    expect(await screen.findByRole('button', { name: 'Lưu văn bản' })).toBeTruthy();
    expect(screen.queryByTestId('role-notice')).toBeNull();
  });

  it('chưa có văn bản: trạng thái rỗng, vẫn ghi được văn bản mới', async () => {
    open(<Permits />, 'permits', { [`GET ${S7}/permits`]: { status: 200, body: [] } });
    await stateIs('empty');
    expect(screen.getByText('Chưa có văn bản cho phép pentest')).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Lưu văn bản' })).toBeTruthy();
  });
});

describe('SCR-69 Phát hiện bảo mật', () => {
  const handlers = (extra: Handlers = {}): Handlers => ({
    [`GET ${S7}/findings`]: { status: 200, body: FINDINGS },
    [`GET ${S7}/scans`]: { status: 200, body: SCANS },
    [`GET ${S7}/permits`]: { status: 200, body: PERMITS },
    [`GET ${S7}/environments`]: { status: 200, body: ENVS },
    ...extra,
  });

  it('bảng phát hiện, số liệu, lịch sử lần quét kèm lý do từ chối; axe không có vi phạm', async () => {
    open(<Findings />, 'findings', handlers());
    await stateIs('default');
    expect(screen.getByTestId('stat-severe').textContent).toContain('1');
    expect(screen.getByTestId('stat-refused').textContent).toContain('1');
    const high = document.querySelector('tr[data-finding="11"]') as HTMLElement;
    expect(within(high).getByText('SEC-011')).toBeTruthy();
    expect(within(high).getByText('Cao')).toBeTruthy();
    const def = within(high).getByRole('link', { name: 'Tạo DEF cho SEC-011' });
    expect(def.getAttribute('href')).toContain('source=security');
    // Đã có DEF: hiện mã DEF, không có "Tạo DEF".
    const linked = document.querySelector('tr[data-finding="12"]') as HTMLElement;
    expect(within(linked).getByRole('link', { name: 'DEF-0031' })).toBeTruthy();
    expect(within(linked).queryByText('Tạo DEF')).toBeNull();
    const refused = document.querySelector('tr[data-scan="2"]') as HTMLElement;
    expect(within(refused).getByText('Từ chối')).toBeTruthy();
    expect(refused.textContent).toContain('Địa chỉ không nằm trong phạm vi được phép');
    const done = document.querySelector('tr[data-scan="1"]') as HTMLElement;
    expect(done.textContent).toContain('10.0.0.5, 10.0.0.6');
    expect(await axeViolations()).toEqual([]);
  });

  it('lọc theo trạng thái và mức gửi chuỗi truy vấn', async () => {
    const r = open(<Findings />, 'findings', handlers());
    await stateIs('default');
    fireEvent.change(screen.getByLabelText('Trạng thái'), { target: { value: 'new' } });
    fireEvent.change(screen.getByLabelText('Mức'), { target: { value: 'high' } });
    await waitFor(() =>
      expect(r.server.urls).toContain(`GET ${S7}/findings?status=new&severity=high`),
    );
  });

  it('quét bị từ chối: hiện ERR-S7-02 và làm mới lịch sử lần quét', async () => {
    let scans = SCANS.slice(0, 1);
    const r = open(
      <Findings />,
      'findings',
      handlers({
        [`GET ${S7}/scans`]: () => ({ status: 200, body: scans }),
        [`POST ${S7}/scans`]: () => {
          scans = SCANS;
          return { status: 422, body: { code: 'ERR-S7-02', message: 'x' } };
        },
      }),
    );
    await stateIs('default');
    fireEvent.click(screen.getByRole('button', { name: 'Chạy quét' }));
    expect(await screen.findByText('Nhập địa chỉ đích.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Địa chỉ đích/), { target: { value: 'sdlc.example' } });
    fireEvent.change(screen.getByLabelText(/^Bản build/), { target: { value: '1.0.0-rc.3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Chạy quét' }));
    expect((await screen.findAllByText('Địa chỉ không nằm trong phạm vi được phép')).length).toBe(
      1,
    );
    expect(r.server.calls.find((c) => c.method === 'POST')?.body).toEqual({
      address: 'sdlc.example',
      tool: 'zap',
      build: '1.0.0-rc.3',
    });
    await waitFor(() => expect(document.querySelector('tr[data-scan="2"]')).not.toBeNull());
  });

  it('nhập báo cáo pentest: N phát hiện, M dòng không đọc được; ERR-S7-07', async () => {
    let fail = false;
    const r = open(
      <Findings />,
      'findings',
      handlers({
        [`POST ${S7}/pentest-reports`]: () =>
          fail
            ? { status: 422, body: { code: 'ERR-S7-07', message: 'x' } }
            : {
                status: 201,
                body: { findings: [finding(20), finding(21)], skippedRows: 1 },
              },
      }),
    );
    await stateIs('default');
    fireEvent.change(screen.getByLabelText(/^Bản build/), { target: { value: '1.0.0-rc.3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Nhập báo cáo' }));
    expect(await screen.findByText('Chọn tệp báo cáo.')).toBeTruthy();
    fireEvent.change(fileInput(), {
      target: { files: [new File(['{}'], 'bao-cao.sarif', { type: 'application/json' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Nhập báo cáo' }));
    expect((await screen.findByTestId('import-result')).textContent).toBe(
      'Đã nhập: 2 phát hiện, 1 dòng không đọc được.',
    );
    const body = r.server.calls.find((c) => c.method === 'POST')?.body as Record<string, unknown>;
    expect(body).toEqual({ file: { name: 'bao-cao.sarif' }, meta: '{"build":"1.0.0-rc.3"}' });
    fail = true;
    fireEvent.change(fileInput(), {
      target: { files: [new File(['x'], 'bao-cao.csv', { type: 'text/csv' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Nhập báo cáo' }));
    expect(await screen.findByText('Không đọc được tệp báo cáo')).toBeTruthy();
  });

  it('chấp nhận rủi ro cần lý do; gửi trạng thái và lý do', async () => {
    const r = open(
      <Findings />,
      'findings',
      handlers({
        [`POST ${S7}/findings/11/status`]: {
          status: 201,
          body: finding(11, { status: 'risk_accepted', acceptReason: 'Có WAF chặn' }),
        },
      }),
    );
    await stateIs('default');
    fireEvent.click(screen.getByRole('button', { name: 'Đổi trạng thái SEC-011' }));
    const select = (await screen.findByLabelText('Chuyển sang')) as HTMLSelectElement;
    expect([...select.options].map((o) => o.value)).toEqual(['in_progress', 'risk_accepted']);
    fireEvent.change(select, { target: { value: 'risk_accepted' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu trạng thái' }));
    expect(await screen.findByText('Nhập lý do chấp nhận rủi ro.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Lý do chấp nhận rủi ro/), {
      target: { value: 'Có WAF chặn' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu trạng thái' }));
    await waitFor(() => expect(screen.queryByLabelText('Chuyển sang')).toBeNull());
    expect(r.server.calls.find((c) => c.method === 'POST')?.body).toEqual({
      to: 'risk_accepted',
      acceptReason: 'Có WAF chặn',
    });
  });

  it('không giữ vai trò An toàn thông tin: không có nút quét, nhập; không chấp nhận rủi ro được', async () => {
    open(<Findings />, 'findings', handlers(), USERS(['author'], []));
    await stateIs('default');
    await screen.findByTestId('role-notice');
    expect(screen.queryByRole('button', { name: 'Chạy quét' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Nhập báo cáo' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Đổi trạng thái SEC-011' }));
    const select = (await screen.findByLabelText('Chuyển sang')) as HTMLSelectElement;
    expect([...select.options].map((o) => o.value)).toEqual(['in_progress']);
  });

  it('chưa có phát hiện và lần quét: trạng thái rỗng, vẫn chạy quét được', async () => {
    open(
      <Findings />,
      'findings',
      handlers({
        [`GET ${S7}/findings`]: { status: 200, body: [] },
        [`GET ${S7}/scans`]: { status: 200, body: [] },
      }),
    );
    await stateIs('empty');
    expect(screen.getByText('Chưa có phát hiện bảo mật')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Chạy quét' })).toBeTruthy();
  });
});

describe('SCR-70 Checklist go-live', () => {
  const handlers = (extra: Handlers = {}): Handlers => ({
    [`GET ${S7}/releases`]: { status: 200, body: RELEASES },
    [`GET ${S7}/checklist/REL-1.0.0`]: { status: 200, body: CHECKLIST },
    ...extra,
  });

  it('8 mục cố định rồi mục dự án; tài liệu vận hành chỉ đọc theo cổng 8; axe không có vi phạm', async () => {
    open(<Checklist />, 'checklist', handlers());
    await stateIs('default');
    expect(screen.getByTestId('checklist-progress').textContent).toBe('7 / 9 hoàn thành');
    const rows = [...document.querySelectorAll('tr[data-item]')].map((r) =>
      r.getAttribute('data-item'),
    );
    expect(rows.slice(-2)).toEqual(['ops_docs', 'uat_signoff']);
    const ops = document.querySelector('tr[data-item="ops_docs"]') as HTMLElement;
    expect(within(ops).getByText('Chỉ đọc')).toBeTruthy();
    expect(within(ops).queryByRole('button')).toBeNull();
    await waitFor(() =>
      expect(within(ops).getByTestId('ops-docs-note').textContent).toContain('Cổng 8 đang Chờ ký'),
    );
    expect((screen.getByLabelText('Bản phát hành') as HTMLSelectElement).value).toBe('REL-1.0.0');
    expect(await axeViolations()).toEqual([]);
  });

  it('đổi trạng thái gửi PUT; thêm mục với khóa mới', async () => {
    const r = open(
      <Checklist />,
      'checklist',
      handlers({
        [`PUT ${S7}/checklist/REL-1.0.0/monitoring`]: (body: unknown) => ({
          status: 200,
          body: { key: 'monitoring', owner: 'Minh An', ...(body as object) },
        }),
        [`PUT ${S7}/checklist/REL-1.0.0/dns_switch`]: (body: unknown) => ({
          status: 200,
          body: { key: 'dns_switch', owner: '', ...(body as object) },
        }),
      }),
    );
    await stateIs('default');
    fireEvent.click(screen.getByRole('button', { name: 'Đổi trạng thái mục Giám sát' }));
    await waitFor(() =>
      expect(r.server.calls.find((c) => c.method === 'PUT')?.body).toEqual({
        done: true,
        owner: 'Minh An',
        note: 'Chờ khai báo cảnh báo',
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Thêm mục' }));
    fireEvent.change(await screen.findByLabelText(/^Khóa của mục/), {
      target: { value: 'Chuyển DNS' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByText('Khóa không hợp lệ.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Khóa của mục/), { target: { value: 'build' } });
    expect(await screen.findByText('Checklist đã có mục này.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Khóa của mục/), { target: { value: 'dns_switch' } });
    fireEvent.change(screen.getByLabelText('Người chịu trách nhiệm'), {
      target: { value: 'Thu Hà' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() =>
      expect(r.server.calls.filter((c) => c.method === 'PUT').at(-1)).toEqual({
        method: 'PUT',
        path: `${S7}/checklist/REL-1.0.0/dns_switch`,
        body: { done: false, owner: 'Thu Hà' },
      }),
    );
  });

  it('đổi REL đọc checklist của REL đó; không giữ vai trò Vận hành thì khóa nút', async () => {
    const r = open(
      <Checklist />,
      'checklist',
      handlers({ [`GET ${S7}/checklist/REL-0.9.0`]: { status: 200, body: CHECKLIST.slice(0, 3) } }),
      USERS(['author'], [SEC]),
    );
    await stateIs('default');
    await screen.findByTestId('role-notice');
    expect(
      (screen.getByRole('button', { name: 'Đổi trạng thái mục Bản build' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect((screen.getByRole('button', { name: 'Thêm mục' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    fireEvent.change(screen.getByLabelText('Bản phát hành'), { target: { value: 'REL-0.9.0' } });
    await waitFor(() =>
      expect(r.server.calls.some((c) => c.path === `${S7}/checklist/REL-0.9.0`)).toBe(true),
    );
  });

  it('chưa có bản phát hành: trạng thái rỗng dẫn sang SCR-73', async () => {
    open(<Checklist />, 'checklist', { [`GET ${S7}/releases`]: { status: 200, body: [] } });
    await stateIs('empty');
    expect(screen.getByRole('link', { name: 'Sang bản phát hành' }).getAttribute('href')).toBe(
      `${P}/releases`,
    );
  });
});

describe('SCR-71 Rollback', () => {
  const handlers = (extra: Handlers = {}): Handlers => ({
    [`GET ${S7}/drills`]: { status: 200, body: DRILLS },
    [`GET ${S7}/environments`]: { status: 200, body: ENVS },
    [`GET ${S7}/releases`]: { status: 200, body: RELEASES },
    [`GET ${API}/documents`]: { status: 200, body: [RB_META] },
    [`GET ${API}/documents/REL-RB`]: {
      status: 200,
      body: {
        document: RB_META,
        sections: [],
        blob: 'b',
        violationCounts: {},
        openItems: [],
        source: RB_SOURCE,
      },
    },
    ...extra,
  });

  it('lịch sử diễn tập: thời lượng thực tế cạnh thời gian dự kiến; axe không có vi phạm', async () => {
    open(<Rollback />, 'rollback', handlers());
    await stateIs('default');
    await waitFor(() => expect(screen.getByTestId('planned').textContent).toBe('15 phút'));
    const actual = screen.getAllByTestId('actual').map((c) => c.textContent);
    expect(actual).toEqual(['11 phút (dự kiến 15 phút)', '24 phút (dự kiến 15 phút)']);
    expect(screen.getByRole('link', { name: 'Mở REL-RB · 0.2' })).toBeTruthy();
    expect(await axeViolations()).toEqual([]);
  });

  it('ghi biên bản: không chọn được production; gửi đủ trường', async () => {
    const r = open(
      <Rollback />,
      'rollback',
      handlers({ [`POST ${S7}/drills`]: (body: unknown) => ({ status: 201, body }) }),
    );
    await stateIs('default');
    const env = (await screen.findByLabelText(/^Môi trường/)) as HTMLSelectElement;
    await waitFor(() =>
      expect([...env.options].map((o) => o.value)).toEqual(['staging', 'sit-local']),
    );
    await waitFor(() =>
      expect((screen.getByLabelText(/^Bản build/) as HTMLInputElement).value).toBe('1.0.0-rc.3'),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Lưu biên bản' }));
    expect(await screen.findByText('Nhập số phút nguyên lớn hơn 0.')).toBeTruthy();
    expect(screen.getByText('Chọn kết quả.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Thời lượng thực tế/), { target: { value: '12' } });
    fireEvent.click(screen.getByLabelText('Đạt'));
    fireEvent.change(env, { target: { value: 'sit-local' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu biên bản' }));
    await screen.findByText('Đã lưu biên bản diễn tập.');
    const body = r.server.calls.find((c) => c.method === 'POST')?.body as RollbackDrill;
    expect(body).toMatchObject({
      build: '1.0.0-rc.3',
      environment: 'sit-local',
      performedBy: 'Minh An',
      actualMinutes: 12,
      passed: true,
    });
    expect(body.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('chưa có kế hoạch và biên bản: rỗng; không giữ vai trò Vận hành thì không có biểu mẫu', async () => {
    open(
      <Rollback />,
      'rollback',
      handlers({
        [`GET ${S7}/drills`]: { status: 200, body: [] },
        [`GET ${API}/documents`]: { status: 200, body: [] },
      }),
      USERS(['author'], [SEC]),
    );
    await stateIs('empty');
    expect(screen.getByTestId('plan-none')).toBeTruthy();
    await screen.findByTestId('role-notice');
    expect(screen.queryByRole('button', { name: 'Lưu biên bản' })).toBeNull();
  });
});

describe('SCR-72 Gói bằng chứng', () => {
  it('gói đã lập: 9 thành phần có hoặc thiếu, commit, mã băm, tải tệp; axe không có vi phạm', async () => {
    open(<EvidencePack />, 'evidence', {
      [`GET ${S7}/releases`]: { status: 200, body: RELEASES },
      [`GET ${S7}/evidence/REL-1.0.0`]: { status: 200, body: PACK },
    });
    await stateIs('default');
    expect(screen.getByTestId('evidence-progress').textContent).toBe('2 / 9 thành phần');
    const scope = document.querySelector('tr[data-component="scope"]') as HTMLElement;
    expect(within(scope).getByText('Có')).toBeTruthy();
    expect(within(scope).getByText('.sdlc/stages/S7/releases/REL-1.0.0.yaml')).toBeTruthy();
    const checklist = document.querySelector('tr[data-component="checklist"]') as HTMLElement;
    expect(within(checklist).getByText('Thiếu')).toBeTruthy();
    expect(screen.getByTestId('evidence-missing')).toBeTruthy();
    expect(screen.getByTestId('evidence-commit').textContent).toBe('c7d2f41');
    expect(screen.getByTestId('evidence-hash').textContent).toBe('sha256:abc123');
    expect(screen.getByRole('link', { name: 'Tải tệp' }).getAttribute('href')).toBe(
      `/api/v1${S7}/evidence/REL-1.0.0/file`,
    );
    expect(await axeViolations()).toEqual([]);
  });

  it('chưa lập gói (404): rỗng; Lập gói gửi POST rồi hiện bảng', async () => {
    const r = open(<EvidencePack />, 'evidence?rel=REL-0.9.0', {
      [`GET ${S7}/releases`]: { status: 200, body: RELEASES },
      [`POST ${S7}/evidence/REL-0.9.0`]: {
        status: 201,
        body: { ...PACK, rel: 'REL-0.9.0', components: [] },
      },
    });
    await stateIs('empty');
    expect(screen.getByText('Chưa lập gói bằng chứng')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Lập gói' }));
    await stateIs('default');
    expect(r.server.calls.some((c) => c.method === 'POST')).toBe(true);
    expect(screen.getByTestId('evidence-progress').textContent).toBe('0 / 9 thành phần');
    expect(screen.getByText('Đã lập gói bằng chứng của REL-0.9.0.')).toBeTruthy();
  });

  it('không phải Người soạn: khóa Lập gói', async () => {
    open(
      <EvidencePack />,
      'evidence',
      {
        [`GET ${S7}/releases`]: { status: 200, body: RELEASES },
        [`GET ${S7}/evidence/REL-1.0.0`]: { status: 200, body: PACK },
      },
      USERS(['viewer']),
    );
    await stateIs('default');
    await screen.findByTestId('role-notice');
    expect((screen.getByRole('button', { name: 'Lập gói' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });
});

describe('SCR-73 Bản phát hành', () => {
  const handlers = (extra: Handlers = {}): Handlers => ({
    [`GET ${S7}/releases`]: { status: 200, body: RELEASES },
    ...extra,
  });

  it('bảng REL mới trước; nội dung REL đang chọn; liên kết ma trận; axe không có vi phạm', async () => {
    open(<Releases />, 'releases', handlers());
    await stateIs('default');
    const codes = [...document.querySelectorAll('tr[data-rel]')].map((r) =>
      r.getAttribute('data-rel'),
    );
    expect(codes).toEqual(['REL-1.0.0', 'REL-0.10.0', 'REL-0.9.0', 'REL-0.8.1']);
    const content = screen.getByTestId('rel-content');
    expect(within(content).getByRole('link', { name: 'FR-S4-09' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/trace/codes/FR-S4-09',
    );
    expect(
      screen.getByRole('link', { name: 'Ma trận truy vết của REL-1.0.0' }).getAttribute('href'),
    ).toBe('/p/SDLC-STUDIO/trace/matrix?start=FR%2BNFR&end=REL&q=REL-1.0.0');
    expect(await screen.findByTestId('gate7-notice')).toBeTruthy();
    expect(await axeViolations()).toEqual([]);
  });

  it('tạo REL: danh sách để trống thì không gửi; chọn REL vừa tạo', async () => {
    let list = RELEASES;
    const r = open(
      <Releases />,
      'releases',
      handlers({
        [`GET ${S7}/releases`]: () => ({ status: 200, body: list }),
        [`POST ${S7}/releases`]: () => {
          const created = rel('REL-1.1.0', 'planned', {
            build: '1.1.0-rc.1',
            frCodes: ['FR-S7-13'],
          });
          list = [...RELEASES, created];
          return { status: 201, body: created };
        },
      }),
    );
    await stateIs('default');
    fireEvent.click(screen.getByRole('button', { name: 'Tạo bản phát hành' }));
    fireEvent.change(await screen.findByLabelText(/^Số phiên bản/), { target: { value: '1.0.0' } });
    fireEvent.change(screen.getAllByLabelText(/^Bản build/)[0] as HTMLElement, {
      target: { value: '1.1.0-rc.1' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Tạo' }));
    expect(await screen.findByText('REL-1.0.0 đã có.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Số phiên bản/), { target: { value: '1.1.0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tạo' }));
    await waitFor(() => expect(document.querySelector('tr[data-rel="REL-1.1.0"]')).not.toBeNull());
    expect(r.server.calls.find((c) => c.method === 'POST')?.body).toEqual({
      version: '1.1.0',
      build: '1.1.0-rc.1',
    });
    await waitFor(() =>
      expect(screen.getByTestId('rel-content').textContent).toContain('FR-S7-13'),
    );
  });

  it('ghi kết quả triển khai: ghi chú bắt buộc khi không thành công; ERR-S7-08', async () => {
    const r = open(
      <Releases />,
      'releases',
      handlers({
        [`POST ${S7}/releases/REL-1.0.0/deployment`]: {
          status: 422,
          body: { code: 'ERR-S7-08', message: 'x' },
        },
      }),
    );
    await stateIs('default');
    fireEvent.click(await screen.findByLabelText('Đã rollback'));
    fireEvent.click(screen.getByRole('button', { name: 'Ghi kết quả' }));
    expect(await screen.findByText('Nhập ghi chú cho kết quả này.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Ghi chú/), { target: { value: 'Lỗi đăng nhập' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ghi kết quả' }));
    expect(await screen.findByText('Cổng 7 chưa được ký')).toBeTruthy();
    const body = r.server.calls.find((c) => c.method === 'POST')?.body as Record<string, unknown>;
    expect(body).toMatchObject({ success: false, rolledBack: true, result: 'Lỗi đăng nhập' });
    expect(typeof body['deployedAt']).toBe('string');
  });

  it('không giữ vai trò Vận hành: không có biểu mẫu ghi kết quả', async () => {
    open(<Releases />, 'releases', handlers(), USERS(['author'], [SEC]));
    await stateIs('default');
    await screen.findByTestId('role-notice');
    expect(screen.queryByRole('button', { name: 'Ghi kết quả' })).toBeNull();
    expect(
      (screen.getByRole('button', { name: 'Tạo bản phát hành' }) as HTMLButtonElement).disabled,
    ).toBe(false);
  });

  it('chưa có REL: trạng thái rỗng', async () => {
    open(<Releases />, 'releases', { [`GET ${S7}/releases`]: { status: 200, body: [] } });
    await stateIs('empty');
    expect(screen.getByText('Chưa có bản phát hành nào')).toBeTruthy();
  });
});
