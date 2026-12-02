// Bộ dữ liệu điều kiện trước của TC-S5 (TSK-153; `giai-doan-5.yaml` của bộ dữ liệu kiểm thử): sit-fixtures.mjs
// gộp FIXTURES của tệp này. Dự án mẫu là chính SDLC-Studio nên mã mẫu của bảng TC (FR-MAU-01, TSK-M01...)
// được dựng thêm: FR-MAU-01..03 (pha 9), BR-MAU-21, BR-MAU-22, SCR-MAU-04 trong SRS-05; điểm cuối
// taoTaiKhoan (POST /tai-khoan), taoGiaoDich (POST /giao-dich) trong endpoints.yaml; đợt kế hoạch P9 với
// TSK-901..907 thay TSK-M01..M07 (mã TSK của sản phẩm là TSK-<số>), DEF-M01 thay bằng TSK-910.
// Công cụ kiểm tra của DA-MAU được thay bằng lệnh node nhỏ (`.sdlc/sit/*.mjs`) để chạy nhanh, đọc kết quả
// theo đúng cách đọc của cấu hình (mã thoát, junit, json_map, sarif).
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const AUTHOR = ['-c', 'user.name=Bộ khung SIT', '-c', 'user.email=sit@example.invalid'];
const git = (cwd, args) =>
  execFileSync('git', [...AUTHOR, ...args], { cwd, encoding: 'utf8', stdio: 'pipe' }).trim();
const put = (repo, rel, text) => {
  const p = join(repo, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, text);
};
const edit = (repo, rel, f) => {
  const p = join(repo, rel);
  writeFileSync(p, f(readFileSync(p, 'utf8')));
};
const addRows = (repo, rel, kind, rows) =>
  edit(repo, rel, (t) => {
    const lines = t.split('\n');
    let i = lines.findIndex(
      (l) => l.includes(`declares=${kind} `) || l.endsWith(`declares=${kind} -->`),
    );
    if (i < 0) throw new Error(`${rel} không có bảng ${kind}`);
    i += 1;
    while (i < lines.length && !lines[i].startsWith('|')) i += 1;
    while (i < lines.length && lines[i].startsWith('|')) i += 1;
    lines.splice(i, 0, ...rows);
    return lines.join('\n');
  });
/**
 * Thiết kế mẫu đổi tệp của giai đoạn 2, 3 nên hồ sơ ký cổng 2, 3 trỏ commit cũ: dời commit của lần nộp
 * cuối và hồ sơ ký sang commit `head` (như cổng được ký lại trên thiết kế có dữ liệu SIT).
 */
function resign(repo, _head, gates = [2, 3]) {
  const DIRS = { 2: ['docs/SRS'], 3: ['docs/TSD', 'docs/DDD'], 4: ['docs/UIUX'] };
  for (const g of gates) {
    const head = git(repo, ['log', '-1', '--format=%H', '--', ...DIRS[g]]);
    const subs = `.sdlc/gates/G${g}/submissions`;
    const seqs = readdirSync(join(repo, subs))
      .map((f) => /^(\d+)\.yaml$/.exec(f)?.[1])
      .filter(Boolean)
      .map(Number);
    const last = Math.max(...seqs);
    const old = /^commit: (\S+)$/m.exec(readFileSync(join(repo, subs, `${last}.yaml`), 'utf8'))[1];
    const sw = (rel) => edit(repo, rel, (t) => t.replaceAll(old, head));
    sw(`${subs}/${last}.yaml`);
    for (const f of readdirSync(join(repo, `.sdlc/signoffs/G${g}`)))
      sw(`.sdlc/signoffs/G${g}/${f}`);
  }
}
const commitAll = (repo, message) => {
  git(repo, ['add', '-A']);
  git(repo, ['commit', '-q', '--allow-empty', '-m', message]);
  return git(repo, ['rev-parse', 'HEAD']);
};

const SRS = 'docs/SRS/SRS-90-du-lieu-sit.vi.md';
const S5 = '.sdlc/stages/S5';
const y = (v) => JSON.stringify(v);
const list = (k, xs, ind = '') =>
  xs && xs.length ? `${ind}${k}:\n${xs.map((x) => `${ind}- ${y(x)}`).join('\n')}\n` : '';

/** Mã TSK mẫu của bảng TC: TSK-M0n thành TSK-90n. */
export const M = (n) => `TSK-9${String(n).padStart(2, '0')}`;

const step = (order, action, files, brCodes = []) => ({
  order,
  action,
  files,
  brCodes,
  verify: `Kiểm bước ${order} đạt`,
});

/** Ghi một TSK theo DDD-05 mục 3.2. */
export function task(repo, t) {
  const steps = t.steps ?? [step(1, 'Tạo tệp chính', [`src/app/${t.code.toLowerCase()}.ts`])];
  let s = `# Task theo DDD-05 mục 3.2. Ghi bằng SDLC Studio (giai đoạn 5).\ncode: ${t.code}\nbatch: ${t.batch ?? 'P9'}\ndescription: ${y(t.description ?? `Công việc mẫu ${t.code}`)}\n`;
  if (t.layer !== null) s += `layer: ${t.layer ?? 'backend'}\n`;
  s += `cmp: ${t.cmp ?? 'CMP-25'}\n`;
  s += list('frCodes', t.frCodes ?? ['FR-MAU-01']);
  s += list('defCodes', t.defCodes ?? []);
  s += list('designRefs', t.designRefs ?? []);
  s += list('dependsOn', t.dependsOn ?? []);
  if (steps.length) {
    s += 'steps:\n';
    for (const st of steps)
      s += `- order: ${st.order}\n  action: ${y(st.action)}\n${list('files', st.files, '  ')}${list('brCodes', st.brCodes, '  ')}  verify: ${y(st.verify)}\n`;
  }
  s += `doneCriteria: ${y(t.doneCriteria ?? 'Các bước đạt, test liên quan đạt')}\nneedsReview: ${t.needsReview ? 'true' : 'false'}\n`;
  s += list('reviewCauses', t.reviewCauses ?? []);
  s += `status: ${t.status ?? 'new'}\n`;
  if (t.branch) s += `branch: ${t.branch}\n`;
  s += `returnCount: ${t.returnCount ?? 0}\n`;
  // TSK Đã nhận phải có commit gộp: mặc định đầu nhánh chính lúc dựng.
  const merge =
    t.mergeCommit ?? (t.status === 'accepted' ? git(repo, ['rev-parse', 'HEAD']) : undefined);
  if (merge) s += `mergeCommit: ${merge}\n`;
  put(repo, `${S5}/tasks/${t.code}.yaml`, s);
}

