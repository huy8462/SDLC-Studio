/** Phục vụ prototype của giai đoạn 4 (TSK-099): commit nội dung, chỉ đọc, CSP, 404 ngoài phạm vi. */
import { writeFileSync } from 'node:fs';
import { request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';

import { checksFor, neededKinds } from '@sdlc-studio/core/gate';
import type { TempRepo } from '@sdlc-studio/core/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createTestServer, setupProject, type TestServer } from './__fixtures__/server.js';
import { COLLECTORS, REGISTRY, stageContext } from './gate-engine.js';

const HTML =
  '<!doctype html><html lang="vi"><head><title>SCR-01</title></head><body><main data-scr="SCR-01" data-state="default">Bản 1</main></body></html>\n';

const FILES = {
  'docs/UIUX/tokens.json': '{"color": {"$type": "color", "primary": {"$value": "#13699b"}}}\n',
  'docs/UIUX/screens.yaml': 'screens: []\n',
  'docs/UIUX/prototype/index.html': '<!doctype html><title>Mục lục</title>\n',
  'docs/UIUX/prototype/SCR-01/default.html': HTML,
  'docs/UIUX/prototype/assets/tokens.css': ':root {\n  --color-primary: #13699b;\n}\n',
  'docs/UIUX/prototype/assets/logo.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>\n',
};

const P = '/prototype/SDLC-STUDIO';
/** Đoạn mã truy cập trong đường dẫn: `~<hạn>.<mã>`. */
const TOKEN = /^\/prototype\/SDLC-STUDIO\/(~[0-9a-z]+\.[0-9a-f]{32})\//;

describe('GET /prototype/{projectId}/*', () => {
  let server: TestServer;
  let t: TempRepo;
  /** `${P}/~<hạn>.<mã>`: tiền tố có mã truy cập, lấy bằng một yêu cầu có phiên. */
  let T: string;

  beforeAll(async () => {
    server = await createTestServer();
    t = await setupProject(server, FILES);
    await server.app.listen({ port: 0, host: '127.0.0.1' });
    // Bản trong cây làm việc chưa commit không được phục vụ.
    writeFileSync(join(t.repo.root, 'docs/UIUX/prototype/SCR-01/default.html'), 'chưa commit');
    const r = await server.call({ method: 'GET', url: `${P}/SCR-01/default.html` });
    const token = TOKEN.exec(String(r.headers['location']))?.[1];
    if (token === undefined) throw new Error(`không có mã: ${r.statusCode}`);
    T = `${P}/${token}`;
  });
  afterAll(async () => {
    await server.dispose();
    t.dispose();
  });

  /** Gọi không cookie phiên: khung `iframe` có `sandbox` và trình duyệt thu thập không gửi cookie. */
  const anon = (url: string, method: 'GET' | 'HEAD' = 'GET') =>
    server.app.inject({ method, url, headers: { host: '127.0.0.1:4680' } });

  it('có phiên và project.read: chuyển hướng tới đường dẫn có mã truy cập, giữ đường dẫn và truy vấn', async () => {
    const r = await server.call({ method: 'GET', url: `${P}/SCR-01/default.html?x=1` });
    expect(r.statusCode).toBe(302);
    expect(r.headers['location']).toMatch(TOKEN);
    expect(String(r.headers['location'])).toMatch(/\/SCR-01\/default\.html\?x=1$/);
    expect(r.headers['cache-control']).toBe('no-store');
    const index = await server.call({ method: 'GET', url: `${P}/` });
    expect(String(index.headers['location'])).toMatch(/\/~[0-9a-z]+\.[0-9a-f]{32}\/$/);
  });

  it('trả tệp có mã tại commit nội dung với CSP, không đặt cookie, không cần phiên', async () => {
    const r = await anon(`${T}/SCR-01/default.html`);
    expect(r.statusCode).toBe(200);
    expect(r.body).toBe(HTML);
    expect(r.headers['content-type']).toMatch(/^text\/html/);
    expect(r.headers['content-security-policy']).toContain("default-src 'self'");
    expect(r.headers['content-security-policy']).toContain("style-src 'self' 'unsafe-inline'");
    expect(r.headers['content-security-policy']).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(r.headers['content-security-policy']).toContain('sandbox allow-scripts');
    expect(r.headers['content-security-policy']).not.toContain('allow-same-origin');
    expect(r.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(r.headers['x-content-type-options']).toBe('nosniff');
    expect(r.headers['etag']).toMatch(/^"[0-9a-f]{40,64}"$/);
    expect(r.headers['set-cookie']).toBeUndefined();
  });

  it('trang khác không nhúng được tệp của prototype: không phiên, mã sai, hết hạn hay của dự án khác', async () => {
    // Trang lạ chèn <script src=".../assets/strings.en.js">: không có cookie phiên (SameSite=Strict).
    const xssi = await server.app.inject({
      method: 'GET',
      url: `${P}/assets/tokens.css`,
      headers: {
        host: '127.0.0.1:4680',
        origin: 'https://evil.example',
        'sec-fetch-site': 'cross-site',
        'sec-fetch-dest': 'script',
      },
    });
    expect(xssi.statusCode).toBe(401);
    expect(xssi.body).not.toContain('13699b');
    const forged = T.replace(/[0-9a-f]{4}$/, '0000');
    expect((await anon(`${forged}/assets/tokens.css`)).statusCode).toBe(404);
    expect((await anon(`${P}/~zz/assets/tokens.css`)).statusCode).toBe(404);
    const other = T.replace('/SDLC-STUDIO/', '/KHAC-01/');
    expect((await anon(`${other}/assets/tokens.css`)).statusCode).toBe(404);
    server.clock.advance(13 * 60 * 60_000);
    try {
      expect((await anon(`${T}/assets/tokens.css`)).statusCode).toBe(404);
    } finally {
      server.clock.advance(-13 * 60 * 60_000);
    }
  });

  it('mục lục, CSS, SVG và HEAD', async () => {
    const index = await anon(`${T}/`);
    expect(index.statusCode).toBe(200);
    expect(index.body).toContain('Mục lục');
    const css = await anon(`${T}/assets/tokens.css`);
    expect(css.headers['content-type']).toMatch(/^text\/css/);
    const svg = await anon(`${T}/assets/logo.svg`);
    expect(svg.headers['content-type']).toMatch(/^image\/svg\+xml/);
    const head = await anon(`${T}/SCR-01/default.html`, 'HEAD');
    expect(head.statusCode).toBe(200);
    expect(head.body).toBe('');
  });

  it('không có dấu / cuối thì chuyển về mục lục', async () => {
    const r = await anon(P);
    expect(r.statusCode).toBe(301);
    expect(r.headers['location']).toBe(`${P}/`);
  });

  /** Gửi đường dẫn thô qua HTTP thật: `inject` chuẩn hóa `..` trước khi tới bộ định tuyến. */
  const raw = async (path: string): Promise<{ status: number; csp?: string; body: string }> => {
    const port = (server.app.server.address() as AddressInfo).port;
    return new Promise((resolve, reject) => {
      const req = request(
        { host: '127.0.0.1', port, path, method: 'GET', headers: { host: '127.0.0.1:4680' } },
        (res) => {
          let body = '';
          res.setEncoding('utf8');
          res.on('data', (c: string) => (body += c));
          res.on('end', () =>
            resolve({
              status: res.statusCode ?? 0,
              ...(res.headers['content-security-policy'] === undefined
                ? {}
                : { csp: String(res.headers['content-security-policy']) }),
              body,
            }),
          );
        },
      );
      req.on('error', reject);
      req.end();
    });
  };

  // `@T` là tiền tố có mã truy cập (biết sau `beforeAll`).
  it.each([
    `${P}/../tokens.json`,
    `${P}/%2e%2e/tokens.json`,
    '@T/../tokens.json',
    '@T/%2e%2e/tokens.json',
    '@T/SCR-01/../../screens.yaml',
    '@T/SCR-01/%2E%2E/%2E%2E/screens.yaml',
    '@T/..%2f..%2fscreens.yaml',
    '@T/SCR-01%5C..%5C..%5Cscreens.yaml',
    '@T/%2fetc%2fpasswd',
    '@T/SCR-01/khong-co.html',
    '@T/../../KHONG-CO/index.html',
    '/prototype/KHONG-CO/~zzzzzzzz.00000000000000000000000000000000/index.html',
  ])('%s (đường dẫn thô) trả 404', async (url) => {
    const r = await raw(url.replace('@T', T));
    expect(r.status).toBe(404);
    expect(r.csp).toContain("default-src 'self'");
    expect(r.body).not.toContain('13699b');
    expect(r.body).not.toContain('screens:');
  });

  it('đường dẫn hợp lệ không có mã và không có phiên: 401, không lộ tệp', async () => {
    for (const url of [`${P}/SCR-01/default.html`, '/prototype/KHONG-CO/index.html']) {
      const r = await raw(url);
      expect(r.status).toBe(401);
      expect(r.body).not.toContain('Bản 1');
    }
  });

  it('URL mã hóa sai bị từ chối', async () => {
    const r = await raw(`${P}/%ZZ`);
    expect(r.status).toBe(400);
  });

  it('chỉ GET và HEAD', async () => {
    const r = await server.app.inject({
      method: 'POST',
      url: `${P}/SCR-01/default.html`,
      headers: { host: '127.0.0.1:4680', origin: 'http://127.0.0.1:4680' },
    });
    expect(r.statusCode).toBe(404);
  });

  it('Host lạ bị chặn như mọi đường khác', async () => {
    const r = await server.app.inject({
      method: 'GET',
      url: `${P}/SCR-01/default.html`,
      headers: { host: 'evil.example:4680' },
    });
    expect(r.statusCode).not.toBe(200);
  });
});

describe('Đăng ký gói giai đoạn 4 vào bộ máy cổng', () => {
  it('cổng 4 chạy 11 CHK-COR và 11 CHK-S4; có bộ thu thập flows và a11y', () => {
    const codes = checksFor(REGISTRY, 4).map((c) => c.code);
    expect(codes.filter((c) => c.startsWith('CHK-COR-'))).toHaveLength(11);
    expect(codes.filter((c) => c.startsWith('CHK-S4-'))).toEqual(
      Array.from({ length: 11 }, (_, i) => `CHK-S4-${String(i + 1).padStart(2, '0')}`),
    );
    expect(neededKinds(REGISTRY, 4).sort()).toEqual(['a11y', 'flows']);
    expect(Object.keys(COLLECTORS)).toEqual(expect.arrayContaining(['a11y', 'flows']));
    expect(stageContext(4)).toEqual({ layers: ['SCR'] });
  });
});
