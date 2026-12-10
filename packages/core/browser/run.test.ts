import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo, Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  axeScriptPath,
  fillValue,
  isAllowedUrl,
  resolveOpenUrl,
  runBrowserJob,
  validateBrowserJob,
  type BrowserJob,
} from './run.js';

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47];
const VIEWPORT = { width: 800, height: 600 };

/** Chiều rộng ghi trong khối IHDR của tệp PNG. */
const pngWidth = (png: Uint8Array): number => Buffer.from(png).readUInt32BE(16);

/** Máy chủ HTTP cục bộ của kiểm thử; `hits` ghi đường dẫn của mọi yêu cầu nhận được. */
interface Site {
  readonly server: Server;
  readonly sockets: Set<Socket>;
  readonly hits: string[];
  origin: string;
}

async function listen(handler: (path: string, res: ServerResponse) => void): Promise<Site> {
  const site: Site = {
    server: createServer((req, res) => {
      site.hits.push(req.url ?? '');
      handler(req.url ?? '/', res);
    }),
    sockets: new Set<Socket>(),
    hits: [],
    origin: '',
  };
  site.server.on('connection', (s) => {
    site.sockets.add(s);
    s.on('close', () => site.sockets.delete(s));
  });
  await new Promise<void>((r) => site.server.listen(0, '127.0.0.1', r));
  site.origin = `http://127.0.0.1:${(site.server.address() as AddressInfo).port}`;
  return site;
}

async function close(site: Site): Promise<void> {
  for (const s of site.sockets) s.destroy();
  await new Promise<void>((r) => site.server.close(() => r()));
}

const page = (body: string, title = 'Trang thử') =>
  `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${title}</title></head><body>${body}</body></html>`;

let app: Site;
let outer: Site;
let outDir: string;

beforeAll(async () => {
  // Máy chủ "bên ngoài": không được nhận yêu cầu nào.
  outer = await listen((_, res) => {
    res.end('x');
  });
  app = await listen((path, res) => {
    const html = (s: string) => {
      res.setHeader('content-type', 'text/html; charset=utf-8');
      res.end(s);
    };
    switch (path) {
      case '/ok.html':
        html(
          page(
            '<main data-scr="SCR-01"><h1>Danh sách</h1>' +
              '<label for="q">Tìm</label><input id="q" type="text">' +
              '<a data-action="Tiếp" href="/next.html">Tiếp</a></main>',
          ),
        );
        return;
      case '/next.html':
        html(
          page(
            '<main data-scr="SCR-02"><h1>Chi tiết</h1><p id="q-copy"></p>' +
              `<img src="http://example.invalid/logo.png" alt="Logo">` +
              `<script>fetch(${JSON.stringify(`${outer.origin}/hit`)}).catch(() => {});</script>` +
              '</main>',
          ),
        );
        return;
      case '/bad.html':
        // Vi phạm cài sẵn: ảnh không có văn bản thay thế (image-alt, mức critical).
        html(page('<main><h1>Lỗi</h1><img id="no-alt" src="/pixel.svg"></main>'));
        return;
      case '/pixel.svg':
        res.setHeader('content-type', 'image/svg+xml');
        res.end('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>');
        return;
      case '/delayed.html':
        html(
          page(
            '<main><h1>Chờ</h1><script>setTimeout(() => {' +
              "const d = document.createElement('div'); d.id = 'late'; d.textContent = 'Xong';" +
              'document.querySelector("main").append(d); }, 300);</script></main>',
          ),
        );
        return;
      case '/redirect.html':
        res.statusCode = 302;
        res.setHeader('location', `${outer.origin}/landing`);
        res.end();
        return;
      case '/to-ok.html':
        res.statusCode = 302;
        res.setHeader('location', '/ok.html');
        res.end();
        return;
      case '/chain.html':
        // Hai bước: đích đầu được phép, đích sau ra ngoài.
        res.statusCode = 301;
        res.setHeader('location', '/redirect.html');
        res.end();
        return;
      case '/slow.html':
        // Không bao giờ trả lời: mở trang phải quá thời gian.
        return;
      default:
        res.statusCode = 404;
        res.end('not found');
    }
  });
  outDir = mkdtempSync(join(tmpdir(), 'sdlc-browser-'));
});

