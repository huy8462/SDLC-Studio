#!/usr/bin/env node
// Bộ giả lập Claude Code cho môi trường SIT (TSK-153; `ket-noi-claude.yaml` mục simulator_cases của bộ
// dữ liệu kiểm thử): thay tiến trình `claude` của hệ thống được kiểm thử, không gọi mô hình. Kịch bản đọc
// ở `$SDLC_SIM_DIR/scenario.json` (bộ khung SIT ghi qua `/__sit/reset` hoặc `/__sit/claude`):
//
//   {mode: "ok"}                         phiên một lượt thành công (mặc định)
//   {mode: "auth"}                        lỗi xác thực (ERR-AIC-02)
//   {mode: "quota"}                       hết hạn mức (ERR-AIC-03)
//   {mode: "bad_model"}                   mô hình không có (ERR-AIC-04)
//   {mode: "transient", count: n}         n lần đầu lỗi tạm thời 529, sau đó thành công
//   {mode: "hang"}                        treo tới khi bị dừng (thời gian chờ, nút Dừng)
//   delayMs: số                           chờ trước khi trả lời
//   files: {"đường/dẫn": "nội dung"}       tệp ghi vào thư mục làm việc trước khi trả lời (đầu ra tác tử)
//   review: [điểm gắn cờ]                 nội dung `review.json` khi phiên là review (mặc định [])
//   model: tên mô hình báo ở dòng init, usage: {input_tokens, output_tokens}
//
// Mỗi lần gọi ghi một dòng vào `$SDLC_SIM_DIR/calls.json` (thời điểm, tham số, thư mục, 300 ký tự đầu của
// chỉ dẫn) để kịch bản kiểm số lần gọi lại và khoảng cách giữa các lần.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const args = process.argv.slice(2);
if (args.includes('--version')) {
  console.log('2.1.332 (Claude Code)');
  process.exit(0);
}
const dir = process.env.SDLC_SIM_DIR ?? '';
const read = (f, d) => {
  try {
    return JSON.parse(readFileSync(join(dir, f), 'utf8'));
  } catch {
    return d;
  }
};
const scenario = read('scenario.json', { mode: 'ok' });
const input = await new Promise((r) => {
  let b = '';
  const t = setTimeout(() => r(b), 2000);
  process.stdin.on('data', (d) => {
    b += d;
  });
  process.stdin.on('end', () => {
    clearTimeout(t);
    r(b);
  });
});
const calls = read('calls.json', []);
calls.push({ at: new Date().toISOString(), args, cwd: process.cwd(), input: input.slice(0, 300) });
if (dir) writeFileSync(join(dir, 'calls.json'), JSON.stringify(calls));

const model = scenario.model ?? 'claude-sonnet-5-5';
const usage = scenario.usage ?? { input_tokens: 5, output_tokens: 1 };
const out = (o) => process.stdout.write(`${JSON.stringify(o)}\n`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
out({ type: 'system', subtype: 'init', model, tools: [], cwd: process.cwd() });
if (scenario.delayMs) await sleep(scenario.delayMs);

const fail = (text, extra = {}) => {
  out({
    type: 'assistant',
    error: extra.error,
    ...(extra.status ? { api_error_status: extra.status } : {}),
    message: { model: '<synthetic>', content: [{ type: 'text', text }] },
  });
  out({
    type: 'result',
    subtype: 'success',
    is_error: true,
    result: text,
    ...(extra.status ? { api_error_status: extra.status } : {}),
    usage: { input_tokens: 0, output_tokens: 0 },
    permission_denials: [],
  });
  process.exit(1);
};

switch (scenario.mode) {
  case 'auth':
    fail('Not logged in · Please run /login', { error: 'authentication_failed', status: 401 });
    break;
  case 'quota':
    fail('Claude usage limit reached', { error: 'rate_limit', status: 429 });
    break;
  case 'bad_model':
    fail(`There's an issue with the selected model (${model}).`, {
      error: 'model_not_found',
      status: 404,
    });
    break;
  case 'transient':
    if (calls.length <= (scenario.count ?? 1))
      fail('API Error: 529 Overloaded', { error: 'overloaded', status: 529 });
    break;
  case 'hang':
    await sleep(24 * 3600 * 1000);
    break;
  default:
    break;
}

for (const [rel, content] of Object.entries(scenario.files ?? {})) {
  const p = join(process.cwd(), rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
}
if (/review\.json/.test(`${input} ${args.join(' ')}`) && !existsSync('review.json'))
  writeFileSync('review.json', JSON.stringify(scenario.review ?? []));
out({ type: 'assistant', message: { model, content: [{ type: 'text', text: 'OK' }], usage } });
out({
  type: 'result',
  subtype: 'success',
  is_error: false,
  result: 'OK',
  usage,
  permission_denials: [],
});
