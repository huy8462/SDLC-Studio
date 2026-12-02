// Bộ dữ liệu điều kiện trước của TC nhóm S6 và S4 (TSK-153): SRS mẫu, bộ TC mẫu (`TC-MAU-*`), đợt chạy
// SIT, DEF, kết quả UAT, biên bản nghiệm thu trên bản build `build-mau-101`, `build-mau-102` theo bộ dữ
// liệu `docs/TEST/_data/test-data/giai-doan-6.yaml`. Mã trong TC đổi theo mẫu mã của hệ thống: DEF-M01 đến
// DEF-M05 là DEF-001 đến DEF-005, `CR-MAU-01` là CR-01. sit-fixtures.mjs nạp tệp này mỗi lần đặt lại. Mã SCR, API, UC theo định dạng của dự án: `SCR-MAU-0n` là SCR-9n, `API-MAU-01` là API-91, `UC-MAU-0n` là UC-90.n.
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';

const git = (cwd, args) =>
  execFileSync(
    'git',
    ['-c', 'user.name=Bộ khung SIT', '-c', 'user.email=sit@example.invalid', ...args],
    { cwd, encoding: 'utf8', stdio: 'pipe' },
  ).trim();

const fs = {
  put(repo, rel, text) {
    mkdirSync(dirname(join(repo, rel)), { recursive: true });
    writeFileSync(join(repo, rel), text);
  },
  edit(repo, rel, f) {
    writeFileSync(join(repo, rel), f(readFileSync(join(repo, rel), 'utf8')));
  },
  rm(repo, rel) {
    rmSync(join(repo, rel), { force: true, recursive: true });
  },
};

const AT = '2026-12-01T08:00:00Z';
const E = 'nguoi-dung-mau-e';

const front = (id, type, stage, title, extra = '') => `---
sdlc: 1
id: ${id}
type: ${type}
stage: ${stage}
title: "${title}"
language: vi
version: "0.1"
${extra}---
# ${title}

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 01/12/2026 | Toàn bộ | Lập | Bộ dữ liệu SIT | 0.1 |
`;

export const SRS_MAU = 'docs/SRS/SRS-MAU-mau.vi.md';
export const TC_MAU = 'docs/TEST/test-case-mau.vi.md';
export const UAT = 'docs/TEST/kich-ban-uat.vi.md';

const srs = () => `${front('SRS-MAU', 'SRS', 2, 'SRS mẫu cho kiểm thử giai đoạn 6')}
## 1. Yêu cầu chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-MAU-01 | Hệ thống cho nhân viên tra cứu khách hàng theo mã | | Bắt buộc | 1 |
| FR-MAU-02 | Hệ thống tính tổng tiền giao dịch trong ngày | | Bắt buộc | 1 |
| FR-MAU-03 | Hệ thống gắn cờ giao dịch có điểm rủi ro cao (BR-MAU-21, BR-MAU-22) | | Bắt buộc | 1 |
| FR-MAU-04 | Hệ thống cho sửa ghi chú giao dịch | | Bắt buộc | 1 |
| FR-MAU-05 | Hệ thống xuất danh sách giao dịch gắn cờ | | Bắt buộc | 1 |

## 2. Quy tắc nghiệp vụ

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-MAU-21 | Gắn cờ theo điểm rủi ro | Phạm vi: FR-MAU-03. KHI điểm rủi ro > 90 THÌ gắn cờ giao dịch | Điểm = A × B ÷ 16,8 làm tròn 1 chữ số |
| BR-MAU-22 | Miễn gắn cờ | Phạm vi: FR-MAU-03. KHI khách hàng thuộc danh sách miễn THÌ không gắn cờ, NGOẠI LỆ khách hàng bị khóa | Giao dịch không gắn cờ |

\`\`\`sdlc-example
br: BR-MAU-21
expression: A × B ÷ 16,8
variables: {A: 39, B: 41}
rounding: half-up
decimals: 1
result: "95,1"
\`\`\`

## 3. Màn hình

<!-- sdlc:table declares=SCR -->
| Mã | Tên | Mục đích và nội dung chính | FR | Quyền | Pha |
|---|---|---|---|---|---|
| SCR-91 | Tra cứu khách hàng | Ô mã khách hàng, nút tra cứu | FR-MAU-01 | Người soạn | 1 |
| SCR-92 | Kết quả tra cứu | Thông tin khách hàng | FR-MAU-01 | Người soạn | 2 |
| SCR-93 | Nhập giao dịch | Biểu mẫu nhập giao dịch | FR-MAU-02 | Người soạn | 1 |
| SCR-94 | Chi tiết giao dịch | Số tiền, mã khách hàng | FR-MAU-02, FR-MAU-04 | Người soạn, Người xem | 1 |

## 4. API

<!-- sdlc:table declares=API -->
| Mã | Tên | Bên gọi | Bên cung cấp | Đặc tả ở | FR | Pha |
|---|---|---|---|---|---|---|
| API-91 | Ghi giao dịch | Kênh giao dịch | Lõi ngân hàng | SRS-MAU mục 4 | FR-MAU-02 | 1 |

## 5. Use case

<!-- sdlc:table declares=UC -->
| Mã | Tên | Tác nhân | Ưu tiên | FR chính |
|---|---|---|---|---|
| UC-90.1 | Tính tổng tiền | Nhân viên | Must Have | FR-MAU-02 |
| UC-90.2 | Tra cứu khách hàng | Nhân viên | Must Have | FR-MAU-01 |
`;

