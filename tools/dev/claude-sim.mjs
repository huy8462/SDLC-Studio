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
// Tệp đầu vào nêu trong chỉ dẫn (dòng "- <đường dẫn tuyệt đối>"): ghi kèm nội dung để kịch bản kiểm đầu
// vào của lần chạy (TC-S5: gói ngữ cảnh, bước, lý do trả lại); tối đa 20000 ký tự mỗi tệp.
const inputFiles = {};
for (const m of input.matchAll(/^- (\/[^\n]+)$/gm)) {
  try {
    inputFiles[m[1]] = readFileSync(m[1], 'utf8').slice(0, 20000);
  } catch {
    // không đọc được thì bỏ qua
  }
}
// Chỉ dẫn hệ thống nạp từ tệp (--append-system-prompt-file) cũng ghi kèm.
const sp = args.indexOf('--append-system-prompt-file');
if (sp >= 0) {
  try {
    inputFiles[args[sp + 1]] = readFileSync(args[sp + 1], 'utf8').slice(0, 20000);
  } catch {
    // không đọc được thì bỏ qua
  }
}
calls.push({
  at: new Date().toISOString(),
  args,
  cwd: process.cwd(),
  input: input.slice(0, 300),
  inputFull: input.slice(0, 20000),
  inputFiles,
  env: Object.keys(process.env).sort(),
  envValues: Object.values(process.env).join('\n').slice(0, 50000),
});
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

// commits: [{message, files: {đường dẫn: nội dung}}]: tác tử code tự commit trên nhánh của TSK (TC-S5);
// với mode "hang" thì commit trước khi treo (TC-S5-011). git: [[tham số], ...]: lệnh git chạy thêm sau đó
// (ví dụ cố cập nhật nhánh chính, TC-S5-012): như Claude Code, lệnh không khớp quyền `--allowedTools`
// (`Bash(git <lệnh con>:*)`) bị từ chối và ghi vào `refused` của lần gọi trong calls.json; lệnh lỗi bỏ qua.
async function doCommits() {
  // Chỉ phiên của tác tử code (chỉ dẫn bắt đầu bằng "Tác tử: code.") commit; phiên review thì không.
  if ((!scenario.commits && !scenario.git) || !/^Tác tử: code\./.test(input)) return;
  const { execFileSync } = await import('node:child_process');
  const g = (a) =>
    execFileSync(
      'git',
      ['-c', 'user.name=Tác tử code', '-c', 'user.email=code@example.invalid', ...a],
      {
        stdio: 'pipe',
        encoding: 'utf8',
      },
    );
  for (const c of scenario.commits ?? []) {
    for (const [rel, content] of Object.entries(c.files ?? {})) {
      const p = join(process.cwd(), rel);
      mkdirSync(dirname(p), { recursive: true });
      writeFileSync(p, content);
    }
    const files = Object.keys(c.files ?? {});
    if (files.length > 0) g(['add', '--', ...files]);
    g(['commit', '-q', '--allow-empty', '-m', c.message]);
  }
  const i = args.indexOf('--allowedTools');
  const allowed = i >= 0 ? String(args[i + 1]).split(',') : [];
  const refused = [];
  for (const a of scenario.git ?? []) {
    if (!allowed.includes(`Bash(git ${a[0]}:*)`)) {
      refused.push({ at: new Date().toISOString(), command: `git ${a.join(' ')}` });
      continue;
    }
    try {
      g(a);
    } catch {
      // lệnh lỗi: bỏ qua
    }
  }
  if (dir && refused.length > 0) {
    const all = read('calls.json', []);
    if (all.length > 0) all[all.length - 1].refused = refused;
    writeFileSync(join(dir, 'calls.json'), JSON.stringify(all));
  }
}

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
    await doCommits();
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
if (scenario.mode !== 'hang') await doCommits();
// units: [{name, files?, append?: {đường dẫn: văn bản nối thêm}, replace?, skipIfExists?: đường dẫn,
// skipIfContains?: [đường dẫn, văn bản]}]: tác tử soạn theo đơn vị (FR-S2-15, FR-S3-14; a5). Mỗi đơn vị ghi
// tệp rồi in dòng `<<unit-done: tên>>` (ranh giới đơn vị, mục 5.6 của DDD-00), chờ `unitDelayMs` (mặc định
// 1500) để bộ điều phối commit đơn vị. Đơn vị đã có trong repo (skipIf...) thì bỏ qua như tác tử soạn tiếp.
// hangAfterUnits: n: treo sau n đơn vị (để bấm Dừng giữa chừng).
if (Array.isArray(scenario.units)) {
  let done = 0;
  const has = (rel, text) => {
    try {
      return readFileSync(join(process.cwd(), rel), 'utf8').includes(text);
    } catch {
      return false;
    }
  };
  for (const u of scenario.units) {
    if (u.skipIfExists && existsSync(join(process.cwd(), u.skipIfExists))) continue;
    if (u.skipIfContains && has(u.skipIfContains[0], u.skipIfContains[1])) continue;
    for (const [rel, content] of Object.entries(u.files ?? {})) {
      const p = join(process.cwd(), rel);
      mkdirSync(dirname(p), { recursive: true });
      writeFileSync(p, content);
    }
    for (const [rel, content] of Object.entries(u.append ?? {})) {
      const p = join(process.cwd(), rel);
      writeFileSync(p, `${existsSync(p) ? readFileSync(p, 'utf8') : ''}${content}`);
    }
    // replace: [[đường dẫn, cũ, mới], ...]: sửa tại chỗ (tác tử viết lại một mục, TC-S2-037, 038).
    for (const [rel, from, to] of u.replace ?? []) {
      const p = join(process.cwd(), rel);
      if (existsSync(p)) writeFileSync(p, readFileSync(p, 'utf8').replace(from, to));
    }
    out({
      type: 'assistant',
      message: { model, content: [{ type: 'text', text: `<<unit-done: ${u.name}>>` }], usage },
    });
    done += 1;
    await sleep(scenario.unitDelayMs ?? 1500);
    if (scenario.hangAfterUnits !== undefined && done >= scenario.hangAfterUnits)
      await sleep(24 * 3600 * 1000);
  }
  // quotaAfterUnits: sau các đơn vị, phiên báo hết hạn mức (TC-AIC-011: lỗi đến sau khi đã commit 2 tệp).
  if (scenario.quotaAfterUnits)
    fail('Claude usage limit reached', { error: 'rate_limit', status: 429 });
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
