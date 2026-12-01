/**
 * Máy chủ tạm của prototype và hai hàm thu thập `flows`, `a11y` của cổng 4 (TSK-099), trên Chromium
 * thật với dự án mẫu trong repo tạm.
 */
import { request } from 'node:http';

import type { BrowserRunOutput } from '@sdlc-studio/core/browser';
import { buildGateSnapshot, collectForGate, createRegistry, runGate } from '@sdlc-studio/core/gate';
import { FakeClock, ok } from '@sdlc-studio/core/kernel';
import { createTempRepo, TEST_AUTHOR, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { fixtureFiles, screenshotFiles } from './__fixtures__/project.js';
import {
  A11Y_KIND,
  FLOWS_KIND,
  S4_CHECKS,
  type A11yCollected,
  type FlowsCollected,
} from './checks.js';
import {
  a11yCollector,
  cssString,
  flowRunFrom,
  flowsCollector,
  flowSteps,
  mapLimit,
  s4Pack,
} from './pack.js';
import {
  PROTOTYPE_HEADERS,
  prototypeContentType,
  prototypeRest,
  resolvePrototypePath,
  servePrototype,
  type ServedPrototype,
} from './serve.js';

const repos: TempRepo[] = [];
const servers: ServedPrototype[] = [];
afterEach(async () => {
  for (const s of servers.splice(0)) await s.close();
  for (const r of repos.splice(0)) r.dispose();
});

async function repoWith(options: Parameters<typeof fixtureFiles>[0] = {}) {
  const t = await createTempRepo();
  repos.push(t);
  const content = await t.write(fixtureFiles(options));
  return { t, content };
}

/** Gọi máy chủ với đường dẫn nguyên văn (không qua chuẩn hóa URL của `fetch`). */
function raw(
  origin: string,
  path: string,
  method = 'GET',
): Promise<{ status: number; headers: Record<string, unknown>; body: string }> {
  const u = new URL(origin);
  return new Promise((resolve, reject) => {
    const req = request({ host: u.hostname, port: u.port, path, method }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => chunks.push(c));
      res.on('end', () =>
        resolve({
          status: res.statusCode ?? 0,
          headers: res.headers,
          body: Buffer.concat(chunks).toString('utf8'),
        }),
      );
    });
    req.on('error', reject);
    req.end();
  });
}

const clock = new FakeClock(new Date('2026-12-01T08:00:00Z'));

describe('đường dẫn của prototype', () => {
  it('chỉ nhận đường dẫn dưới prototype/; .., ., đoạn rỗng, \\, NUL, %2F bị từ chối', () => {
    expect(resolvePrototypePath('SCR-01/default.html')).toBe('SCR-01/default.html');
    expect(resolvePrototypePath('')).toBe('index.html');
    expect(resolvePrototypePath('SCR-01/')).toBe('SCR-01/index.html');
    expect(resolvePrototypePath('assets/t%E1%BB%87p.css')).toBe('assets/tệp.css');
    for (const bad of [
      '../tokens.json',
      'SCR-01/../../tokens.json',
      '%2e%2e/tokens.json',
      'SCR-01/%2E%2E/x',
      './index.html',
      'SCR-01//default.html',
      'a%5Cb',
      'a%00b',
      '..%2Ftokens.json',
      '%E0%A4%A',
    ])
      expect(resolvePrototypePath(bad), bad).toBeUndefined();
    expect(prototypeRest('/prototype/P-1/SCR-01/a.html?x=1', 'P-1')).toBe('SCR-01/a.html');
    expect(prototypeRest('/prototypes/P-1/a.html', 'P-1')).toBeUndefined();
    expect(prototypeContentType('a/b.CSS')).toBe('text/css; charset=utf-8');
    expect(prototypeContentType('a/b.bin')).toBe('application/octet-stream');
  });
});

