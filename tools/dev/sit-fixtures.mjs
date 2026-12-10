// Bộ dữ liệu điều kiện trước của TC SIT (TSK-153): mỗi bộ đổi tệp trong repo DA-MAU sau khi đặt lại về
// trạng thái chuẩn rồi commit, để kịch bản gặp đúng điều kiện trước ghi ở bảng TC. Bộ khung SIT gọi
// `applyFixtures(repo, names, ctx)` từ `/__sit/reset` (fixture). Nội dung lấy theo bộ dữ liệu kiểm thử
// `docs/TEST/_data/test-data/*.yaml` của dự án mẫu.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA = fileURLToPath(new URL('./sit-data/', import.meta.url));

const AUTHOR = ['-c', 'user.name=Bộ khung SIT', '-c', 'user.email=sit@example.invalid'];
const git = (cwd, args) =>
  execFileSync('git', [...AUTHOR, ...args], { cwd, encoding: 'utf8', stdio: 'pipe' }).trim();

/** Ghi tệp (đường dẫn tương đối) trong repo. */
export function put(repo, rel, text) {
  const p = join(repo, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, text);
}

/** Đổi nội dung tệp bằng hàm. */
export function edit(repo, rel, f) {
  const p = join(repo, rel);
  writeFileSync(p, f(readFileSync(p, 'utf8')));
}

/** Chép cây `sit-data/<name>` vào repo (ghi đè tệp trùng tên). */
export function copyTree(repo, name) {
  cpSync(join(DATA, name), repo, { recursive: true });
}

/** Thêm dòng vào bảng khai báo `kind` đầu tiên của tệp (sau dòng cuối của bảng). */
export function addRow(repo, rel, kind, row) {
  edit(repo, rel, (t) => {
    const lines = t.split('\n');
    let i = lines.findIndex((l) => l.includes(`declares=${kind}`));
    if (i < 0) throw new Error(`${rel} không có bảng ${kind}`);
    i += 1;
    while (i < lines.length && !lines[i].startsWith('|')) i += 1;
    while (i < lines.length && lines[i].startsWith('|')) i += 1;
    lines.splice(i, 0, row);
    return lines.join('\n');
  });
}

const BRD = 'docs/BRD/BRD-DA-MAU-tong-quan.vi.md';
const BRD_DATA = 'docs/BRD/_data';
const yamlEdit = (repo, rel, f) => edit(repo, rel, (t) => f(t));

/** SRS mẫu nhóm MAU (TC-DOC-007 đến 010): FR-MAU-01 đến 05, thêm FR-MAU-06 Không áp dụng khi `with06`. */
function srsMau(repo, with06) {
  const row = (n, text) => `| FR-MAU-0${n} | ${text} | BRQ-01 | Bắt buộc | 1 |`;
  const rows = [
    row(1, 'Hệ thống lưu tài liệu BRD theo giai đoạn'),
    row(2, 'Hệ thống lưu tài liệu SRS theo giai đoạn'),
    row(3, 'Hệ thống hiển thị danh sách tài liệu của giai đoạn'),
    row(4, 'Hệ thống cho người soạn sửa một mục của tài liệu'),
    row(5, 'Hệ thống cho người soạn xem lịch sử sửa của mục'),
  ];
  if (with06)
    rows.push(
      row(6, 'Hệ thống gửi thư khi tài liệu đổi').replace(
        / 1 \|$/,
        ' 1; Không áp dụng: Gộp vào FR-MAU-04 |',
      ),
    );
  put(
    repo,
    'docs/SRS/SRS-DA-MAU-mau.vi.md',
    `---\nsdlc: 1\nid: SRS-DA-MAU\ntype: SRS\nstage: 2\ntitle: SRS mẫu của DA-MAU\nlanguage: vi\nversion: "0.1"\n---\n# SRS mẫu của DA-MAU\n\n## Bảng ghi nhận thay đổi\n\n<!-- sdlc:changelog -->\n| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |\n|---|---|---|---|---|---|\n| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Khởi tạo | 0.1 |\n\n## 1. Yêu cầu chức năng nhóm MAU\n\n<!-- sdlc:table declares=FR -->\n| Mã | Yêu cầu | BRQ | Ưu tiên | Pha |\n|---|---|---|---|---|\n${rows.join('\n')}\n`,
  );
}

const SRS_TRC = 'docs/SRS/SRS-DA-MAU-trc.vi.md';
const BRD_TRC_DUP = 'docs/BRD/BRD-DA-MAU-01-doi-chieu.vi.md';

/** SRS nhỏ của bộ truy vết: bảng FR với các dòng `rows` (chuỗi Markdown). */
function srsTrc(repo, rows, file = SRS_TRC, id = 'SRS-DA-MAU-TRC') {
  put(
    repo,
    file,
    `---\nsdlc: 1\nid: ${id}\ntype: SRS\nstage: 2\ntitle: SRS truy vết của DA-MAU\nlanguage: vi\nversion: "0.1"\n---\n# SRS truy vết của DA-MAU\n\n## 1. Yêu cầu chức năng\n\n<!-- sdlc:table declares=FR -->\n| Mã | Yêu cầu | BRQ | Ưu tiên | Pha |\n|---|---|---|---|---|\n${rows.join('\n')}\n`,
  );
}

function trcMau(repo) {
  rmSync(join(repo, 'docs/BRD/.gitkeep'), { force: true });
  copyTree(repo, 'brd-mau');
  edit(repo, BRD, (t) =>
    t.replace('## 4. Yêu cầu nghiệp vụ mức cao', '## 7. Yêu cầu nghiệp vụ mức cao'),
  );
  srsTrc(repo, [
    '| FR-S1-01 | Hệ thống lưu tài liệu theo giai đoạn | BRQ-01 | Bắt buộc | 1 |',
    '| FR-S1-02 | Hệ thống tra cứu truy vết theo mã | BRQ-02 | Bắt buộc | 1 |',
    '| FR-S1-03 | Hệ thống xuất ma trận truy vết | BRQ-03 | Tùy chọn | 2 |',
  ]);
}

/** BRD, SRS riêng cho tỷ lệ phủ: `b` BRQ còn hiệu lực, `a` BRQ đầu có FR, `na` BRQ Không áp dụng. */
function trcCoverage(repo, b, a, na) {
  const code = (p, i) =>
    b > 99
      ? `${p}-T${String(Math.floor(i / 100)).padStart(2, '0')}-${String(i % 100).padStart(2, '0')}`
      : `${p}-S1-${String(i + 1).padStart(2, '0')}`;
  const brq = (i) => (b > 99 ? code('BRQ', i) : `BRQ-${String(i + 1).padStart(2, '0')}`);
  const brqRows = [];
  for (let i = 0; i < b + na; i += 1)
    brqRows.push(
      `| ${brq(i)} | Yêu cầu nghiệp vụ số ${i + 1} | BO-01 | Bắt buộc | 1 | ${i >= b ? 'Không áp dụng: Gộp vào yêu cầu khác ' : ''}|`,
    );
  put(
    repo,
    'docs/BRD/BRD-DA-MAU-phu.vi.md',
    `---\nsdlc: 1\nid: BRD-DA-MAU\ntype: BRD\nstage: 1\ntitle: BRD tỷ lệ phủ của DA-MAU\nlanguage: vi\nversion: "0.1"\n---\n# BRD tỷ lệ phủ của DA-MAU\n\n## 1. Mục tiêu kinh doanh\n\n<!-- sdlc:table declares=BO -->\n| Mã | Mục tiêu | Chỉ số đo | Số liệu nền | Ngưỡng |\n|---|---|---|---|---|\n| BO-01 | Giảm thời gian đối chiếu tài liệu | Tỷ lệ thời gian đối chiếu | 35 phần trăm | Giảm 30 phần trăm |\n\n## 2. Yêu cầu nghiệp vụ mức cao\n\n<!-- sdlc:table declares=BRQ -->\n| Mã | Yêu cầu | BO | Ưu tiên | Pha | Cha |\n|---|---|---|---|---|---|\n${brqRows.join('\n')}\n`,
  );
  const fr = [];
  for (let i = 0; i < a; i += 1)
    fr.push(`| ${code('FR', i)} | Chức năng cho ${brq(i)} | ${brq(i)} | Bắt buộc | 1 |`);
  srsTrc(repo, fr);
}

/** SRS-DA-MAU-SN hai ngôn ngữ (TC-PUB-017 đến 019). */
function srsSongNgu(repo, extra08, viVersion) {
  const rows = (lang, n) =>
    Array.from(
      { length: n },
      (_, i) =>
        `| FR-MAU-0${i + 1} | ${lang === 'vi' ? 'Yêu cầu chức năng số' : 'Functional requirement no.'} ${i + 1} | BRQ-COR-21 | ${lang === 'vi' ? 'Bắt buộc' : 'Must'} | 1 |`,
    ).join('\n');
  const doc = (lang, version, n) =>
    `---\nsdlc: 1\nid: SRS-DA-MAU-SN\ntype: SRS\nstage: 2\ntitle: ${lang === 'vi' ? 'SRS mẫu song ngữ' : 'Bilingual sample SRS'}\nlanguage: ${lang}\nversion: "${version}"\n${lang === 'en' ? 'translationOf: SRS-DA-MAU-SN\n' : ''}---\n# ${lang === 'vi' ? 'SRS mẫu song ngữ' : 'Bilingual sample SRS'}\n\n## 1. ${lang === 'vi' ? 'Yêu cầu chức năng' : 'Functional requirements'}\n\n<!-- sdlc:table declares=FR -->\n| ${lang === 'vi' ? 'Mã | Yêu cầu | BRQ | Ưu tiên | Pha' : 'Code | Requirement | BRQ | Priority | Phase'} |\n|---|---|---|---|---|\n${rows(lang, n)}\n`;
  put(repo, 'docs/SRS/SRS-DA-MAU-song-ngu.vi.md', doc('vi', viVersion, extra08 ? 8 : 7));
  put(repo, 'docs/SRS/SRS-DA-MAU-song-ngu.en.md', doc('en', '0.2', 7));
}

