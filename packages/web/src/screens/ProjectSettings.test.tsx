// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { Project } from '../api/endpoints.js';
import { renderScreen, SESSION } from '../test/render.js';
import {
  diffSettings,
  ProjectSettings,
  riskPreview,
  splitRoles,
  validateSettings,
  valuesOf,
} from './ProjectSettings.js';
import { configuredSignRoles, UsersRoles } from './UsersRoles.js';

afterEach(cleanup);

const ROLES = [
  ['Chủ sản phẩm'],
  ['Đơn vị nghiệp vụ', 'Trưởng nhóm BA'],
  ['Kiến trúc sư trưởng'],
  ['Đơn vị nghiệp vụ', 'Trưởng thiết kế'],
  ['Trưởng nhóm kỹ thuật'],
  ['Trưởng nhóm kiểm thử', 'Đơn vị nghiệp vụ'],
  ['Vận hành', 'An toàn thông tin'],
  ['Vận hành', 'Đơn vị nghiệp vụ'],
];
const PROJECT = {
  schemaVersion: 1,
  code: 'SDLC-STUDIO',
  name: 'SDLC Studio',
  description: 'Mô tả',
  riskLevel: 'medium',
  domainPack: 'default',
  domainPackVersion: '0.1.0',
  sourceLanguage: 'vi',
  mainBranch: 'main',
  currentPhase: 0,
  createdAt: '2026-11-29T10:00:00Z',
  gates: ROLES.map((signRoles, i) => ({ gate: i + 1, required: true, signRoles })),
  params: { maxDataAgeDays: 90, viewports: [{ name: 'Máy tính', width: 1440, height: 900 }] },
} as unknown as Project;

describe('SCR-05 mức rủi ro quyết định cổng (TSK-158, FR-PRJ-10)', () => {
  it('đổi mức chỉ gửi riskLevel; xem trước cổng bắt buộc và vai trò ký của mức mới', () => {
    const v = valuesOf(PROJECT);
    expect(diffSettings(PROJECT, { ...v, riskLevel: 'low' })).toEqual({
      patch: { riskLevel: 'low' },
    });
    const low = riskPreview({ ...v, riskLevel: 'low' });
    expect(low.required.map((r, i) => (r ? i + 1 : 0)).filter(Boolean)).toEqual([2, 5, 6]);
    expect(riskPreview({ ...v, riskLevel: 'medium' }).roles[6]).toBe('Vận hành');
    expect(riskPreview({ ...v, riskLevel: 'high' }).roles[6]).toBe('Vận hành, An toàn thông tin');
  });

  it('tắt cổng 4 gửi cấu hình cổng với required sai', () => {
    const v = valuesOf(PROJECT);
    const req = [...v.gateRequired];
    req[3] = false;
    const gates = diffSettings(PROJECT, { ...v, gateRequired: req }).gates;
    expect(gates?.[3]).toEqual({
      gate: 4,
      required: false,
      signRoles: ['Đơn vị nghiệp vụ', 'Trưởng thiết kế'],
    });
  });

  it('chọn mức mới trên màn hình hiện xem trước, khóa bảng cổng', async () => {
    renderScreen(<ProjectSettings />, {
      path: '/p/SDLC-STUDIO/settings',
      route: '/p/:projectId/settings',
      handlers: {
        'GET /session': SESSION,
        'GET /projects/SDLC-STUDIO': { status: 200, body: PROJECT },
        'GET /projects/SDLC-STUDIO/audit': { status: 200, body: [] },
      },
    });
    const box = await screen.findByRole('checkbox', { name: 'Cổng 4 bắt buộc' });
    expect((box as HTMLInputElement).checked).toBe(true);
    expect((box as HTMLInputElement).disabled).toBe(false);
  });
});