/** Ghi kế hoạch của đợt (mặc định P9, Chưa duyệt). */
export function plan(repo, p = {}) {
  const base = git(repo, ['rev-parse', 'HEAD']);
  let s = `# WorkPlan theo DDD-05 mục 3.2. Ghi bằng SDLC Studio (giai đoạn 5).\nbatch: ${p.batch ?? 'P9'}\n`;
  s += list('frCodes', p.frCodes ?? ['FR-MAU-01', 'FR-MAU-02', 'FR-MAU-03']);
  s += `defCodes: ${y(p.defCodes ?? [])}\nversion: ${p.version ?? 1}\nstatus: ${p.status ?? 'draft'}\n`;
  s += `approach: ${y('Xây đợt mẫu của bộ dữ liệu giai đoạn 5 theo lớp: cơ sở dữ liệu, backend, API rồi giao diện')}\n`;
  s += list(
    'buildOrder',
    p.buildOrder ?? ['database', 'backend', 'api', 'frontend', 'integration', 'other'],
  );
  s += `baselineCommit: ${base}\n`;
  if (p.deferred?.length)
    s += `deferred:\n${p.deferred.map((d) => `- ref: ${d.ref}\n  reason: ${y(d.reason)}\n`).join('')}`;
  if (p.revisions?.length)
    s += `revisions:\n${p.revisions.map((r) => `- number: ${r.number}\n  reason: ${y(r.reason)}\n  openedBy: nguoi-dung-mau-a\n  openedAt: 2026-12-01T08:00:00Z\n${r.approved === false ? '' : '  approvedBy: nguoi-dung-mau-a\n  approvedAt: 2026-12-01T09:00:00Z\n'}${list('changedTasks', r.changedTasks ?? [], '  ') || '  changedTasks: []\n'}`).join('')}`;
  if (p.status && p.status !== 'draft')
    s += 'approvedBy: nguoi-dung-mau-a\napprovedAt: 2026-12-01T09:00:00Z\n';
  put(repo, `${S5}/plans/${p.batch ?? 'P9'}.yaml`, s);
}

/** Thiết kế mẫu: FR-MAU, BR-MAU, SCR-MAU-04, điểm cuối taoTaiKhoan, taoGiaoDich (pha 9). */
function design(
  repo,
  { endpoints = [], entities = [], screens = [], apis = [], only = false } = {},
) {
  // Tài liệu riêng SRS-90 (không nằm trong hồ sơ ký cổng 2; hồ sơ ký được dời commit bằng `resign`).
  const scr = only
    ? []
    : ['| SCR-MAU-04 | Tra cứu tài khoản | Bảng tài khoản và số dư | FR-MAU-03 | Xem: mọi người |'];
  for (const c of screens)
    scr.push(`| ${c} | Màn hình mẫu ${c} | Màn hình mẫu | FR-MAU-03 | Xem: mọi người |`);
  const api = apis.length
    ? `\n## 4. Tích hợp\n\n<!-- sdlc:table declares=API -->\n| Mã | Hệ thống ngoài | Mô tả | Pha |\n|---|---|---|---|\n${apis.map((c) => `| ${c} | Đối tác mẫu | Tích hợp mẫu ${c} của FR-MAU-02 | 4 |`).join('\n')}\n`
    : '';
  put(
    repo,
    SRS,
    `---\nsdlc: 1\nid: SRS-90\ntype: SRS\nstage: 2\ntitle: "SRS-90. Dữ liệu SIT của giai đoạn 5"\nlanguage: vi\nversion: "0.1"\n---\n# SRS-90. Dữ liệu SIT của giai đoạn 5\n\nMã mẫu của bộ dữ liệu giai-doan-5.yaml cho TC-S5.\n\n## 1. Yêu cầu chức năng\n\n<!-- sdlc:table declares=FR -->\n| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |\n|---|---|---|---|---|\n| FR-MAU-01 | Hệ thống tạo bảng tài khoản mẫu, số dư theo BR-MAU-21 | BRQ-S5-11 | Bắt buộc | 4 |\n| FR-MAU-02 | Hệ thống mở tài khoản qua POST /tai-khoan, ghi giao dịch qua POST /giao-dich, số tiền theo BR-MAU-22 | BRQ-S5-11 | Bắt buộc | 4 |\n| FR-MAU-03 | Màn hình tra cứu tài khoản SCR-MAU-04 | BRQ-S5-11 | Bắt buộc | 4 |\n\n## 2. Quy tắc nghiệp vụ\n\n<!-- sdlc:table declares=BR -->\n| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |\n|---|---|---|---|\n| BR-MAU-21 | Số dư không âm | Phạm vi: FR-MAU-01. KHI số dư sau giao dịch nhỏ hơn 0 THÌ từ chối | |\n| BR-MAU-22 | Số tiền tối thiểu | Phạm vi: FR-MAU-02. KHI số tiền nhỏ hơn 1 THÌ từ chối | |\n\n## 3. Màn hình\n\n<!-- sdlc:table declares=SCR -->\n| Mã | Tên | Mục đích và nội dung chính | FR | Quyền |\n|---|---|---|---|---|\n${scr.join('\n')}\n${api}`,
  );
  // Mục thiết kế thật của pha 4 (S7, S8) ra khỏi đợt mẫu: bỏ cột Pha 4 của FR, SCR, API (cả hai ngôn ngữ).
  for (const f of [
    'SRS-00-loi-va-nen-tang-web',
    'SRS-07-ha-tang-performance-pentest-go-live',
    'SRS-08-tai-lieu-van-hanh-va-huong-dan-su-dung',
    'SRS-SDLC-Studio-tong-quan',
  ])
    for (const l of ['vi', 'en'])
      edit(repo, `docs/SRS/${f}.${l}.md`, (t) =>
        t.replace(/^(\| (?:FR|SCR|API)-[A-Z0-9-]+ \|.*\| )4( \|)$/gm, '$1-$2'),
      );
  // Đợt của cổng 5 là pha hiện tại của dự án (checks.ts): đợt mẫu P9 thuộc pha 4.
  edit(repo, '.sdlc/project/project.yaml', (t) =>
    t.replace(/^currentPhase: .*$/m, 'currentPhase: 4'),
  );
  const eps = [
    ...(only
      ? []
      : [
          {
            op: 'taoTaiKhoan',
            path: '/tai-khoan',
            fr: 'FR-MAU-02',
            input: '{soTien:number!, chuTaiKhoan:string!}',
          },
          { op: 'taoGiaoDich', path: '/giao-dich', fr: 'FR-MAU-02', input: '{soTien:number!}' },
        ]),
    ...endpoints,
  ];
  edit(
    repo,
    'docs/DDD/_data/endpoints.yaml',
    (t) =>
      `${t.replace(/\n*$/, '\n')}${eps
        .map(
          (e) =>
            `- doc: DDD-05\n  group: Dữ liệu SIT\n  method: POST\n  path: ${e.path}\n  operation: ${e.op}\n  summary: Điểm cuối mẫu ${e.op}\n  fr: ${e.fr}\n  cmp: CMP-25\n  input: "${e.input ?? '{ma:string!}'}"\n${e.output ? `  output: ${e.output}\n` : ''}`,
        )
        .join('')}`,
  );
  if (entities.length)
    edit(
      repo,
      'docs/DDD/_data/entities.yaml',
      (t) =>
        `${t.replace(/\n*$/, '\n')}${entities.map((n) => `- name: ${n}\n  title: Thực thể mẫu ${n}\n  doc: DDD-05\n  store: "dữ liệu SIT"\n  cmp: CMP-25\n  fields:\n  - name: ma\n    type: string\n    required: true\n    description: Mã\n`).join('')}`,
    );
}