/** SRS-DA-MAU-CHG (fixture chg-srs). */
function srsChg(lang) {
  const vi = lang === 'vi';
  const fr = [
    [
      'FR-S1-01',
      vi ? 'Hệ thống lưu tài liệu theo giai đoạn' : 'The system stores documents by stage',
      'BRQ-01',
    ],
    [
      'FR-S1-02',
      vi ? 'Hệ thống tra cứu truy vết theo mã' : 'The system looks up trace links by code',
      'BRQ-02',
    ],
    [
      'FR-S1-03',
      vi
        ? 'Hệ thống đối chiếu tài liệu giữa hai giai đoạn'
        : 'The system reconciles documents between two stages',
      'BRQ-01-01',
    ],
    [
      'FR-S1-04',
      vi ? 'Hệ thống báo mục lệch khi đối chiếu' : 'The system reports mismatched sections',
      'BRQ-01-02',
    ],
  ];
  const scr = [
    ['SCR-25', vi ? 'Phiếu ý tưởng' : 'Idea brief', 'FR-S1-01'],
    ['SCR-26', vi ? 'Câu hỏi làm rõ' : 'Clarifying questions', 'FR-S1-02'],
  ];
  return `---\nsdlc: 1\nid: SRS-DA-MAU-CHG\ntype: SRS\nstage: 2\ntitle: ${vi ? 'SRS của DA-MAU' : 'SRS of DA-MAU'}\nlanguage: ${lang}\nversion: "0.1"\n${vi ? '' : 'translationOf: SRS-DA-MAU-CHG\n'}---\n# ${vi ? 'SRS của DA-MAU' : 'SRS of DA-MAU'}\n\n## ${vi ? 'Bảng ghi nhận thay đổi' : 'Change log'}\n\n<!-- sdlc:changelog -->\n| ${vi ? 'Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới' : 'Old version | Date | Location | Description | Reason | New version'} |\n|---|---|---|---|---|---|\n| ${vi ? '(chưa có)' : '(none)'} | 01/12/2026 | ${vi ? 'Toàn bộ tài liệu | Lập bản nháp đầu tiên | Khởi tạo' : 'Whole document | First draft | Initial'} | 0.1 |\n\n## 1. ${vi ? 'Yêu cầu chức năng' : 'Functional requirements'}\n\n<!-- sdlc:table declares=FR -->\n| ${vi ? 'Mã | Yêu cầu | BRQ | Ưu tiên | Pha' : 'Code | Requirement | BRQ | Priority | Phase'} |\n|---|---|---|---|---|\n${fr.map(([c, t, b]) => `| ${c} | ${t} | ${b} | ${vi ? 'Bắt buộc' : 'Must'} | 1 |`).join('\n')}\n\n## 2. ${vi ? 'Màn hình' : 'Screens'}\n\n<!-- sdlc:table declares=SCR -->\n| ${vi ? 'Mã | Tên | FR' : 'Code | Name | FR'} |\n|---|---|---|\n${scr.map(([c, t, f]) => `| ${c} | ${t} | ${f} |`).join('\n')}\n`;
}