/** TC mẫu: [mã, nguồn, bước, kết quả, loại, cách chạy, dữ liệu]. Mọi TC ưu tiên Bắt buộc. */
const TCS = [
  [
    'TC-MAU-001',
    'FR-MAU-01, SCR-91',
    '1. Mở SCR-91. 2. Tra cứu',
    'Hiện khách hàng',
    'Giao diện',
    'Tự động',
    'Mã = KH01',
  ],
  [
    'TC-MAU-002',
    'FR-MAU-01, API-91',
    '1. Gọi API-91',
    'Trả 200',
    'API',
    'Tự động',
    'soTien = 100, maKhachHang = KH01',
  ],
  [
    'TC-MAU-003',
    'FR-MAU-02',
    '1. Nhập giao dịch thứ nhất. 2. Nhập giao dịch thứ hai. 3. Xem tổng tiền',
    'Tổng tiền đúng',
    'Thuận',
    'Thủ công',
    'Số tiền = 100 và 200',
  ],
  [
    'TC-MAU-004',
    'FR-MAU-02',
    '1. Nhập giao dịch. 2. Xem tổng',
    'Tổng đúng',
    'Thuận',
    'Thủ công',
    'Số tiền = 50',
  ],
  [
    'TC-MAU-005',
    'FR-MAU-02',
    '1. Nhập giao dịch âm. 2. Xem tổng',
    'Báo lỗi',
    'Ngoại lệ',
    'Thủ công',
    'Số tiền = -1',
  ],
  ['TC-MAU-006', 'BR-MAU-21', '1. Tính điểm', '95,1', 'Ví dụ số', 'Tự động', 'A = 39, B = 41'],
  ['TC-MAU-007', 'BR-MAU-21', '1. Tính điểm 91', 'Gắn cờ', 'Biên', 'Tự động', 'Điểm = 91'],
  ['TC-MAU-008', 'BR-MAU-21', '1. Tính điểm 90', 'Không gắn cờ', 'Biên', 'Tự động', 'Điểm = 90'],
  [
    'TC-MAU-009',
    'BR-MAU-21, FR-MAU-03',
    '1. Tính điểm 95',
    'Gắn cờ',
    'Thuận',
    'Tự động',
    'Điểm = 95',
  ],
  [
    'TC-MAU-010',
    'BR-MAU-22, FR-MAU-04',
    '1. Khách hàng miễn',
    'Không gắn cờ',
    'Thuận',
    'Tự động',
    'Khách hàng = miễn',
  ],
  [
    'TC-MAU-011',
    'BR-MAU-22',
    '1. Khách hàng miễn bị khóa',
    'Gắn cờ',
    'Ngoại lệ',
    'Tự động',
    'Khách hàng = khóa',
  ],
];

const tcDoc = (
  rows = TCS,
) => `${front('TEST-TC-MAU', 'TEST', 6, 'Test case mẫu', 'template: test-cases@1\n')}
## 1. Test case

<!-- sdlc:table declares=TC -->
| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |
|---|---|---|---|---|---|---|---|---|
${rows.map(([c, s, st, ex, k, run, d]) => `| ${c} | ${s} | Dữ liệu mẫu | ${d} | ${st} | ${ex} | ${k} | ${run} | Bắt buộc |`).join('\n')}
`;

const UAT_MAU = `
## 90. Mẫu

### UC-90.1 Tính tổng tiền

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Mở màn hình nhập giao dịch | Thấy biểu mẫu | FR-MAU-02 |
| 2 | Nhập giao dịch 100 | Giao dịch được ghi | FR-MAU-02 |
| 3 | Xem tổng tiền | Tổng tiền 100 | FR-MAU-02 |
| 4 | Xuất danh sách | Có tệp | FR-MAU-05 |

### UC-90.2 Tra cứu khách hàng

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Mở tra cứu | Thấy ô mã | FR-MAU-01 |
| 2 | Nhập mã KH01 | Mã hợp lệ | FR-MAU-01 |
| 3 | Bấm tra cứu | Hiện khách hàng | FR-MAU-01 |
| 4 | Xem chi tiết | Hiện số tiền | FR-MAU-04 |
`;