describe('máy chủ tạm của prototype', () => {
  it('phục vụ tệp tại commit, CSP chặn mạng và sandbox, không cookie; ngoài prototype/ và .. trả 404', async () => {
    const { t, content } = await repoWith();
    // Sửa trên đầu nhánh sau commit nội dung: máy chủ vẫn trả bản của commit được phục vụ.
    await t.write({ 'docs/UIUX/prototype/SCR-01/default.html': 'bản mới' });
    const served = await servePrototype(t.repo, content, 'P-1');
    if (!served.ok) throw new Error(served.error.code);
    servers.push(served.value);
    expect(served.value.baseUrl).toBe(`${served.value.origin}/prototype/P-1/`);
    const page = await raw(served.value.origin, '/prototype/P-1/SCR-01/default.html');
    expect(page.status).toBe(200);
    expect(page.body).toContain('data-scr="SCR-01"');
    expect(page.headers['content-type']).toBe('text/html; charset=utf-8');
    expect(page.headers['content-security-policy']).toBe(
      "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'; sandbox allow-scripts",
    );
    expect(page.headers['set-cookie']).toBeUndefined();
    expect((await raw(served.value.origin, '/prototype/P-1/')).body).toContain('Mục lục');
    expect((await raw(served.value.origin, '/prototype/P-1/assets/proto.css', 'HEAD')).status).toBe(
      200,
    );
    for (const path of [
      '/prototype/P-1/../tokens.json',
      '/prototype/P-1/%2e%2e/tokens.json',
      '/prototype/P-1/SCR-01/../../screens.yaml',
      '/prototype/P-1/SCR-99/default.html',
      '/prototype/P-2/SCR-01/default.html',
      '/docs/UIUX/tokens.json',
    ]) {
      const r = await raw(served.value.origin, path);
      expect(r.status, path).toBe(404);
      expect(r.headers['content-security-policy'], path).toBe(
        PROTOTYPE_HEADERS['Content-Security-Policy'],
      );
    }
    expect((await raw(served.value.origin, '/prototype/P-1/index.html', 'POST')).status).toBe(405);
  });
});

describe('bước bấm thử một luồng (mục 5.4)', () => {
  const flow = {
    uc: 'UC-1.1',
    nodes: ['SCR-01', 'SCR-02', 'SCR-03'],
    edges: [
      { from: 'SCR-01', to: 'SCR-02', action: 'Tra "cứu"' },
      { from: 'SCR-02', to: 'SCR-03', action: 'Mở' },
    ],
  };

  it('mở trang default của nút đầu; với mỗi cạnh bấm a[data-action] tới đích rồi chờ main[data-scr]', () => {
    expect(flowSteps(flow)).toEqual([
      { action: 'open', value: 'SCR-01/default.html' },
      { action: 'wait', selector: 'main[data-scr="SCR-01"]' },
      { action: 'click', selector: 'a[data-action="Tra \\"cứu\\""][href$="SCR-02/default.html"]' },
      { action: 'wait', selector: 'main[data-scr="SCR-02"]' },
      { action: 'click', selector: 'a[data-action="Mở"][href$="SCR-03/default.html"]' },
      { action: 'wait', selector: 'main[data-scr="SCR-03"]' },
    ]);
    expect(cssString('a\\b')).toBe('"a\\\\b"');
  });

  it('kết quả: cạnh không bấm được theo chỉ số bước; lỗi của browser.run', () => {
    const out = (passed: number): BrowserRunOutput => ({
      images: [],
      a11yViolations: [],
      blocked: [],
      steps: flowSteps(flow)
        .slice(0, passed + 1)
        .map((s, index) => ({
          index,
          action: s.action,
          pass: index < passed,
          url: '',
          ...(index < passed ? {} : { error: 'Timeout 10000ms exceeded', timeout: true }),
        })),
    });
    expect(flowRunFrom(flow, ok({ ...out(6), steps: out(6).steps.slice(0, 6) }))).toEqual({
      uc: 'UC-1.1',
      steps: 2,
      pass: true,
    });
    expect(flowRunFrom(flow, ok(out(4)))).toEqual({
      uc: 'UC-1.1',
      steps: 1,
      pass: false,
      edge: flow.edges[1],
      message: 'Timeout 10000ms exceeded',
    });
    expect(flowRunFrom(flow, ok(out(0)))).toMatchObject({ steps: 0, pass: false });
    expect(flowRunFrom(flow, ok(out(0))).edge).toBeUndefined();
    expect(
      flowRunFrom(flow, {
        ok: false,
        error: { code: 'SYS-02', params: { reason: 'not_allowed' } },
      }),
    ).toEqual({ uc: 'UC-1.1', steps: 0, pass: false, message: 'SYS-02: not_allowed' });
  });

  it('mapLimit giữ thứ tự và giới hạn số lời gọi đồng thời', async () => {
    let active = 0;
    let peak = 0;
    const out = await mapLimit([5, 1, 3, 2], 2, async (n) => {
      peak = Math.max(peak, ++active);
      await new Promise((r) => setTimeout(r, n));
      active--;
      return n * 10;
    });
    expect(out).toEqual([50, 10, 30, 20]);
    expect(peak).toBe(2);
  });
});