/** Các bộ dữ liệu theo tên. Mỗi bộ là hàm `(repo, ctx) => void` chỉ đổi tệp, không commit. */
/** Bộ đề đánh giá đi kèm (evals/ ở gốc repo SDLC Studio); bản sao cho SIT nằm ở <thư mục SIT>/bo-de/<tên>. */
const EVALS = fileURLToPath(new URL('../../evals/', import.meta.url));
function evalDir(repo, name) {
  const dir = join(repo, '..', 'bo-de', name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  return dir;
}
/** Bộ đề một dự án mẫu library: thêm `extra` FR nguồn BRQ-LIB-01; đáp án CR bo-01 = 8 dòng gốc + `matched` + `missed`. */
function evalImpactSuite(repo, name, extra, matched, missed) {
  const dir = evalDir(repo, name);
  writeFileSync(
    join(dir, 'suite.yaml'),
    `schemaVersion: 1\nname: sit-${name}\nversion: 0.1.0\nprojects:\n  - library\n`,
  );
  cpSync(join(EVALS, 'library', 'repo'), join(dir, 'library', 'repo'), { recursive: true });
  const srs = join(dir, 'library', 'repo', 'docs', 'SRS', 'srs-library.vi.md');
  const rows = Array.from(
    { length: extra },
    (_, i) =>
      `| FR-LIB-${11 + i} | Chức năng bổ sung số ${i + 1} của danh mục sách | BRQ-LIB-01 | 0 |`,
  );
  writeFileSync(
    srs,
    readFileSync(srs, 'utf8').replace(/^(\| FR-LIB-05 .*)$/m, `$1\n${rows.join('\n')}`),
  );
  const base = [
    ['BRD-LIB', '2', 'BO-01'],
    ['BRD-LIB', '3', 'BRQ-LIB-01'],
    ['BRD-LIB', '3', 'BRQ-LIB-02'],
    ['SRS-LIB', '1', 'FR-LIB-01'],
    ['SRS-LIB', '1', 'FR-LIB-02'],
    ['SRS-LIB', '1', 'FR-LIB-03'],
    ['SRS-LIB', '2', 'BR-LIB-01'],
    ['SRS-LIB', undefined, 'UC-1.1'],
  ];
  const lines = [...base, ...[...matched, ...missed].map((c) => ['SRS-LIB', undefined, c])]
    .map(([d, s, c]) => `      - { docId: ${d}, ${s ? `sectionId: '${s}', ` : ''}code: ${c} }`)
    .join('\n');
  writeFileSync(
    join(dir, 'library', 'expected.yaml'),
    `schemaVersion: 1\nproject: library\ndescription: Dữ liệu mẫu SIT chấm tác động CR theo BR-COR-24\nseeded:\n  - stage: 1\n    check: CHK-COR-10\n    docId: BRD-LIB\n    line: 17\n    note: Từ không dùng\ncrs:\n  - id: bo-01\n    stage: 1\n    changedCodes: [BO-01]\n    gates: [1, 2]\n    impact:\n${lines}\n`,
  );
}

export const FIXTURES = {
  // Giai đoạn 1 (giai-doan-1.yaml): BRD mẫu ngân hàng đạt các CHK Chặn của cổng 1.
  'brd-mau': (repo) => {
    rmSync(join(repo, 'docs/BRD/.gitkeep'), { force: true });
    copyTree(repo, 'brd-mau');
  },
  // BRD mẫu (BRD-DA-MAU, BRD-DA-MAU-01, bản gốc và bản en) ở phiên bản 0.1 chưa nộp: nộp lần đầu tăng lên 0.2 theo FR-DOC-07
  // (DEF-P4-027), nên ký cổng 1 lần đầu cho "BRD Đã ký 0.2" như TC-PUB-005, TC-GAT-030.
  'brd-0-1': (repo) => {
    for (const rel of [BRD, 'docs/BRD/BRD-DA-MAU-01-doi-chieu.vi.md']) {
      for (const f of [rel, rel.replace('.vi.md', '.en.md')]) {
        edit(repo, f, (t) =>
          t
            .replace('version: "0.2"', 'version: "0.1"')
            .replace(/\n\| 0\.1 \| 29\/11\/2026 \|[^\n]*\| 0\.2 \|/, ''),
        );
      }
    }
  },
  // Dòng BRQ-02 của BRD mẫu chờ xác nhận theo điểm mở 2 (TC-S1-041: mã liên quan khi tạo CR từ SCR-29).
  'brd-diem-mo-2': (repo) =>
    edit(repo, BRD, (t) =>
      t.replace(
        '| BRQ-02 | Tra cứu truy vết theo mã yêu cầu | BO-02 | Nên có | 1 | |',
        '| BRQ-02 | Tra cứu truy vết theo mã yêu cầu (chờ xác nhận, Open item 2) | BO-02 | Nên có | 1 | |',
      ),
    ),
  // BO-03 có chỉ số, không ngưỡng; BO-04 không chỉ số (TC-S1-035).
  'bo-thieu': (repo) => {
    addRow(repo, BRD, 'BO', '| BO-03 | Tăng số dự án dùng công cụ | Số dự án | 2 | |');
    addRow(repo, BRD, 'BO', '| BO-04 | Nâng mức hài lòng của đội dự án | | | 4 trên 5 |');
    addRow(repo, BRD, 'BRQ', '| BRQ-04 | Báo cáo số dự án | BO-03, BO-04 | Nên có | 2 | |');
  },
  // BRQ-05 không ghi BO; BRQ-06 không có pha; BO-05 không được BRQ nào ghi (TC-S1-036).
  'brq-thieu': (repo) => {
    addRow(repo, BRD, 'BO', '| BO-05 | Giảm lỗi tài liệu | Số lỗi mỗi tháng | 10 | 5 |');
    addRow(repo, BRD, 'BRQ', '| BRQ-05 | Gửi thông báo khi tài liệu đổi | | Nên có | 2 | |');
    addRow(repo, BRD, 'BRQ', '| BRQ-06 | Lưu lịch sử ký | BO-01 | Bắt buộc | | |');
  },
  // Đoạn ghi "(chờ xác nhận, Open item 7)" nhưng không có điểm mở số 7 (TC-S1-038).
  'open-item-7': (repo) => {
    edit(repo, BRD, (t) =>
      t.replace(
        '- Tích hợp với hệ thống lõi ngân hàng.',
        '- Tích hợp với hệ thống lõi ngân hàng (chờ xác nhận, Open item 7).',
      ),
    );
  },
  // Điểm mở 1 "Chặn SRS" chưa có quyết định (TC-S1-046).
  'diem-mo-1-chua-quyet': (repo) => {
    yamlEdit(repo, `${BRD_DATA}/open-items.yaml`, (t) =>
      t.replace(/ {4}decision: Phương án A\n {4}decidedOn: "2026-11-30"\n/, ''),
    );
  },
  // Số liệu 40 phần trăm không có nguồn, ngày lấy trong báo cáo thị trường (TC-S1-051, TC-GAT-006).
  'so-lieu-5': (repo) => {
    edit(repo, 'docs/BRD/bao-cao-thi-truong.vi.md', (t) =>
      t.replace(
        '## 3. Nhận định',
        'Tỷ lệ dự án trễ hạn vì sai lệch tài liệu là 40 phần trăm.\n\n## 3. Nhận định',
      ),
    );
  },
  // so-lieu-4: nguồn "chủ sản phẩm" ngày 25/11/2026 (TC-S1-052).
  'so-lieu-4': (repo) => {
    yamlEdit(
      repo,
      `${BRD_DATA}/sources.yaml`,
      (t) => `${t}  - no: 3\n    kind: owner\n    ref: chủ sản phẩm\n    status: used\n`,
    );
    yamlEdit(
      repo,
      `${BRD_DATA}/data-points.yaml`,
      (t) =>
        `${t}  - id: 4\n    value: "5"\n    unit: người\n    sourceNo: 3\n    retrievedOn: "2026-11-25"\n    excerpt: Đội dự án có 5 người.\n    needsFix: false\n`,
    );
    edit(repo, 'docs/BRD/bao-cao-thi-truong.vi.md', (t) =>
      t.replace('## 3. Nhận định', 'Mỗi đội dự án có [[SL-4]].\n\n## 3. Nhận định'),
    );
  },
  // so-lieu-3: nguồn tai-lieu-khong-tai-len.pdf không có trong tài liệu tham khảo (TC-S1-054).
  'so-lieu-3': (repo) => {
    yamlEdit(
      repo,
      `${BRD_DATA}/sources.yaml`,
      (t) =>
        `${t}  - no: 4\n    kind: upload\n    ref: tai-lieu-khong-tai-len.pdf\n    status: used\n`,
    );
    yamlEdit(
      repo,
      `${BRD_DATA}/data-points.yaml`,
      (t) =>
        `${t}  - id: 3\n    value: "12"\n    unit: tháng\n    sourceNo: 4\n    retrievedOn: "2026-11-20"\n    excerpt: Dự án kéo dài 12 tháng.\n    needsFix: false\n`,
    );
    edit(repo, 'docs/BRD/bao-cao-thi-truong.vi.md', (t) =>
      t.replace('## 3. Nhận định', 'Một dự án kéo dài [[SL-3]].\n\n## 3. Nhận định'),
    );
  },
  // Nguồn 1 đổi đường dẫn (TC-S1-019 và các TC của API-06): `nguon-<đường dẫn>`.
  ...Object.fromEntries(
    ['khong-co', 'chuyen-5-lan', 'chuyen-6-lan', 'loi-may-chu', 'cham'].map((p) => [
      `nguon-${p}`,
      (repo) =>
        yamlEdit(repo, `${BRD_DATA}/sources.yaml`, (t) =>
          t.replace('http://may-chu-gia-lap.test/ok', `http://may-chu-gia-lap.test/${p}`),
        ),
    ]),
  ),
  'nguon-ftp': (repo) =>
    yamlEdit(repo, `${BRD_DATA}/sources.yaml`, (t) =>
      t.replace('http://may-chu-gia-lap.test/ok', 'ftp://may-chu-gia-lap.test/ok'),
    ),
  // Một BO thiếu chỉ số đo (TC-GAT-033).
  'bo-thieu-chi-so': (repo) => {
    addRow(repo, BRD, 'BO', '| BO-03 | Tăng số dự án dùng công cụ | | 2 | 10 |');
    addRow(repo, BRD, 'BRQ', '| BRQ-04 | Báo cáo số dự án | BO-03 | Nên có | 2 | |');
  },
  // Bộ vi-du-so: cổng 1 có 8 tài liệu đã nộp, 6 qua ngay lần nộp đầu (TC-GAT-042).
  'vi-du-so-g1': (repo) => {
    const docs = (ids) => ids.map((docId) => ({ docId, version: '0.1' }));
    const ids = ['TL-1', 'TL-2', 'TL-3', 'TL-4', 'TL-5', 'TL-6', 'TL-7', 'TL-8'];
    gateRecords(repo, 1, [
      { seq: 1, documents: docs(ids.slice(0, 6)), result: 'pass' },
      { seq: 2, documents: docs(ids.slice(6)), result: 'fail' },
      { seq: 3, documents: docs(ids.slice(6)), result: 'pass' },
    ]);
  },
  // Tài liệu 1 qua lần đầu; tài liệu 2 lần đầu không đạt CHK Chặn; tài liệu 3 lần đầu đạt nhưng bị trả
  // lại; tài liệu 4 chưa nộp (TC-GAT-043).
  'ty-le-qua-cong': (repo) => {
    const d = (docId) => [{ docId, version: '0.1' }];
    gateRecords(
      repo,
      1,
      [
        { seq: 1, documents: d('TL-1'), result: 'pass' },
        { seq: 2, documents: d('TL-2'), result: 'fail' },
        { seq: 3, documents: d('TL-3'), result: 'pass' },
        { seq: 4, documents: d('TL-2'), result: 'pass' },
      ],
      [{ seq: 3, reason: 'Thiếu ví dụ cho BRQ-02, cần bổ sung' }],
    );
  },
  // Sửa một câu của tài liệu UI/UX đã ký: cổng 4 về Đang soạn (TC-GAT-003).
  'uiux-sua': (repo) => {
    const dir = join(repo, 'docs/UIUX');
    const f = readdirSync(dir).find((n) => n.endsWith('.vi.md') && n !== 'README.md');
    edit(repo, `docs/UIUX/${f}`, (t) => `${t.trimEnd()}\n\nCâu bổ sung để thử hiệu lực chữ ký.\n`);
  },
  // Tệp nguồn BRD sai cấu trúc: đầu tệp không đóng (TC-GAT-034).
  // cr-so-lieu: số CR theo bộ dữ liệu du-an-mau (TC-PRJ-022): Mới 2, Đã duyệt 1, Đang thực hiện 1,
  // Đã đóng 3. CR Đã duyệt và Đang thực hiện mở lại cổng 3 (chưa mở ở S2 nên trạng thái cổng không đổi),
  // tác động tài liệu giai đoạn 3 chưa có tệp (đường dẫn `.sdlc/stages/S3`); CR Đã đóng không mở lại cổng
  // nào. "Đang thực hiện" theo lịch sử git: có commit chạm đường dẫn tác động sau commit duyệt (trailer
  // `Sdlc-Action: cr.approve`, `Sdlc-Cr`), như `listCrViews` của lõi.
  'cr-so-lieu': (repo) => {
    const line =
      '- stage: 3\n  docId: TSD-DA-MAU\n  sectionId: "1"\n  code: NFR-01\n  gate: 3\n  source: system\n';
    const cr = (n, title, decision) =>
      put(
        repo,
        `.sdlc/cr/CR-0${n}.yaml`,
        `code: CR-0${n}\ntitle: ${title}\ndescription: Thay đổi mẫu số ${n} của bộ dữ liệu SIT\nchangedCodes:\n- NFR-01\ncreatedBy: nguoi-dung-mau-a\ncreatedAt: 2026-01-0${n}T08:00:00Z\nimpact:\n${line}systemImpact:\n${line}${decision ?? ''}`,
      );
    const approved = (at, gates) =>
      `decision:\n  by: nguoi-dung-mau-a\n  at: ${at}\n  approved: true\n  reopenedGates: [${gates.join(', ')}]\n`;
    const approve = (code) => {
      git(repo, ['add', '-A']);
      git(repo, [
        'commit',
        '-q',
        '-m',
        `Dữ liệu SIT: duyệt ${code}\n\nSdlc-Action: cr.approve\nSdlc-Cr: ${code}`,
      ]);
    };
    cr(1, 'CR mới thứ nhất');
    cr(2, 'CR mới thứ hai');
    for (const n of [5, 6, 7]) cr(n, `CR đã đóng số ${n}`, approved(`2026-01-0${n}T09:00:00Z`, []));
    cr(4, 'CR đang thực hiện', approved('2026-01-04T09:00:00Z', [3]));
    approve('CR-04');
    put(repo, '.sdlc/stages/S3/ghi-chu-cr-04.md', 'Ghi chú làm việc theo CR-04.\n');
    git(repo, ['add', '-A']);
    git(repo, ['commit', '-q', '-m', 'Dữ liệu SIT: làm việc theo CR-04']);
    cr(3, 'CR đã duyệt', approved('2026-01-03T09:00:00Z', [3]));
    approve('CR-03');
  },
  // cr-so-lieu-8: như cr-so-lieu, thêm CR-08 ở Từ chối (TC-CHG-027: Mới 2, Đã duyệt 1, Đang thực hiện 1,
  // Đã đóng 3, Từ chối 1 = 8 CR).
  'cr-so-lieu-8': (repo, ctx) => {
    FIXTURES['cr-so-lieu'](repo, ctx);
    const line =
      '- stage: 3\n  docId: TSD-DA-MAU\n  sectionId: "1"\n  code: NFR-01\n  gate: 3\n  source: system\n';
    put(
      repo,
      '.sdlc/cr/CR-08.yaml',
      `code: CR-08\ntitle: CR bị từ chối\ndescription: Thay đổi mẫu số 8 của bộ dữ liệu SIT\nchangedCodes:\n- NFR-01\ncreatedBy: nguoi-dung-mau-a\ncreatedAt: 2026-01-08T08:00:00Z\nimpact:\n${line}systemImpact:\n${line}decision:\n  by: nguoi-dung-mau-a\n  at: 2026-01-08T09:00:00Z\n  approved: false\n  reason: Không cần thay đổi ở giai đoạn này\n`,
    );
  },
  // bo-de-2: bản sao bộ đề đi kèm (evals/) ở <thư mục SIT>/bo-de/mac-dinh, thêm dự án mẫu thứ hai library-2
  // (cùng dữ liệu library) để bộ đề có 2 dự án mẫu (TC-EVL-002). Chạy: sdlc eval ../bo-de/mac-dinh.
  'bo-de-2': (repo) => {
    const dir = evalDir(repo, 'mac-dinh');
    cpSync(join(EVALS, 'suite.yaml'), join(dir, 'suite.yaml'));
    cpSync(join(EVALS, 'library'), join(dir, 'library'), { recursive: true });
    cpSync(join(EVALS, 'library'), join(dir, 'library-2'), { recursive: true });
    const exp = join(dir, 'library-2', 'expected.yaml');
    writeFileSync(
      exp,
      readFileSync(exp, 'utf8').replace(/^project: library$/m, 'project: library-2'),
    );
    const suite = join(dir, 'suite.yaml');
    writeFileSync(
      suite,
      readFileSync(suite, 'utf8').replace(/^ {2}- library$/m, '  - library\n  - library-2'),
    );
  },
  // bo-de-so-003, 004, 005: bộ đề một dự án mẫu (library) chấm CR mẫu bo-01 theo BR-COR-24 (TC-EVL-003..005).
  // Hệ thống lập danh sách tác động của BO-01 theo truy vết: 8 dòng gốc của library cộng số FR thêm
  // (FR-LIB-11.. nguồn BRQ-LIB-01). 003: hệ thống 13 dòng, đáp án 12 dòng, 11 trùng; 004: 12 và 12 trùng
  // hết; 005: hệ thống 10 dòng trùng đáp án, đáp án thêm 2 dòng hệ thống bỏ sót (dòng người dùng thêm tay).
  'bo-de-so-003': (repo) =>
    evalImpactSuite(repo, 'so-003', 5, ['FR-LIB-11', 'FR-LIB-12', 'FR-LIB-13'], ['FR-LIB-04']),
  'bo-de-so-004': (repo) =>
    evalImpactSuite(repo, 'so-004', 4, ['FR-LIB-11', 'FR-LIB-12', 'FR-LIB-13', 'FR-LIB-14'], []),
  'bo-de-so-005': (repo) =>
    evalImpactSuite(repo, 'so-005', 2, ['FR-LIB-11', 'FR-LIB-12'], ['FR-LIB-04', 'BR-LIB-02']),
  // eval-2-lan: 2 lần chạy bộ đề ghi sẵn ở evals/results của bộ đề đi kèm (SCR-23 chỉ đọc bộ đề đi kèm):
  // lần 1 skill bản 1.0, claude-sonnet-5-5; lần 2 skill bản 1.1, claude-haiku-5-5 (TC-EVL-009). Tệp có tiền
  // tố sit-a4- và bị xóa bằng fixture eval-don (kịch bản gọi trong afterEach) để không để lại tệp trong repo.
  'eval-2-lan': () => {
    FIXTURES['eval-don']();
    const dir = join(EVALS, 'results');
    mkdirSync(dir, { recursive: true });
    const run = (n, at, skill, model, d0, d1, d2, imp) =>
      writeFileSync(
        join(dir, `sit-a4-${n}.yaml`),
        `runId: sit-a4-${n}\nat: ${at}\nsuiteVersion: 0.1.0\nappVersion: 0.0.0\nskillVersions:\n  s1: "${skill}"\n  s2: "${skill}"\nmodel: ${model}\nstages:\n- stage: 0\n  seededTotal: 3\n  seededFound: ${d0}\n  detectionPercent: "${(Math.trunc((d0 / 3) * 1000) / 10).toFixed(1)}"\n- stage: 1\n  seededTotal: 1\n  seededFound: ${d1}\n  detectionPercent: "${(d1 * 100).toFixed(1)}"\n  impactExpected: 8\n  impactMatched: ${imp}\n  impactPercent: "${(Math.trunc((imp / 8) * 1000) / 10).toFixed(1)}"\n  extraLines: 0\n- stage: 2\n  seededTotal: 2\n  seededFound: ${d2}\n  detectionPercent: "${((d2 / 2) * 100).toFixed(1)}"\n`,
      );
    run(1, '2026-11-20T08:00:00Z', '1.0', 'claude-sonnet-5-5', 3, 1, 2, 8);
    run(2, '2026-11-21T08:00:00Z', '1.1', 'claude-haiku-5-5', 2, 1, 1, 7);
  },
  'eval-don': () => {
    const dir = join(EVALS, 'results');
    let names = [];
    try {
      names = readdirSync(dir);
    } catch {
      return;
    }
    for (const n of names) if (n.startsWith('sit-a4-')) rmSync(join(dir, n), { force: true });
    if (readdirSync(dir).length === 0) rmSync(dir, { recursive: true, force: true });
  },
  // cr-moi-brq01: CR-01, CR-02, CR-03 ở Mới trên BRQ-01, danh sách tác động do hệ thống lập theo chuỗi của
  // chg-srs (dùng cùng brd-mau, chg-srs) (TC-CHG-012, 013, 018, 019, 020, 021, 022).
  'cr-moi-brq01': (repo) => {
    const rows = [
      [1, 'BRD-DA-MAU', '2', 'BO-01'],
      [1, 'BRD-DA-MAU', '4', 'BRQ-01'],
      [1, 'BRD-DA-MAU-01', '1', 'BRQ-01-01'],
      [1, 'BRD-DA-MAU-01', '1', 'BRQ-01-02'],
      [2, 'SRS-DA-MAU-CHG', '1', 'FR-S1-01'],
      [2, 'SRS-DA-MAU-CHG', '1', 'FR-S1-03'],
      [2, 'SRS-DA-MAU-CHG', '1', 'FR-S1-04'],
      [2, 'SRS-DA-MAU-CHG', '2', 'SCR-25'],
    ];
    const lines = rows
      .map(
        ([s, d, sec, c]) =>
          `- stage: ${s}\n  docId: ${d}\n  sectionId: "${sec}"\n  code: ${c}\n  gate: ${s}\n  source: system\n`,
      )
      .join('');
    const titles = [
      'Đổi chỉ số đo của BRQ-01',
      'Đổi cách lưu của BRQ-01',
      'Bổ sung ví dụ cho BRQ-01',
    ];
    titles.forEach((title, i) =>
      put(
        repo,
        `.sdlc/cr/CR-0${i + 1}.yaml`,
        `code: CR-0${i + 1}\ntitle: ${title}\ndescription: ${title} theo góp ý của đơn vị nghiệp vụ\nchangedCodes:\n- BRQ-01\ncreatedBy: nguoi-dung-mau-a\ncreatedAt: 2026-11-30T08:0${i}:00Z\nimpact:\n${lines}systemImpact:\n${lines}`,
      ),
    );
  },
  // brq-08: BRQ-08 trong BRD-DA-MAU không có liên kết nào (không BO, không mã con, không FR) (TC-CHG-011).
  'brq-08': (repo) => {
    for (const [lang, text] of [
      ['vi', '| BRQ-08 | Lưu nhật ký thao tác | | Nên có | 1 | |'],
      ['en', '| BRQ-08 | Keep an action log | | Should | 1 | |'],
    ])
      edit(repo, `docs/BRD/BRD-DA-MAU-tong-quan.${lang}.md`, (t) =>
        t.replace(/^(\| BRQ-03 .*)$/m, `$1\n${text}`),
      );
  },
  // Người dùng mẫu F chưa có trong DA-MAU, chưa có quyền (TC-PRJ-024): bỏ F khỏi danh sách người dùng
  // và phân vai; kịch bản thêm F trên SCR-19 rồi gán quyền.
  'f-chua-quyen': (repo, ctx) => {
    const id = ctx?.users?.F ?? 'nguoi-dung-mau-f';
    edit(repo, '.sdlc/project/users.yaml', (t) => {
      const lines = t.split('\n');
      for (const head of [`- id: ${id}`, `- userId: ${id}`]) {
        const i = lines.findIndex((l) => l.trim() === head);
        if (i < 0) continue;
        let j = i + 1;
        while (j < lines.length && lines[j].startsWith('  ')) j += 1;
        lines.splice(i, j - i);
      }
      return lines.join('\n');
    });
  },
  // BRD mẫu phiên bản 0.1, bảng ghi nhận thay đổi 1 dòng, có 1 sơ đồ quy trình (TC-DOC-002, 016, 017).
  'brd-01': (repo) => {
    edit(repo, BRD, (t) =>
      t
        .replace('version: "0.2"', 'version: "0.1"')
        .replace(/^\| 0\.1 \| 29\/11\/2026 .*\n/m, '')
        .replace(
          '## 2. Mục tiêu kinh doanh',
          '```mermaid\nflowchart LR\n  A[Nộp tài liệu] --> B[Máy kiểm]\n  B --> C[Ký duyệt]\n```\n\n## 2. Mục tiêu kinh doanh',
        ),
    );
    edit(repo, BRD.replace('.vi.md', '.en.md'), (t) =>
      t
        .replace('version: "0.2"', 'version: "0.1"')
        .replace(/^\| 0\.1 \| 29\/11\/2026 .*\n/m, '')
        .replace(
          '## 2. Business objectives',
          '```mermaid\nflowchart LR\n  A[Submit document] --> B[Checker]\n  B --> C[Sign-off]\n```\n\n## 2. Business objectives',
        ),
    );
  },
  // BRD có 1 đoạn đã xác nhận, 1 đoạn "(đề xuất)", 1 đoạn "(chờ xác nhận, Open item 1)" (TC-DOC-022).
  'brd-trang-thai': (repo) => {
    edit(repo, BRD, (t) =>
      t.replace(
        '## 2. Mục tiêu kinh doanh',
        'Công cụ gửi báo cáo tiến độ cho trưởng nhóm mỗi tuần (đề xuất).\n\nCông cụ chạy trên máy cá nhân của từng thành viên (chờ xác nhận, Open item 1).\n\n## 2. Mục tiêu kinh doanh',
      ),
    );
  },
  // SRS mẫu ở Nháp có FR-MAU-01 đến FR-MAU-05; `srs-mau` thêm FR-MAU-06 đã bỏ "Không áp dụng"
  // (TC-DOC-007 đến 010).
  'srs-mau': (repo) => srsMau(repo, true),
  'srs-mau-5': (repo) => srsMau(repo, false),
  // Bộ truy vết nhỏ (TC-TRC): BRD mẫu khai báo BRQ ở mục 7; SRS-DA-MAU-TRC khai báo FR-S1-01 đến 03 trỏ
  // BRQ-01 đến 03. Không vi phạm truy vết.
  'trc-mau': (repo) => trcMau(repo),
  // trc-mau thêm đúng 4 vi phạm (TC-TRC-002, 003, 006): mã sai định dạng FR-S1-1, BRQ-02 khai báo hai
  // lần, tham chiếu tới BRQ-99 không tồn tại, mã mồ côi. Mã mồ côi theo DDD-00 mục 5.3 là mã thiếu liên
  // kết lên bắt buộc (BRQ không bao giờ mồ côi): FR-S1-07 không có BRQ (xem a4-notes.md, TC-TRC-002).
  'trc-loi': (repo) => {
    trcMau(repo);
    addRow(
      repo,
      BRD_TRC_DUP,
      'BRQ',
      '| BRQ-02 | Tra cứu truy vết theo mã yêu cầu | BO-02 | Nên có | 1 | |',
    );
    addRow(
      repo,
      SRS_TRC,
      'FR',
      '| FR-S1-1 | Hệ thống ghi nhật ký tra cứu | BRQ-02 | Bắt buộc | 1 |',
    );
    addRow(
      repo,
      SRS_TRC,
      'FR',
      '| FR-S1-04 | Hệ thống xuất ma trận theo mã | BRQ-01, BRQ-99 | Nên có | 1 |',
    );
    addRow(
      repo,
      SRS_TRC,
      'FR',
      '| FR-S1-07 | Hệ thống gửi thông báo khi tài liệu đổi | | Nên có | 1 |',
    );
  },
  // trc-mau thêm BRQ-07 (giai đoạn 1) chưa có FR (TC-TRC-008, 010).
  'trc-brq07': (repo) => {
    trcMau(repo);
    addRow(repo, BRD, 'BRQ', '| BRQ-07 | Gửi thông báo khi tài liệu đổi | BO-01 | Nên có | 1 | |');
  },
  // Tệp docs/SRS/vi-du.vi.md có phần đầu sai cấu trúc (TC-TRC-005).
  'trc-hong': (repo) => {
    trcMau(repo);
    put(
      repo,
      'docs/SRS/vi-du.vi.md',
      '---\nsdlc: 1\nid: SRS-VI-DU\ntype: SRS\n# Thiếu dòng đóng phần đầu\n\n## 1. Mục\n',
    );
  },
  // Tỷ lệ phủ BRQ tới FR (BR-COR-21; TC-TRC-013, 014, 016, 017, 018): `trc-phu-<B>-<A>[-na]`, B BRQ còn
  // hiệu lực, A BRQ có FR; `-na` thêm 1 BRQ "Không áp dụng".
  ...Object.fromEntries(
    [
      [0, 0, 0],
      [4, 3, 0],
      [41, 39, 0],
      [1, 1, 0],
      [2000, 1999, 0],
      [4, 4, 1],
    ].map(([b, a, na]) => [
      `trc-phu-${b}-${a}${na ? '-na' : ''}`,
      (repo) => trcCoverage(repo, b, a, na),
    ]),
  ),
  // SRS mẫu hai ngôn ngữ (BR-COR-08; TC-PUB-017, 018, 019): `srs-song-ngu` cùng tập mã, cùng 0.2;
  // `-08` bản tiếng Việt thêm FR-MAU-08; `-03` bản tiếng Việt phiên bản 0.3.
  'srs-song-ngu': (repo) => srsSongNgu(repo, false, '0.2'),
  'srs-song-ngu-08': (repo) => srsSongNgu(repo, true, '0.2'),
  'srs-song-ngu-03': (repo) => srsSongNgu(repo, false, '0.3'),
  // SRS mẫu có bảng FR, BR, API và bộ test case mẫu có bảng TC (TC-PUB-003, 006).
  'srs-bang': (repo) => {
    const head = (id, type, stage, title, lang) =>
      `---\nsdlc: 1\nid: ${id}\ntype: ${type}\nstage: ${stage}\ntitle: ${title}\nlanguage: ${lang}\nversion: "0.1"\n---\n# ${title}\n\n`;
    put(
      repo,
      'docs/SRS/SRS-DA-MAU-bang.vi.md',
      `${head('SRS-DA-MAU-BANG', 'SRS', 2, 'SRS mẫu có bảng đặc tả', 'vi')}## 1. Yêu cầu chức năng\n\n<!-- sdlc:table declares=FR -->\n| Mã | Yêu cầu | BRQ | Ưu tiên | Pha |\n|---|---|---|---|---|\n| FR-MAU-01 | Hệ thống lưu tài liệu theo giai đoạn | BRQ-01 | Bắt buộc | 1 |\n| FR-MAU-02 | Hệ thống tra cứu truy vết | BRQ-02 | Bắt buộc | 1 |\n| FR-MAU-03 | Hệ thống xuất ma trận | BRQ-03 | Tùy chọn | 2 |\n\n## 2. Quy tắc nghiệp vụ\n\n<!-- sdlc:table declares=BR -->\n| Mã | Quy tắc | FR |\n|---|---|---|\n| BR-MAU-01 | Mỗi tài liệu có một mã duy nhất | FR-MAU-01 |\n| BR-MAU-02 | Mã đã bỏ không cấp lại | FR-MAU-01 |\n\n## 3. Danh sách API\n\n<!-- sdlc:table declares=API -->\n| Mã | Tên | FR |\n|---|---|---|\n| API-01 | Lưu tài liệu | FR-MAU-01 |\n| API-02 | Tra cứu mã | FR-MAU-02 |\n`,
    );
    put(
      repo,
      'docs/TEST/test-case-mau.vi.md',
      `${head('TC-DA-MAU', 'TEST', 6, 'Bộ test case mẫu', 'vi')}## 1. Test case\n\n<!-- sdlc:table declares=TC -->\n| Mã | Yêu cầu | Bước | Kết quả mong đợi |\n|---|---|---|---|\n| TC-MAU-001 | FR-MAU-01 | Lưu một tài liệu | Có commit mới |\n| TC-MAU-002 | FR-MAU-02 | Tra cứu FR-MAU-01 | Thấy nơi khai báo |\n| TC-MAU-003 | BR-MAU-02 | Bỏ một mã rồi cấp mã mới | Không cấp lại mã đã bỏ |\n| TC-MAU-004 | API-01 | Gọi API lưu tài liệu | Trả 200 |\n`,
    );
  },
  // BRD mẫu chỉ có bản tiếng Việt (bản gốc), chưa có bản tiếng Anh (TC-PUB-014).
  'brd-chi-vi': (repo) => {
    rmSync(join(repo, BRD.replace('.vi.md', '.en.md')), { force: true });
  },
  // SRS nhỏ hai ngôn ngữ của DA-MAU cho nhóm CHG (TC-CHG): chuỗi BO-01 → BRQ-01 → FR-S1-01 → SCR-25; SCR-26 nằm ở nhánh FR-S1-02 (BRQ-02) để thêm tay trong TC-CHG-012
  // và FR cho mọi BRQ bắt buộc pha 1 của BRD mẫu, đạt CHK Chặn của cổng 2 để ký được cổng 2.
  'chg-srs': (repo) => {
    for (const lang of ['vi', 'en']) put(repo, `docs/SRS/SRS-DA-MAU-chg.${lang}.md`, srsChg(lang));
  },
  'brd-sai-cau-truc': (repo) => {
    edit(repo, BRD, (t) => t.replace('version: "0.2"\n---\n', 'version: "0.2"\n'));
  },
  // a3 (TC-S1-010): chỉ có phiếu ý tưởng hợp lệ, chưa có câu hỏi làm rõ. Ràng buộc đã biết ghi dài hơn
  // "Không có" để tác tử chạy được (máy chủ đòi 10 ký tự, xem DEF của TC-S1-004).
  'y-tuong': (repo) => {
    rmSync(join(repo, 'docs/BRD/.gitkeep'), { force: true });
    put(
      repo,
      `${BRD_DATA}/idea.yaml`,
      'problem: Đội dự án mất nhiều thời gian đối chiếu tài liệu giữa các giai đoạn\nusers: Chủ sản phẩm và chuyên viên phân tích của ngân hàng mẫu\noutcome: Mỗi yêu cầu truy vết được tới test case và bản phát hành\nconstraints: Không có ràng buộc đặc biệt\n',
    );
  },
  // a3: phiếu ý tưởng của BRD mẫu có Ràng buộc đã biết đủ 10 ký tự (TC-S1-011 kiểm ERR-S1-02, không vấp
  // ERR-S1-01 của "Không có").
  'y-tuong-hop-le': (repo) =>
    yamlEdit(repo, `${BRD_DATA}/idea.yaml`, (t) =>
      t.replace('constraints: Không có\n', 'constraints: Không có ràng buộc đặc biệt\n'),
    ),
  // a3: câu 3 của BRD mẫu chưa trả lời, chưa đánh dấu (TC-S1-011).
  'cau-hoi-chua-tra-loi': (repo) =>
    yamlEdit(repo, `${BRD_DATA}/questions.yaml`, (t) =>
      t.replace(
        '    status: answered\n    answer: Chủ sản phẩm và chuyên viên phân tích\n',
        '    status: unanswered\n',
      ),
    ),
  // a3: BRD tổng quan có đoạn "(chờ xác nhận, Open item 2)" (TC-S1-039).
  'cho-xac-nhan-2': (repo) => {
    edit(repo, BRD, (t) =>
      t.replace(
        '- Tích hợp với hệ thống lõi ngân hàng.',
        '- Tích hợp với hệ thống lõi ngân hàng (chờ xác nhận, Open item 2).',
      ),
    );
  },
  // a3 (TC-S2, giai-doan-2-3-4.yaml): BRD-MAU (BRQ-MAU-01 đến 04) và SRS-MAU phiên bản 0.3 ở Nháp đạt các
  // CHK-S2 chặn: FR-MAU-01..04, 07; BR-MAU-21 (ví dụ 95,1), 22, 23 (ví dụ 33,3); NFR-MAU-01, 02;
  // ERR-MAU-01, 02; SCR-MAU-04, 09; API-MAU-01, 02; điểm mở 3 của giai đoạn 2. Bộ lỗi cài sẵn bên dưới.
  // Dùng trên S1 với brd-mau; kịch bản ký cổng 1 (signGate) để mở giai đoạn 2.
  'srs-mau-s2': (repo) => {
    copyTree(repo, 'srs-mau-s2');
    rmSync(join(repo, 'docs/SRS/.gitkeep'), { force: true });
    const rows = [
      ['BRQ-MAU-01', 'Tính tỷ lệ hoàn thành hồ sơ', 'Compute file completion rate', 1],
      ['BRQ-MAU-02', 'Nhập số tiền giao dịch', 'Enter the transaction amount', 1],
      ['BRQ-MAU-03', 'Xuất báo cáo tháng', 'Export the monthly report', 1],
      ['BRQ-MAU-04', 'Tra cứu số dư', 'Look up the balance', 2],
    ];
    for (const [code, vi, en, pha] of rows) {
      addRow(repo, BRD, 'BRQ', `| ${code} | ${vi} | BO-01 | Bắt buộc | ${pha} | |`);
      addRow(
        repo,
        BRD.replace('.vi.md', '.en.md'),
        'BRQ',
        `| ${code} | ${en} | BO-01 | Must | ${pha} | |`,
      );
    }
  },
  // Dòng đánh giá BRD Q1 (câu hỏi nghiệp vụ, Mới) của tác tử đánh giá BRD (TC-S2-003).
  'brd-review-q1': (repo) =>
    put(
      repo,
      'docs/SRS/_data/brd-review.yaml',
      'items:\n  - id: 1\n    kind: question\n    brqCodes: [BRQ-MAU-02]\n    content: Giới hạn số tiền có áp dụng cho khách hàng doanh nghiệp không?\n    status: new\n',
    ),
  // Danh sách chức năng 3 chức năng, chưa duyệt (TC-S2-015 đến 017).
  'chuc-nang-3': (repo) =>
    put(
      repo,
      'docs/SRS/_data/functions.yaml',
      'items:\n  - no: 1\n    name: Tính tỷ lệ hoàn thành hồ sơ\n    phase: 1\n  - no: 2\n    name: Nhập số tiền giao dịch\n    phase: 1\n  - no: 3\n    name: Xuất báo cáo tháng\n    phase: 1\n',
    ),
  'fr-mau-07-pha-5': (repo) =>
    srsEdit(repo, (t) =>
      t.replace('| BRQ-MAU-04 | Tùy chọn | 2 |', '| BRQ-MAU-04 | Tùy chọn | 5 |'),
    ),
  'fr-mau-03-thieu-brq': (repo) =>
    srsEdit(repo, (t) => t.replace('XLSX | BRQ-MAU-03 |', 'XLSX | |')),
  'brq-mau-03-khong-fr': (repo) =>
    srsEdit(repo, (t) => t.replace('XLSX | BRQ-MAU-03 |', 'XLSX | BRQ-MAU-02 |')),
  'brq-mau-03-khong-ap-dung': (repo) =>
    srsEdit(repo, (t) =>
      t
        .replace('XLSX | BRQ-MAU-03 |', 'XLSX | BRQ-MAU-02 |')
        .replace(
          '## 2. Chức năng\n',
          'BRQ-MAU-03: Không áp dụng: Chuyển sang dự án khác.\n\n## 2. Chức năng\n',
        ),
    ),
  'br-mau-22-thieu-khi': (repo) =>
    srsEdit(repo, (t) =>
      t.replace('Phạm vi: FR-MAU-02. KHI nhập số tiền THÌ', 'Phạm vi: FR-MAU-02. KHI THÌ'),
    ),
  'vi-du-95-2': (repo) => srsEdit(repo, (t) => t.replace('result: "95,1"', 'result: "95,2"')),
  'vi-du-23-thieu-lam-tron': (repo) =>
    srsEdit(repo, (t) =>
      t.replace('variables: {A: 1, B: 3}\nrounding: truncate\n', 'variables: {A: 1, B: 3}\n'),
    ),
  'nfr-mau-02-thieu-chi-tieu': (repo) =>
    srsEdit(repo, (t) =>
      t.replace(
        '| NFR-MAU-02 | Thời gian phản hồi của tra cứu | Tối đa 3 giây |',
        '| NFR-MAU-02 | Thời gian phản hồi phải tốt | Thời gian phản hồi phải tốt |',
      ),
    ),
  'nfr-mau-02-cho-xac-nhan': (repo) =>
    srsEdit(repo, (t) =>
      t.replace(
        '| NFR-MAU-02 | Thời gian phản hồi của tra cứu | Tối đa 3 giây |',
        '| NFR-MAU-02 | Thời gian phản hồi của tra cứu | (chờ xác nhận, Open item 3) |',
      ),
    ),
  'scr-mau-09-thieu-fr': (repo) =>
    srsEdit(repo, (t) =>
      t.replace('thông báo lỗi ERR-MAU-02 | FR-MAU-03 |', 'thông báo lỗi ERR-MAU-02 | |'),
    ),
  'so-tien-thieu-kiem-tra': (repo) =>
    srsEdit(repo, (t) =>
      t.replace(
        '| 1 | Số tiền | Số | M | (trống) | Từ 1 đến 500.000.000 theo BR-MAU-22: ERR-MAU-01 |',
        '| 1 | Số tiền | Số | M | (trống) | |',
      ),
    ),
  // Mục 7.1 của SRS mẫu đánh dấu `sdlc:item code=API-MAU-01` theo quy ước DDD-02 mục 5 (bảng đầu vào,
  // đầu ra của API nằm trong mục có chỉ thị), để SCR-35 tìm được bảng của API (TC-S2-033).
  'api-mau-01-item': (repo) =>
    edit(repo, SRS_MAU, (t) =>
      t.replace(
        '### 7.1. Đầu vào, đầu ra của API-MAU-01\n',
        '<!-- sdlc:item code=API-MAU-01 -->\n### 7.1. Đầu vào, đầu ra của API-MAU-01\n',
      ),
    ),
  'api-mau-02-thieu-fr': (repo) =>
    srsEdit(repo, (t) => t.replace('| Mục 7.1 | FR-MAU-03 | 1 |', '| Mục 7.1 | | 1 |')),
  'err-mau-09': (repo) =>
    srsEdit(repo, (t) =>
      t.replace(
        'thông báo lỗi ERR-MAU-01 | FR-MAU-02 |',
        'thông báo lỗi ERR-MAU-01, ERR-MAU-09 | FR-MAU-02 |',
      ),
    ),
  'nhanh-chong': (repo) =>
    srsEdit(repo, (t) =>
      t.replace(
        'Hệ thống xử lý yêu cầu tra cứu số dư trong tối đa 2 giây',
        'Hệ thống xử lý nhanh chóng yêu cầu tra cứu số dư',
      ),
    ),
  // "nhanh chóng" chỉ trong trích dẫn nguyên văn BRD, bảng thuật ngữ, bảng danh mục từ mơ hồ (TC-S2-041).
  'nhanh-chong-ngoai-le': (repo) =>
    srsEdit(repo, (t) =>
      t.replace(
        '## 2. Chức năng\n',
        '> Trích BRD nguyên văn: "Khách hàng muốn tra cứu nhanh chóng."\n\n## Thuật ngữ\n\n| Thuật ngữ | Giải thích |\n|---|---|\n| Nhanh chóng | Từ mơ hồ, thay bằng chỉ tiêu đo được |\n\n## Danh mục từ mơ hồ\n\n| Từ | Cách thay |\n|---|---|\n| nhanh chóng | Ghi thời gian tối đa kèm đơn vị |\n\n## 2. Chức năng\n',
      ),
    ),
};
/**
 * a3 (TC-S3, giai-doan-2-3-4.yaml): quyết định "Kiểu kiến trúc máy chủ" với 3 phương án Một khối, Dịch vụ
 * tách rời, Không máy chủ, chấm đủ mọi NFR của SRS (trạng thái S3). `opts`: only (chỉ Một khối),
 * nfr02 (lý do ô NFR-02 của Không máy chủ), banned (Dịch vụ tách rời dùng "Thư viện cũ X").
 */
function archOptions(repo, opts = {}) {
  const dir = join(repo, 'docs/SRS');
  const nfrs = [
    ...new Set(
      readdirSync(dir)
        .filter((f) => f.endsWith('.vi.md'))
        .flatMap((f) =>
          [...readFileSync(join(dir, f), 'utf8').matchAll(/^\| (NFR-\d+) \|/gm)].map((m) => m[1]),
        ),
    ),
  ].sort();
  const option = (name, description, nfr02) =>
    `  - decisionKey: kieu-kien-truc\n    name: ${name}\n    description: ${description}\n    pros: Ưu điểm của ${name}\n    cons: Nhược điểm của ${name}\n    ratings:\n${nfrs
      .map(
        (n) =>
          `      - nfr: ${n}\n        level: meets\n        reason: ${n === 'NFR-02' && nfr02 !== undefined ? JSON.stringify(nfr02) : `${name} đáp ứng ${n}`}\n`,
      )
      .join('')}    chosen: false\n`;
  const items = [option('Một khối', 'Một tiến trình máy chủ duy nhất')];
  if (!opts.only) {
    items.push(
      option(
        'Dịch vụ tách rời',
        opts.banned
          ? 'Các dịch vụ nhỏ dùng Thư viện cũ X để gọi nhau'
          : 'Các dịch vụ nhỏ gọi nhau qua HTTP',
      ),
    );
    items.push(option('Không máy chủ', 'Hàm chạy theo sự kiện', opts.nfr02));
  }
  put(
    repo,
    'docs/TSD/_data/options.yaml',
    `decisions:\n  - key: kieu-kien-truc\n    title: Kiểu kiến trúc máy chủ\n    context: Chọn kiểu kiến trúc cho máy chủ web của công cụ\nitems:\n${items.join('')}`,
  );
  if (opts.banned)
    put(
      repo,
      'docs/TSD/_data/constraints.yaml',
      'items:\n  - kind: must_not_use\n    name: Thư viện cũ X\n    note: Hết hỗ trợ\n',
    );
}
Object.assign(FIXTURES, {
  'phuong-an-kien-truc': (repo) => archOptions(repo),
  'phuong-an-1': (repo) => archOptions(repo, { only: true }),
  // Lý do rỗng trong tệp bị lược đồ từ chối (minLength 1): ghi một dấu cách, ô vẫn trống sau khi bỏ khoảng trắng.
  'nfr-02-trong': (repo) => archOptions(repo, { nfr02: ' ' }),
  'nfr-02-x': (repo) => archOptions(repo, { nfr02: 'x' }),
  'thu-vien-cu-x': (repo) => archOptions(repo, { banned: true }),
  'cong-nghe-postgresql': (repo) =>
    edit(repo, 'docs/TSD/TSD-SDLC-Studio.vi.md', (t) =>
      t.replace(
        '| TypeScript | 5 trở lên |',
        '| PostgreSQL | 16 | PostgreSQL License | Hạ tầng sẵn có của ngân hàng mẫu | ADR-004 |\n| TypeScript | 5 trở lên |',
      ),
    ),
  'bo-dem-y': (repo) =>
    edit(repo, 'docs/TSD/TSD-SDLC-Studio.vi.md', (t) =>
      t.replace(
        '| TypeScript | 5 trở lên |',
        '| Bộ đệm Y | 3 | MIT | Lưu tạm kết quả tra cứu | |\n| TypeScript | 5 trở lên |',
      ),
    ),
  'rang-buoc-postgresql': (repo) =>
    put(
      repo,
      'docs/TSD/_data/constraints.yaml',
      'items:\n  - kind: must_use\n    name: PostgreSQL\n    version: "16"\n    note: Hạ tầng sẵn có của ngân hàng mẫu\n',
    ),
});
// a5 (TC-S3-025 đến 048, giai-doan-2-3-4.yaml): bộ dữ liệu MAU trên DDD, TSD thật của trạng thái S3. Mã của TC
// sai ngữ pháp mã (mục 5.3 của DDD-00: CMP-\d{2}, ADR-\d{3}, API-\d{2}, NFR-\d{2}, UC-\d.\d) nên đổi:
// CMP-MAU-05 -> CMP-95, CMP-MAU-09 -> CMP-99, ADR-MAU-02 -> ADR-902, ADR-MAU-04 -> ADR-904,
// API-MAU-01 -> API-91, API-MAU-02 -> API-92, NFR-MAU-03 -> NFR-93, UC-MAU-01 -> UC-91.1, UC-MAU-02 -> UC-91.2.
// Nền `tsd-mau`: pha hiện tại 2; SRS-MAU3 (FR-MAU-01 pha 2 chưa gán, FR-MAU-02, 09 pha 2 gán CMP-96,
// FR-MAU-08 pha 3 chưa gán; API-91 khớp hợp đồng; UC-91.1 có sơ đồ tuần tự); CMP-95 (chưa có yêu cầu);
// thực thể TaiKhoan 1-n GiaoDich. Chỉ sửa bản gốc (vi): CHK-S3 chỉ đọc tệp ngôn ngữ gốc.
const TSD_MAIN = 'docs/TSD/TSD-SDLC-Studio.vi.md';
const TSD_ADR = 'docs/TSD/TSD-ADR.vi.md';
const INTEGRATIONS = 'docs/DDD/api/integrations.yaml';
const SRS_MAU3 = 'docs/SRS/SRS-MAU3.vi.md';
const RULES = 'docs/TSD/_data/assignment-rules.yaml';
const mauOverride = (fr, cmp) => `- fr: ${fr}\n  mode: add\n  cmps:\n  - ${cmp}\n`;
/** Thêm dòng sau dòng cuối của bảng có dòng tiêu đề `header`. */
function addAfterHeader(repo, rel, header, row) {
  edit(repo, rel, (t) => {
    const lines = t.split('\n');
    let i = lines.findIndex((l) => l.startsWith(header));
    if (i < 0) throw new Error(`${rel} không có bảng ${header}`);
    while (i < lines.length && lines[i].startsWith('|')) i += 1;
    lines.splice(i, 0, row);
    return lines.join('\n');
  });
}
const cmpRow = (code, name, kind, adr = '') =>
  `| ${code} | ${name} | ${name} của bộ dữ liệu SIT | ${kind} | \`packages/mau\` | ${adr} | 2 | |`;
const adrRow = (code, title) => `| ${code} | ${title} | Đề xuất | | |`;
const API91 = `  - x-srs-api: API-91
    name: Tạo giao dịch
    component: CMP-96
    transport: HTTP nội bộ của hệ thống lõi
    errors: [ERR-MAU-02]
    operations:
      - operationId: mau.taoGiaoDich
        input:
          type: object
          required: [soTien, maKhachHang]
          properties:
            soTien: {type: number, x-srs-field: soTien}
            maKhachHang: {type: string, x-srs-field: maKhachHang}
        output:
          type: object
          required: [maGiaoDich]
          properties:
            maGiaoDich: {type: string, x-srs-field: maGiaoDich}
`;
const ENTITIES_MAU = `- name: TaiKhoan
  title: Tài khoản
  doc: DDD-03
  store: Bảng tai_khoan
  cmp: CMP-96
  fields:
  - name: soTaiKhoan
    type: string
    required: true
    constraint: Duy nhất, 10 chữ số
    description: Số tài khoản
  - name: soDu
    type: number
    required: true
    constraint: Không âm
    description: Số dư
  - name: giaoDich
    type: list:GiaoDich
    required: false
    description: Các giao dịch của tài khoản
- name: GiaoDich
  title: Giao dịch
  doc: DDD-03
  store: Bảng giao_dich
  cmp: CMP-96
  fields:
  - name: maGiaoDich
    type: string
    required: true
    constraint: Duy nhất
    description: Mã giao dịch
  - name: soTien
    type: number
    required: true
    constraint: Từ 1 đến 500.000.000
    description: Số tiền
`;
const seqDiagram = (uc) =>
  `\n## Phụ lục SIT: sơ đồ ${uc}\n\n<!-- sdlc:diagram type=sequence ref=${uc} -->\n\`\`\`mermaid\nsequenceDiagram\n    actor GDV as Giao dịch viên\n    GDV->>CMP96: Tạo giao dịch (API-91)\n    CMP96-->>GDV: Mã giao dịch\n\`\`\`\n`;
const intEdit = (repo, f) => edit(repo, INTEGRATIONS, f);
Object.assign(FIXTURES, {
  'tsd-mau': (repo) => {
    copyTree(repo, 'tsd-mau');
    edit(repo, '.sdlc/project/project.yaml', (t) =>
      t.replace(/^currentPhase: \d+$/m, 'currentPhase: 2'),
    );
    addRow(repo, TSD_MAIN, 'CMP', cmpRow('CMP-95', 'Thành phần mẫu 05', 'Nghiệp vụ'));
    addRow(repo, TSD_MAIN, 'CMP', cmpRow('CMP-96', 'Giao dịch mẫu', 'Nghiệp vụ'));
    addRow(
      repo,
      TSD_ADR,
      'ADR',
      adrRow('ADR-902', 'Thêm mã truy vết kỹ thuật vào API giao dịch mẫu'),
    );
    edit(
      repo,
      RULES,
      (t) =>
        `${t.replace(/\n*$/, '\n')}${mauOverride('FR-MAU-02', 'CMP-96')}${mauOverride('FR-MAU-09', 'CMP-96')}`,
    );
    intEdit(repo, (t) => `${t.replace(/\n*$/, '\n')}${API91}`);
    edit(repo, 'docs/DDD/_data/entities.yaml', (t) => `${t.replace(/\n*$/, '\n')}${ENTITIES_MAU}`);
    edit(
      repo,
      'docs/DDD/DDD-03-danh-gia-ky-thuat-tsd-ddd.vi.md',
      (t) => `${t.replace(/\n*$/, '\n')}${seqDiagram('UC-91.1')}`,
    );
  },
  // TC-S3-026, 027: mọi FR pha 1, 2 đã gán (FR-MAU-01 vào CMP-95).
  'fr-mau-01-gan': (repo) => edit(repo, RULES, (t) => `${t}${mauOverride('FR-MAU-01', 'CMP-95')}`),
  // TC-S3-028: FR-MAU-09 (pha 2) chưa gán CMP.
  'fr-mau-09-chua-gan': (repo) =>
    edit(repo, RULES, (t) => t.replace(mauOverride('FR-MAU-09', 'CMP-96'), '')),
  // TC-S3-029: CMP-99 hạ tầng dùng chung có ADR-904, không có FR, NFR.
  'cmp-99-ha-tang': (repo) => {
    addRow(
      repo,
      TSD_ADR,
      'ADR',
      adrRow('ADR-904', 'Dùng chung bộ đệm phiên cho mọi thành phần mẫu'),
    );
    addRow(
      repo,
      TSD_MAIN,
      'CMP',
      cmpRow('CMP-99', 'Bộ đệm phiên dùng chung', 'Hạ tầng dùng chung', 'ADR-904'),
    );
  },
  // TC-S3-048: TSD có thêm 4 CMP (CMP-95 đến 98) chưa có DDD; dùng trên S3 (không kèm tsd-mau).
  'ddd-4-cmp': (repo) => {
    for (const n of [95, 96, 97, 98])
      addRow(repo, TSD_MAIN, 'CMP', cmpRow(`CMP-${n}`, `Thành phần mẫu ${n}`, 'Nghiệp vụ'));
    // Ảnh SCR của giai đoạn 4 có trong lịch sử mẫu ở S3 được lưu như văn bản (CRLF): cây phụ mới của tác tử thấy
    // 8 ảnh "đã sửa" nên đơn vị bị loại ERR-PRJ-05 (ngoài thư mục ghi). Bỏ thư mục này (không dùng ở giai đoạn 3).
    rmSync(join(repo, '.sdlc/stages/S4/screenshots'), { recursive: true, force: true });
  },
  // TC-S3-031: NFR-93 có dòng gán NFR (CMP-96) nhưng không ADR, không cách đáp ứng.
  'nfr-93': (repo) => {
    addRow(
      repo,
      SRS_MAU3,
      'NFR',
      '| NFR-93 | Thời gian phản hồi của tạo giao dịch | Tối đa 2 giây | Đo thời gian phản hồi | 2 |',
    );
    addAfterHeader(repo, TSD_MAIN, '| NFR | CMP | ADR | Cách đáp ứng |', '| NFR-93 | CMP-96 | | |');
  },
  // TC-S3-035: API-92 khai báo trong SRS, DDD không có hợp đồng nào ghi API-92.
  'api-92': (repo) =>
    addRow(
      repo,
      SRS_MAU3,
      'API',
      '| API-92 | Tra cứu số dư | Ứng dụng ngân hàng | Hệ thống lõi | FR-MAU-09 | 2 |',
    ),
  // TC-S3-037, 046: DDD ghi soTien kiểu chuỗi.
  'so-tien-chuoi': (repo) =>
    intEdit(repo, (t) =>
      t.replace(
        'soTien: {type: number, x-srs-field: soTien}',
        'soTien: {type: string, x-srs-field: soTien}',
      ),
    ),
  // TC-S3-038: DDD ghi maKhachHang không bắt buộc.
  'ma-kh-khong-bat-buoc': (repo) =>
    intEdit(repo, (t) => t.replace('required: [soTien, maKhachHang]', 'required: [soTien]')),
  // TC-S3-039: DDD không ghi ERR-MAU-02, có thêm trường ghiChu mà SRS không có.
  'err-02-ghi-chu': (repo) =>
    intEdit(repo, (t) =>
      t
        .replace(
          '    errors: [ERR-MAU-02]\n    operations:\n      - operationId: mau.taoGiaoDich',
          '    errors: []\n    operations:\n      - operationId: mau.taoGiaoDich',
        )
        .replace(
          '            maKhachHang: {type: string, x-srs-field: maKhachHang}\n',
          '            maKhachHang: {type: string, x-srs-field: maKhachHang}\n            ghiChu: {type: string}\n',
        ),
    ),
  // TC-S3-040: DDD có trường kỹ thuật maTruyVet ghi ADR-902.
  'ma-truy-vet': (repo) =>
    intEdit(repo, (t) =>
      t.replace(
        '            maKhachHang: {type: string, x-srs-field: maKhachHang}\n',
        '            maKhachHang: {type: string, x-srs-field: maKhachHang}\n            maTruyVet: {type: string, x-technical: true, x-adr: ADR-902}\n',
      ),
    ),
  // TC-S3-036: tệp đặc tả API (integrations.yaml) sai cú pháp ở dòng 12.
  'dac-ta-api-loi-12': (repo) =>
    intEdit(repo, (t) => {
      const lines = t.split('\n');
      lines[11] = 'loiCuPhap: "chưa đóng ngoặc kép';
      return lines.join('\n');
    }),
  // TC-S3-041: UC-91.2 không có sơ đồ tuần tự; đối tượng "Khoản vay" có trạng thái không có sơ đồ trạng thái.
  'uc-91-2-khoan-vay': (repo) => {
    addRow(
      repo,
      SRS_MAU3,
      'UC',
      '| UC-91.2 | Tra cứu số dư | Giao dịch viên | Must Have | FR-MAU-09 |',
    );
    edit(
      repo,
      'docs/DDD/_data/stateful-objects.yaml',
      (t) => `${t.replace(/\n*$/, '\n')}  - name: Khoản vay\n    source: SRS-MAU3\n`,
    );
  },
});
const SRS_MAU = 'docs/SRS/SRS-MAU.vi.md';
/** Sửa cả hai bản ngôn ngữ của SRS-MAU (bộ đọc kiểm cả bản en). */
const srsEdit = (repo, f) => {
  edit(repo, SRS_MAU, f);
  edit(repo, SRS_MAU.replace('.vi.md', '.en.md'), f);
};

/** Ghi hồ sơ lần nộp (và trả lại) của cổng `gate` theo `.sdlc/gates/G<n>` (gatePaths của lõi). */
export function gateRecords(repo, gate, subs, returns = []) {
  const commit = git(repo, ['rev-parse', 'HEAD']);
  for (const s of subs) {
    put(
      repo,
      `.sdlc/gates/G${gate}/submissions/${s.seq}.yaml`,
      `gate: ${gate}\nseq: ${s.seq}\ncommit: ${commit}\nsubmittedBy: nguoi-dung-mau-a\nsubmittedAt: 2026-12-0${s.seq}T08:00:00Z\ndocuments:\n${s.documents.map((d) => `- docId: ${d.docId}\n  version: "${d.version}"\n`).join('')}result: ${s.result}\nchecks: []\n`,
    );
  }
  for (const r of returns) {
    put(
      repo,
      `.sdlc/gates/G${gate}/returns/${r.seq}.yaml`,
      `gate: ${gate}\nsubmissionSeq: ${r.seq}\nby: nguoi-dung-mau-a\nsignRole: Chủ sản phẩm\nat: 2026-12-0${r.seq}T09:00:00Z\nreason: ${r.reason}\n`,
    );
  }
}

// Bộ dữ liệu của TC-S5 (sit-fixtures-s5.mjs), nạp lại mỗi lần như tệp này.
const { S5_FIXTURES } = await import(`./sit-fixtures-s5.mjs?t=${Date.now()}`);
// Bộ dữ liệu của TC-S6, TC-S4 (sit-fixtures-s46.mjs), nạp lại mỗi lần như tệp này.
const { FIXTURES_S46 } = await import(`./sit-fixtures-s46.mjs?t=${Date.now()}`);

export function applyFixtures(repo, names, ctx) {
  for (const name of names) {
    const f = FIXTURES[name] ?? S5_FIXTURES[name] ?? FIXTURES_S46[name];
    if (!f) throw new Error(`Bộ dữ liệu không có: ${name}`);
    f(repo, ctx);
  }
  git(repo, ['add', '-A']);
  git(repo, ['commit', '-q', '--allow-empty', '-m', `Dữ liệu SIT: ${names.join(', ')}`]);
}

/**
 * Quét bí mật và dữ liệu cá nhân trong một thư mục (TC-EVL-011, FR-EVL-04), dùng qua `/__sit/scan`:
 * khóa API, khóa riêng, mật khẩu ghi thẳng; thư điện tử ngoài tên miền dành cho ví dụ (RFC 2606, RFC 6761);
 * số điện thoại di động Việt Nam; số định danh 12 chữ số; số thẻ 13 đến 19 chữ số hợp lệ theo Luhn.
 */
export function scanSensitive(root) {
  const SECRET = [
    ['khóa API Anthropic', /sk-ant-[A-Za-z0-9_-]{10,}/g],
    ['khóa AWS', /AKIA[0-9A-Z]{16}/g],
    ['khóa riêng', /-----BEGIN [A-Z ]*PRIVATE KEY-----/g],
    ['mã GitHub', /gh[pousr]_[A-Za-z0-9]{30,}/g],
    ['mã Slack', /xox[baprs]-[A-Za-z0-9-]{10,}/g],
    [
      'mật khẩu hoặc khóa ghi thẳng',
      /\b(api[_-]?key|password|passwd|secret|token)\s*[:=]\s*['"]?[A-Za-z0-9_\-/+]{12,}/gi,
    ],
  ];
  const EXAMPLE = /(^|\.)(example\.(com|net|org)|example|test|invalid|localhost)$/i;
  const luhn = (d) => {
    let sum = 0;
    for (let i = 0; i < d.length; i++) {
      let n = Number(d[d.length - 1 - i]);
      if (i % 2 === 1) n = n * 2 > 9 ? n * 2 - 9 : n * 2;
      sum += n;
    }
    return sum % 10 === 0;
  };
  const findings = [];
  const emails = new Set();
  let files = 0;
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name !== '.git' && e.name !== 'node_modules') walk(p);
        continue;
      }
      files++;
      const rel = p.slice(root.length + 1);
      readFileSync(p, 'utf8')
        .split('\n')
        .forEach((text, i) => {
          const hit = (kind, value) => findings.push({ file: rel, line: i + 1, kind, value });
          for (const [kind, re] of SECRET) for (const m of text.matchAll(re)) hit(kind, m[0]);
          for (const m of text.matchAll(/[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g)) {
            emails.add(m[0]);
            if (!EXAMPLE.test(m[1])) hit('thư điện tử ngoài tên miền ví dụ', m[0]);
          }
          for (const m of text.matchAll(/(?<![\d.])(?:\+84|0)[35789]\d{8}(?![\d.])/g))
            hit('số điện thoại', m[0]);
          for (const m of text.matchAll(/(?<![\d.])0\d{11}(?![\d.])/g))
            hit('số định danh cá nhân', m[0]);
          for (const m of text.matchAll(/(?<![\d.])\d(?:[ -]?\d){12,18}(?![\d.])/g)) {
            const d = m[0].replace(/\D/g, '');
            if (d.length >= 13 && d.length <= 19 && luhn(d)) hit('số thẻ hợp lệ', m[0]);
          }
        });
    }
  };
  walk(root);
  return { root, files, count: findings.length, findings, emails: [...emails].sort() };
}