const y = (v, ind = '') => {
  if (Array.isArray(v))
    return v.length === 0
      ? ' []'
      : `\n${v.map((x) => `${ind}- ${y(x, `${ind}  `).replace(/^\n\s*/, '')}`).join('\n')}`;
  if (v !== null && typeof v === 'object')
    return `\n${Object.entries(v)
      .filter(([, x]) => x !== undefined)
      .map(([k, x]) => `${ind}${k}:${typeof x === 'object' ? y(x, `${ind}  `) : ` ${y(x)}`}`)
      .join('\n')}`;
  return typeof v === 'string' ? JSON.stringify(v) : String(v);
};
const yaml = (o) => `${y(o).replace(/^\n/, '')}\n`;

const put = (repo, _ctx, rel, text) => fs.put(repo, rel, text);

/** Kết quả TC: `[mã, kết quả]` (pass, fail; fail ghi bước 2 Không đạt). */
const result = (build, [tc, outcome, manual = false]) => ({
  tc,
  build,
  outcome,
  steps:
    outcome === 'not_run'
      ? []
      : outcome === 'pass'
        ? [{ step: 1, outcome: 'pass' }]
        : [
            { step: 1, outcome: 'pass' },
            { step: 2, outcome: 'fail', message: 'Tổng tiền hiển thị sai' },
          ],
  manual,
});

export function sitRun(repo, ctx, seq, build, rows, extra = {}) {
  put(
    repo,
    ctx,
    `.sdlc/stages/S6/runs/SIT-${String(seq).padStart(3, '0')}.yaml`,
    yaml({
      seq,
      build,
      environment: 'sit-mau',
      runBy: 'nguoi-dung-mau-a',
      startedAt: AT,
      endedAt: '2026-12-01T08:10:00Z',
      results: rows.map((r) => result(build, r)),
      ...extra,
    }),
  );
}

const SEV = { critical: 'critical', high: 'high', medium: 'medium', low: 'low' };
export function defect(repo, ctx, n, d) {
  const code = `DEF-${String(n).padStart(3, '0')}`;
  put(
    repo,
    ctx,
    `.sdlc/stages/S6/defects/${code}.yaml`,
    yaml({
      code,
      tc: d.tc,
      requirement: d.requirement,
      outOfScope: d.outOfScope ?? false,
      crCode: d.crCode,
      build: d.build ?? 'build-mau-101',
      severity: SEV[d.severity ?? 'high'],
      reproSteps:
        d.reproSteps ?? '1. Nhập giao dịch thứ nhất. 2. Nhập giao dịch thứ hai. 3. Xem tổng tiền',
      status: d.status ?? 'new',
      source: 'sit',
      decisionReason: d.decisionReason,
      decidedBy: d.decidedBy,
      fixBuild: d.fixBuild,
      history: d.history ?? [{ at: AT, by: 'nguoi-dung-mau-a', from: '', to: 'new' }],
    }),
  );
}

const CR01 = `code: CR-01\ntitle: Bổ sung yêu cầu xuất báo cáo\ndescription: Đề xuất bổ sung yêu cầu theo DEF ngoài yêu cầu\nchangedCodes:\n- FR-MAU-05\ncreatedBy: nguoi-dung-mau-a\ncreatedAt: ${AT}\nimpact: []\nsystemImpact: []\n`;

/** Mọi TC Bắt buộc của các bảng TC trong docs/TEST (cho CHK-S6-03 đạt). */
export function mandatoryTcs(repo) {
  const dir = join(repo, 'docs/TEST');
  const out = [];
  for (const f of readdirSync(dir).filter((n) => /^test-case-.*\.vi\.md$/.test(n)))
    for (const l of readFileSync(join(dir, f), 'utf8').split('\n')) {
      const m = /^\| (TC-[A-Z0-9]+-\d+) \|.*\| Bắt buộc \|\s*$/.exec(l);
      if (m) out.push(m[1]);
    }
  return out;
}

const hist = (...to) =>
  to.map((t, i) => ({
    at: `2026-12-01T${String(8 + i).padStart(2, '0')}:00:00Z`,
    by: 'nguoi-dung-mau-a',
    from: i === 0 ? '' : to[i - 1],
    to: t,
  }));

const en = (t) =>
  t.replace('language: vi\n', `language: en\ntranslationOf: ${/^id: (.*)$/m.exec(t)[1]}\n`);
