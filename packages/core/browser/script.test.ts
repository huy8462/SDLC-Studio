import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { playwrightCli, readPlaywrightReport, runUiScript } from './script.js';

const REPO = resolve(import.meta.dirname, '../../..');

describe('báo cáo Playwright Test (TSK-135)', () => {
  it('đạt khi mọi test passed; không đạt lấy lỗi đầu tiên và ảnh chụp', () => {
    const passed = readPlaywrightReport({
      suites: [{ specs: [{ tests: [{ results: [{ status: 'passed', attachments: [] }] }] }] }],
    });
    expect(passed).toEqual({ outcome: 'pass', screenshots: [] });
    const failed = readPlaywrightReport({
      suites: [
        {
          suites: [
            {
              specs: [
                {
                  tests: [
                    {
                      results: [
                        {
                          status: 'failed',
                          error: { message: '\u001b[31mexpect(locator).toBeVisible()\u001b[39m' },
                          attachments: [{ name: 'screenshot', path: '/tmp/a.png' }],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
    expect(failed).toEqual({
      outcome: 'fail',
      message: 'expect(locator).toBeVisible()',
      screenshots: ['/tmp/a.png'],
    });
    expect(readPlaywrightReport({ errors: [{ message: 'SyntaxError' }] })).toMatchObject({
      outcome: 'fail',
      message: 'SyntaxError',
    });
  });

  it('chưa có kịch bản hoặc dự án chưa cài @playwright/test: Chưa chạy', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sdlc ui '));
    try {
      writeFileSync(join(dir, 'a.spec.ts'), '');
      expect(playwrightCli(dir)).toBeUndefined();
      const none = await runUiScript({
        root: dir,
        spec: 'a.spec.ts',
        baseUrl: 'http://x',
        workDir: join(dir, 'w'),
      });
      expect(none).toMatchObject({
        outcome: 'not_run',
        message: 'Dự án chưa cài @playwright/test',
      });
      const missing = await runUiScript({
        root: dir,
        spec: 'b.spec.ts',
        baseUrl: 'http://x',
        workDir: join(dir, 'w'),
      });
      expect(missing).toMatchObject({ outcome: 'not_run', message: 'Chưa có kịch bản' });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe.skipIf(playwrightCli(REPO) === undefined)('chạy kịch bản giao diện thật', () => {
  let server: Server;
  let base: string;
  let dir: string;
  beforeAll(async () => {
    server = createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      // `/phien` trả lại cookie nhận được (kiểm tiêu đề xác thực của môi trường).
      const text = req.url === '/phien' ? (req.headers.cookie ?? 'không có') : 'Xin chào';
      res.end(`<!doctype html><title>SIT</title><h1>${text}</h1>`);
    });
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    // Dự án giả dùng chung node_modules của repo.
    dir = mkdtempSync(join(tmpdir(), 'sdlc ui thật '));
    symlinkSync(join(REPO, 'node_modules'), join(dir, 'node_modules'), 'junction');
    writeFileSync(join(dir, 'package.json'), '{"name":"demo","private":true,"type":"module"}\n');
    mkdirSync(join(dir, 'ui'));
    const spec = (title: string, text: string, at = '/') =>
      `import { test, expect } from '@playwright/test';\n` +
      `test('${title}', async ({ page }) => {\n` +
      `  await page.goto(process.env.BASE_URL + '${at}');\n` +
      `  await expect(page.getByRole('heading')).toHaveText('${text}', { timeout: 2000 });\n` +
      `});\n`;
    writeFileSync(join(dir, 'ui', 'TC-UI-001.spec.ts'), spec('đạt', 'Xin chào'));
    writeFileSync(join(dir, 'ui', 'TC-UI-002.spec.ts'), spec('không đạt', 'Tạm biệt'));
    writeFileSync(
      join(dir, 'ui', 'TC-UI-003.spec.ts'),
      spec('phiên', 'sdlc_session=phien-sit', '/phien'),
    );
  });
  afterAll(async () => {
    server.closeAllConnections();
    await new Promise<void>((r) => server.close(() => r()));
    rmSync(dir, { recursive: true, force: true });
  });

  it('đạt và không đạt, có ảnh chụp, BASE_URL là địa chỉ môi trường', async () => {
    const pass = await runUiScript({
      root: dir,
      spec: 'ui/TC-UI-001.spec.ts',
      baseUrl: base,
      workDir: join(dir, 'w1'),
    });
    expect(pass.outcome, pass.message).toBe('pass');
    expect(pass.screenshots.length).toBeGreaterThan(0);
    const fail = await runUiScript({
      root: dir,
      spec: 'ui/TC-UI-002.spec.ts',
      baseUrl: base,
      workDir: join(dir, 'w2'),
    });
    expect(fail.outcome).toBe('fail');
    expect(fail.message).toContain('Tạm biệt');
    expect(fail.screenshots.length).toBeGreaterThan(0);
    // Tiêu đề xác thực đi qua biến môi trường tới mọi yêu cầu; tệp cấu hình không chứa giá trị.
    const session = await runUiScript({
      root: dir,
      spec: 'ui/TC-UI-003.spec.ts',
      baseUrl: base,
      workDir: join(dir, 'w3'),
      headers: { cookie: 'sdlc_session=phien-sit' },
    });
    expect(session.outcome, session.message).toBe('pass');
    expect(readFileSync(join(dir, 'w3', 'playwright.config.mjs'), 'utf8')).not.toContain(
      'phien-sit',
    );
  }, 180_000);
});