describe('hàm thu thập trên Chromium thật', () => {
  it('flows: luồng bấm được; cạnh mất liên kết thì ghi đúng cạnh', async () => {
    const good = await repoWith();
    const r = await flowsCollector({ clock })({
      repo: good.t.repo,
      gate: 4,
      contentCommit: good.content,
    });
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    expect(r.value).toEqual({
      checkedAt: '2026-12-01T08:00:00Z',
      commit: good.content,
      flows: [{ uc: 'UC-1.1', steps: 1, pass: true }],
    } satisfies FlowsCollected);

    const bad = await repoWith({ brokenLink: true });
    const b = await flowsCollector({ clock, stepTimeoutMs: 1500 })({
      repo: bad.t.repo,
      gate: 4,
      contentCommit: bad.content,
    });
    if (!b.ok) throw new Error(JSON.stringify(b.error));
    expect((b.value as FlowsCollected).flows[0]).toMatchObject({
      uc: 'UC-1.1',
      steps: 0,
      pass: false,
      edge: { from: 'SCR-01', to: 'SCR-02', action: 'Tra cứu' },
    });
  });

  it('a11y: axe-core trên mọi cặp (SCR, trạng thái); ảnh thiếu alt là vi phạm critical', async () => {
    const { t, content } = await repoWith({ a11yIssue: true });
    const r = await a11yCollector({ clock })({ repo: t.repo, gate: 4, contentCommit: content });
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    const v = r.value as A11yCollected;
    expect(v.checked).toBe(11);
    expect(v.failed).toEqual([]);
    expect(v.violations.filter((x) => x.impact === 'critical' || x.impact === 'serious')).toEqual([
      {
        scr: 'SCR-02',
        state: 'default',
        rule: 'image-alt',
        impact: 'critical',
        element: 'img',
        commit: content,
      },
    ]);
  });

  it('một trang không mở được ghi ERR-S4-04 cho cặp đó, các cặp khác vẫn chạy; thiếu Chromium thì bước thu thập lỗi', async () => {
    const { t, content } = await repoWith();
    const r = await a11yCollector({
      clock,
      runBrowser: async (job) =>
        job.url.endsWith('SCR-01/empty.html')
          ? { ok: false, error: { code: 'ERR-S4-04', params: { url: job.url, reason: 'timeout' } } }
          : ok({ images: [], a11yViolations: [], steps: [], blocked: [] }),
    })({ repo: t.repo, gate: 4, contentCommit: content });
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    expect((r.value as A11yCollected).failed).toEqual([
      { scr: 'SCR-01', state: 'empty', code: 'ERR-S4-04', message: 'timeout' },
    ]);
    const missing = await flowsCollector({
      clock,
      runBrowser: async () => ({
        ok: false,
        error: { code: 'SYS-07', params: { tool: 'chromium' } },
      }),
    })({ repo: t.repo, gate: 4, contentCommit: content });
    expect(missing.ok ? '' : missing.error.code).toBe('SYS-07');
  });

  it('cổng 4 đầu cuối: bước thu thập rồi CHK-S4-04, CHK-S4-06 đạt trên commit nội dung', async () => {
    const { t, content } = await repoWith();
    await t.write(screenshotFiles(content));
    const registry = createRegistry(S4_CHECKS);
    const done = await collectForGate(
      t.repo,
      4,
      registry,
      s4Pack({ clock }).collectors,
      TEST_AUTHOR,
      {
        clock,
      },
    );
    if (!done.ok) throw new Error(JSON.stringify(done.error));
    expect(done.value.kinds).toEqual([A11Y_KIND, FLOWS_KIND]);
    const snap = await buildGateSnapshot(t.repo, 'HEAD', 4);
    if (!snap.ok) throw new Error(snap.error.code);
    expect(snap.value.contentCommit).toBe(content);
    const rs = runGate(snap.value, { gate: 4, currentPhase: 2, domain: {} }, registry);
    expect(rs.filter((x) => x.violations.length > 0).map((x) => [x.check, x.violations])).toEqual(
      [],
    );
  });
});