const base = (repo, ctx) => {
  put(repo, ctx, SRS_MAU, srs());
  put(repo, ctx, SRS_MAU.replace('.vi.md', '.en.md'), en(srs()));
  put(repo, ctx, TC_MAU, tcDoc());
  put(repo, ctx, TC_MAU.replace('.vi.md', '.en.md'), en(tcDoc()));
  fs.edit(repo, UAT, (t) =>
    t.replace('\n## Bảng ghi nhận thay đổi', `${UAT_MAU}\n## Bảng ghi nhận thay đổi`),
  );
  put(repo, ctx, '.sdlc/cr/CR-01.yaml', CR01);
  // Môi trường SIT cục bộ `sit-mau` (máy chủ giả lập của bộ khung) cho đợt chạy và chạy lại.
  addEnv(repo);
  // SRS mẫu thuộc bộ tài liệu đã ký của cổng 2: commit riêng SRS mẫu, rồi lần nộp 1 và hồ sơ ký của cổng 2
  // ghi commit đó và thêm SRS-MAU, để cổng 2 vẫn Đã ký và giai đoạn 6 vẫn mở.
  git(repo, ['add', 'docs/SRS']);
  git(repo, ['commit', '-q', '-m', 'Dữ liệu SIT: SRS mẫu']);
  const head = git(repo, ['rev-parse', 'HEAD']);
  for (const f of [
    '.sdlc/gates/G2/submissions/1.yaml',
    ...readdirSync(join(repo, '.sdlc/signoffs/G2')).map((n) => `.sdlc/signoffs/G2/${n}`),
  ])
    fs.edit(repo, f, (t) =>
      t
        .replace(/^commit: .*$/m, `commit: ${head}`)
        .replace('documents:\n', 'documents:\n- docId: SRS-MAU\n  version: "0.1"\n'),
    );
};

/** Lần chạy chuẩn trên build-mau-101: BR-MAU-21 có 4 TC, 3 Đạt 1 Không đạt; TC-MAU-003 Không đạt. */
const run101 = (repo, ctx) =>
  sitRun(repo, ctx, 1, 'build-mau-101', [
    ['TC-MAU-003', 'fail', true],
    ['TC-MAU-006', 'pass'],
    ['TC-MAU-007', 'pass'],
    ['TC-MAU-008', 'pass'],
    ['TC-MAU-009', 'fail'],
  ]);