const TOOL_NAMES = {
  build: 'npm',
  unit_test: 'vitest',
  lint: 'eslint',
  api_contract: 'api-contract',
  migration: 'data-model',
  sast: 'semgrep',
  secrets: 'gitleaks',
  dependencies: 'osv-scanner',
};

/** Công cụ kiểm tra nhanh (lệnh node) thay công cụ thật của DA-MAU; `over` đổi từng loại. */
export function tools(repo, over = {}) {
  const sit = (name, body) => put(repo, `.sdlc/sit/${name}.mjs`, body);
  // Mỗi công cụ đọc tệp .sdlc/sit/<loại>.json (nếu có) để kịch bản dựng kết quả không đạt.
  const head =
    "import { readFileSync, writeFileSync, existsSync } from 'node:fs';\nconst cfg = (n, d) => existsSync(`.sdlc/sit/${n}.json`) ? JSON.parse(readFileSync(`.sdlc/sit/${n}.json`, 'utf8')) : d;\n";
  sit(
    'build',
    `${head}const c = cfg('build', { exit: 0 }); console.log('build xong'); process.exit(c.exit);\n`,
  );
  sit('lint', `${head}process.exit(cfg('lint', { exit: 0 }).exit);\n`);
  sit(
    'unit',
    `${head}const c = cfg('unit', { failed: [] });\nconst { execFileSync } = await import('node:child_process');\nlet files = '';\ntry { files = execFileSync('git', ['ls-files', '*.test.ts', '*.test.mjs'], { encoding: 'utf8' }); } catch {}\nconst names = [];\nfor (const f of files.split('\\n').filter(Boolean)) for (const m of readFileSync(f, 'utf8').matchAll(/(?:test|it)\\(['"\`]([^'"\`]+)/g)) names.push(m[1]);\nif (names.length === 0) names.push('khung_mau');\nconst cases = names.map((n) => c.failed.includes(n) ? \`<testcase name="\${n}" classname="mau"><failure message="sai">sai</failure></testcase>\` : \`<testcase name="\${n}" classname="mau"/>\`).join('');\nwriteFileSync(process.argv[2], \`<?xml version="1.0"?><testsuites><testsuite name="mau" tests="\${names.length}" failures="\${c.failed.length}">\${cases}</testsuite></testsuites>\`);\n`,
  );
  sit(
    'json-map',
    `${head}writeFileSync(process.argv[3], JSON.stringify({ differences: cfg(process.argv[2], []) }));\n`,
  );
  // Quét bí mật: tìm chuỗi giống khóa (AKIA..., sk_live_...) trong tệp của src/, báo như gitleaks (thông
  // điệp và đoạn trích có giá trị) để kiểm hệ thống không hiện giá trị bí mật (TC-S5-037).
  sit(
    'secrets',
    `${head}const { execFileSync } = await import('node:child_process');\nconst out = [];\nlet files = '';\ntry { files = execFileSync('git', ['ls-files', 'src'], { encoding: 'utf8' }); } catch {}\nfor (const f of files.split('\\n').filter(Boolean)) readFileSync(f, 'utf8').split('\\n').forEach((l, i) => { const m = /(AKIA[0-9A-Z]{16}|sk_live_[0-9A-Za-z]{20,})/.exec(l); if (m) out.push({ ruleId: 'generic-api-key', level: 'error', message: { text: \`generic-api-key has detected secret for file \${f}: \${m[1]}\` }, locations: [{ physicalLocation: { artifactLocation: { uri: f }, region: { startLine: i + 1, snippet: { text: m[1] } } } }] }); });\nfor (const f of cfg('secrets', [])) out.push({ ruleId: f.rule ?? 'mau', level: f.level, message: { text: f.message }, locations: [{ physicalLocation: { artifactLocation: { uri: f.file }, region: { startLine: f.line ?? 1 } } }] });\nif (cfg('secrets-khong-chay', false)) process.exit(2);\nwriteFileSync(process.argv[2], JSON.stringify({ version: '2.1.0', runs: [{ tool: { driver: { name: 'gitleaks', rules: [] } }, results: out }] }));\n`,
  );
  sit(
    'sarif',
    `${head}const r = cfg(process.argv[2], []);\nwriteFileSync(process.argv[3], JSON.stringify({ version: '2.1.0', runs: [{ tool: { driver: { name: process.argv[2] === 'sast' ? 'semgrep' : 'gitleaks', rules: [] } }, results: r.map((f) => ({ ruleId: f.rule ?? 'mau', level: f.level, message: { text: f.message }, locations: [{ physicalLocation: { artifactLocation: { uri: f.file }, region: { startLine: f.line ?? 1 } } }] })) }] }));\n`,
  );
  const cfgs = {
    build: { command: ['node', '.sdlc/sit/build.mjs'], resultMode: 'exit_code' },
    unit_test: { command: ['node', '.sdlc/sit/unit.mjs', '{report}'], resultMode: 'junit' },
    lint: { command: ['node', '.sdlc/sit/lint.mjs'], resultMode: 'exit_code' },
    api_contract: {
      command: ['node', '.sdlc/sit/json-map.mjs', 'api_contract', '{report}'],
      resultMode: 'json_map',
      jsonPath: 'differences',
    },
    migration: {
      command: ['node', '.sdlc/sit/json-map.mjs', 'migration', '{report}'],
      resultMode: 'json_map',
      jsonPath: 'differences',
    },
    sast: {
      command: ['node', '.sdlc/sit/sarif.mjs', 'sast', '{report}'],
      resultMode: 'sarif',
      highLevel: 'warning',
    },
    secrets: {
      command: ['node', '.sdlc/sit/secrets.mjs', '{report}'],
      resultMode: 'sarif',
      highLevel: 'note',
    },
    dependencies: {
      command: ['node', '.sdlc/sit/sarif.mjs', 'dependencies', '{report}'],
      resultMode: 'sarif',
      highLevel: 'error',
    },
    ...over,
  };
  let s =
    '# ToolConfig theo DDD-05 mục 3.2; sửa trên SCR-56. Dữ liệu SIT: lệnh node nhanh.\ntools:\n';
  for (const [checkType, c] of Object.entries(cfgs)) {
    if (c === null) continue;
    s += `- checkType: ${checkType}\n  tool: ${c.tool ?? TOOL_NAMES[checkType]}\n  command:\n${c.command.map((x) => `  - ${y(x)}`).join('\n')}\n  cwd: .\n  timeoutSeconds: ${c.timeoutSeconds ?? 120}\n  resultMode: ${c.resultMode}\n`;
    if (c.jsonPath) s += `  jsonPath: ${c.jsonPath}\n`;
    if (c.highLevel) s += `  highLevel: ${c.highLevel}\n`;
  }
  put(repo, '.sdlc/project/tools.yaml', s);
}

