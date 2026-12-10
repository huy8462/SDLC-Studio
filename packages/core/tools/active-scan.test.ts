/** `tools.runActiveScan` (API-12; TSK-163): công cụ quét giả ghi báo cáo SARIF. */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { originOf, runActiveScan, zapPlan } from './active-scan.js';
import type { ToolConfig } from './model.js';

const NODE = process.execPath;
const SARIF = JSON.stringify({
  version: '2.1.0',
  runs: [{ results: [{ ruleId: '10038', level: 'warning', message: { text: 'CSP' } }] }],
});

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

/** Repo tạm có công cụ quét giả: ghi SARIF ra `{report}`, chép kế hoạch, rồi ngủ `sleepMs`. */
function repo(sleepMs = 0): string {
  const root = mkdtempSync(path.join(tmpdir(), 'sdlc quét '));
  dirs.push(root);
  writeFileSync(
    path.join(root, 'fake-zap.mjs'),
    [
      "import { copyFileSync, writeFileSync } from 'node:fs';",
      'const [plan, report] = process.argv.slice(2);',
      `writeFileSync(report, ${JSON.stringify(SARIF)});`,
      "copyFileSync(plan, 'plan-seen.yaml');",
      "writeFileSync('env-seen.json', JSON.stringify({ t: process.env.SCAN_TARGET, p: process.env.SCAN_PERMIT }));",
      `await new Promise((r) => setTimeout(r, ${sleepMs}));`,
    ].join('\n'),
  );
  return root;
}

const fake: ToolConfig = {
  checkType: 'active_scan',
  tool: 'zap',
  command: [NODE, 'fake-zap.mjs', '{plan}', '{report}'],
  cwd: '.',
  timeoutSeconds: 600,
  resultMode: 'sarif',
};
const T0 = new Date('2026-12-02T10:00:00Z');
const later = (s: number) => new Date(T0.getTime() + s * 1000).toISOString();

describe('tools.runActiveScan (API-12; TSK-163)', () => {
  it('không có permitId thì từ chối và không chạy công cụ', async () => {
    const root = repo();
    const r = await runActiveScan(
      fake,
      { target: 'http://127.0.0.1:4700', mustStopAt: later(3600) },
      { root, now: () => T0 },
    );
    expect(r.outcome).toBe('refused');
    expect(() => readFileSync(path.join(root, 'plan-seen.yaml'))).toThrow();
  });

  it('kế hoạch khóa vào đúng một nguồn gốc, đầu ra SARIF; quét xong thì completed', async () => {
    const root = repo();
    const r = await runActiveScan(
      fake,
      {
        target: 'http://127.0.0.1:4700/app/x?y=1',
        permitId: 1,
        mustStopAt: new Date(Date.now() + 3_600_000).toISOString(),
      },
      { root },
    );
    expect(r.outcome).toBe('completed');
    expect(r.sarif).toContain('10038');
    const plan = readFileSync(path.join(root, 'plan-seen.yaml'), 'utf8');
    expect(plan).toContain('- http://127.0.0.1:4700');
    expect(plan).toContain('^http://127\\.0\\.0\\.1:4700(/.*)?$');
    expect(plan).toContain('template: sarif-json');
    expect(JSON.parse(readFileSync(path.join(root, 'env-seen.json'), 'utf8'))).toEqual({
      t: 'http://127.0.0.1:4700',
      p: '1',
    });
  });

  it('tới endsAt thì dừng cả cây tiến trình: stopped_at_deadline, phát hiện đã ghi vẫn đọc', async () => {
    const root = repo(10_000);
    const start = Date.now();
    const r = await runActiveScan(
      fake,
      {
        target: 'http://127.0.0.1:4700',
        permitId: 2,
        mustStopAt: new Date(start + 1500).toISOString(),
      },
      { root },
    );
    expect(r.outcome).toBe('stopped_at_deadline');
    expect(r.sarif).toContain('10038');
    expect(Date.now() - start).toBeLessThan(8000);
  });

  it('đã qua endsAt thì không chạy; địa chỉ không phải URL http(s) thì failed', async () => {
    const root = repo();
    const past = await runActiveScan(
      fake,
      { target: 'http://127.0.0.1:4700', permitId: 1, mustStopAt: T0.toISOString() },
      { root, now: () => T0 },
    );
    expect(past.outcome).toBe('stopped_at_deadline');
    const bad = await runActiveScan(
      fake,
      { target: 'ftp://x', permitId: 1, mustStopAt: later(60) },
      { root, now: () => T0 },
    );
    expect(bad.outcome).toBe('failed');
  });

  it('nguồn gốc và kế hoạch', () => {
    expect(originOf('https://a.vn:8443/p')).toBe('https://a.vn:8443');
    expect(originOf('a.vn')).toBeUndefined();
    expect(zapPlan('http://h', '/t/r.json', 0.2)).toContain('maxDuration: 1');
  });
});