export const FIXTURES_S46 = {
  // SRS mẫu, bộ TC mẫu, UC-90.1, UC-90.2, CR-01; FR-MAU-05 không có TC.
  's6-mau': base,
  // + đợt chạy SIT-001 trên build-mau-101.
  's6-chay-101': run101,
  // TC ví dụ số ghi B = 42 (TC-S6-005).
  's6-vi-du-sai': (repo) =>
    fs.edit(repo, TC_MAU, (t) => t.replace('A = 39, B = 41', 'A = 39, B = 42')),
  // Tệp dữ liệu kiểm thử sửa tay: thư điện tử tên miền thật, bỏ sample: true (TC-S6-008).
  's6-du-lieu-sai': (repo, ctx) =>
    put(
      repo,
      ctx,
      'docs/TEST/_data/test-data/bo-du-lieu-sai.yaml',
      'description: Bộ dữ liệu sửa tay\nkhach_hang:\n  - ten: Nguyen Van An\n    email: nguyen.van.an@gmail.com\n',
    ),
  // DEF mẫu theo giai-doan-6.yaml. DEF-001 (M01) Cao Mới; DEF-002 (M02) Trung bình Mới.
  's6-def-moi': (repo, ctx) => {
    defect(repo, ctx, 1, { tc: 'TC-MAU-003', requirement: 'FR-MAU-02', severity: 'high' });
    defect(repo, ctx, 2, { requirement: 'FR-MAU-02', severity: 'medium' });
  },
  // DEF-001 Cao ở Đang sửa.
  's6-def-dang-sua': (repo, ctx) =>
    defect(repo, ctx, 1, {
      tc: 'TC-MAU-003',
      requirement: 'FR-MAU-02',
      severity: 'high',
      status: 'fixing',
      history: hist('new', 'fixing'),
    }),
  // DEF-001 Cao ở Chờ kiểm thử lại với build-mau-102.
  's6-def-cho-kt-lai': (repo, ctx) =>
    defect(repo, ctx, 1, {
      tc: 'TC-MAU-003',
      requirement: 'FR-MAU-02',
      severity: 'high',
      status: 'awaiting_retest',
      fixBuild: 'build-mau-102',
      history: hist('new', 'fixing', 'awaiting_retest'),
    }),
  // TC-MAU-003 Đạt trên build-mau-101 (SIT-002) (TC-S6-056, 088).
  's6-003-dat-101': (repo, ctx) =>
    sitRun(repo, ctx, 2, 'build-mau-101', [['TC-MAU-003', 'pass', true]]),
  // Đợt SIT-003 trên build-mau-102 chỉ chạy TC-MAU-006: build-mau-102 đã khai báo, TC-MAU-003 chưa chạy trên đó (TC-S6-088).
  's6-102-khong-003': (repo, ctx) =>
    sitRun(repo, ctx, 3, 'build-mau-102', [['TC-MAU-006', 'pass']]),
  // TC-MAU-003 Đạt trên build-mau-102 (SIT-003) (TC-S6-057).
  's6-003-dat-102': (repo, ctx) =>
    sitRun(repo, ctx, 3, 'build-mau-102', [['TC-MAU-003', 'pass', true]]),
  // DEF-002 sửa tay: bỏ mã yêu cầu và mã CR (TC-S6-035).
  's6-def-002-sai': (repo, ctx) => defect(repo, ctx, 2, { severity: 'medium', outOfScope: false }),
  // DEF-004 Hoãn, bỏ người quyết định (TC-S6-052).
  's6-def-004-hoan-thieu': (repo, ctx) =>
    defect(repo, ctx, 4, {
      requirement: 'FR-MAU-01',
      severity: 'medium',
      status: 'deferred',
      decisionReason: 'Chuyển sang đợt sau theo quyết định ký cổng 6',
      history: hist('new', 'deferred'),
    }),
  // TC-S6-063: DEF-001 Cao Đã đóng; DEF-003 Nghiêm trọng Không phải lỗi; DEF-002 Trung bình Mới.
  's6-uat-mo': (repo, ctx) => {
    defect(repo, ctx, 1, {
      tc: 'TC-MAU-003',
      requirement: 'FR-MAU-02',
      severity: 'high',
      status: 'closed',
      fixBuild: 'build-mau-102',
      history: hist('new', 'fixing', 'awaiting_retest', 'closed'),
    });
    defect(repo, ctx, 2, { requirement: 'FR-MAU-02', severity: 'medium' });
    defect(repo, ctx, 3, {
      requirement: 'FR-MAU-01',
      severity: 'critical',
      status: 'not_a_defect',
      decisionReason: 'Đúng thiết kế hiện tại của màn hình',
      decidedBy: E,
      history: hist('new', 'not_a_defect'),
    });
  },
  // DEF-005 Nghiêm trọng ở Hoãn (TC-S6-064).
  's6-def-005-hoan': (repo, ctx) =>
    defect(repo, ctx, 5, {
      requirement: 'FR-MAU-01',
      severity: 'critical',
      status: 'deferred',
      decisionReason: 'Chuyển sang đợt sau theo quyết định ký cổng 6',
      decidedBy: E,
      history: hist('new', 'deferred'),
    }),
  // DEF-001 Cao ở Hoãn, người quyết định E (TC-S6-075).
  's6-def-001-hoan': (repo, ctx) =>
    defect(repo, ctx, 1, {
      tc: 'TC-MAU-003',
      requirement: 'FR-MAU-02',
      severity: 'high',
      status: 'deferred',
      decisionReason: 'Chuyển sang đợt sau theo quyết định ký cổng 6',
      decidedBy: E,
      history: hist('new', 'fixing', 'deferred'),
    }),
  // UC-90.1 4 bước Đạt trên build-mau-101 (TC-S6-069).
  's6-uat-101': (repo, ctx) =>
    put(
      repo,
      ctx,
      '.sdlc/stages/S6/uat/UC-90.1-build-mau-101.yaml',
      yaml({
        uc: 'UC-90.1',
        build: 'build-mau-101',
        steps: [1, 2, 3, 4].map((step) => ({ step, outcome: 'pass' })),
        recordedBy: E,
        recordedAt: AT,
      }),
    ),
  // Mọi TC Bắt buộc Đạt trên build-mau-101 (SIT-004) (TC-S6-070).
  's6-bat-buoc-101': (repo, ctx) =>
    sitRun(
      repo,
      ctx,
      4,
      'build-mau-101',
      mandatoryTcs(repo).map((tc) => [tc, 'pass']),
    ),
  // Bộ TC chưa duyệt (TC-S6-072).
  's6-tc-chua-duyet': (repo) => fs.rm(repo, '.sdlc/stages/S6/tc-approval.yaml'),
};

// ------------------------------------------------------------------ Môi trường và kịch bản của đợt SIT
/** Địa chỉ máy chủ giả lập của bộ khung đang chạy (cổng bộ khung + 2). */
export function mockAddress() {
  const i = process.argv.indexOf('--port');
  return `http://127.0.0.1:${Number(i >= 0 ? process.argv[i + 1] : 4690) + 2}`;
}
const apiScript = (tc, path) =>
  `tc: ${tc}\nsteps:\n  - method: GET\n    path: ${path}\n    headers: {Accept: text/plain}\n    expect: {status: 200}\n`;
const uiScript = (tc) =>
  `import { test, expect } from '@playwright/test';\n\ntest('${tc} Tra cứu khách hàng', async ({ page }) => {\n  await page.goto('/ok');\n  await expect(page.locator('body')).toContainText('ok');\n});\n`;
const addEnv = (repo, extra = '') =>
  fs.edit(repo, '.sdlc/project/environments.yaml', (t) =>
    // Đặt sit-mau đầu danh sách: chạy lại khi DEF sang Chờ kiểm thử lại dùng môi trường SIT đầu tiên.
    t.replace(
      'environments:\n',
      `environments:\n  - name: sit-mau\n    kind: sit\n    address: ${mockAddress()}\n    isProduction: false\n    usesSampleData: true\n${extra}`,
    ),
  );
