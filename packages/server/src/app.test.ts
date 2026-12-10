import { err } from '@sdlc-studio/core/kernel';
import { afterEach, describe, expect, it } from 'vitest';

import { loadSpec, PUBLIC_OPERATIONS, specFor } from './app.js';
import { httpStatusOf } from './errors.js';
import { createTestServer, type TestServer } from './__fixtures__/server.js';
import { ROUTES } from './routes/index.js';

let server: TestServer;
afterEach(async () => server.dispose());

describe('khung Fastify từ openapi.yaml (mục 5.15 của DDD-00)', () => {
  it('yêu cầu sai lược đồ nhận 400 SYS-02 kèm danh sách trường', async () => {
    server = await createTestServer();
    await server.login();
    const r = await server.call({
      method: 'POST',
      url: '/api/v1/setup',
      payload: { displayName: 'Huy', uiLanguage: 'fr', thua: 1 },
    });
    expect(r.statusCode).toBe(400);
    const body = r.json<{ code: string; message: string; details: { fields: string } }>();
    expect(body.code).toBe('SYS-02');
    expect(body.message).toBe('Dữ liệu gửi lên không đúng định dạng');
    // `email` không bắt buộc (yêu cầu thay đổi số 10) nên thiếu nó không phải lỗi.
    expect(body.details.fields).not.toContain('body.email');
    expect(body.details.fields).toContain('body.uiLanguage');
    expect(body.details.fields).toContain('body.thua');
  });

  it('lỗi không lường trước nhận 500 SYS-01 và không lộ cause', async () => {
    server = await createTestServer({
      doctorDeps: async () => {
        throw new Error('bí mật: /home/huy/.ssh/id_rsa');
      },
    });
    await server.login();
    const r = await server.call({ method: 'GET', url: '/api/v1/doctor' });
    expect(r.statusCode).toBe(500);
    expect(r.json()).toEqual({
      code: 'SYS-01',
      message: 'Đã xảy ra lỗi ngoài dự kiến; chi tiết được ghi vào nhật ký vận hành',
    });
    expect(r.body).not.toContain('id_rsa');
  });

  it('lỗi của lõi là SYS-01 kèm nguyên nhân: 500, không lộ tham số', async () => {
    server = await createTestServer(
      {},
      {
        ...ROUTES,
        getSession: async () => err('SYS-01', { file: '/bi/mat.yaml' }, new Error('x')),
      },
    );
    await server.login();
    const r = await server.call({ method: 'GET', url: '/api/v1/session' });
    expect(r.statusCode).toBe(500);
    expect(r.body).not.toContain('mat.yaml');
  });

  it('thân không phải JSON nhận 400 SYS-02', async () => {
    server = await createTestServer();
    await server.login();
    const r = await server.call({
      method: 'POST',
      url: '/api/v1/setup',
      headers: { 'content-type': 'text/plain' },
      payload: 'displayName=Huy',
    });
    expect(r.statusCode).toBe(400);
    expect(r.json<{ code: string }>().code).toBe('SYS-02');
  });

  it('điểm cuối chưa làm nhận 404 SYS-03', async () => {
    server = await createTestServer();
    await server.login();
    // Pha 4 làm đủ 187 điểm cuối của openapi.yaml (TSK-175): đường dẫn ngoài hợp đồng cũng nhận 404.
    const r = await server.call({ method: 'GET', url: '/api/v1/projects/X/s9/khong-co' });
    expect(r.statusCode).toBe(404);
    expect(r.json<{ code: string }>().code).toBe('SYS-03');
  });

  it('thông báo theo ngôn ngữ giao diện của người dùng cục bộ', async () => {
    server = await createTestServer();
    await server.login();
    await server.call({
      method: 'POST',
      url: '/api/v1/setup',
      payload: { displayName: 'Huy', email: 'huy@example.invalid', uiLanguage: 'en' },
    });
    const r = await server.call({ method: 'POST', url: '/api/v1/setup', payload: { x: 1 } });
    expect(r.json<{ message: string }>().message).not.toBe('Dữ liệu gửi lên không đúng định dạng');
  });

  it('mọi phản hồi có tiêu đề CSP', async () => {
    server = await createTestServer();
    const r = await server.call({ method: 'GET', url: '/' });
    expect(r.statusCode).toBe(200);
    expect(r.headers['content-security-policy']).toBe("default-src 'self'");
    const spa = await server.call({ method: 'GET', url: '/p/SDLC-STUDIO' });
    expect(spa.statusCode).toBe(200);
    expect(spa.headers['content-type']).toContain('text/html');
    // Mã UC có dấu chấm vẫn là đường dẫn của giao diện; tệp thiếu thì SYS-03.
    const uat = await server.call({ method: 'GET', url: '/p/SDLC-STUDIO/stage/6/uat/UC-16.2' });
    expect(uat.headers['content-type']).toContain('text/html');
    const missing = await server.call({ method: 'GET', url: '/khong-co.js' });
    expect(missing.statusCode).toBe(404);
  });

  it('mã HTTP theo mục 7 của DDD tổng quan', () => {
    expect(
      [
        'SYS-02',
        'SYS-04',
        'ERR-PRJ-05',
        'SYS-05',
        'SYS-03',
        'ERR-DOC-02',
        'SYS-08',
        'ERR-PRJ-01',
        'SYS-01',
        'SYS-06',
        'SYS-07',
      ].map(httpStatusOf),
    ).toEqual([400, 401, 403, 403, 404, 409, 409, 422, 500, 503, 503]);
  });

  it('thao tác không cần phiên khớp `security: []` và mã lỗi khớp phản hồi HTTP trong openapi.yaml', () => {
    const ops = Object.values(loadSpec().paths).flatMap((methods) =>
      Object.values(methods as Record<string, Record<string, unknown>>),
    );
    const isPublic = (op: Record<string, unknown>): boolean =>
      Array.isArray(op['security']) && op['security'].length === 0;
    expect(ops.filter(isPublic).map((op) => op['operationId'])).toEqual([...PUBLIC_OPERATIONS]);
    // Mỗi mã trong `x-errors` phải có phản hồi đúng mã HTTP mà máy chủ trả (yêu cầu thay đổi số 10).
    for (const op of ops) {
      const responses = op['responses'] as Record<string, unknown>;
      for (const code of (op['x-errors'] as string[] | undefined) ?? []) {
        expect(Object.keys(responses), `${String(op['operationId'])} ${code}`).toContain(
          String(httpStatusOf(code)),
        );
      }
    }
  });

  it('specFor chỉ giữ điểm cuối đã làm', () => {
    const spec = specFor(loadSpec(), {
      getSession: ROUTES['getSession'] ?? (async () => err('SYS-01')),
    });
    expect(Object.keys(spec.paths)).toEqual(['/api/v1/session']);
  });
});