describe('SCR-05 Cấu hình dự án: kiểm và phần thay đổi', () => {
  it('tách vai trò ký theo dấu phẩy', () => {
    expect(splitRoles(' A , B,,C ')).toEqual(['A', 'B', 'C']);
  });

  it('kiểm theo bảng trường của SRS-00 mục 7.2', () => {
    const v = valuesOf(PROJECT);
    expect(validateSettings(v)).toEqual({});
    expect(validateSettings({ ...v, name: '' }).name).toBeDefined();
    expect(validateSettings({ ...v, description: 'x'.repeat(1001) }).description).toBeDefined();
    const roles = [...v.gateRoles];
    roles[2] = ' , ';
    roles[4] = 'x'.repeat(51);
    expect(Object.keys(validateSettings({ ...v, gateRoles: roles }).gateRoles ?? {})).toEqual([
      '3',
      '5',
    ]);
    expect(validateSettings({ ...v, maxDataAgeDays: 0 }).maxDataAgeDays).toBeDefined();
    expect(validateSettings({ ...v, maxDataAgeDays: 3651 }).maxDataAgeDays).toBeDefined();
    expect(validateSettings({ ...v, maxDataAgeDays: 3650 })).toEqual({});
  });

  it('chỉ gửi phần thay đổi; tham số giữ nguyên kích thước chụp ảnh', () => {
    const v = valuesOf(PROJECT);
    expect(diffSettings(PROJECT, v)).toEqual({});
    expect(diffSettings(PROJECT, { ...v, name: ' Tên mới ' })).toEqual({
      patch: { name: 'Tên mới' },
    });
    expect(diffSettings(PROJECT, { ...v, maxDataAgeDays: 30 }).patch).toEqual({
      params: { maxDataAgeDays: 30, viewports: [{ name: 'Máy tính', width: 1440, height: 900 }] },
    });
    const roles = [...v.gateRoles];
    roles[0] = 'Chủ sản phẩm, Kiểm soát';
    const gates = diffSettings(PROJECT, { ...v, gateRoles: roles }).gates;
    expect(gates).toHaveLength(8);
    expect(gates?.[0]).toEqual({
      gate: 1,
      required: true,
      signRoles: ['Chủ sản phẩm', 'Kiểm soát'],
    });
  });
});