const addTcRows = (repo, rows) =>
  fs.edit(
    repo,
    TC_MAU,
    (t) =>
      `${t.trimEnd()}\n${rows.map(([c, s, k, run]) => `| ${c} | ${s} | Dữ liệu mẫu | Mã = KH01 | 1. Gọi API | Trả 200 | ${k} | ${run} | Bắt buộc |`).join('\n')}\n`,
  );

Object.assign(FIXTURES_S46, {
  // Môi trường `sit-mau` là máy chủ giả lập; TC-MAU-001 có kịch bản giao diện, TC-MAU-002 kịch bản API.
  's6-moi-truong': (repo) => {
    // Kịch bản giao diện cần @playwright/test trong repo dự án (runUiScript): dùng chung node_modules của
    // repo dự án mẫu, không commit.
    // Chỉ kịch bản của TC mẫu: bỏ kịch bản của bộ TC thật trong repo (đợt chạy trên SCR-60 chạy cả bộ).
    fs.rm(repo, 'docs/TEST/scripts');
    const nm = '/tmp/claude-0/duan-work/node_modules';
    if (existsSync(nm) && !existsSync(join(repo, 'node_modules'))) {
      symlinkSync(nm, join(repo, 'node_modules'));
      appendFileSync(join(repo, '.git/info/exclude'), '\nnode_modules\n');
    }
    fs.put(repo, 'docs/TEST/scripts/ui/TC-MAU-001.spec.ts', uiScript('TC-MAU-001'));
    fs.put(repo, 'docs/TEST/scripts/api/TC-MAU-002.yaml', apiScript('TC-MAU-002', '/ok'));
  },
  // 10 TC API TC-MAU-101 đến 110; từ TC thứ 5 môi trường đóng kết nối (TC-S6-017).
  's6-10-api': (repo) => {
    const codes = Array.from({ length: 10 }, (_, i) => `TC-MAU-${101 + i}`);
    addTcRows(
      repo,
      codes.map((c) => [c, 'FR-MAU-04', 'API', 'Tự động']),
    );
    codes.forEach((c, i) =>
      fs.put(repo, `docs/TEST/scripts/api/${c}.yaml`, apiScript(c, i < 4 ? '/ok' : '/ngat')),
    );
  },
  // TC-MAU-002 gọi điểm cuối trả lời sau 35 giây (TC-S6-018).
  's6-cham': (repo) =>
    fs.put(repo, 'docs/TEST/scripts/api/TC-MAU-002.yaml', apiScript('TC-MAU-002', '/cham-35')),
});

const uat = (uc, build, n) =>
  yaml({
    uc,
    build,
    steps: Array.from({ length: n }, (_, i) => ({ step: i + 1, outcome: 'pass' })),
    recordedBy: E,
    recordedAt: AT,
  });

Object.assign(FIXTURES_S46, {
  // BR-MAU-21 chỉ còn 2 TC (TC-MAU-006, 007), dưới số tối thiểu 3 (TC-S6-002).
  's6-br21-2tc': (repo) =>
    fs.edit(repo, TC_MAU, (t) =>
      t
        .replace('| TC-MAU-008 | BR-MAU-21 |', '| TC-MAU-008 | FR-MAU-03 |')
        .replace('| TC-MAU-009 | BR-MAU-21, FR-MAU-03 |', '| TC-MAU-009 | FR-MAU-03 |'),
    ),
  // 200 TC đã chạy trên build-mau-101, 188 Đạt (TC-S6-022).
  's6-200': (repo) =>
    sitRun(
      repo,
      null,
      1,
      'build-mau-101',
      mandatoryTcs(repo)
        .slice(0, 200)
        .map((tc, i) => [tc, i < 188 ? 'pass' : 'fail']),
    ),
  // 3 TC đã chạy (2 Đạt), 5 TC Chưa chạy trên build-mau-101 (TC-S6-023).
  's6-3-2': (repo) =>
    sitRun(repo, null, 1, 'build-mau-101', [
      ['TC-MAU-006', 'pass'],
      ['TC-MAU-007', 'pass'],
      ['TC-MAU-008', 'fail'],
      ['TC-MAU-003', 'not_run', true],
      ['TC-MAU-004', 'not_run', true],
      ['TC-MAU-005', 'not_run', true],
      ['TC-MAU-010', 'not_run'],
      ['TC-MAU-011', 'not_run'],
    ]),
  // Đợt SIT-001 trên build-mau-101: TC-MAU-003 thủ công chờ nhập (TC-S6-024, 025).
  's6-cho-nhap': (repo) =>
    sitRun(repo, null, 1, 'build-mau-101', [['TC-MAU-003', 'not_run', true]]),
  // UAT trên build-mau-102: UC-90.1 đủ 4 bước Đạt, UC-90.2 chỉ có bước 1 đến 3 (TC-S6-076).
  's6-uat-102-thieu': (repo) => {
    fs.put(
      repo,
      '.sdlc/stages/S6/uat/UC-90.1-build-mau-102.yaml',
      uat('UC-90.1', 'build-mau-102', 4),
    );
    fs.put(
      repo,
      '.sdlc/stages/S6/uat/UC-90.2-build-mau-102.yaml',
      uat('UC-90.2', 'build-mau-102', 3),
    );
  },
  // UAT xong trên build-mau-102: UC-90.1, UC-90.2 đủ 4 bước Đạt (TC-S6-075).
  's6-uat-102': (repo) => {
    fs.put(
      repo,
      '.sdlc/stages/S6/uat/UC-90.1-build-mau-102.yaml',
      uat('UC-90.1', 'build-mau-102', 4),
    );
    fs.put(
      repo,
      '.sdlc/stages/S6/uat/UC-90.2-build-mau-102.yaml',
      uat('UC-90.2', 'build-mau-102', 4),
    );
  },
  // Mọi TC Bắt buộc Đạt trên build-mau-102 (SIT-005) (TC-S6-070 bước 2).
  's6-bat-buoc-102': (repo) =>
    sitRun(
      repo,
      null,
      5,
      'build-mau-102',
      mandatoryTcs(repo).map((tc) => [tc, 'pass']),
    ),
});

