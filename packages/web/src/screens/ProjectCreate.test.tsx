// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { renderScreen, SESSION } from '../test/render.js';
import { fieldOfError, ProjectCreate, validateCreate } from './ProjectCreate.js';

afterEach(cleanup);

const base = {
  code: 'SDLC-STUDIO',
  name: 'SDLC Studio',
  repoPath: 'C:\\Du-an\\sdlc-studio',
  domainPack: 'default',
  sourceLanguage: 'vi' as const,
  riskLevel: 'medium' as const,
};

const fill = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('SCR-03 Tạo dự án', () => {
  it('kiểm tại chỗ theo bảng trường', () => {
    expect(validateCreate(base)).toEqual({});
    expect(validateCreate({ ...base, code: 'AB' }).code).toBeDefined();
    expect(validateCreate({ ...base, code: 'A'.repeat(21) }).code).toBeDefined();
    expect(validateCreate({ ...base, code: 'sdlc' }).code).toBeDefined();
    expect(validateCreate({ ...base, code: 'A_B' }).code).toBeDefined();
    expect(validateCreate({ ...base, name: ' ' }).name).toBeDefined();
    expect(validateCreate({ ...base, description: 'x'.repeat(1001) }).description).toBeDefined();
    expect(validateCreate({ ...base, repoPath: '' }).repoPath).toBeDefined();
  });

  it('mã lỗi của máy chủ thuộc đúng trường', () => {
    expect(fieldOfError('ERR-PRJ-01', {})).toBe('code');
    for (const c of ['ERR-PRJ-02', 'ERR-PRJ-03', 'ERR-PRJ-04'])
      expect(fieldOfError(c, {})).toBe('repoPath');
    expect(fieldOfError('SYS-02', { field: 'name' })).toBe('name');
    expect(fieldOfError('ERR-PRJ-05', {})).toBeUndefined();
  });

  it('DEF-P4-065: người không giữ Quản trị dự án mở SCR-03 thấy ERR-PRJ-05, nút Tạo dự án khóa', async () => {
    renderScreen(<ProjectCreate />, {
      path: '/projects/new',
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
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Bạn không có quyền thực hiện thao tác này');
    expect(alert.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-PRJ-05');
    const btn = screen.getByRole('button', { name: 'Tạo dự án' }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
  });

  it('mã sai định dạng không gửi được', async () => {
    const { server } = renderScreen(<ProjectCreate />, {
      path: '/projects/new',
      handlers: { 'GET /session': SESSION },
    });
    fill(/Mã dự án/, 'ab');
    fill(/Tên dự án/, 'SDLC Studio');
    fill(/Đường dẫn repo/, '/tmp/repo');
    fireEvent.click(screen.getByRole('button', { name: 'Tạo dự án' }));
    expect(
      screen.getByText('3 đến 20 ký tự: chữ in hoa, chữ số, gạch nối.', {
        selector: '.mantine-TextInput-error',
      }),
    ).toBeTruthy();
    await new Promise((r) => setTimeout(r, 20));
    expect(server.calls.some((c) => c.method === 'POST')).toBe(false);
  });

  it('ERR-PRJ-02 hiện dưới ô đường dẫn; tạo xong mở tổng quan dự án', async () => {
    let n = 0;
    const { server } = renderScreen(<ProjectCreate />, {
      path: '/projects/new',
      handlers: {
        'GET /session': SESSION,
        'POST /projects': (body) =>
          n++ === 0
            ? {
                status: 422,
                body: { code: 'ERR-PRJ-02', message: 'x', details: { path: '/tmp/x' } },
              }
            : { status: 201, body: { ...(body as object), schemaVersion: 1 } },
      },
      extraRoutes: { '/p/:projectId': <p>tổng quan</p> },
    });
    fill(/Mã dự án/, 'sdlc-studio');
    fill(/Tên dự án/, 'SDLC Studio');
    fill(/Đường dẫn repo/, '/tmp/x');
    fireEvent.click(screen.getByRole('button', { name: 'Tạo dự án' }));
    const err = await screen.findByText('Thư mục không phải là một repo git');
    expect(err.className).toContain('error');
    const input = screen.getByLabelText(/Đường dẫn repo/);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toContain(err.id);
    // Lệnh gọi POST cuối (màn hình còn đọc danh sách dự án cho quyền cấp bản cài đặt, DEF-P4-065)
    const posts = server.calls.filter((c) => c.method === 'POST');
    expect(posts[posts.length - 1]?.body).toEqual({
      code: 'SDLC-STUDIO',
      name: 'SDLC Studio',
      repoPath: '/tmp/x',
      domainPack: 'default',
      sourceLanguage: 'vi',
      riskLevel: 'medium',
    });
    fill(/Đường dẫn repo/, '/tmp/repo');
    fireEvent.click(screen.getByRole('button', { name: 'Tạo dự án' }));
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/p/SDLC-STUDIO'));
  });

  it('ERR-PRJ-01 hiện dưới ô mã dự án', async () => {
    renderScreen(<ProjectCreate />, {
      path: '/projects/new',
      handlers: {
        'GET /session': SESSION,
        'POST /projects': { status: 422, body: { code: 'ERR-PRJ-01', message: 'x' } },
      },
    });
    fill(/Mã dự án/, 'ABC');
    fill(/Tên dự án/, 'A');
    fill(/Đường dẫn repo/, '/tmp/repo');
    fireEvent.click(screen.getByRole('button', { name: 'Tạo dự án' }));
    await screen.findByText('Mã dự án đã được dùng');
    expect(screen.getByLabelText(/Mã dự án/).getAttribute('aria-invalid')).toBe('true');
  });
});
