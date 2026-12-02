#!/usr/bin/env node
/**
 * Phép thử khóa API (TSK-117; tiêu chí 7 của SRS-00; FR-AIC-01, FR-AIC-02, FR-AIC-08). Chạy trên máy
 * có `ANTHROPIC_API_KEY` và Claude Code; xem cách chạy ở `apikey-check.md`.
 *
 *   node tools/dev/apikey-check.mjs [--model <mô hình>] [--price-in <số>] [--price-out <số>]
 *                                   [--currency USD] [--port 4689] [--keep]
 *
 * Các bước, dừng ở bước đầu tiên không đạt:
 *   1. Đọc khóa từ biến môi trường `ANTHROPIC_API_KEY` của máy.
 *   2. Chạy `sdlc serve` riêng (thư mục dữ liệu tạm qua `SDLC_HOME`), lưu kết nối bằng khóa qua API
 *      (`saveConnection`, kèm bảng giá của mô hình) rồi `testConnection`.
 *   3. Tạo repo tạm có một BRD nhỏ, nộp vào cổng 1; tác tử review chạy bằng khóa; đợi kết thúc.
 *   4. `getUsageReport`: chi phí khác 0 theo bảng giá đã cấu hình.
 *   5. Lệnh con trong phiên Claude Code không thấy khóa: chạy phép thử `tools/spikes/claude/apikey-env.mjs`
 *      ở chế độ `fd` (cách lõi đưa khóa từ TSK-112) với Claude Code của máy.
 *
 * Kết quả in ra màn hình và ghi `tools/spikes/claude/results/apikey-check-<hệ điều hành>.json`. Khóa
 * không bao giờ được in hay ghi; chỉ 4 ký tự cuối do máy chủ trả.
 *
 * Lưu ý: khóa được lưu vào kho bí mật của hệ điều hành dưới tên `sdlc-studio/claude/api-key`, cùng
 * chỗ với bản cài đặt thật của máy này (Windows Credential Manager).
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : dflt;
};
const MODEL = opt('--model', 'claude-haiku-5-5');
const PRICE_IN = opt('--price-in', '1');
const PRICE_OUT = opt('--price-out', '5');
const CURRENCY = opt('--currency', 'USD');
const PORT = Number(opt('--port', '4689'));
const KEEP = args.includes('--keep');
const ORIGIN = `http://127.0.0.1:${PORT}`;
const REVIEW_TIMEOUT_MS = 10 * 60_000;

const steps = [];
const startedAt = new Date().toISOString();
let serve;
let work;

function record(step, ok, detail) {
  steps.push({ step, ok, ...detail });
  const mark = ok ? 'ĐẠT' : 'KHÔNG ĐẠT';
  console.log(`Bước ${step}: ${mark}${detail.note ? ` (${detail.note})` : ''}`);
}

function finish(code) {
  const out = path.join(ROOT, 'tools/spikes/claude/results');
  mkdirSync(out, { recursive: true });
  const file = path.join(out, `apikey-check-${process.platform}.json`);
  const passed = steps.length === 5 && steps.every((s) => s.ok);
  writeFileSync(
    file,
    JSON.stringify(
      { startedAt, platform: process.platform, model: MODEL, passed, steps },
      null,
      2,
    ) + '\n',
  );
  console.log(`\n${passed ? 'Phép thử đạt' : 'Phép thử chưa đạt'}. Kết quả: ${file}`);
  serve?.kill();
  if (work && !KEEP) rmSync(work, { recursive: true, force: true });
  process.exit(code);
}

// ---------------------------------------------------------------- bước 1

const key = process.env.ANTHROPIC_API_KEY?.trim();
if (!key) {
  record(1, false, {
    note: 'chưa có biến môi trường ANTHROPIC_API_KEY. Đặt khóa cho máy (Windows: setx ANTHROPIC_API_KEY "<khóa>", mở cửa sổ dòng lệnh mới) rồi chạy lại',
  });
  finish(2);
}
record(1, true, { note: `khóa có ${key.length} ký tự` });

// ---------------------------------------------------------------- bước 2

work = mkdtempSync(path.join(tmpdir(), 'sdlc-apikey-'));
const home = path.join(work, 'home');
mkdirSync(home);
let cookie = '';

async function call(method, url, body, headers = {}) {
  const r = await fetch(`${ORIGIN}/api/v1${url}`, {
    method,
    headers: {
      Origin: ORIGIN,
      ...(cookie ? { Cookie: cookie } : {}),
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await r.text();
  const setCookie = r.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  let json;
  try {
    json = text === '' ? undefined : JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: r.status, body: json };
}

function startServe() {
  return new Promise((resolve, reject) => {
    const env = { ...process.env, SDLC_HOME: home };
    // Máy chủ không cần khóa trong môi trường: khóa đi qua kho bí mật sau bước lưu kết nối.
    delete env.ANTHROPIC_API_KEY;
    serve = spawn(
      process.execPath,
      [path.join(ROOT, 'packages/cli/bin/sdlc.js'), 'serve', '--no-open', '--port', String(PORT)],
      { env, stdio: ['ignore', 'pipe', 'pipe'] },
    );
    let out = '';
    const t = setTimeout(
      () => reject(new Error(`sdlc serve không in địa chỉ sau 60 giây: ${out}`)),
      60_000,
    );
    const onData = (c) => {
      out += c;
      const m = /#token=([A-Za-z0-9_-]+)/.exec(out);
      if (m) {
        clearTimeout(t);
        resolve(m[1]);
      }
    };
    serve.stdout.on('data', onData);
    serve.stderr.on('data', onData);
    serve.on('exit', (code) => reject(new Error(`sdlc serve dừng với mã ${code}: ${out}`)));
  });
}

try {
  const token = await startServe();
  const ex = await call('POST', '/session/exchange', { token });
  if (ex.status >= 400) throw new Error(`exchangeToken ${ex.status}`);
  const setup = await call('POST', '/setup', {
    displayName: 'Phép thử khóa API',
    uiLanguage: 'vi',
  });
  if (setup.status >= 400 && setup.status !== 409) throw new Error(`completeSetup ${setup.status}`);
  const saved = await call('PUT', '/connection', {
    mode: 'api_key',
    apiKey: key,
    models: [MODEL],
    prices: [{ model: MODEL, inputPerMTok: PRICE_IN, outputPerMTok: PRICE_OUT }],
    currency: CURRENCY,
  });
  if (saved.status >= 400) {
    record(2, false, { note: `saveConnection ${saved.status}`, error: saved.body });
    finish(1);
  }
  const tested = await call('POST', '/connection/test');
  const okTest = tested.status < 400 && tested.body?.ok !== false;
  record(2, okTest, {
    note: `saveConnection ${saved.status}, last4 ${saved.body?.last4 ?? '?'}; testConnection ${tested.status}`,
    test: tested.body,
  });
  if (!okTest) finish(1);
} catch (e) {
  record(2, false, { note: String(e instanceof Error ? e.message : e) });
  finish(1);
}

// ---------------------------------------------------------------- bước 3

const BRD = (lang) => `---
sdlc: 1
id: BRD-01
type: BRD
stage: 1
title: Dự án mẫu
language: ${lang}
version: "0.1"
---
# BRD-01. Dự án mẫu

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 01/12/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |

## 1. Mục tiêu

<!-- sdlc:table declares=BO -->
| Mã | Mục tiêu | Chỉ số đo | Ngưỡng |
|---|---|---|---|
| BO-01 | Rút ngắn thời gian lập tài liệu | Số giờ lập một BRD | Dưới 8 giờ |

## 2. Phạm vi

### 2.1. Trong phạm vi

- Lập BRD.

### 2.2. Ngoài phạm vi

- Lập SRS.

## 3. Yêu cầu nghiệp vụ

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | BO | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-COR-01 | Lập BRD theo template | BO-01 | Bắt buộc | 1 |
`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let reviewRun;
try {
  const repo = path.join(work, 'repo');
  mkdirSync(path.join(repo, 'docs/BRD'), { recursive: true });
  writeFileSync(path.join(repo, 'docs/BRD/brd-01.vi.md'), BRD('vi'));
  writeFileSync(path.join(repo, 'docs/BRD/brd-01.en.md'), BRD('en'));
  const git = (...a) => execFileSync('git', a, { cwd: repo, stdio: 'pipe' });
  git('init', '-q', '-b', 'main');
  git('add', '-A');
  git('-c', 'user.name=Huy', '-c', 'user.email=huy@example.invalid', 'commit', '-qm', 'BRD mẫu');
  const created = await call('POST', '/projects', {
    code: 'APIKEY',
    name: 'Phép thử khóa API',
    repoPath: repo,
    riskLevel: 'low',
    domainPack: 'default',
    sourceLanguage: 'vi',
  });
  if (created.status >= 400)
    throw new Error(`createProject ${created.status} ${JSON.stringify(created.body)}`);
  const sub = await call('POST', '/projects/APIKEY/gates/1/submissions', { documents: ['BRD-01'] });
  if (sub.status >= 400 || sub.body?.result !== 'pass')
    throw new Error(`submitToGate ${sub.status} ${JSON.stringify(sub.body).slice(0, 600)}`);
  const begin = Date.now();
  for (;;) {
    const runs = await call('GET', '/projects/APIKEY/runs?stage=1');
    reviewRun = (runs.body ?? []).find((r) => r.agentType === 'review');
    if (reviewRun && reviewRun.outcome !== 'running') break;
    if (reviewRun === undefined && Date.now() - begin > 60_000)
      throw new Error(
        `nộp cổng đạt nhưng tác tử review không khởi động sau 60 giây: ${JSON.stringify(sub.body).slice(0, 400)}`,
      );
    if (Date.now() - begin > REVIEW_TIMEOUT_MS)
      throw new Error('tác tử review chưa kết thúc sau 10 phút');
    await sleep(3000);
  }
  const ok = reviewRun.outcome === 'completed' && reviewRun.connectionMode === 'api_key';
  record(3, ok, {
    note: `lần chạy ${reviewRun.runId}: ${reviewRun.outcome}, ${reviewRun.inputTokens ?? 0} token vào, ${reviewRun.outputTokens ?? 0} token ra, chi phí ${reviewRun.cost ?? '–'} (${reviewRun.costNote ?? '?'})`,
    run: reviewRun,
  });
  if (!ok) finish(1);
} catch (e) {
  record(3, false, { note: String(e instanceof Error ? e.message : e) });
  finish(1);
}

// ---------------------------------------------------------------- bước 4

{
  const report = await call('GET', '/projects/APIKEY/reports/usage');
  const total = report.body?.rows?.at(-1);
  const ok =
    report.status === 200 &&
    typeof report.body?.totalCost === 'string' &&
    Number(report.body.totalCost) > 0;
  record(4, ok, {
    note: `getUsageReport ${report.status}: tổng chi phí ${report.body?.totalCost ?? '–'} ${CURRENCY}, ${total?.runs ?? 0} lần chạy, ${report.body?.unpricedRuns ?? '?'} lần chưa có đơn giá`,
    report: report.body,
  });
  if (!ok) finish(1);
}

// ---------------------------------------------------------------- bước 5

try {
  const out = execFileSync(
    process.execPath,
    [path.join(ROOT, 'tools/spikes/claude/apikey-env.mjs'), '--mode', 'fd'],
    { encoding: 'utf8', timeout: 180_000 },
  );
  const line = out
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('{'))
    .at(-1);
  const r = line ? JSON.parse(line) : undefined;
  const ok =
    r !== undefined && r.toolRan === true && r.childSawKey === false && r.keyReachedApi === true;
  record(5, ok, {
    note: r
      ? `lệnh con chạy: ${r.toolRan}; lệnh con thấy khóa: ${r.childSawKey}; khóa tới API: ${r.keyReachedApi}`
      : 'phép thử apikey-env.mjs không in kết quả',
    spike: r,
  });
  finish(ok ? 0 : 1);
} catch (e) {
  record(5, false, { note: String(e instanceof Error ? e.message : e).slice(0, 600) });
  finish(1);
}