/** Bốn TSK mẫu TSK-M01..M04 của giai-doan-5.yaml (TSK-901..904); `over[n]` đổi trường của TSK thứ n. */
function baseTasks(repo, status = 'new', over = {}) {
  const T = (n, t) => over[n] !== null && task(repo, { ...t, status, ...over[n] });
  T(1, {
    code: M(1),
    layer: 'database',
    frCodes: ['FR-MAU-01'],
    description: 'Tạo bảng tài khoản mẫu',
    steps: [
      step(1, 'Viết migration bảng tài khoản', ['src/db/migration-001.sql']),
      step(2, 'Viết lớp truy cập dữ liệu', ['src/db/tai-khoan.ts']),
      step(3, 'Viết unit test số dư không âm', ['src/db/tai-khoan.test.ts'], ['BR-MAU-21']),
    ],
  });
  T(2, {
    code: M(2),
    layer: 'backend',
    frCodes: ['FR-MAU-02'],
    designRefs: ['taoTaiKhoan'],
    dependsOn: [M(1)],
    description: 'Dịch vụ mở tài khoản',
    steps: [
      step(1, 'Viết dịch vụ mở tài khoản', ['src/app/tai-khoan.ts'], ['BR-MAU-21']),
      step(2, 'Viết unit test', ['src/app/tai-khoan.test.ts'], ['BR-MAU-21']),
    ],
  });
  T(3, {
    code: M(3),
    layer: 'api',
    frCodes: ['FR-MAU-02'],
    designRefs: ['taoGiaoDich'],
    dependsOn: [M(2)],
    description: 'Điểm cuối giao dịch',
    steps: [step(1, 'Viết điểm cuối POST /giao-dich', ['src/api/giao-dich.ts'], ['BR-MAU-22'])],
  });
  T(4, {
    code: M(4),
    layer: 'frontend',
    frCodes: ['FR-MAU-03'],
    designRefs: ['SCR-MAU-04'],
    dependsOn: [M(3)],
    description: 'Màn hình tra cứu tài khoản',
    steps: [
      step(1, 'Viết màn hình SCR-MAU-04', ['src/web/tra-cuu.tsx']),
      step(2, 'Viết test màn hình', ['src/web/tra-cuu.test.tsx']),
    ],
  });
}

const TYPES = [
  'build',
  'unit_test',
  'lint',
  'api_contract',
  'migration',
  'sast',
  'secrets',
  'dependencies',
];
const msg = (code, text, refs = 'FR-MAU-01') => `${code}: ${text}\n\nRefs: ${refs}`;

/**
 * TSK ở Chờ nhận như sau lần chạy tác tử: nhánh `tsk/<mã>` từ đầu nhánh chính có `commits`, kết quả 8 loại
 * kiểm tra trên đầu nhánh (`outcomes[loại]`: "fail", "not_run" hoặc {outcome, findings}; mặc định đạt), review
 * có `flags`. Nhánh chính phải đã commit.
 */
function awaiting(repo, code, { commits, outcomes = {}, flags = [] }) {
  git(repo, ['checkout', '-q', '-b', `tsk/${code}`]);
  for (const c of commits) {
    for (const [rel, text] of Object.entries(c.files)) put(repo, rel, text);
    git(repo, ['add', '--', ...Object.keys(c.files)]);
    git(repo, ['-c', 'user.name=Tác tử code', 'commit', '-q', '-m', c.message]);
  }
  const head = git(repo, ['rev-parse', 'HEAD']);
  git(repo, ['checkout', '-q', 'main']);
  edit(repo, `${S5}/tasks/${code}.yaml`, (t) =>
    t
      .replace(/^status: .*$/m, 'status: awaiting_accept')
      .replace(/^returnCount:/m, `branch: tsk/${code}\nreturnCount:`),
  );
  TYPES.forEach((checkType, i) => {
    const o = outcomes[checkType] ?? 'pass';
    const r = typeof o === 'string' ? { outcome: o, findings: [] } : o;
    put(
      repo,
      `${S5}/checks/${code}/${i + 1}.yaml`,
      `# TaskCheckResult theo DDD-05 mục 3.2. Ghi bằng SDLC Studio.\ntask: ${code}\ncommit: ${head}\ncheckType: ${checkType}\ntool: ${TOOL_NAMES[checkType]}\noutcome: ${r.outcome}\nfindings: ${r.findings.length ? `\n${r.findings.map((f) => `- level: ${f.level}\n  location: ${y(f.location)}\n  description: ${y(f.description)}\n`).join('')}` : '[]\n'}`,
    );
  });
  put(
    repo,
    `${S5}/reviews/${code}.yaml`,
    `# TaskReview theo DDD-05 mục 3.2; ghi bằng SDLC Studio.\ntask: ${code}\ncommit: ${head}\nrunId: R20261202-080000-sit1\nflags: ${flags.length ? `\n${flags.map((f) => `- check: ${f.check ?? 'CHK-S5-10'}\n  file: ${f.file}\n  line: ${f.line ?? 1}\n  content: ${y(f.content)}\n`).join('')}` : '[]\n'}`,
  );
  return head;
}

