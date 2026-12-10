// Môi trường SIT là phiên `sdlc serve` thứ hai (TSK-141): ghi hoặc cập nhật môi trường trong
// `environments.yaml` mà không đổi các môi trường khác; đăng nhập hệ thống được kiểm thử (L14).
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import { bootTokenOf, saveEnvironmentVia, signIn, withSitEnvironment } from './sit-env.mjs';

describe('withSitEnvironment', () => {
  it('tệp mới có một môi trường SIT', () => {
    expect(parse(withSitEnvironment('', 'sit-studio', 'http://127.0.0.1:4690'))).toEqual({
      environments: [
        {
          name: 'sit-studio',
          kind: 'sit',
          address: 'http://127.0.0.1:4690',
          isProduction: false,
          usesSampleData: true,
        },
      ],
    });
  });

  it('giữ môi trường khác, thay địa chỉ của môi trường cùng tên', () => {
    const before = `environments:
  - name: dev
    kind: dev
    isProduction: false
    usesSampleData: true
  - name: sit-studio
    kind: sit
    address: http://127.0.0.1:4691
    isProduction: false
    usesSampleData: true
    secretRef: sit
`;
    const after = parse(withSitEnvironment(before, 'sit-studio', 'http://127.0.0.1:4690'));
    expect(after.environments.map((e) => [e.name, e.address, e.secretRef])).toEqual([
      ['dev', undefined, undefined],
      ['sit-studio', 'http://127.0.0.1:4690', 'sit'],
    ]);
  });
});

describe('đăng nhập hệ thống được kiểm thử (L14 của test Windows Pha 3)', () => {
  it('môi trường có secretRef; mã khởi động lấy từ dòng địa chỉ đủ', () => {
    const env = parse(withSitEnvironment('', 'sit-studio', 'http://127.0.0.1:4690', 'sit-studio'));
    expect(env.environments[0].secretRef).toBe('sit-studio');
    expect(bootTokenOf('  http://127.0.0.1:4690/#token=Ab_c-9\n')).toBe('Ab_c-9');
    // Dòng chưa xuống hàng có thể còn thiếu phần cuối của mã.
    expect(bootTokenOf('  http://127.0.0.1:4690/#token=Ab_c')).toBeUndefined();
  });

  it('đổi mã lấy cookie, hoàn tất thiết lập lần đầu; đã thiết lập thì bỏ qua', async () => {
    for (const setupDone of [false, true]) {
      const calls = [];
      const fake = async (url, init) => {
        calls.push([init.method, url, init.headers, init.body]);
        const json = (body, extra = {}) =>
          new Response(JSON.stringify(body), { status: 200, headers: extra });
        if (url.endsWith('/session/exchange'))
          return json({}, { 'set-cookie': 'sdlc_session=abc123; HttpOnly; Path=/' });
        if (url.endsWith('/session')) return json({ setupDone, uiLanguage: 'vi', version: '0' });
        return new Response('{}', { status: 201 });
      };
      const headers = await signIn('http://127.0.0.1:4690', 'tok', fake);
      expect(headers).toEqual({ Cookie: 'sdlc_session=abc123', Origin: 'http://127.0.0.1:4690' });
      expect(calls.map(([m, u]) => `${m} ${u.replace('http://127.0.0.1:4690', '')}`)).toEqual([
        'POST /api/v1/session/exchange',
        'GET /api/v1/session',
        ...(setupDone ? [] : ['POST /api/v1/setup']),
      ]);
      expect(calls[0][2].origin).toBe('http://127.0.0.1:4690');
      expect(JSON.parse(calls[0][3])).toEqual({ token: 'tok' });
    }
  });

  it('máy chủ từ chối thì báo lỗi kèm mã phản hồi', async () => {
    const fake = async () => new Response('{"code":"SYS-05"}', { status: 403 });
    await expect(signIn('http://127.0.0.1:4690', 'tok', fake)).rejects.toThrow(/403/);
  });
});

describe('saveEnvironmentVia (TSK-145)', () => {
  it('thêm hoặc thay môi trường qua listEnvironments, saveEnvironments; không đổi thì không ghi', async () => {
    const calls = [];
    let list = [
      { name: 'Production', kind: 'production', isProduction: true, usesSampleData: false },
    ];
    const call = async (method, path, body) => {
      calls.push(`${method} ${path}`);
      if (method === 'GET') return { status: 200, body: list };
      list = body.environments;
      return { status: 200, body };
    };
    const url = 'http://127.0.0.1:4690';
    expect(await saveEnvironmentVia(call, 'SDLC-STUDIO', 'sit-studio', url, 'sit-studio')).toBe(
      true,
    );
    expect(list.map((e) => e.name)).toEqual(['Production', 'sit-studio']);
    expect(list[1]).toMatchObject({ kind: 'sit', address: url, secretRef: 'sit-studio' });
    expect(await saveEnvironmentVia(call, 'SDLC-STUDIO', 'sit-studio', url, 'sit-studio')).toBe(
      false,
    );
    expect(calls).toEqual([
      'GET /projects/SDLC-STUDIO/s7/environments',
      'PUT /projects/SDLC-STUDIO/s7/environments',
      'GET /projects/SDLC-STUDIO/s7/environments',
    ]);
  });
});