// ------------------------------------------------------------------ Giai đoạn 4
Object.assign(FIXTURES_S46, {
  // Bộ quy chuẩn giao diện chưa duyệt: bỏ bản ghi duyệt (TC-S4-004, 005).
  's4-quy-chuan-chua-duyet': (repo) => fs.rm(repo, '.sdlc/stages/S4/tokens-approval.yaml'),
});

// ------------------------------------------------------------------ Giai đoạn 4, tác tử a6 (TSK-153)
// Mã SCR, UC của TC S4 đổi sang mã thật của prototype dự án mẫu (xem /tmp/claude-0/m42/out/a6-notes.md):
// `SCR-MAU-04` (2 mức quyền, 6 trạng thái) là SCR-06; luồng `UC-MAU-01` là UC-1.1 (SCR-02, SCR-03, SCR-04).
const UIUX = 'docs/UIUX';
const PROTO = `${UIUX}/prototype`;
/** Bỏ các dòng thiết kế của `scr` (mọi trạng thái hoặc một trạng thái) khỏi `screens.yaml`. */
const dropDesign = (repo, scr, state) =>
  fs.edit(repo, `${UIUX}/screens.yaml`, (t) =>
    t
      .replace(/\n {2}- scr: (\S+)\n {4}state: (\S+)\n(?: {4}.*\n)*/g, (m, s, st) =>
        s === scr && (state === undefined || st === state) ? '\n' : m,
      )
      .replace(/\n\n+/g, '\n'),
  );
const editProto = (repo, rel, from, to) =>
  fs.edit(repo, `${PROTO}/${rel}`, (t) => {
    if (!t.includes(from)) throw new Error(`${rel}: không thấy «${from}»`);
    return t.replace(from, to);
  });
