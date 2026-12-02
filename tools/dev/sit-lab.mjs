#!/usr/bin/env node
// Chạy thử kịch bản TC trên môi trường của bộ khung SIT khi đang viết, sửa kịch bản (TSK-153), không ghi
// kết quả vào dự án. Đợt SIT chính thức vẫn chạy qua SCR-60 hoặc `startTestRun` của sản phẩm. Cùng bộ
// diễn giải kịch bản API (`runApiScript`) và bộ chạy kịch bản giao diện (`runUiScript`) của sản phẩm.
//
//   node tools/dev/sit-lab.mjs --url http://127.0.0.1:4690 --headers <headers.json> \
//     --project <repo dự án mẫu> [--out <tệp JSON kết quả>] TC-S1-002 TC-S1-003 ...
//   (thay danh sách TC bằng --all để chạy mọi TC có kịch bản, --from <tệp> để đọc danh sách)
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { runUiScript } from '@sdlc-studio/core/browser';
import { apiScriptPath, parseApiScript, runApiScript, uiScriptPath } from '@sdlc-studio/stage-s6';

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

export async function runOne({ tc, project, url, headers, work }) {
  const api = join(project, apiScriptPath(tc));
  const ui = join(project, uiScriptPath(tc));
  const started = Date.now();
  if (existsSync(api)) {
    const parsed = parseApiScript(readFileSync(api, 'utf8'), tc);
    if (!parsed.ok)
      return { tc, kind: 'api', outcome: 'fail', message: JSON.stringify(parsed.error) };
    // Giống đợt SIT của sản phẩm: thông tin xác thực đọc từ kho bí mật theo `secretRef` của môi trường.
    const env = {
      name: 'sit-studio',
      kind: 'sit',
      address: url,
      isProduction: false,
      secretRef: 'sit-studio',
    };
    const raw = JSON.stringify(headers);
    const secrets = {
      get: async () => ({ ok: true, value: raw }),
      set: async () => ({ ok: true }),
      delete: async () => ({ ok: true, value: false }),
    };
    const r = await runApiScript(env, parsed.value, { secrets });
    const bad = r.steps.find((s) => s.outcome === 'fail');
    return {
      tc,
      kind: 'api',
      outcome: r.outcome,
      ...(bad ? { message: `Bước ${bad.step}: ${bad.message}` } : {}),
      ms: Date.now() - started,
    };
  }
  if (existsSync(ui)) {
    const r = await runUiScript({
      root: project,
      spec: uiScriptPath(tc),
      baseUrl: url,
      workDir: mkdtempSync(join(work, `${tc}-`)),
      headers,
    });
    return {
      tc,
      kind: 'ui',
      outcome: r.outcome,
      ...(r.message ? { message: r.message } : {}),
      screenshots: r.screenshots,
      ms: r.durationMs,
    };
  }
  return { tc, kind: 'none', outcome: 'not_run', message: 'Chưa có kịch bản' };
}

async function main() {
  const url = arg('url', 'http://127.0.0.1:4690');
  const headers = JSON.parse(readFileSync(arg('headers'), 'utf8'));
  const project = resolve(arg('project'));
  let tcs = process.argv
    .slice(2)
    .filter((a, i, all) => /^TC-/.test(a) && !all[i - 1]?.startsWith('--'));
  if (process.argv.includes('--all')) {
    const dir = join(project, 'docs/TEST/scripts');
    tcs = [
      ...readdirSync(join(dir, 'api')).map((f) => f.replace(/\.yaml$/, '')),
      ...readdirSync(join(dir, 'ui')).map((f) => f.replace(/\.spec\.ts$/, '')),
    ].sort();
  }
  const from = arg('from');
  if (from)
    tcs = readFileSync(from, 'utf8')
      .split(/\s+/)
      .filter((x) => /^TC-/.test(x));
  const work = mkdtempSync(join(tmpdir(), 'sit-lab-'));
  const results = [];
  for (const tc of tcs) {
    const r = await runOne({ tc, project, url, headers, work });
    results.push(r);
    const msg = r.message
      ? ` | ${r.message.split('\n').slice(0, 3).join(' / ').slice(0, 300)}`
      : '';
    console.log(
      `${r.outcome === 'pass' ? 'ĐẠT ' : r.outcome === 'fail' ? 'KHÔNG' : 'CHƯA '} ${tc} (${r.kind}, ${r.ms ?? 0} ms)${msg}`,
    );
  }
  const out = arg('out');
  if (out) writeFileSync(out, JSON.stringify(results, null, 1));
  const n = (o) => results.filter((r) => r.outcome === o).length;
  console.log(
    `Tổng ${results.length}: đạt ${n('pass')}, không đạt ${n('fail')}, chưa chạy ${n('not_run')}`,
  );
}

main().catch((e) => {
  console.error(e instanceof Error ? e.stack : e);
  process.exit(1);
});
