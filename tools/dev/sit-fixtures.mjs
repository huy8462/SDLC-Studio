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

/** Các bộ dữ liệu theo tên. Mỗi bộ là hàm `(repo, ctx) => void` chỉ đổi tệp, không commit. */
export const FIXTURES = {
  // Giai đoạn 1 (giai-doan-1.yaml): BRD mẫu ngân hàng đạt các CHK Chặn của cổng 1.
  'brd-mau': (repo) => {
    rmSync(join(repo, 'docs/BRD/.gitkeep'), { force: true });
    copyTree(repo, 'brd-mau');
  },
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
        '- Tích hợp với hệ thống lõi ngân hàng (chờ xác nhận, `Open item 7`).',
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
  'brd-sai-cau-truc': (repo) => {
    edit(repo, BRD, (t) => t.replace('version: "0.2"\n---\n', 'version: "0.2"\n'));
  },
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

export function applyFixtures(repo, names, ctx) {
  for (const name of names) {
    const f = FIXTURES[name];
    if (!f) throw new Error(`Bộ dữ liệu không có: ${name}`);
    f(repo, ctx);
  }
  git(repo, ['add', '-A']);
  git(repo, ['commit', '-q', '--allow-empty', '-m', `Dữ liệu SIT: ${names.join(', ')}`]);
}