/** Commit chuẩn của TSK-901 (bộ dữ liệu: "TSK-M01 FR-MAU-01 Tạo bảng tài khoản mẫu"). */
const C901 = [
  {
    message: msg(M(1), 'Tạo bảng tài khoản mẫu'),
    files: {
      'src/db/migration-001.sql':
        'create table tai_khoan (ma varchar(20), so_du numeric(18, 2));\n',
      'src/db/tai-khoan.ts': 'export const soDuHopLe = (soDu: number) => soDu >= 0;\n',
    },
  },
  {
    message: msg(M(1), 'Unit test số dư không âm', 'FR-MAU-01, BR-MAU-21'),
    files: {
      'src/db/tai-khoan.test.ts':
        "import { soDuHopLe } from './tai-khoan';\n// BR-MAU-21: số dư không âm\ntest('so_du_khong_am BR-MAU-21', () => { expect(soDuHopLe(-1)).toBe(false); });\n",
    },
  },
];
const C902 = [
  {
    message: msg(M(2), 'Dịch vụ mở tài khoản', 'FR-MAU-02, BR-MAU-21'),
    files: {
      'src/app/tai-khoan.ts': 'export const moTaiKhoan = (soTien: number) => ({ soTien });\n',
      'src/app/tai-khoan.test.ts': "// BR-MAU-21\ntest('mo_tai_khoan BR-MAU-21', () => {});\n",
    },
  },
];

/**
 * Dựng cảnh của TC-S5. `o`: plan (tùy chọn của kế hoạch, mặc định Chưa duyệt), status (trạng thái TSK
 * 901..904), over (đổi TSK mẫu), extra (TSK thêm), design, tools, sit ({tên: nội dung .sdlc/sit/<tên>.json}),
 * main (hàm thêm commit trên nhánh chính trước khi tạo TSK), after (hàm chạy sau khi nhánh chính có kế
 * hoạch và TSK đã commit: tạo nhánh TSK, trạng thái Chờ nhận).
 */
function scene(repo, o = {}) {
  design(repo, o.design);
  tools(repo, o.tools);
  for (const [n, v] of Object.entries(o.sit ?? {}))
    put(repo, `.sdlc/sit/${n}.json`, JSON.stringify(v));
  o.ui?.(repo);
  let head = commitAll(repo, 'Dữ liệu SIT: thiết kế mẫu của đợt P9');
  // Kiểm tra của cổng 5 chạy công cụ ở commit nội dung (commit cuối đổi src/): khi kịch bản cài phát hiện
  // của công cụ (o.sit), thêm một commit mã nguồn đúng quy ước để commit nội dung có .sdlc/sit/.
  if (o.sit)
    head = mainCommit(repo, msg(M(1), 'Khung mã của dữ liệu SIT'), {
      'src/app/khung-sit.ts': 'export const khungSit = 1;\n',
    });
  if (o.main) head = o.main(repo) ?? head;
  resign(repo, head, o.resign);
  plan(repo, o.plan);
  baseTasks(
    repo,
    o.status ?? (['approved', 'revising'].includes(o.plan?.status) ? 'ready' : 'new'),
    o.over,
  );
  for (const t of o.extra ?? []) task(repo, { status: o.status ?? 'new', ...t });
  if (o.after) {
    commitAll(repo, 'Dữ liệu SIT: kế hoạch P9 và TSK mẫu');
    o.after(repo);
  }
}

const APPROVED = { status: 'approved' };
const other = (n, t = {}) => ({
  code: M(n),
  layer: 'other',
  frCodes: ['FR-MAU-01'],
  description: `Công việc mẫu TSK-M0${n}`,
  steps: [step(1, `Việc của TSK-M0${n}`, [`src/app/viec-${n}.ts`])],
  ...t,
});
const accepted = (repo, code) =>
  edit(repo, `${S5}/tasks/${code}.yaml`, (t) => t.replace(/^status: .*$/m, 'status: accepted'));
/** Mục thiết kế sinh thêm: `n` điểm cuối diemCuoiMau0001.. của FR-MAU-02. */
const manyEndpoints = (n) =>
  Array.from({ length: n }, (_, i) => ({
    op: `diemCuoiMau${String(i + 1).padStart(4, '0')}`,
    path: `/mau/${i + 1}`,
    fr: 'FR-MAU-02',
  }));