describe('SCR-05 Cấu hình dự án trên màn hình', () => {
  it('sửa tên rồi lưu: gửi updateProject, tải lại thấy tên mới và một dòng lưu vết', async () => {
    let project = PROJECT;
    let audit: unknown[] = [];
    const { server } = renderScreen(<ProjectSettings />, {
      path: '/p/SDLC-STUDIO/settings',
      route: '/p/:projectId/settings',
      handlers: {
        'GET /session': SESSION,
        'GET /projects/SDLC-STUDIO': () => Promise.resolve(Response.json(project)),
        'GET /projects/SDLC-STUDIO/audit': () => Promise.resolve(Response.json(audit)),
        'PATCH /projects/SDLC-STUDIO': (body) => {
          project = { ...project, ...(body as object) };
          audit = [
            {
              at: '2026-11-29T10:05:00Z',
              userId: 'minh-an',
              action: 'project_config',
              target: 'name',
              result: 'ok',
              oldValue: 'SDLC Studio',
              newValue: 'SDLC Studio mẫu',
            },
          ];
          return { status: 200, body: project };
        },
      },
    });
    const name = await screen.findByLabelText(/^Tên dự án/);
    expect((screen.getByLabelText('Mã dự án') as HTMLInputElement).readOnly).toBe(true);
    expect((screen.getByLabelText('Gói miền') as HTMLInputElement).value).toBe('Phần mềm chung');
    await screen.findByText('Chưa có bản ghi lưu vết nào.');
    fireEvent.change(name, { target: { value: 'SDLC Studio mẫu' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu cấu hình' }));
    await screen.findByText('Đã lưu cấu hình dự án.');
    expect(server.calls.filter((c) => c.method !== 'GET')).toEqual([
      { method: 'PATCH', path: '/projects/SDLC-STUDIO', body: { name: 'SDLC Studio mẫu' } },
    ]);
    await screen.findByText('Sửa cấu hình dự án');
    expect(screen.getByText('SDLC Studio mẫu', { selector: 'td' })).toBeTruthy();
  });

  it('vai trò ký trống không gửi được', async () => {
    const { server } = renderScreen(<ProjectSettings />, {
      path: '/p/SDLC-STUDIO/settings',
      route: '/p/:projectId/settings',
      handlers: {
        'GET /session': SESSION,
        'GET /projects/SDLC-STUDIO': { status: 200, body: PROJECT },
        'GET /projects/SDLC-STUDIO/audit': { status: 200, body: [] },
      },
    });
    const gate3 = await screen.findByLabelText(/Vai trò ký của cổng 3/);
    fireEvent.change(gate3, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu cấu hình' }));
    expect(screen.getByText(/Cần ít nhất 1 vai trò ký/)).toBeTruthy();
    expect(server.calls.some((c) => c.method !== 'GET')).toBe(false);
  });

  it('số ngày tối đa ngoài 1..3.650 giữ nguyên giá trị nhập, báo lỗi, không gửi (TC-PRJ-046, 049)', async () => {
    const { server } = renderScreen(<ProjectSettings />, {
      path: '/p/SDLC-STUDIO/settings',
      route: '/p/:projectId/settings',
      handlers: {
        'GET /session': SESSION,
        'GET /projects/SDLC-STUDIO': { status: 200, body: PROJECT },
        'GET /projects/SDLC-STUDIO/audit': { status: 200, body: [] },
      },
    });
    const days = (await screen.findByLabelText(/Số ngày tối đa/)) as HTMLInputElement;
    fireEvent.change(days, { target: { value: '0' } });
    fireEvent.blur(days);
    expect(days.value).toBe('0');
    fireEvent.click(screen.getByRole('button', { name: 'Lưu cấu hình' }));
    expect(days.getAttribute('aria-invalid')).toBe('true');
    expect(server.calls.some((c) => c.method !== 'GET')).toBe(false);
  });

  it('lưu vai trò ký của cổng gửi saveGateConfig đủ 8 cổng', async () => {
    const { server } = renderScreen(<ProjectSettings />, {
      path: '/p/SDLC-STUDIO/settings',
      route: '/p/:projectId/settings',
      handlers: {
        'GET /session': SESSION,
        'GET /projects/SDLC-STUDIO': { status: 200, body: PROJECT },
        'GET /projects/SDLC-STUDIO/audit': { status: 200, body: [] },
        'PUT /projects/SDLC-STUDIO/gate-config': { status: 200, body: PROJECT },
      },
    });
    fireEvent.change(await screen.findByLabelText(/Vai trò ký của cổng 1/), {
      target: { value: 'Chủ sản phẩm, Kiểm soát' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu cấu hình' }));
    await screen.findByText('Đã lưu cấu hình dự án.');
    const put = server.calls.find((c) => c.method === 'PUT');
    expect((put?.body as { gates: unknown[] }).gates).toHaveLength(8);
  });
});

describe('SCR-19 Người dùng và vai trò', () => {
  const USERS = {
    users: [
      { id: 'minh-an', displayName: 'Minh An', uiLanguage: 'vi' },
      { id: 'thu-ha', displayName: 'Thu Hà', uiLanguage: 'vi' },
    ],
    roles: [
      {
        userId: 'minh-an',
        permissions: ['admin', 'author', 'signer', 'viewer'],
        signRoles: ['Chủ sản phẩm'],
      },
      { userId: 'thu-ha', permissions: ['signer'], signRoles: [] },
    ],
  };

  it('vai trò ký chọn được lấy từ cấu hình các cổng, không trùng', () => {
    expect(configuredSignRoles(PROJECT)).toEqual([
      'Chủ sản phẩm',
      'Đơn vị nghiệp vụ',
      'Trưởng nhóm BA',
      'Kiến trúc sư trưởng',
      'Trưởng thiết kế',
      'Trưởng nhóm kỹ thuật',
      'Trưởng nhóm kiểm thử',
      'Vận hành',
      'An toàn thông tin',
    ]);
  });

  it('bỏ hết quyền hệ thống thì không lưu được; đổi quyền thì gửi assignRoles cho người đó', async () => {
    const { server } = renderScreen(<UsersRoles />, {
      path: '/p/SDLC-STUDIO/settings/users',
      route: '/p/:projectId/settings/users',
      handlers: {
        'GET /session': SESSION,
        'GET /projects/SDLC-STUDIO': { status: 200, body: PROJECT },
        'GET /projects/SDLC-STUDIO/users': { status: 200, body: USERS },
        'PUT /projects/SDLC-STUDIO/users/thu-ha/roles': (b) => ({
          status: 200,
          body: { userId: 'thu-ha', ...(b as object) },
        }),
      },
    });
    await waitFor(() =>
      expect(document.querySelector('main')?.getAttribute('data-state')).toBe('default'),
    );
    expect(screen.getByText('Đang dùng')).toBeTruthy();
    expect(screen.getByText('Chỉ ghi tên')).toBeTruthy();
    const row = document.querySelector('[data-user="thu-ha"]') as HTMLElement;
    const signer = row.querySelector('input[value="signer"]') as HTMLInputElement;
    fireEvent.click(signer);
    expect(screen.getByText('Chọn ít nhất 1 quyền.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    expect(server.calls.some((c) => c.method === 'PUT')).toBe(false);
    fireEvent.click(row.querySelector('input[value="author"]') as HTMLInputElement);
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    await screen.findByText('Đã lưu vai trò.');
    expect(server.calls.filter((c) => c.method === 'PUT')).toEqual([
      {
        method: 'PUT',
        path: '/projects/SDLC-STUDIO/users/thu-ha/roles',
        body: { roles: ['author'], signRoles: [] },
      },
    ]);
  });

  it('rỗng khi chưa có người dùng', async () => {
    renderScreen(<UsersRoles />, {
      path: '/p/A/settings/users',
      route: '/p/:projectId/settings/users',
      handlers: {
        'GET /session': SESSION,
        'GET /projects/A': { status: 200, body: PROJECT },
        'GET /projects/A/users': { status: 200, body: { users: [], roles: [] } },
      },
    });
    await screen.findByText('Chưa có người dùng nào');
  });
});