afterAll(async () => {
  await close(app);
  await close(outer);
  rmSync(outDir, { recursive: true, force: true });
});

const allow = () => [app.origin];
const job = (path: string, rest: Partial<BrowserJob> = {}): BrowserJob => ({
  url: `${app.origin}${path}`,
  viewport: VIEWPORT,
  job: 'script',
  ...rest,
});

describe('CMP-19 browser.run: kiểm tra đầu vào (TSK-097)', () => {
  it('giá trị điền thay {{account.username}}, {{account.password}} bằng tài khoản mẫu (TSK-172)', () => {
    const account = { username: 'soan', password: 'mk' };
    expect(fillValue('{{account.username}}', account)).toBe('soan');
    expect(fillValue('a {{account.password}} b', account)).toBe('a mk b');
    expect(fillValue('{{account.username}}', undefined)).toBe('{{account.username}}');
    expect(fillValue('thường', account)).toBe('thường');
  });

  it('so nguồn gốc đủ giao thức, tên máy và cổng', () => {
    const list = ['http://127.0.0.1:4310', 'https://uat.example.vn/'];
    expect(isAllowedUrl('http://127.0.0.1:4310/prototype/a.html', list)).toBe(true);
    expect(isAllowedUrl('https://uat.example.vn/x', list)).toBe(true);
    expect(isAllowedUrl('http://127.0.0.1:4311/', list)).toBe(false);
    expect(isAllowedUrl('http://uat.example.vn/x', list)).toBe(false);
    expect(isAllowedUrl('http://localhost:4310/', list)).toBe(false);
    expect(isAllowedUrl('file:///etc/passwd', list)).toBe(false);
    expect(isAllowedUrl('không phải địa chỉ', list)).toBe(false);
    expect(resolveOpenUrl('http://h:1/p/a.html', '../q/b.html')).toBe('http://h:1/q/b.html');
    expect(resolveOpenUrl('http://h:1/p/a.html')).toBe('http://h:1/p/a.html');
  });

  it('từ chối đầu vào sai bằng SYS-02', () => {
    const base: BrowserJob = { url: 'http://127.0.0.1:1/a', viewport: VIEWPORT, job: 'script' };
    const list = ['http://127.0.0.1:1'];
    expect(validateBrowserJob(base, list).ok).toBe(true);
    // Tài khoản mẫu theo vai trò (TSK-176): tên mục hợp lệ được nhận.
    expect(validateBrowserJob({ ...base, accountRef: 'Người soạn' }, list).ok).toBe(true);
    const bad: [Partial<BrowserJob>, Record<string, string>][] = [
      [{ viewport: { width: 319, height: 600 } }, { field: 'viewport.width' }],
      [{ viewport: { width: 800, height: 2161 } }, { field: 'viewport.height' }],
      [{ url: 'http://10.0.0.1/a' }, { field: 'url', reason: 'not_allowed' }],
      [{ url: 'file:///tmp/a.html' }, { field: 'url', reason: 'invalid' }],
      [{ steps: [{ action: 'click' }] }, { field: 'steps.0.selector' }],
      [{ steps: [{ action: 'fill', selector: '#q' }] }, { field: 'steps.0.value' }],
      [{ steps: [{ action: 'wait', value: 'mãi' }] }, { field: 'steps.0.value' }],
      [
        { steps: [{ action: 'open', value: 'https://example.com/' }] },
        { field: 'steps.0.value', reason: 'not_allowed' },
      ],
      [{ accountRef: ' ' }, { field: 'accountRef', reason: 'invalid' }],
      [{ accountRef: 'x'.repeat(101) }, { field: 'accountRef', reason: 'invalid' }],
    ];
    for (const [patch, params] of bad) {
      const r = validateBrowserJob({ ...base, ...patch }, list);
      expect(r, JSON.stringify(patch)).toMatchObject({
        ok: false,
        error: { code: 'SYS-02', params },
      });
    }
  });

  it('địa chỉ ngoài danh sách bị từ chối trước khi mở trình duyệt', async () => {
    let launched = 0;
    const r = await runBrowserJob(
      { url: `${outer.origin}/x`, viewport: VIEWPORT, job: 'screenshot' },
      {
        allowOrigins: allow(),
        launch: () => {
          launched += 1;
          return Promise.reject(new Error('không được gọi'));
        },
      },
    );
    expect(r).toMatchObject({
      ok: false,
      error: { code: 'SYS-02', params: { reason: 'not_allowed' } },
    });
    expect(launched).toBe(0);
  });

  it('máy chưa có Chromium: SYS-07 gợi ý sdlc setup browsers', async () => {
    const r = await runBrowserJob(job('/ok.html'), {
      allowOrigins: allow(),
      launch: () => Promise.reject(new Error("browserType.launch: Executable doesn't exist at /x")),
    });
    expect(r).toMatchObject({
      ok: false,
      error: { code: 'SYS-07', params: { reason: 'no_browser', hint: 'sdlc setup browsers' } },
    });
  });

  it('axe-core lấy từ gói cài kèm', () => {
    expect(axeScriptPath()).toMatch(/axe-core[\\/]axe\.min\.js$/);
  });
});