/** Kết quả kiểm tra khả năng truy cập (công cụ giả lập) có một vi phạm của SCR-01 ở mức `impact`. */
const a11yWith = (repo, impact) => {
  const rel = '.sdlc/stages/S4/collected/a11y.yaml';
  const commit = /^commit: (\S+)$/m.exec(readFileSync(join(repo, rel), 'utf8'))[1];
  const v = {
    scr: 'SCR-01',
    state: 'default',
    rule: 'color-contrast',
    impact,
    element: 'main a.btn.primary',
    commit,
  };
  const at = '2026-12-02T08:00:00Z';
  fs.put(
    repo,
    rel,
    yaml({
      kind: 'a11y',
      commit,
      at,
      result: { checkedAt: at, commit, checked: 384, violations: [v], failed: [] },
    }),
  );
  const sum = { critical: 0, serious: 0, moderate: 0, minor: 0, [impact]: 1 };
  fs.put(
    repo,
    `.sdlc/stages/S4/a11y/${commit.slice(0, 7)}.yaml`,
    yaml({ checkedAt: at, commit, checked: 384, summary: sum, violations: [v] }),
  );
};
Object.assign(FIXTURES_S46, {
  // Ảnh chụp PNG của trạng thái S4 lưu trong git khác tệp trên đĩa (chuẩn hóa xuống dòng trước khi có
  // `*.png binary`), cây làm việc luôn "đã sửa": chuẩn hóa lại để tác tử sửa màn hình không bị loại
  // vì các tệp ảnh ngoài phạm vi (TC-S4-034, 035).
  // Nguyên nhân: `.sdlc/.gitattributes` của dự án mẫu là bản đầu (`* text eol=lf`, chưa có `*.png binary`,
  // xem SDLC_GITATTRIBUTES_CONTENT của lõi, TSK-148); sửa bằng một commit như ghi chú của lõi.
  's4-png-sach': (repo) => {
    fs.put(
      repo,
      '.sdlc/.gitattributes',
      `* text eol=lf\n${['png', 'jpg', 'jpeg', 'gif', 'webp', 'pdf', 'docx', 'xlsx', 'zip', 'gz'].map((x) => `*.${x} binary`).join('\n')}\n`,
    );
    git(repo, ['add', '--renormalize', '.sdlc']);
  },
  // SCR-06 thiếu thiết kế trạng thái rỗng (TC-S4-011).
  's4-thieu-rong': (repo) => {
    fs.rm(repo, `${PROTO}/SCR-06/empty.html`);
    dropDesign(repo, 'SCR-06', 'empty');
  },
  // SCR-55 (pha 3 = pha hiện tại) và SCR-65 (pha 4) không có màn hình trong prototype (TC-S4-014).
  's4-pha': (repo) => {
    for (const s of ['SCR-55', 'SCR-65']) {
      fs.rm(repo, `${PROTO}/${s}`);
      dropDesign(repo, s);
    }
  },
  // Thiết kế mặc định của SCR-60 có thêm trường "Ghi chú" ngoài bảng trường của SRS (TC-S4-015).
  's4-truong-thua': (repo) =>
    editProto(
      repo,
      'SCR-60/default.html',
      '<div class="field" data-field="Môi trường">',
      '<div class="field" data-field="Ghi chú"><label for="f9">Ghi chú</label><input id="f9" type="text" value=""></div><div class="field" data-field="Môi trường">',
    ),
  // Thiết kế mặc định của SCR-60 chỉ có trường "Bản build" (TC-S4-016).
  's4-truong-thieu': (repo) =>
    editProto(
      repo,
      'SCR-60/default.html',
      '<div class="field" data-field="Môi trường">',
      '<div class="field">',
    ),
  // Hai tệp màn hình lạ trong prototype (TC-S4-018).
  's4-tep-la': (repo) => {
    const page = (main) =>
      `<!doctype html>\n<html lang="vi">\n<head>\n<meta charset="utf-8">\n<title>Màn hình lạ</title>\n<link rel="stylesheet" href="../assets/tokens.css">\n</head>\n<body>\n${main}\n</body>\n</html>\n`;
    fs.put(repo, `${PROTO}/khac/man-hinh-la.html`, page('<main><h1>Màn hình lạ</h1></main>'));
    fs.put(
      repo,
      `${PROTO}/khac/man-hinh-9.html`,
      page('<main data-scr="SCR-99" data-state="default"><h1>Màn hình 9</h1></main>'),
    );
  },
  // Cạnh SCR-03 sang SCR-04 của UC-1.1 trỏ tới nút không tồn tại (TC-S4-019).
  's4-canh-hong': (repo) =>
    editProto(
      repo,
      'SCR-03/default.html',
      'data-action="Tạo dự án" href="../SCR-04/default.html"',
      'data-action="Tạo dự án" href="../SCR-98/default.html"',
    ),
  // Xóa ảnh trạng thái mặc định 390 × 844 (dien-thoai) của SCR-06 khỏi repo (TC-S4-021).
  's4-xoa-anh-dt': (repo) =>
    fs.rm(repo, '.sdlc/stages/S4/screenshots/SCR-06/default@dien-thoai.png'),
  // Tệp màn hình SCR-06 đổi sau khi chụp ảnh (commit Y) (TC-S4-022).
  's4-man-hinh-doi': (repo) =>
    fs.edit(repo, `${PROTO}/SCR-06/default.html`, (t) =>
      t.replace('</main>', '<!-- sửa sau khi chụp ảnh --></main>'),
    ),
  // SCR-03 không mở được trong 30 giây: kịch bản chặn trang không bao giờ xong tải (TC-S4-023).
  // (CSP của prototype chặn script nội tuyến nên dùng tệp script cùng nguồn gốc, chạy đồng bộ trong <head>.)
  's4-treo': (repo) => {
    fs.put(repo, `${PROTO}/assets/treo.js`, 'for (;;) { /* không bao giờ xong */ }\n');
    editProto(
      repo,
      'SCR-03/default.html',
      '<head>',
      '<head>\n<script src="../assets/treo.js"></script>',
    );
  },
  // Công cụ kiểm tra khả năng truy cập báo 1 vi phạm của SCR-01 ở mức cao nhất, thứ hai, thứ ba (TC-S4-026 đến 028).
  's4-a11y-critical': (repo) => a11yWith(repo, 'critical'),
  's4-a11y-serious': (repo) => a11yWith(repo, 'serious'),
  's4-a11y-moderate': (repo) => a11yWith(repo, 'moderate'),
  // SCR-01 dùng màu #123456 ngoài bộ quy chuẩn (TC-S4-029).
  's4-mau-la': (repo) =>
    editProto(
      repo,
      'SCR-01/default.html',
      '<h1>Thiết lập lần đầu</h1>',
      '<h1 style="color: #123456">Thiết lập lần đầu</h1>',
    ),
});
