// @vitest-environment jsdom
import { cleanup, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { renderScreen, SESSION } from '../test/render.js';
import { ProjectList } from './ProjectList.js';

afterEach(cleanup);

const state = () => document.querySelector('[data-scr="SCR-02"]')?.getAttribute('data-state');

describe('SCR-02 Danh sách dự án: bốn trạng thái dữ liệu', () => {
  it('có dữ liệu: mã, tên, giai đoạn đang làm, trạng thái cổng', async () => {
    renderScreen(<ProjectList />, {
      path: '/projects',
      handlers: {
        'GET /session': SESSION,
        'GET /projects': {
          status: 200,
          body: [
            { code: 'SDLC-STUDIO', name: 'SDLC Studio', activeStage: 7, gateStatus: 'drafting' },
            {
              code: 'VI-DIEN-TU',
              name: 'Ví điện tử mẫu',
              activeStage: 2,
              gateStatus: 'check_failed',
            },
          ],
        },
      },
    });
    expect(state()).toBe('loading');
    await waitFor(() => expect(state()).toBe('default'));
    expect(screen.getByRole('link', { name: 'SDLC-STUDIO' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO',
    );
    expect(screen.getByText('7. Hạ tầng và go-live')).toBeTruthy();
    expect(screen.getByText('Máy kiểm không đạt').className).toContain('t-red');
    expect(screen.getByText('2 dự án trên máy này')).toBeTruthy();
    expect(await screen.findByText(/Minh An/)).toBeTruthy();
  });

  it('rỗng: thông báo và nút tạo dự án', async () => {
    renderScreen(<ProjectList />, {
      path: '/projects',
      handlers: { 'GET /session': SESSION, 'GET /projects': { status: 200, body: [] } },
    });
    await waitFor(() => expect(state()).toBe('empty'));
    expect(screen.getByText('Chưa có dự án nào')).toBeTruthy();
    const links = screen.getAllByRole('link', { name: 'Tạo dự án' });
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['/projects/new', '/projects/new']);
  });

  it('DEF-P4-065: người không giữ Quản trị dự án ở dự án nào: nút Tạo dự án khóa kèm lý do', async () => {
    renderScreen(<ProjectList />, {
      path: '/projects',
      handlers: {
        'GET /session': SESSION,
        'GET /projects': {
          status: 200,
          body: [{ code: 'DA-MAU', name: 'Dự án mẫu', activeStage: 1, gateStatus: 'drafting' }],
        },
        'GET /projects/DA-MAU/users': {
          status: 200,
          body: {
            users: [{ id: 'minh-an', displayName: 'Minh An' }],
            roles: [{ userId: 'minh-an', permissions: ['author'], signRoles: [] }],
          },
        },
      },
    });
    const btn = await screen.findByRole('button', { name: 'Tạo dự án' });
    expect((btn as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('Bạn không có quyền thực hiện thao tác này')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Tạo dự án' })).toBeNull();
  });

  it('lỗi: ERR-PRJ-06 kèm Thử lại', async () => {
    renderScreen(<ProjectList />, {
      path: '/projects',
      handlers: {
        'GET /session': SESSION,
        'GET /projects': { status: 503, body: { code: 'SYS-06', message: '' } },
      },
    });
    await waitFor(() => expect(state()).toBe('error'));
    expect(document.querySelector('[data-err="ERR-PRJ-06"]')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeTruthy();
  });
});
