/**
 * Phục vụ tệp tĩnh của giao diện web (CMP-15; mục 7 của DDD tổng quan, dòng "Tệp tĩnh").
 *
 * Mọi phản hồi có tiêu đề `Content-Security-Policy: default-src 'self'` (đặt ở `app.ts`). Đường
 * dẫn không phải tệp và không thuộc `/api` trả `index.html` để định tuyến phía trình duyệt xử lý
 * (`/setup`, `/projects`, `/p/:projectId`). Khi chưa có bản build của giao diện web (TSK-019), máy
 * chủ dùng trang tạm trong `packages/server/public`: trang này đổi mã khởi động lấy phiên và báo
 * trạng thái thiết lập.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import fastifyStatic from '@fastify/static';
import { appError } from '@sdlc-studio/core/kernel';
import type { FastifyInstance } from 'fastify';

import { errorBody } from './errors.js';

/** Trang tạm của máy chủ. */
export const FALLBACK_STATIC_DIR = fileURLToPath(new URL('../public/', import.meta.url));

/** Bản build của giao diện web, nếu có. */
export const WEB_DIST_DIR = fileURLToPath(new URL('../../web/dist/', import.meta.url));

/** Thư mục tệp tĩnh: bản build của giao diện web khi có `index.html`, không thì trang tạm. */
export function resolveStaticDir(preferred: string | undefined = WEB_DIST_DIR): string {
  return preferred !== undefined && existsSync(join(preferred, 'index.html'))
    ? preferred
    : FALLBACK_STATIC_DIR;
}

export async function registerStatic(app: FastifyInstance, dir?: string): Promise<void> {
  const root = resolveStaticDir(dir);
  await app.register(fastifyStatic, { root, index: ['index.html'], wildcard: true });
  app.setNotFoundHandler(async (request, reply) => {
    const path = request.url.split('?')[0] ?? '/';
    // Đuôi tệp bắt đầu bằng chữ cái; mã có dấu chấm và số như `UC-16.2` là đường dẫn của giao diện
    // (L18 của test Windows Pha 3).
    if (request.method === 'GET' && !path.startsWith('/api/') && !/\.[a-z][a-z0-9]*$/i.test(path)) {
      return reply.type('text/html; charset=utf-8').sendFile('index.html', root);
    }
    return reply.code(404).send(errorBody(appError('SYS-03', {}), 'vi'));
  });
}
