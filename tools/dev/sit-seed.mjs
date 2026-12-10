#!/usr/bin/env node
// Bộ dựng dữ liệu mẫu DA-MAU cho môi trường SIT và UAT (TSK-147; FR-S6-05, FR-S6-08, FR-S6-20).
//
// Trạng thái chuẩn (điều kiện trước của bộ TC và kịch bản UAT, xem tools/dev/sit-seed.md):
//   S0  bản cài đặt đã thiết lập, chưa có DA-MAU; có các thư mục kiểm thử (repo trống, thư mục thường,
//       repo chỉ đọc) và dự án DA-KHAC.
//   S1  DA-MAU vừa tạo (giai đoạn 1 đang soạn), người dùng mẫu A đến F với phân vai như bộ dữ liệu.
//   Sn  (n = 2 đến 6) DA-MAU ở giai đoạn n, cổng 1 đến n-1 Đã ký: repo lấy từ lịch sử của dự án mẫu
//       SDLC-STUDIO (buổi test Windows Pha 3, bản `du-an-p3.bundle`) tại commit ký cổng n-1, đổi mã dự
//       án thành DA-MAU và thêm người dùng mẫu (một commit "Dữ liệu SIT").
//
// Chạy (máy chủ của hệ thống được kiểm thử đang chạy, ví dụ bằng `sit-env.mjs`):
//   node tools/dev/sit-seed.mjs --url http://127.0.0.1:4690 --stage 6 --sample <bundle hoặc repo> \
//     [--env sit-studio] [--dir <thư mục kiểm thử>]
//   node tools/dev/sit-seed.mjs --write-map    # sinh lại tools/dev/sit-seed-states.yaml
//
// Tiêu đề phiên (Cookie, Origin) đọc từ kho bí mật ở khóa `sdlc-studio/environment/<env>` do
// `sit-env.mjs` ghi; hoặc biến môi trường SDLC_STUDIO_COOKIE. Dự án, người dùng, phân vai được tạo
// qua API của hệ thống; riêng repo của Sn (n >= 2) dựng bằng git từ bộ mẫu. Không gọi Claude.
import { execFileSync } from 'node:child_process';
import { chmodSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { parse, stringify } from 'yaml';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const STATES_FILE = join(ROOT, 'tools/dev/sit-seed-states.yaml');
const TEST_DIR = join(ROOT, 'docs/TEST');

/** Commit của dự án mẫu (`du-an-p3.bundle`) tại đó cổng n-1 vừa Đã ký, cho trạng thái Sn. */
export const SAMPLE_COMMITS = {
  2: 'aea3e07d', // Ký cổng 1, lần 1, Chủ sản phẩm
  3: 'a3d8b55d', // Ký cổng 2, lần 1, Trưởng nhóm BA
  4: '9049cb6a', // Ký cổng 3, lần 2 (sau khi cổng 4 Đã ký)
  5: '9049cb6a',
  6: 'dc382286', // Ký cổng 5, lần 4, Trưởng nhóm kỹ thuật
};

/** Người dùng mẫu (docs/TEST/_data/test-data/du-an-mau.yaml): quyền và vai trò ký. */
export const SAMPLE_USERS = [
  {
    key: 'A',
    displayName: 'Người dùng mẫu A',
    email: 'nguoi-dung-a@example.com',
    permissions: ['admin', 'author', 'signer', 'viewer'],
    signRoles: [
      'Chủ sản phẩm',
      'Đơn vị nghiệp vụ',
      'Trưởng nhóm BA',
      'Kiến trúc sư trưởng',
      'Trưởng thiết kế',
      'Trưởng nhóm kỹ thuật',
      'Trưởng nhóm kiểm thử',
      'Vận hành',
      'An toàn thông tin',
    ],
  },
  {
    key: 'B',
    displayName: 'Người dùng mẫu B',
    email: 'nguoi-dung-b@example.com',
    permissions: ['author'],
    signRoles: [],
  },
  {
    key: 'C',
    displayName: 'Người dùng mẫu C',
    email: 'nguoi-dung-c@example.com',
    permissions: ['signer'],
    signRoles: ['Chủ sản phẩm'],
  },
  {
    key: 'D',
    displayName: 'Người dùng mẫu D',
    email: 'nguoi-dung-d@example.com',
    permissions: ['viewer'],
    signRoles: [],
  },
  {
    key: 'E',
    displayName: 'Người dùng mẫu E',
    email: 'nguoi-dung-e@example.com',
    permissions: ['signer'],
    signRoles: ['Đơn vị nghiệp vụ', 'Trưởng nhóm kiểm thử'],
  },
  {
    key: 'F',
    displayName: 'Người dùng mẫu F',
    email: 'nguoi-dung-f@example.com',
    permissions: ['author', 'signer'],
    signRoles: ['Trưởng nhóm kỹ thuật'],
  },
];

/** Thư mục kiểm thử của bộ dữ liệu (`field_checks`, `repo_dir`). */
export const TEST_DIRS = {
  emptyRepos: [
    'repo-da-mau',
    'repo-da-khac',
    ...Array.from({ length: 7 }, (_, i) => `repo-moi-${i + 1}`),
  ],
  plain: ['thu-muc-thuong'],
  readOnly: ['repo-chi-doc'],
};

// ------------------------------------------------------------------ ánh xạ TC, UC sang trạng thái

const MODULE_STATE = { PRJ: 1, DOC: 2, TRC: 3, GAT: 2, PUB: 2, CHG: 3, AIC: 1, EVL: 1 };

/**
 * Trạng thái chuẩn của một TC theo mã và điều kiện trước. Hàm thuần. Thứ tự: điều kiện trước nói rõ
 * (chưa có dự án; giai đoạn n mở; cổng n Đã ký), rồi theo nhóm của mã TC.
 */
export function stateOf(code, precondition) {
  const p = precondition.toLowerCase();
  if (
    /repo git trống|chưa thuộc dự án|không phải repo|không có trên máy|chỉ có quyền đọc|chưa thiết lập|thiết lập lần đầu|chưa có dự án/.test(
      p,
    )
  )
    return 0;
  const sign = [...p.matchAll(/cổng (\d)[^;.]*?đã ký/g)].map((m) => Number(m[1]) + 1);
  const open = [...p.matchAll(/giai đoạn (\d)[^;.]*?(mở|đang soạn|đang làm)/g)].map((m) =>
    Number(m[1]),
  );
  const explicit = [...sign, ...open].filter((n) => n >= 1 && n <= 6);
  if (explicit.length > 0) return Math.max(...explicit);
  const m = /^TC-(S(\d)|[A-Z]+)-/.exec(code);
  if (m?.[2]) return Number(m[2]);
  return MODULE_STATE[m?.[1] ?? ''] ?? 1;
}

/** Trạng thái chuẩn của một UC UAT theo nhóm (UC-1.x lõi dự án ... UC-16.x giai đoạn 6). Hàm thuần. */
export function ucStateOf(uc) {
  const [major, minor] = uc.replace('UC-', '').split('.').map(Number);
  if (major === 1) return minor === 1 ? 0 : 1;
  if (major >= 11 && major <= 16) return major - 10;
  return 3;
}

/** TC từ các bảng `declares=TC` của tài liệu TEST ngôn ngữ gốc. */
export function readTestCases(text) {
  const out = [];
  for (const line of text.split('\n')) {
    if (!line.startsWith('| TC-')) continue;
    const c = line
      .trim()
      .replace(/^\||\|$/g, '')
      .split('|')
      .map((x) => x.trim());
    out.push({ code: c[0], precondition: c[2] ?? '', mode: c[7] ?? '', priority: c[8] ?? '' });
  }
  return out;
}

/** UC trong kịch bản UAT (`### UC-x.y Tên`). */
export function readUcs(text) {
  return [...text.matchAll(/^### (UC-\d+\.\d+) (.+)$/gm)].map((m) => ({ uc: m[1], title: m[2] }));
}

/** Nội dung `sit-seed-states.yaml`: mỗi TC Bắt buộc và mỗi UC trong phạm vi UAT kèm trạng thái. */
export function statesMap(tcs, ucs, uatScope) {
  const must = tcs.filter((t) => t.priority === 'Bắt buộc');
  const byState = (list, f) =>
    Object.fromEntries(
      [0, 1, 2, 3, 4, 5, 6].map((s) => [`S${s}`, list.filter((x) => f(x) === s).length]),
    );
  const scoped = ucs.filter((u) => uatScope.includes(u.uc));
  return {
    sample: true,
    description:
      'Trạng thái chuẩn của DA-MAU cho từng TC Bắt buộc và UC trong phạm vi UAT (TSK-147). Sinh bằng `node tools/dev/sit-seed.mjs --write-map`; sửa quy tắc trong sit-seed.mjs.',
    states: {
      S0: 'Đã thiết lập, chưa có DA-MAU; thư mục kiểm thử và DA-KHAC',
      S1: 'DA-MAU giai đoạn 1 đang soạn; người dùng mẫu A đến F',
      S2: 'DA-MAU giai đoạn 2; cổng 1 Đã ký',
      S3: 'DA-MAU giai đoạn 3; cổng 1, 2 Đã ký',
      S4: 'DA-MAU giai đoạn 4; cổng 1 đến 3 Đã ký',
      S5: 'DA-MAU giai đoạn 5; cổng 1 đến 4 Đã ký',
      S6: 'DA-MAU giai đoạn 6; cổng 1 đến 5 Đã ký',
    },
    counts: {
      testCases: byState(must, (t) => stateOf(t.code, t.precondition)),
      uat: byState(scoped, (u) => ucStateOf(u.uc)),
    },
    testCases: Object.fromEntries(must.map((t) => [t.code, `S${stateOf(t.code, t.precondition)}`])),
    uat: Object.fromEntries(scoped.map((u) => [u.uc, `S${ucStateOf(u.uc)}`])),
  };
}

/** 13 UC xương sống của UAT trong Pha 4 (phương án B, chủ sản phẩm duyệt 02/12/2026). */
export const UAT_SCOPE = [
  'UC-1.1',
  'UC-2.2',
  'UC-3.1',
  'UC-4.1',
  'UC-4.2',
  'UC-5.1',
  'UC-6.1',
  'UC-11.3',
  'UC-12.3',
  'UC-13.4',
  'UC-14.4',
  'UC-15.3',
  'UC-16.4',
];

function writeMap() {
  const tcs = readdirSync(TEST_DIR)
    .filter((f) => /^test-case-.*\.vi\.md$/.test(f))
    .flatMap((f) => readTestCases(readFileSync(join(TEST_DIR, f), 'utf8')));
  const ucs = readUcs(readFileSync(join(TEST_DIR, 'kich-ban-uat.vi.md'), 'utf8'));
  const map = statesMap(tcs, ucs, UAT_SCOPE);
  writeFileSync(
    STATES_FILE,
    `# Sinh bằng tools/dev/sit-seed.mjs --write-map; không sửa tay.\n${stringify(map)}`,
  );
  return map;
}

// ------------------------------------------------------------------ dựng trên hệ thống được kiểm thử

const git = (cwd, args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

/** Gọi API của hệ thống được kiểm thử với tiêu đề phiên; lỗi HTTP thì ném lỗi kèm thân. */
export function apiClient(url, headers, fetchImpl = fetch) {
  return async (method, path, body, okStatus = [200, 201]) => {
    const res = await fetchImpl(`${url}/api/v1${path}`, {
      method,
      headers: {
        ...headers,
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const text = await res.text();
    const parsed = text ? JSON.parse(text) : undefined;
    if (!okStatus.includes(res.status))
      throw new Error(`${method} ${path} trả ${res.status}: ${text.slice(0, 500)}`);
    return { status: res.status, body: parsed };
  };
}

function prepareDirs(dir) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const r of [...TEST_DIRS.emptyRepos, ...TEST_DIRS.readOnly]) {
    mkdirSync(join(dir, r));
    git(join(dir, r), ['init', '-q', '-b', 'main']);
  }
  for (const d of TEST_DIRS.plain) mkdirSync(join(dir, d));
  for (const d of TEST_DIRS.readOnly) chmodSync(join(dir, d), 0o555);
}

const projectBody = (code, name, repoPath) => ({
  code,
  name,
  description: 'Dự án giả dùng cho kiểm thử SDLC Studio',
  repoPath,
  riskLevel: 'high', // đủ vai ký cổng 7 như du-an-mau.yaml (mức Trung bình gộp cổng 7 thành Vận hành từ TSK-158)
  domainPack: 'default',
  sourceLanguage: 'vi',
});

/** Thêm người dùng mẫu B đến F (A là người dùng cục bộ) và phân vai qua API. */
async function addUsers(api, code, localId) {
  const listed = await api('GET', `/projects/${code}/users`);
  const have = new Set(listed.body.users.map((u) => u.id));
  for (const u of SAMPLE_USERS) {
    let id = u.key === 'A' ? localId : undefined;
    if (id === undefined) {
      const existing = listed.body.users.find((x) => x.displayName === u.displayName);
      id = existing?.id;
      if (!id) {
        const added = await api('POST', `/projects/${code}/users`, {
          displayName: u.displayName,
          email: u.email,
        });
        id = added.body.id;
      }
    }
    if (u.key !== 'A' || !have.has(id))
      await api('PUT', `/projects/${code}/users/${encodeURIComponent(id)}/roles`, {
        roles: u.permissions,
        signRoles: u.signRoles,
      });
  }
}

/**
 * Repo của DA-MAU ở giai đoạn n (n >= 2): lịch sử dự án mẫu tới commit ký cổng n-1, rồi một commit
 * đổi mã dự án và thêm người dùng mẫu A (người dùng cục bộ của hệ thống được kiểm thử) với đủ vai trò.
 */
export function sampleRepo(sample, target, stage, local) {
  rmSync(target, { recursive: true, force: true });
  execFileSync('git', ['clone', '-q', '--no-checkout', resolve(sample), target]);
  git(target, ['checkout', '-q', '-B', 'main', SAMPLE_COMMITS[stage]]);
  git(target, ['remote', 'remove', 'origin']);
  const pf = join(target, '.sdlc/project/project.yaml');
  writeFileSync(
    pf,
    readFileSync(pf, 'utf8')
      .replace(/^code: .*$/m, 'code: DA-MAU')
      .replace(/^name: .*$/m, 'name: Dự án mẫu ngân hàng')
      .replace(/^mainBranch: .*$/m, 'mainBranch: main'),
  );
  const uf = join(target, '.sdlc/project/users.yaml');
  const users = parse(readFileSync(uf, 'utf8'));
  const a = SAMPLE_USERS[0];
  if (!users.users.some((u) => u.id === local.id))
    users.users.push({
      id: local.id,
      displayName: local.displayName,
      email: a.email,
      uiLanguage: 'vi',
    });
  users.roles = users.roles.filter((r) => r.userId !== local.id);
  users.roles.push({ userId: local.id, permissions: a.permissions, signRoles: a.signRoles });
  writeFileSync(
    uf,
    `# Người dùng và phân vai của dự án (User, RoleAssignment; mục 3.2 của DDD-00). Hệ thống ghi tệp này.\n${stringify(users)}`,
  );
  git(target, ['add', '.sdlc/project/project.yaml', '.sdlc/project/users.yaml']);
  git(target, [
    '-c',
    'user.name=Tiểu muội (Claude)',
    '-c',
    'user.email=noreply@anthropic.com',
    'commit',
    '-q',
    '-m',
    `Dữ liệu SIT: DA-MAU ở giai đoạn ${stage} (TSK-147)`,
  ]);
}

/** Dựng trạng thái `stage` (0 đến 6) trên hệ thống được kiểm thử. Trả mô tả DA-MAU sau khi dựng. */
export async function seed({ api, dir, stage, sample }) {
  const session = await api('GET', '/session');
  const local = session.body.user;
  if (!local) throw new Error('Hệ thống được kiểm thử chưa thiết lập lần đầu');
  prepareDirs(dir);
  const projects = (await api('GET', '/projects')).body;
  if (!projects.some((p) => p.code === 'DA-KHAC'))
    await api(
      'POST',
      '/projects',
      projectBody('DA-KHAC', 'Dự án mẫu khác', join(dir, 'repo-da-khac')),
    );
  if (projects.some((p) => p.code === 'DA-MAU'))
    throw new Error('DA-MAU đã có trên hệ thống được kiểm thử; dựng lại từ thư mục dữ liệu mới');
  if (stage === 0) return undefined;
  if (stage >= 2) {
    if (!sample) throw new Error('Thiếu --sample (bản du-an-p3.bundle hoặc repo của dự án mẫu)');
    sampleRepo(sample, join(dir, 'repo-da-mau'), stage, local);
  }
  await api(
    'POST',
    '/projects',
    projectBody('DA-MAU', 'Dự án mẫu ngân hàng', join(dir, 'repo-da-mau')),
  );
  await addUsers(api, 'DA-MAU', local.id);
  return (await api('GET', '/projects/DA-MAU')).body;
}

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

async function main() {
  if (process.argv.includes('--write-map')) {
    const m = writeMap();
    console.log(`Đã ghi ${STATES_FILE}: ${JSON.stringify(m.counts)}`);
    return;
  }
  const url = arg('url');
  const stage = Number(arg('stage', '6'));
  if (!url || !(stage >= 0 && stage <= 6)) throw new Error('Dùng: --url <địa chỉ> --stage <0..6>');
  let headers;
  if (process.env.SDLC_STUDIO_COOKIE)
    headers = { Cookie: process.env.SDLC_STUDIO_COOKIE, Origin: url };
  else {
    const { createKeyringStore } = await import('@sdlc-studio/core/install');
    const got = await createKeyringStore().get(
      `sdlc-studio/environment/${arg('env', 'sit-studio')}`,
    );
    if (!got.ok || !got.value) throw new Error('Không có phiên của môi trường trong kho bí mật');
    headers = JSON.parse(got.value);
  }
  const started = Date.now();
  const da = await seed({
    api: apiClient(url, headers),
    dir: resolve(arg('dir', join(ROOT, '.sit-data'))),
    stage,
    sample: arg('sample'),
  });
  const gates = da ? (await apiClient(url, headers)('GET', '/projects/DA-MAU/gates')).body : [];
  console.log(
    JSON.stringify(
      {
        stage,
        seconds: Math.round((Date.now() - started) / 1000),
        project: da ? { code: da.code, currentPhase: da.currentPhase } : null,
        gates: Array.isArray(gates) ? gates.map((g) => `${g.gate}:${g.status}`) : gates,
      },
      null,
      1,
    ),
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  });
}