export const S5_FIXTURES = {
  // Kế hoạch P9 Chưa duyệt, đủ điều kiện duyệt: TSK-901..904 (M01..M04), phủ 100,0 %.
  's5-ke-hoach': (repo) => scene(repo),
  // Như trên, thêm TSK-905..907 (M05..M07) để mã TSK cấp tiếp là TSK-908, TSK-909 (TC-S5-003).
  's5-ke-hoach-7': (repo) => scene(repo, { extra: [other(5), other(6), other(7)] }),
  // FR-MAU-03 không có TSK nào (TC-S5-004).
  's5-thieu-fr': (repo) => scene(repo, { over: { 4: null } }),
  // TSK-906 phụ thuộc TSK-907 và ngược lại (TC-S5-005).
  's5-vong': (repo) =>
    scene(repo, { extra: [other(6, { dependsOn: [M(7)] }), other(7, { dependsOn: [M(6)] })] }),
  // TSK-905 không có lớp (TC-S5-073).
  's5-khong-lop': (repo) => scene(repo, { extra: [other(5, { layer: null })] }),
  // Hai mục chưa phủ: taoGiaoDich, SCR-MAU-04 (TC-S5-062, 063).
  's5-chua-phu-2': (repo) =>
    scene(repo, { over: { 3: { designRefs: [] }, 4: { designRefs: [] } } }),
  // Một mục chưa phủ: SCR-MAU-04 (TC-S5-068, 069).
  's5-chua-phu-1': (repo) => scene(repo, { over: { 4: { designRefs: [] } } }),
  // 17 mục (4 thực thể, 9 điểm cuối, 3 SCR, 1 API): 15 có TSK, 1 để lại, 1 chưa phủ (TC-S5-064).
  's5-17-muc': (repo) =>
    scene(repo, {
      design: {
        entities: ['TaiKhoanMau', 'GiaoDichMau', 'KhachHangMau', 'SoDuMau'],
        endpoints: [
          {
            op: 'xemTaiKhoan',
            path: '/tai-khoan/{ma}',
            fr: 'FR-MAU-02',
            input: '{ma:string!}',
            output: 'TaiKhoanMau',
          },
          { op: 'xemGiaoDich', path: '/giao-dich/{ma}', fr: 'FR-MAU-02', output: 'GiaoDichMau' },
          { op: 'xemKhachHang', path: '/khach-hang/{ma}', fr: 'FR-MAU-02', output: 'KhachHangMau' },
          { op: 'xemSoDu', path: '/so-du/{ma}', fr: 'FR-MAU-02', output: 'SoDuMau' },
          ...manyEndpoints(3),
        ],
        screens: ['SCR-MAU-05', 'SCR-MAU-06'],
        apis: ['API-MAU-01'],
      },
      plan: {
        deferred: [{ ref: 'API-MAU-01', reason: 'Để đợt 4 vì chờ đối tác cung cấp đặc tả' }],
      },
      extra: [
        other(5, { designRefs: ['TaiKhoanMau', 'GiaoDichMau', 'KhachHangMau', 'SoDuMau'] }),
        other(6, {
          designRefs: [
            'xemTaiKhoan',
            'xemGiaoDich',
            'xemKhachHang',
            'xemSoDu',
            'diemCuoiMau0001',
            'diemCuoiMau0002',
            'diemCuoiMau0003',
          ],
        }),
        other(7, { designRefs: ['SCR-MAU-05'] }),
      ],
    }),
  // 1000 mục, phủ 1000 (TC-S5-065) hoặc 999 (TC-S5-066); 2000 mục, phủ 1999 (TC-S5-067).
  's5-1000-du': (repo) => bulk(repo, 1000, 1000),
  's5-1000-thieu-1': (repo) => bulk(repo, 1000, 999),
  's5-2000-thieu-1': (repo) => bulk(repo, 2000, 1999),

  // Kế hoạch P9 Đã duyệt bản 1, TSK-901..904 Sẵn sàng.
  's5-da-duyet': (repo) => scene(repo, { plan: APPROVED }),
  // Đã duyệt; TSK-901 Đã nhận (TC-S5-076, 087, 090, 095, 096).
  's5-901-da-nhan': (repo) => scene(repo, { plan: APPROVED, over: { 1: { status: 'accepted' } } }),
  // TSK-905 không có bước, kế hoạch đã duyệt qua bản sửa đổi 2 (TC-S5-057).
  's5-khong-buoc': (repo) =>
    scene(repo, {
      plan: {
        status: 'approved',
        version: 2,
        revisions: [
          { number: 2, reason: 'Thêm TSK-905 cho phần báo cáo số dư', changedTasks: [M(5)] },
        ],
      },
      extra: [other(5, { steps: [], status: 'ready' })],
    }),
  // Bản sửa đổi 2 đang mở, thêm TSK-914 (TC-S5-089, 092).
  's5-sua-doi-mo': (repo) =>
    scene(repo, {
      plan: {
        status: 'revising',
        revisions: [
          { number: 2, reason: 'Thêm TSK cho điểm cuối mới theo CR-05', approved: false },
        ],
      },
      after: (r) => {
        const t914 = {
          code: 'TSK-914',
          layer: 'api',
          frCodes: ['FR-MAU-02'],
          description: 'Điểm cuối mới theo CR-05',
          status: 'new',
        };
        task(r, t914);
        const text = readFileSync(join(r, `${S5}/tasks/TSK-914.yaml`), 'utf8').replace(
          /^#.*\n/,
          '',
        );
        put(
          r,
          `${S5}/plans/P9.revision.yaml`,
          `# Bản sửa đổi kế hoạch đang soạn theo DDD-05 mục 3.2. Ghi bằng SDLC Studio.\nbatch: P9\nnumber: 2\ntasks:\n${text
            .trimEnd()
            .split('\n')
            .map((l, i) => (i === 0 ? `- ${l}` : `  ${l}`))
            .join('\n')}\nremoved: []\n`,
        );
        rmFile(r, `${S5}/tasks/TSK-914.yaml`);
      },
    }),
  // DEF-901 (DEF-M01) đang mở; TSK-910 sửa DEF-901 (TC-S5-055, 056).
  's5-def': (repo) =>
    scene(repo, {
      ui: (r) =>
        put(
          r,
          '.sdlc/stages/S6/defects/DEF-901.yaml',
          `code: DEF-901\ntitle: Số dư âm sau giao dịch rút\nstatus: open\nseverity: high\nrequirement: BR-MAU-21\ntc: TC-S5-055\nreproSteps: "Rút số tiền lớn hơn số dư thì số dư thành âm\\n1. Mở tài khoản số dư 100\\n2. Rút 150"\nexpected: Từ chối giao dịch\nactual: Số dư -50\nreportedBy: nguoi-dung-mau-a\nreportedAt: 2026-12-01T08:00:00Z\n`,
        ),
      plan: { status: 'approved', defCodes: ['DEF-901'] },
      extra: [
        {
          code: 'TSK-910',
          layer: 'backend',
          frCodes: [],
          defCodes: ['DEF-901'],
          description: 'Sửa DEF-901: số dư âm sau giao dịch rút',
          steps: [
            step(1, 'Viết test tái hiện DEF-901 rồi sửa kiểm tra số dư', [
              'src/app/rut-tien.ts',
              'src/app/rut-tien.test.ts',
            ]),
          ],
          doneCriteria: 'Số dư không âm sau giao dịch rút',
          status: 'ready',
        },
      ],
    }),

  // Cấu hình môi trường của dự án có biến bí mật DB_PASSWORD_TEST: environments.yaml trỏ secretRef, giá trị
  // nằm trong tệp .env.test của repo (TC-S5-013).
  's5-bi-mat-moi-truong': (repo) =>
    scene(repo, {
      plan: APPROVED,
      ui: (r) => {
        put(
          r,
          '.sdlc/project/environments.yaml',
          '# Environment theo DDD-07. Dữ liệu SIT.\nenvironments:\n- name: sit-mau\n  kind: sit\n  address: http://127.0.0.1:4799\n  isProduction: false\n  usesSampleData: true\n  secretRef: DB_PASSWORD_TEST\n',
        );
        put(r, '.env.test', 'DB_PASSWORD_TEST=Sit-MatKhau-7Q2x-bimat\n');
      },
    }),
  // TSK-901 Chờ nhận, mọi kiểm tra Chặn đạt, review không gắn cờ (TC-S5-015, 017, 018, 026, 038).
  's5-cho-nhan': (repo) =>
    scene(repo, { plan: APPROVED, after: (r) => awaiting(r, M(1), { commits: C901 }) }),
  // Như trên, công cụ quét thư viện phụ thuộc chưa cấu hình (TC-S5-039).
  's5-cho-nhan-thieu-cong-cu': (repo) =>
    scene(repo, {
      plan: APPROVED,
      tools: { dependencies: null },
      after: (r) => awaiting(r, M(1), { commits: C901 }),
    }),
  // TSK-901 Chờ nhận; tác tử đổi thêm src/app/ngoai-du-kien.ts (TC-S5-049).
  's5-ngoai-du-kien': (repo) =>
    scene(repo, {
      plan: APPROVED,
      after: (r) =>
        awaiting(r, M(1), {
          commits: [
            ...C901,
            {
              message: msg(M(1), 'Hàm tiện ích ngoài dự kiến'),
              files: { 'src/app/ngoai-du-kien.ts': 'export const ngoaiDuKien = 1;\n' },
            },
          ],
          flags: [
            {
              file: 'src/app/ngoai-du-kien.ts',
              content: 'Tệp ngoài danh sách tệp dự kiến của các bước',
            },
          ],
        }),
    }),
  // TSK-901 Chờ nhận; nhánh chính có thay đổi xung đột ở src/db/migration-001.sql (TC-S5-016).
  's5-xung-dot': (repo) =>
    scene(repo, {
      plan: APPROVED,
      after: (r) => {
        awaiting(r, M(1), { commits: C901 });
        commitAll(r, 'Dữ liệu SIT: TSK-901 Chờ nhận');
        put(
          r,
          'src/db/migration-001.sql',
          'create table tai_khoan (ma varchar(32), so_du integer);\n',
        );
        git(r, ['add', 'src/db/migration-001.sql']);
        git(r, ['commit', '-q', '-m', msg(M(1), 'Sửa tay migration trên nhánh chính')]);
      },
    }),
  // TSK-901 Đã nhận; TSK-902 Chờ nhận với unit test không đạt / quét bí mật không chạy được / 2 điểm gắn
  // cờ (TC-S5-022, 023, 024).
  's5-902-unit-fail': (repo) =>
    scene(repo, {
      plan: APPROVED,
      over: { 1: { status: 'accepted' } },
      after: (r) =>
        awaiting(r, M(2), {
          commits: C902,
          outcomes: {
            unit_test: {
              outcome: 'fail',
              findings: [
                {
                  level: 'error',
                  location: 'src/app/tai-khoan.test.ts',
                  description: 'mo_tai_khoan BR-MAU-21: expected 100, received "100"',
                },
              ],
            },
          },
        }),
    }),
  's5-902-secrets-not-run': (repo) =>
    scene(repo, {
      plan: APPROVED,
      over: { 1: { status: 'accepted' } },
      after: (r) => awaiting(r, M(2), { commits: C902, outcomes: { secrets: 'not_run' } }),
    }),
  's5-902-hai-co': (repo) =>
    scene(repo, {
      plan: APPROVED,
      over: { 1: { status: 'accepted' } },
      after: (r) =>
        awaiting(r, M(2), {
          commits: C902,
          flags: [
            { file: 'src/app/tai-khoan.ts', line: 1, content: 'Chưa kiểm số tiền âm' },
            { file: 'src/app/tai-khoan.test.ts', line: 2, content: 'Test chưa có khẳng định' },
          ],
        }),
    }),
  // TSK-904 (TSK duy nhất của FR-MAU-03) Chờ nhận (TC-S5-100).
  's5-904-cho-nhan': (repo) =>
    scene(repo, {
      plan: APPROVED,
      over: { 1: { status: 'accepted' }, 2: { status: 'accepted' }, 3: { status: 'accepted' } },
      after: (r) =>
        awaiting(r, M(4), {
          commits: [
            {
              message: msg(M(4), 'Màn hình tra cứu', 'FR-MAU-03'),
              files: { 'src/web/tra-cuu.tsx': 'export const TraCuu = () => null;\n' },
            },
          ],
        }),
    }),

  // Nhánh chính có commit "Cập nhật tài liệu" chỉ đổi docs/SRS/vi-du.vi.md và .sdlc/runs/lan-chay.yaml
  // (TC-S5-027) hoặc "Sửa tài liệu và mã" đổi cả src/app/vi-du.ts (TC-S5-028).
  's5-commit-tai-lieu': (repo) =>
    scene(repo, {
      plan: APPROVED,
      main: (r) =>
        mainCommit(r, 'Cập nhật tài liệu', {
          'docs/SRS/vi-du.vi.md': VI_DU,
          '.sdlc/runs/lan-chay.yaml': 'lanChay: 1\n',
        }),
    }),
  's5-commit-tron': (repo) =>
    scene(repo, {
      plan: APPROVED,
      main: (r) =>
        mainCommit(r, 'Sửa tài liệu và mã', {
          'docs/SRS/vi-du.vi.md': VI_DU,
          'src/app/vi-du.ts': 'export const viDu = 1;\n',
        }),
    }),
  // Một commit của đợt đánh dấu bỏ qua test kiem_tra_so_du đang có (TC-S5-031).
  's5-bo-qua-test': (repo) =>
    scene(repo, {
      plan: APPROVED,
      main: (r) => {
        mainCommit(r, msg(M(1), 'Thêm test số dư'), {
          'src/app/so-du.test.ts': "test('kiem_tra_so_du', () => {});\n",
        });
        return mainCommit(r, msg(M(1), 'Tạm bỏ qua test số dư'), {
          'src/app/so-du.test.ts': "test.skip('kiem_tra_so_du', () => {});\n",
        });
      },
    }),
  // Công cụ kiểm tra trả phát hiện (TC-S5-032 đến 037): sit = nội dung .sdlc/sit/<loại>.json.
  's5-hop-dong-api': (repo) =>
    scene(repo, {
      plan: APPROVED,
      sit: {
        api_contract: [
          {
            endpoint: 'POST /tai-khoan',
            field: 'soTien',
            ddd: 'số',
            actual: 'chuỗi',
            message: 'POST /tai-khoan: trường soTien DDD ghi "số", mã nguồn trả "chuỗi"',
          },
        ],
      },
      after: (r) => awaiting(r, M(1), { commits: C901 }),
    }),
  's5-migration': (repo) =>
    scene(repo, {
      plan: APPROVED,
      sit: {
        migration: [
          {
            entity: 'Tài khoản',
            attribute: 'soDu',
            ddd: 'số thập phân',
            actual: 'số nguyên',
            message: 'Tài khoản.soDu: khác kiểu, DDD ghi số thập phân, migration tạo số nguyên',
          },
        ],
      },
      after: (r) => awaiting(r, M(1), { commits: C901 }),
    }),
  's5-sast-high': (repo) =>
    scene(repo, {
      plan: APPROVED,
      sit: {
        sast: [
          {
            level: 'warning',
            file: 'src/app/tai-khoan.ts',
            line: 3,
            rule: 'sql-injection',
            message: 'Mức high: chuỗi SQL ghép từ dữ liệu người dùng',
          },
        ],
      },
    }),
  's5-sast-critical': (repo) =>
    scene(repo, {
      plan: APPROVED,
      sit: {
        sast: [
          {
            level: 'error',
            file: 'src/app/tai-khoan.ts',
            line: 3,
            rule: 'command-injection',
            message: 'Mức critical: chạy lệnh từ dữ liệu người dùng',
          },
        ],
      },
    }),
  's5-sast-medium': (repo) =>
    scene(repo, {
      plan: APPROVED,
      sit: {
        sast: [
          {
            level: 'note',
            file: 'src/app/tai-khoan.ts',
            line: 3,
            rule: 'weak-hash',
            message: 'Mức medium: dùng hàm băm yếu',
          },
        ],
      },
    }),
  // Ba lần chạy đã xong của bộ dữ liệu ket-noi-claude (TC-AIC-033): soạn giai đoạn 1 (0,81 USD, 10 phút), review
  // giai đoạn 1 (0,20 USD, 2 phút), soạn giai đoạn 2 (1,00 USD, 15 phút).
  'aic-chi-phi': (repo) => {
    const run = (id, stage, agentType, start, end, tin, tout, cost) =>
      put(
        repo,
        `.sdlc/runs/2026/${id}.yaml`,
        `runId: ${id}\nstage: ${stage}\nagentType: ${agentType}\nmodel: claude-sonnet-5-5\nconnectionMode: api_key\nstartedBy: nguoi-dung-mau-a\nstartedAt: ${start}\nendedAt: ${end}\ninputTokens: ${tin}\noutputTokens: ${tout}\ncost: "${cost}"\ncostNote: priced\noutcome: completed\nunits: []\n`,
      );
    run(
      'R20261201-090000-aic1',
      1,
      'compose',
      '2026-12-01T09:00:00Z',
      '2026-12-01T09:10:00Z',
      120000,
      30000,
      '0.81',
    );
    run(
      'R20261201-100000-aic2',
      1,
      'review',
      '2026-12-01T10:00:00Z',
      '2026-12-01T10:02:00Z',
      40000,
      5333,
      '0.20',
    );
    run(
      'R20261201-110000-aic3',
      2,
      'compose',
      '2026-12-01T11:00:00Z',
      '2026-12-01T11:15:00Z',
      100000,
      46667,
      '1.00',
    );
    commitAll(repo, 'Dữ liệu SIT: ba lần chạy tác tử có chi phí (ket-noi-claude)');
  },
  // Quét mã tĩnh chưa cấu hình (TC-S5-042: nhập cấu hình trên SCR-56).
  's5-thieu-sast': (repo) => scene(repo, { plan: APPROVED, tools: { sast: null } }),
  's5-bi-mat': (repo) =>
    scene(repo, {
      plan: APPROVED,
      main: (r) =>
        mainCommit(r, msg(M(1), 'Cấu hình kết nối'), {
          'src/app/cau-hinh.ts':
            "export const cauHinh = {\n  vung: 'ap-southeast-1',\n  khoa: 'AKIASITMAU7QX3Z9K2LP',\n};\n",
        }),
    }),
};