describe('CMP-19 browser.run trên Chromium (TSK-097)', () => {
  it('screenshot: ghi ảnh PNG đúng kích thước cửa sổ, kèm hash', async () => {
    const r = await runBrowserJob(job('/ok.html', { job: 'screenshot' }), {
      allowOrigins: allow(),
      outDir,
    });
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    expect(r.value.steps).toEqual([]);
    expect(r.value.images).toHaveLength(1);
    const img = r.value.images[0];
    if (img === undefined) throw new Error('không có ảnh');
    expect([...img.data.slice(0, 4)]).toEqual(PNG_MAGIC);
    expect(pngWidth(img.data)).toBe(VIEWPORT.width);
    expect(img.path).toBe(join(outDir, 'screenshot.png'));
    const onDisk = readFileSync(img.path);
    expect(createHash('sha256').update(onDisk).digest('hex')).toBe(img.hash);
  });

  it('a11y: axe tìm đúng vi phạm cài sẵn, trang sạch không có vi phạm đó', async () => {
    const bad = await runBrowserJob(job('/bad.html', { job: 'a11y' }), { allowOrigins: allow() });
    if (!bad.ok) throw new Error(JSON.stringify(bad.error));
    expect(bad.value.a11yViolations).toContainEqual({
      rule: 'image-alt',
      impact: 'critical',
      target: '#no-alt',
    });
    const good = await runBrowserJob(job('/ok.html', { job: 'a11y' }), { allowOrigins: allow() });
    if (!good.ok) throw new Error(JSON.stringify(good.error));
    expect(
      good.value.a11yViolations.filter((v) => v.impact === 'critical' || v.impact === 'serious'),
    ).toEqual([]);
  });

  it('script: open, fill, click, wait theo luồng; bước có capture trả ảnh và hộp phần tử', async () => {
    const r = await runBrowserJob(
      job('/ok.html', {
        uiLanguage: 'vi',
        steps: [
          { action: 'open' },
          { action: 'fill', selector: '#q', value: 'abc' },
          { action: 'click', selector: 'a[data-action="Tiếp"]', capture: true },
          { action: 'wait', selector: 'main[data-scr="SCR-02"]' },
          { action: 'open', value: '/delayed.html' },
          { action: 'wait', selector: '#late', capture: true },
        ],
      }),
      { allowOrigins: allow() },
    );
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    expect(r.value.steps.map((s) => [s.index, s.action, s.pass])).toEqual([
      [0, 'open', true],
      [1, 'fill', true],
      [2, 'click', true],
      [3, 'wait', true],
      [4, 'open', true],
      [5, 'wait', true],
    ]);
    expect(r.value.steps[3]?.url).toBe(`${app.origin}/next.html`);
    expect(r.value.images.map((i) => [i.path, i.step])).toEqual([
      ['step-3.png', 2],
      ['step-6.png', 5],
    ]);
    for (const img of r.value.images) {
      expect([...img.data.slice(0, 4)]).toEqual(PNG_MAGIC);
      expect(img.box?.width).toBeGreaterThan(0);
      expect(img.box?.height).toBeGreaterThan(0);
    }
  });

  it('bước wait quá thời gian: không đạt, các bước sau không chạy', async () => {
    const r = await runBrowserJob(
      job('/ok.html', {
        steps: [
          { action: 'wait', selector: 'main[data-scr="SCR-01"]' },
          { action: 'wait', selector: '#khong-co' },
          { action: 'click', selector: 'a' },
        ],
      }),
      { allowOrigins: allow(), stepTimeoutMs: 500 },
    );
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    expect(r.value.steps).toHaveLength(2);
    expect(r.value.steps[0]?.pass).toBe(true);
    expect(r.value.steps[1]).toMatchObject({ index: 1, pass: false, timeout: true });
    expect(r.value.steps[1]?.error).toMatch(/500ms/);
  });

  it('chặn mọi yêu cầu ra ngoài danh sách cho phép, kể cả chuyển hướng', async () => {
    outer.hits.length = 0;
    const r = await runBrowserJob(
      job('/next.html', {
        job: 'screenshot',
        steps: [{ action: 'wait', value: '300' }],
      }),
      { allowOrigins: allow() },
    );
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    expect(r.value.blocked).toEqual(
      expect.arrayContaining(['http://example.invalid/logo.png', `${outer.origin}/hit`]),
    );
    const redirect = await runBrowserJob(job('/redirect.html', { job: 'screenshot' }), {
      allowOrigins: allow(),
    });
    expect(redirect).toMatchObject({
      ok: false,
      error: { code: 'ERR-S4-04', params: { url: `${app.origin}/redirect.html` } },
    });
    const chain = await runBrowserJob(job('/chain.html', { job: 'screenshot' }), {
      allowOrigins: allow(),
    });
    expect(chain).toMatchObject({ ok: false, error: { code: 'ERR-S4-04' } });
    expect(outer.hits).toEqual([]);

    // Chuyển hướng trong danh sách cho phép vẫn chạy; trang hiện tại là đích cuối.
    const inside = await runBrowserJob(
      job('/to-ok.html', { steps: [{ action: 'wait', selector: 'main[data-scr="SCR-01"]' }] }),
      { allowOrigins: allow() },
    );
    if (!inside.ok) throw new Error(JSON.stringify(inside.error));
    expect(inside.value.steps[0]).toMatchObject({ pass: true, url: `${app.origin}/ok.html` });
  });

  it('quá thời gian mở trang: ERR-S4-04 gắn đúng trang', async () => {
    const r = await runBrowserJob(job('/slow.html', { job: 'screenshot', ref: 'SCR-09' }), {
      allowOrigins: allow(),
      openTimeoutMs: 1000,
    });
    expect(r).toMatchObject({
      ok: false,
      error: {
        code: 'ERR-S4-04',
        params: { url: `${app.origin}/slow.html`, ref: 'SCR-09', timeout: true },
      },
    });

    const s = await runBrowserJob(
      job('/ok.html', {
        steps: [
          { action: 'open' },
          { action: 'open', value: '/slow.html' },
          { action: 'wait', selector: 'main' },
        ],
      }),
      { allowOrigins: allow(), openTimeoutMs: 1000 },
    );
    if (!s.ok) throw new Error(JSON.stringify(s.error));
    expect(s.value.steps).toEqual([
      { index: 0, action: 'open', pass: true, url: `${app.origin}/ok.html` },
      expect.objectContaining({
        index: 1,
        action: 'open',
        pass: false,
        url: `${app.origin}/slow.html`,
        code: 'ERR-S4-04',
        timeout: true,
      }),
    ]);

    const missing = await runBrowserJob(job('/khong-co.html', { job: 'a11y', ref: 'SCR-10' }), {
      allowOrigins: allow(),
    });
    expect(missing).toMatchObject({
      ok: false,
      error: { code: 'ERR-S4-04', params: { ref: 'SCR-10', timeout: false } },
    });
  });
});
