/** `tools.runLoad` (API-11; TSK-161): công cụ tải giả ghi tệp tóm tắt dạng k6. */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

import {
  DEFAULT_LOAD_TOOL,
  LOAD_GRACE_SECONDS,
  meetsThreshold,
  readLoadMetric,
  runLoad,
} from './load.js';
import type { ToolConfig } from './model.js';
import type { runTool } from './run.js';

const SUMMARY = readFileSync(
  fileURLToPath(new URL('./__fixtures__/k6-summary.json', import.meta.url)),
  'utf8',
);
const NODE = process.execPath;

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

/** Repo tạm có công cụ tải giả: chép tóm tắt mẫu (giá trị p(95) thay được) và ghi tham số, môi trường. */
function repo(p95: number): string {
  const root = mkdtempSync(path.join(tmpdir(), 'sdlc tải '));
  dirs.push(root);
  const summary = JSON.parse(SUMMARY) as { metrics: Record<string, Record<string, number>> };
  (summary.metrics['http_req_duration'] as Record<string, number>)['p(95)'] = p95;
  writeFileSync(path.join(root, 'summary.json'), JSON.stringify(summary));
  mkdirSync(path.join(root, 'docs/RELEASE/perf'), { recursive: true });
  writeFileSync(path.join(root, 'docs/RELEASE/perf/NFR-09.js'), 'export default function () {}\n');
  writeFileSync(
    path.join(root, 'fake-k6.mjs'),
    [
      "import { copyFileSync, writeFileSync } from 'node:fs';",
      'const [report, ...rest] = process.argv.slice(2);',
      "copyFileSync('summary.json', report);",
      "writeFileSync('seen.json', JSON.stringify({ rest, env: { BASE_URL: process.env.BASE_URL, K6_VUS: process.env.K6_VUS, K6_DURATION: process.env.K6_DURATION } }));",
    ].join('\n'),
  );
  return root;
}

const fake: ToolConfig = {
  checkType: 'load_test',
  tool: 'k6',
  command: [NODE, 'fake-k6.mjs', '{report}', '{script}', '{vus}', '{duration}'],
  cwd: '.',
  timeoutSeconds: 1,
  resultMode: 'exit_code',
};
const INPUT = {
  script: 'docs/RELEASE/perf/NFR-09.js',
  baseUrl: 'http://127.0.0.1:4700',
  vus: 20,
  durationSeconds: 60,
  metric: 'http_req_duration.p(95)',
};

describe('tools.runLoad (API-11; TSK-161)', () => {
  it('tóm tắt có p(95)=1800 ms, ngưỡng 2000 ms thì đạt; 2001 ms thì không đạt', async () => {
    const pass = await runLoad(fake, INPUT, { root: repo(1800) });
    expect(pass.outcome).toBe('measured');
    expect(pass.measured).toBe('1800');
    expect(meetsThreshold(pass.measured ?? '', 'lte', '2000')).toBe(true);
    expect(JSON.parse(pass.summary ?? '{}')).toHaveProperty('metrics.http_req_duration');
    const fail = await runLoad(fake, INPUT, { root: repo(2001) });
    expect(fail.measured).toBe('2001');
    expect(meetsThreshold(fail.measured ?? '', 'lte', '2000')).toBe(false);
  });

  it('truyền kịch bản, số người dùng ảo, thời gian, BASE_URL; thời gian chờ là thời gian chạy cộng 10 phút', async () => {
    const root = repo(1800);
    await runLoad(fake, INPUT, { root });
    const seen = JSON.parse(readFileSync(path.join(root, 'seen.json'), 'utf8')) as {
      rest: string[];
      env: Record<string, string>;
    };
    expect(seen.rest).toEqual(['docs/RELEASE/perf/NFR-09.js', '20', '60s']);
    expect(seen.env).toEqual({ BASE_URL: INPUT.baseUrl, K6_VUS: '20', K6_DURATION: '60s' });
    let timeout = 0;
    const spy = (async (c: ToolConfig) => {
      timeout = c.timeoutSeconds;
      return { tool: 'k6', outcome: 'pass', findings: [], durationMs: 1, output: '' };
    }) as unknown as typeof runTool;
    const none = await runLoad(DEFAULT_LOAD_TOOL, INPUT, { root, run: spy });
    expect(timeout).toBe(60 + LOAD_GRACE_SECONDS);
    expect(none.outcome).toBe('not_run');
    expect(none.reason).toContain('tóm tắt');
  });

  it('công cụ không có, tóm tắt thiếu chỉ số: not_run kèm lý do', async () => {
    const root = repo(1800);
    const missing = await runLoad({ ...fake, command: ['khong-co-k6-xyz', '{report}'] }, INPUT, {
      root,
    });
    expect(missing.outcome).toBe('not_run');
    expect(missing.reason).toContain('khong-co-k6-xyz');
    const noMetric = await runLoad(
      fake,
      { ...INPUT, metric: 'iteration_duration.p(95)' },
      { root },
    );
    expect(noMetric.outcome).toBe('not_run');
    expect(noMetric.summary).toBeDefined();
  });

  it('đọc chỉ số dạng --summary-export và dạng handleSummary; thống kê có dấu chấm', () => {
    expect(readLoadMetric(SUMMARY, 'http_req_duration.p(99.9)')).toBe(2399.1);
    expect(readLoadMetric(SUMMARY, 'http_reqs.rate')).toBe(19.97);
    const handle = JSON.stringify({ metrics: { http_req_duration: { values: { 'p(95)': 950 } } } });
    expect(readLoadMetric(handle, 'http_req_duration.p(95)')).toBe(950);
    expect(readLoadMetric('không phải JSON', 'http_reqs.count')).toBeUndefined();
    expect(readLoadMetric(SUMMARY, 'khongcodaucham')).toBeUndefined();
  });
});