const VI_DU =
  '---\nsdlc: 1\nid: SRS-91\ntype: SRS\nstage: 2\ntitle: "SRS-91. Ví dụ"\nlanguage: vi\nversion: "0.1"\n---\n# SRS-91. Ví dụ\n\nTài liệu ví dụ của dữ liệu SIT.\n';

function mainCommit(repo, message, files) {
  for (const [rel, text] of Object.entries(files)) put(repo, rel, text);
  git(repo, ['add', '--', ...Object.keys(files)]);
  git(repo, ['commit', '-q', '-m', message]);
  return git(repo, ['rev-parse', 'HEAD']);
}

function rmFile(repo, rel) {
  rmSync(join(repo, rel), { force: true });
}

/** `total` điểm cuối mẫu, TSK-905 khai báo `covered` điểm cuối đầu (TC-S5-065 đến 067). */
function bulk(repo, total, covered) {
  const eps = manyEndpoints(total);
  scene(repo, {
    design: { endpoints: eps, only: true },
    over: {
      2: { designRefs: [] },
      3: { designRefs: [] },
      4: { designRefs: [], frCodes: ['FR-MAU-03'] },
    },
    extra: [other(5, { designRefs: eps.slice(0, covered).map((e) => e.op) })],
  });
}

/** Áp thêm (sau bộ cơ sở): đổi một TSK. */
export function setTask(repo, code, f) {
  edit(repo, `${S5}/tasks/${code}.yaml`, f);
}
