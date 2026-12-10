// @vitest-environment jsdom
/** SCR-65 phần môi trường (TSK-145); phần mô tả hạ tầng, SCR-66, SCR-67 ở `s7b.test.tsx` (TSK-162). */
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { Environment } from '../../api/s7.js';
import { renderScreen, SESSION, type Handlers } from '../../test/render.js';
import { environmentOf, Environments, withEnvironment } from './Environments.js';

afterEach(cleanup);

const API = '/projects/SDLC-STUDIO';
const URL = `${API}/s7/environments`;
const SIT: Environment = {
  name: 'sit-local',
  kind: 'sit',
  address: 'http://127.0.0.1:4318',
  isProduction: false,
  usesSampleData: true,
};
const PROD: Environment = {
  name: 'production',
  kind: 'production',
  isProduction: true,
  usesSampleData: false,
};

const USERS = (permissions: string[]) => ({
  status: 200,
  body: {
    users: [{ id: 'minh-an', displayName: 'Minh An', uiLanguage: 'vi' }],
    roles: [{ userId: 'minh-an', permissions, signRoles: [] }],
  },
});

function open(handlers: Handlers, permissions = ['author']) {
  return renderScreen(<Environments />, {
    path: '/p/SDLC-STUDIO/stage/7/environments',
    route: '/p/:projectId/stage/7/environments',
    handlers: {
      'GET /session': SESSION,
      [`GET ${API}/users`]: USERS(permissions),
      [`GET ${URL}`]: { status: 200, body: [SIT, PROD] },
      [`GET ${API}/documents`]: { status: 200, body: [] },
      [`GET ${API}/s7/infra-check`]: { status: 200, body: { violations: [] } },
      ...handlers,
    },
  });
}

const stateIs = (state: string) =>
  waitFor(() =>
    expect(document.querySelector('[data-state]')?.getAttribute('data-state')).toBe(state),
  );

describe('SCR-65 Môi trường', () => {
  it('bảng theo prototype; sửa một môi trường gửi cả danh sách', async () => {
    const r = open({
      [`PUT ${URL}`]: (body: unknown) => ({ status: 200, body }),
    });
    await stateIs('default');
    const row = document.querySelector('tr[data-env="sit-local"]') as HTMLElement;
    expect(within(row).getByText('SIT')).toBeTruthy();
    expect(within(row).getByText('http://127.0.0.1:4318')).toBeTruthy();
    const prod = document.querySelector('tr[data-env="production"]') as HTMLElement;
    expect(within(prod).getAllByText('Có')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Sửa môi trường sit-local' }));
    fireEvent.change(screen.getByLabelText(/Địa chỉ/), {
      target: { value: 'http://127.0.0.1:4690' },
    });
    fireEvent.change(screen.getByLabelText(/Tên mục trong kho bí mật/), {
      target: { value: 'sit-studio' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    await screen.findByText('Đã lưu danh sách môi trường.');
    expect(r.server.calls.find((c) => c.method === 'PUT')?.body).toEqual({
      environments: [{ ...SIT, address: 'http://127.0.0.1:4690', secretRef: 'sit-studio' }, PROD],
    });
  });

  it('thêm môi trường; lỗi của máy chủ hiện kèm trường', async () => {
    const r = open({
      [`PUT ${URL}`]: {
        status: 400,
        body: {
          code: 'SYS-02',
          message: 'Dữ liệu không hợp lệ',
          details: { field: 'environments/2/kind' },
        },
      },
    });
    await stateIs('default');
    fireEvent.click(screen.getByRole('button', { name: 'Thêm môi trường' }));
    fireEvent.change(screen.getByLabelText(/^Môi trường/), { target: { value: 'prod-2' } });
    fireEvent.change(screen.getByLabelText(/Mục đích/), { target: { value: 'production' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(r.server.calls.some((c) => c.method === 'PUT')).toBe(true));
    expect(r.server.calls.find((c) => c.method === 'PUT')?.body).toEqual({
      environments: [
        SIT,
        PROD,
        { name: 'prod-2', kind: 'production', isProduction: true, usesSampleData: false },
      ],
    });
    await screen.findByRole('alert');
  });

  it('chưa có môi trường: trạng thái rỗng; không phải Người soạn thì khóa nút', async () => {
    open({ [`GET ${URL}`]: { status: 200, body: [] } }, ['signer']);
    await stateIs('empty');
    expect(screen.getByText('Chưa có môi trường nào')).toBeTruthy();
    await screen.findByTestId('role-notice');
    expect(
      (screen.getByRole('button', { name: 'Thêm môi trường' }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it('hàm thuần: isProduction theo loại, bỏ trường trống, thay đúng vị trí', () => {
    expect(
      environmentOf({
        name: ' P ',
        kind: 'production',
        address: '',
        usesSampleData: false,
        sizing: ' 2 máy ',
        secretRef: '',
      }),
    ).toEqual({
      name: 'P',
      kind: 'production',
      isProduction: true,
      usesSampleData: false,
      sizing: '2 máy',
    });
    expect(withEnvironment([SIT, PROD], PROD, 0)).toEqual([PROD, PROD]);
    expect(withEnvironment([SIT], PROD, undefined)).toEqual([SIT, PROD]);
  });
});
