#!/usr/bin/env node
// Bộ khung môi trường SIT của dự án mẫu (TSK-152, TSK-153; FR-S6-05, FR-S6-08): hệ thống được kiểm thử
// (một phiên `sdlc serve` riêng) đứng sau một cổng trung gian. Địa chỉ của môi trường `sit-studio` là cổng
// trung gian; mọi yêu cầu được chuyển nguyên vẹn tới hệ thống được kiểm thử (đổi `Host`, `Origin` cho
// khớp), trừ các điểm điều khiển `/__sit/*` dành cho bước chuẩn bị của kịch bản:
//
//   POST /__sit/reset  {state: "S0".."S6" | điểm có tên, as?: "A".."F", fixture?: string | string[], claude?: kịch bản,
//                       khac?: "none", connection?: "none", moi?: mã dự án mới,
//                       noUser?: true (chưa có người dùng cục bộ),
//                       readOnly?: true (repo-chi-doc không ghi được kể cả khi chạy bằng root),
//                       sign?: [số cổng] (nộp và ký các cổng sau khi áp bộ dữ liệu)}
//        Đưa DA-MAU về trạng thái chuẩn (sit-seed-states.yaml), phân vai người dùng cục bộ như người dùng
//        mẫu `as`, áp bộ dữ liệu `fixture` (sit-fixtures.mjs), đặt kịch bản của bộ giả lập Claude.
//   POST /__sit/down   Hệ thống "dừng": cổng trung gian cắt mọi kết nối tới khi gọi /__sit/up.
//   POST /__sit/up
//   POST /__sit/claude {scenario}   Đổi kịch bản của bộ giả lập Claude (claude-sim.mjs).
//   GET  /__sit/state  Trạng thái hiện tại và thư mục dữ liệu.
//   POST /__sit/commit {path, append?, replace?: [cũ, mới], message?}   Sửa tệp trong repo DA-MAU bằng git
//        (người dùng sửa ngoài hệ thống), trả {commit}.
//   POST /__sit/inspect {repo?, files?}   Số commit, commit đầu, tệp có hay không, cây làm việc sạch.
//   POST /__sit/cli {args}   Chạy lệnh `sdlc <args>` trong repo DA-MAU (API-04, API-05), trả {code, stdout, stderr}.
//   POST /__sit/scan {path?}   Quét bí mật, dữ liệu cá nhân trong thư mục <repo SDLC Studio>/<path> (mặc định evals),
//        trả {files, count, findings, emails} (TC-EVL-011).
//
// Kịch bản giao diện chỉ được nhập `@playwright/test`, kịch bản API chỉ gọi được địa chỉ môi trường, nên
// bước chuẩn bị đi qua chính địa chỉ môi trường. Điểm điều khiển chỉ có ở môi trường SIT cục bộ này,
// không có trong sản phẩm.
//
// Chạy (giữ chạy tới Ctrl+C):
//   node tools/dev/sit-harness.mjs --port 4690 --sample <du-an-p3.bundle hoặc repo dự án mẫu> \
//     [--dir <thư mục kiểm thử>] [--repo <repo dự án SDLC-STUDIO, ghi môi trường sit-studio>]
//
// Bộ giả lập Claude được đặt trước trong PATH của hệ thống được kiểm thử: TC không gọi Claude thật.
import { execFileSync, spawn } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { parse, stringify } from 'yaml';

import { bootTokenOf, signIn } from './sit-env.mjs';
import { apiClient, SAMPLE_COMMITS, SAMPLE_USERS, TEST_DIRS } from './sit-seed.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const CLI = join(ROOT, 'packages', 'cli', 'bin', 'sdlc.js');
const SIM = join(ROOT, 'tools', 'dev', 'claude-sim.mjs');
const PRELOAD = join(ROOT, 'tools', 'dev', 'sit-preload.mjs');
const START_TIMEOUT_MS = 180_000;

/**
 * Điểm có tên trong lịch sử dự án mẫu (`du-an-p3.bundle`), cho TC cần cổng ở Chờ ký, đã ký một phần,
 * còn điểm gắn cờ chưa xử lý: `reset({state: "<tên>"})`. Giai đoạn mở theo trạng thái cổng tại commit.
 */
export const SAMPLE_POINTS = {
  'G1-CO-CO': 'b434ac47', // cổng 1 Chờ ký, 4 điểm gắn cờ chưa xử lý
  'G1-CHO-KY': 'f897da6b', // cổng 1 Chờ ký, 4 điểm gắn cờ đã Chấp nhận
  'G2-CO-CO': '1ee69b28', // cổng 2 Chờ ký, 84 điểm gắn cờ chưa xử lý
  'G2-CHO-KY': '4a5f92c8', // cổng 2 Chờ ký, mọi điểm gắn cờ đã Chấp nhận, chưa vai trò nào ký
  'G2-MOT-VAI': '121492a6', // cổng 2: Đơn vị nghiệp vụ đã ký, còn Trưởng nhóm BA
  'G3-KHONG-DAT': 'b09e5ecb', // cổng 3 Máy kiểm không đạt (lần 1); cổng 4 Đang soạn
  'G4-CO-CO': '58b1b07a', // cổng 4 Chờ ký, 4 điểm gắn cờ chưa xử lý
  'G4-MOT-VAI': 'f9899221', // cổng 4: Đơn vị nghiệp vụ đã ký, còn Trưởng thiết kế
  'G3-CHO-KY': '3b4ec8f6', // cổng 3 lần 2 Chờ ký, điểm gắn cờ đã Chấp nhận
  'G5-KHONG-DAT': '1016b757', // cổng 5 lần 2 không đạt CHK Chặn
};
const BINARY_EXT = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'pdf', 'docx', 'xlsx', 'zip', 'gz'];
const AUTHOR = ['-c', 'user.name=Bộ khung SIT', '-c', 'user.email=sit@example.invalid'];

const git = (cwd, args) =>
  execFileSync('git', [...AUTHOR, ...args], { cwd, encoding: 'utf8', stdio: 'pipe' }).trim();

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

/** Bộ giả lập Claude: tệp `claude` (hoặc `claude.cmd`) gọi claude-sim.mjs, kịch bản ở `simDir`. */
export function installSimulator(binDir, simDir) {
  mkdirSync(binDir, { recursive: true });
  mkdirSync(simDir, { recursive: true });
  if (process.platform === 'win32') {
    writeFileSync(
      join(binDir, 'claude.cmd'),
      `@echo off\r\nset SDLC_SIM_DIR=${simDir}\r\n"${process.execPath}" "${SIM}" %*\r\n`,
    );
  } else {
    const sh = join(binDir, 'claude');
    writeFileSync(
      sh,
      `#!/bin/sh\nSDLC_SIM_DIR='${simDir}' exec '${process.execPath}' '${SIM}' "$@"\n`,
    );
    chmodSync(sh, 0o755);
  }
}

/** Biến môi trường của tiến trình hệ thống được kiểm thử (máy chủ và lệnh `sdlc`). */
function sutEnv(home, binDir, simDir, mockPort) {
  return {
    ...process.env,
    SDLC_HOME: home,
    ANTHROPIC_API_KEY: '',
    PATH: `${binDir}${delimiter}${process.env.PATH ?? ''}`,
    SDLC_SIM_DIR: simDir,
    SDLC_SIM_MOCK_PORT: String(mockPort),
    NODE_OPTIONS:
      `${process.env.NODE_OPTIONS ?? ''} --import ${pathToFileURL(PRELOAD).href}`.trim(),
  };
}

/**
 * Lệnh `sdlc` (API-04, API-05) chạy trong repo DA-MAU với cùng bản cài đặt của hệ thống được kiểm thử:
 * kịch bản giao diện chỉ gọi được địa chỉ môi trường nên gọi qua `/__sit/cli`.
 */
export function runCli(env, cwd, args) {
  return new Promise((ok) => {
    const proc = spawn(process.execPath, [CLI, ...args], {
      cwd,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    proc.stdout.on('data', (b) => (stdout += b.toString('utf8')));
    proc.stderr.on('data', (b) => (stderr += b.toString('utf8')));
    proc.on('close', (code) => ok({ code, stdout, stderr }));
  });
}

/** Khởi động `sdlc serve` với bộ giả lập trong PATH. Trả `{ url, token, proc, home }`. */
async function startSut(port, binDir, simDir, mockPort) {
  const home = mkdtempSync(join(tmpdir(), 'sdlc-sit-'));
  const proc = spawn(process.execPath, [CLI, 'serve', '--no-open', '--port', String(port)], {
    env: sutEnv(home, binDir, simDir, mockPort),
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const started = await new Promise((ok, fail) => {
    let out = '';
    const timer = setTimeout(() => {
      proc.kill();
      fail(new Error(`sdlc serve không khởi động sau ${START_TIMEOUT_MS / 1000} giây: ${out}`));
    }, START_TIMEOUT_MS);
    const onData = (b) => {
      out += b.toString('utf8');
      const m = /http:\/\/127\.0\.0\.1:\d+/.exec(out);
      const token = bootTokenOf(out);
      if (m && token) {
        clearTimeout(timer);
        ok({ url: m[0], token });
      }
    };
    proc.stdout.on('data', onData);
    proc.stderr.on('data', onData);
    proc.on('exit', (code) => fail(new Error(`sdlc serve thoát ${code}: ${out}`)));
  });
  // Lỗi của hệ thống được kiểm thử (ví dụ tiến trình dừng ngoài dự kiến) ghi vào nhật ký của bộ khung.
  proc.stderr.on('data', (b) => process.stderr.write(b));
  proc.on('exit', (code, signal) =>
    console.error(`Hệ thống được kiểm thử thoát: ${code ?? signal}`),
  );
  return { ...started, proc, home };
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

const USERS_HEADER =
  '# Người dùng và phân vai của dự án (User, RoleAssignment; mục 3.2 của DDD-00). Hệ thống ghi tệp này.\n';

/**
 * Trạng thái chuẩn S1 đến S6 dựng một lần, giữ ở repo trần `states.git` (nhánh `sit/Sn`); mỗi lần đặt
 * lại thì `repo-da-mau` được nhân bản mới từ nhánh của trạng thái.
 */
export class SitStates {
  constructor({ api, dir, sample, home }) {
    this.api = api;
    this.dir = dir;
    this.sample = sample ? resolve(sample) : undefined;
    this.home = home;
    this.store = join(dir, 'states.git');
    this.repo = join(dir, 'repo-da-mau');
    this.current = undefined;
  }

  async build() {
    const { dir } = this;
    if (existsSync(dir)) this.resetReadOnly(false); // bỏ cờ bất biến của lần chạy trước (TC-PRJ-005)
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    for (const r of TEST_DIRS.emptyRepos) {
      mkdirSync(join(dir, r));
      git(join(dir, r), ['init', '-q', '-b', 'main']);
    }
    for (const d of TEST_DIRS.plain) mkdirSync(join(dir, d));
    for (const r of TEST_DIRS.readOnly) {
      mkdirSync(join(dir, r));
      git(join(dir, r), ['init', '-q', '-b', 'main']);
      chmodSync(join(dir, r), 0o555);
    }
    git(dir, ['init', '-q', '--bare', '-b', 'main', this.store]);
    const session = await this.api('GET', '/session');
    this.local = session.body.user;
    // Kết nối Claude theo thuê bao, kiểm bằng bộ giả lập (ket-noi-claude.yaml: 2 mô hình được phép).
    await this.api('PUT', '/connection', {
      mode: 'subscription',
      models: ['claude-sonnet-5-5', 'claude-haiku-5-5'],
    });
    this.connection = parse(readFileSync(this.configPath(), 'utf8')).connection;
    await this.api(
      'POST',
      '/projects',
      projectBody('DA-KHAC', 'Dự án mẫu khác', join(dir, 'repo-da-khac')),
    );
    // S1: DA-MAU do hệ thống tạo; người dùng mẫu B đến F qua API.
    await this.api('POST', '/projects', projectBody('DA-MAU', 'Dự án mẫu ngân hàng', this.repo));
    this.users = await this.addUsers();
    git(this.repo, ['push', '-q', this.store, 'main:refs/heads/sit/S1']);
    git(join(dir, 'repo-da-khac'), ['push', '-q', this.store, 'main:refs/heads/sit/KHAC']);
    this.usersFile = parse(readFileSync(join(this.repo, '.sdlc/project/users.yaml'), 'utf8'));
    // S2 đến S6: lịch sử dự án mẫu tại commit ký cổng n-1, đổi mã dự án, thêm người dùng mẫu.
    if (this.sample) git(this.repo, ['fetch', '-q', this.sample, '+refs/heads/*:refs/sample/*']);
    for (const n of [2, 3, 4, 5, 6]) {
      if (!this.sample) break;
      git(this.repo, ['checkout', '-q', '-B', 'main', SAMPLE_COMMITS[n]]);
      git(this.repo, ['clean', '-qfdx']);
      this.rewriteForSit(n);
      git(this.repo, ['push', '-q', '-f', this.store, `main:refs/heads/sit/S${n}`]);
    }
    for (const [name, commit] of Object.entries(this.sample ? SAMPLE_POINTS : {})) {
      git(this.repo, ['checkout', '-q', '-B', 'main', commit]);
      git(this.repo, ['clean', '-qfdx']);
      this.rewriteForSit(name);
      git(this.repo, ['push', '-q', '-f', this.store, `main:refs/heads/sit/${name}`]);
    }
    await this.reset({ state: 'S6' });
  }

  /** Commit "Dữ liệu SIT" trên lịch sử mẫu: mã DA-MAU, nhánh main, người dùng A đến F như S1. */
  rewriteForSit(n) {
    const pf = join(this.repo, '.sdlc/project/project.yaml');
    writeFileSync(
      pf,
      readFileSync(pf, 'utf8')
        .replace(/^code: .*$/m, 'code: DA-MAU')
        .replace(/^name: .*$/m, 'name: Dự án mẫu ngân hàng')
        .replace(/^mainBranch: .*$/m, 'mainBranch: main'),
    );
    const uf = join(this.repo, '.sdlc/project/users.yaml');
    const users = parse(readFileSync(uf, 'utf8'));
    const ids = new Set(this.usersFile.users.map((u) => u.id));
    users.users = [...users.users.filter((u) => !ids.has(u.id)), ...this.usersFile.users];
    users.roles = [
      ...users.roles.filter((r) => !ids.has(r.userId)),
      ...this.usersFile.roles.filter((r) => ids.has(r.userId)),
    ];
    writeFileSync(uf, USERS_HEADER + stringify(users));
    // Lịch sử mẫu trước TSK-148 có `.sdlc/.gitattributes` chỉ `* text eol=lf`: ảnh PNG trong .sdlc luôn
    // hiện "đã sửa" và tác tử bị loại sai (ERR-S4-05, ERR-PRJ-05). Trạng thái chuẩn dùng bản đã sửa.
    writeFileSync(
      join(this.repo, '.sdlc/.gitattributes'),
      `* text eol=lf\n${BINARY_EXT.map((x) => `*.${x} binary`).join('\n')}\n`,
    );
    git(this.repo, ['add', '--renormalize', '.sdlc']);
    git(this.repo, ['add', '.sdlc/project/project.yaml', '.sdlc/project/users.yaml']);
    git(this.repo, [
      'commit',
      '-q',
      '-m',
      typeof n === 'number'
        ? `Dữ liệu SIT: DA-MAU ở giai đoạn ${n} (TSK-147)`
        : `Dữ liệu SIT: DA-MAU tại điểm ${n} của lịch sử mẫu (TSK-153)`,
    ]);
  }

  /** Người dùng mẫu B đến F (A là người dùng cục bộ) và phân vai; trả ánh xạ khóa sang mã người dùng. */
  async addUsers() {
    const ids = {};
    for (const u of SAMPLE_USERS) {
      let id = u.key === 'A' ? this.local.id : undefined;
      if (id === undefined) {
        const added = await this.api('POST', '/projects/DA-MAU/users', {
          displayName: u.displayName,
          email: u.email,
        });
        id = added.body.id;
      }
      ids[u.key] = id;
      await this.api('PUT', `/projects/DA-MAU/users/${encodeURIComponent(id)}/roles`, {
        roles: u.permissions,
        signRoles: u.signRoles,
      });
    }
    return ids;
  }

  configPath() {
    return join(this.home, 'config.yaml');
  }

  registered() {
    const cfg = parse(readFileSync(this.configPath(), 'utf8'));
    return cfg.projects.some((p) => p.code === 'DA-MAU');
  }

  /** Bỏ DA-MAU khỏi danh sách dự án của bản cài đặt (trạng thái S0). */
  unregister() {
    const file = this.configPath();
    const cfg = parse(readFileSync(file, 'utf8'));
    cfg.projects = cfg.projects.filter((p) => p.code !== 'DA-MAU');
    writeFileSync(file, stringify(cfg));
  }

  /** Kết nối Claude của bản cài đặt: như lúc dựng, hoặc chưa cấu hình (`connection: "none"`). */
  resetConnection(connection, noUser) {
    const file = this.configPath();
    const cfg = parse(readFileSync(file, 'utf8'));
    if (connection === 'none') delete cfg.connection;
    else cfg.connection = this.connection;
    // `noUser: true`: bản cài đặt chưa thiết lập lần đầu (không có người dùng cục bộ, ERR-PRJ-05).
    if (this.localUser === undefined) this.localUser = cfg.localUser;
    if (noUser) delete cfg.localUser;
    else if (this.localUser !== undefined) cfg.localUser = this.localUser;
    writeFileSync(file, stringify(cfg));
  }

  /** Số commit, commit đầu, tệp có hay không trong repo `repo` (mặc định repo-da-mau, hoặc repo-moi-n). */
  inspect({ repo, files = [] } = {}) {
    const dir = repo ? join(this.dir, repo) : this.repo;
    const head = (() => {
      try {
        return git(dir, ['rev-parse', 'HEAD']);
      } catch {
        return null;
      }
    })();
    const commits = head ? Number(git(dir, ['rev-list', '--count', 'HEAD'])) : 0;
    const exists = Object.fromEntries(files.map((f) => [f, existsSync(join(dir, f))]));
    const status = git(dir, ['status', '--porcelain']);
    // Tác giả và thời điểm của commit đầu (TC-PRJ-033, TC-DOC-003).
    const author = head ? git(dir, ['log', '-1', '--format=%an <%ae>']) : null;
    const authorDate = head ? git(dir, ['log', '-1', '--format=%aI']) : null;
    return { dir, head, commits, exists, clean: status === '', author, authorDate };
  }

  /**
   * Dự án do TC trước đăng ký thêm (DA-MOI, repo-moi-n) bị bỏ khỏi bản cài đặt, các repo mới khởi tạo lại
   * rỗng; `moi: "<mã>"` đăng ký sẵn dự án mới tạo `<mã>` trên `repo-moi-1` (cổng 1 Đang soạn).
   */
  async resetExtras(moi) {
    const file = this.configPath();
    const cfg = parse(readFileSync(file, 'utf8'));
    cfg.projects = cfg.projects.filter((p) => p.code === 'DA-MAU' || p.code === 'DA-KHAC');
    writeFileSync(file, stringify(cfg));
    for (const r of TEST_DIRS.emptyRepos.filter((x) => x.startsWith('repo-moi-'))) {
      const d = join(this.dir, r);
      rmSync(d, { recursive: true, force: true, maxRetries: 5 });
      mkdirSync(d);
      git(d, ['init', '-q', '-b', 'main']);
    }
    if (moi) {
      const r = await this.api(
        'POST',
        '/projects',
        projectBody(moi, `Dự án mới ${moi}`, join(this.dir, 'repo-moi-1')),
      );
      if (r.status !== 201) throw new Error(`Không tạo được ${moi}: ${JSON.stringify(r.body)}`);
    }
  }

  async reset({
    state = 'S6',
    as,
    fixture,
    claude,
    khac,
    connection,
    moi,
    noUser,
    readOnly,
    sign,
  }) {
    const point = SAMPLE_POINTS[state] ? state : undefined;
    const n = point ? 9 : Number(String(state).replace(/^S/, ''));
    if (!point && !(n >= 0 && n <= 6)) throw new Error(`Trạng thái không hợp lệ: ${state}`);
    // Lần chạy tác tử còn chạy từ TC trước (bộ giả lập "hang", TC-S5) được dừng trước khi đặt lại repo.
    await this.stopRunning();
    this.resetKhac(khac);
    await this.resetExtras(moi);
    this.resetReadOnly(readOnly);
    this.resetConnection(connection, noUser);
    this.mock?.reset();
    writeClock(this.simDir, undefined);
    removeHeld(this.repo);
    // Cây làm việc của TSK (tác tử code, TC-S5) gắn với repo cũ: bỏ cùng repo.
    removeHeld(join(this.home, 'worktrees', 'DA-MAU'));
    if (n === 0) {
      if (this.registered()) this.unregister();
      mkdirSync(this.repo);
      git(this.repo, ['init', '-q', '-b', 'main']);
    } else {
      // Việc nền của TC trước (review sau khi nộp cổng) có thể ghi lại vào thư mục repo vừa xóa: xóa lại
      // rồi chép lại, tối đa 20 lần cách nhau 250 ms (a3, TC-S1-053 rồi TC-S1-054).
      for (let i = 0; ; i += 1) {
        try {
          git(this.dir, ['clone', '-q', '-b', `sit/${point ?? `S${n}`}`, this.store, this.repo]);
          break;
        } catch (e) {
          if (i >= 20 || !/already exists/.test(String(e?.message))) throw e;
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250);
          removeHeld(this.repo);
        }
      }
      git(this.repo, ['checkout', '-q', '-B', 'main']);
      git(this.repo, ['remote', 'remove', 'origin']);
      if (!this.registered())
        await this.api(
          'POST',
          '/projects',
          projectBody('DA-MAU', 'Dự án mẫu ngân hàng', this.repo),
        );
      if (as && as !== 'A' && !sign) this.actAs(as);
      const fixtures = fixture === undefined ? [] : [fixture].flat();
      if (fixtures.length > 0) {
        // Nạp lại mỗi lần để sửa bộ dữ liệu không phải khởi động lại bộ khung.
        const { applyFixtures } = await import(`./sit-fixtures.mjs?t=${Date.now()}`);
        applyFixtures(this.repo, fixtures, { state: n, users: this.users });
      }
      if (sign) {
        // `sign: [1, 2]`: nộp và ký các cổng theo thứ tự sau khi áp bộ dữ liệu (người dùng mẫu A đủ vai trò,
        // review giả lập không gắn cờ), rồi mới phân vai `as` (TC-CHG: dự án nhỏ có cổng 1, 2 Đã ký).
        writeSimScenario(this.simDir, undefined);
        for (const g of [sign].flat()) await this.signGate(Number(g));
        if (as && as !== 'A') this.actAs(as);
      }
    }
    writeSimScenario(this.simDir, claude);
    this.current = {
      state: point ?? `S${n}`,
      as: as ?? 'A',
      fixture: fixture ?? null,
      claude: claude ?? null,
      khac: khac ?? null,
      moi: moi ?? null,
      noUser: noUser === true,
      readOnly: readOnly === true,
      sign: sign ?? null,
    };
    return this.current;
  }

  /**
   * `readOnly: true` (TC-PRJ-005): bộ khung chạy bằng root thì quyền 555 không chặn ghi, nên repo-chi-doc
   * được đặt cờ bất biến (`chattr +i`) tới lần reset sau. Mỗi lần reset bỏ cờ và đưa repo-chi-doc về repo
   * trống (lần chạy trước có thể đã ghi vào khi chưa đặt cờ).
   */
  resetReadOnly(readOnly) {
    const root = process.getuid?.() === 0;
    for (const r of TEST_DIRS.readOnly) {
      const d = join(this.dir, r);
      if (!existsSync(d)) continue;
      if (root) {
        try {
          execFileSync('chattr', ['-R', '-i', d], { stdio: 'pipe' });
        } catch {
          // Hệ tệp không hỗ trợ cờ bất biến.
        }
      }
      if (existsSync(join(d, '.git', 'refs', 'heads', 'main'))) {
        chmodSync(d, 0o755);
        rmSync(d, { recursive: true, force: true, maxRetries: 5 });
        mkdirSync(d);
        git(d, ['init', '-q', '-b', 'main']);
        chmodSync(d, 0o555);
      }
      if (readOnly && root) {
        try {
          execFileSync('chattr', ['-R', '+i', d], { stdio: 'pipe' });
        } catch {
          // Không đặt được cờ: TC-PRJ-005 sẽ trượt vì môi trường (ghi chú trong a4-notes.md).
        }
      }
    }
  }

  /** Dừng mọi lần chạy tác tử đang chạy của DA-MAU (TC-S5), chờ tối đa 20 giây. */
  async stopRunning() {
    try {
      const list = await this.api('GET', '/projects/DA-MAU/runs?outcome=running');
      const runs = Array.isArray(list.body) ? list.body : [];
      for (const r of runs) await this.api('POST', `/projects/DA-MAU/runs/${r.runId}/stop`, {});
      for (let i = 0; i < 40 && runs.length > 0; i += 1) {
        const left = await this.api('GET', '/projects/DA-MAU/runs?outcome=running');
        if (!Array.isArray(left.body) || left.body.length === 0) break;
        await new Promise((ok) => setTimeout(ok, 500));
      }
      // Lần chạy vừa dừng còn ghi kết quả vào repo: chờ thêm trước khi xóa repo.
      if (runs.length > 0) await new Promise((ok) => setTimeout(ok, 3000));
      // Lần chạy chưa kịp ghi vào repo (giao việc còn đang xử lý) vẫn giữ tiến trình giả lập: dừng tiến
      // trình claude-sim của bộ khung này (Linux, theo biến SDLC_SIM_DIR).
      let killed = 0;
      for (const pid of existsSync('/proc')
        ? readdirSync('/proc').filter((d) => /^\d+$/.test(d))
        : []) {
        try {
          const cmd = readFileSync(`/proc/${pid}/cmdline`, 'utf8');
          if (!cmd.includes('claude-sim.mjs')) continue;
          if (
            !readFileSync(`/proc/${pid}/environ`, 'utf8')
              .split('\0')
              .includes(`SDLC_SIM_DIR=${this.simDir}`)
          )
            continue;
          process.kill(Number(pid), 'SIGKILL');
          killed += 1;
        } catch {
          // tiến trình đã kết thúc
        }
      }
      if (killed > 0) await new Promise((ok) => setTimeout(ok, 3000));
    } catch {
      // DA-MAU chưa đăng ký (S0) hoặc máy chủ chưa sẵn sàng: không có gì để dừng
    }
  }

  /** Nộp tài liệu (bản tiếng Việt, Nháp hoặc Cần cập nhật) của giai đoạn `gate` vào cổng `gate` và ký đủ vai trò. */
  async signGate(gate) {
    const P = '/projects/DA-MAU';
    const docs = (await this.api('GET', `${P}/documents`)).body
      .filter(
        (d) =>
          d.stage === gate && d.language === 'vi' && ['draft', 'needs_update'].includes(d.status),
      )
      .map((d) => d.docId);
    const sub = (await this.api('POST', `${P}/gates/${gate}/submissions`, { documents: docs }))
      .body;
    if (sub.result !== 'pass')
      throw new Error(
        `Cổng ${gate}: máy kiểm không đạt (${JSON.stringify(sub.checks?.filter((c) => c.outcome === 'fail').map((c) => c.check))})`,
      );
    const until = Date.now() + 60_000;
    for (;;) {
      const g = (await this.api('GET', `${P}/gates`)).body.find((x) => x.gate === gate);
      if (g?.status === 'awaiting_sign') break;
      if (Date.now() > until) throw new Error(`Cổng ${gate} không sang Chờ ký: ${g?.status}`);
      await new Promise((r) => setTimeout(r, 500));
    }
    const review = (await this.api('GET', `${P}/gates/${gate}/submissions/${sub.seq}/review`)).body;
    for (const f of review.flags ?? [])
      await this.api('PUT', `${P}/gates/${gate}/submissions/${sub.seq}/flags/${f.id}`, {
        resolution: 'accepted',
      });
    const project = (await this.api('GET', P)).body;
    for (const signRole of project.gates.find((x) => x.gate === gate)?.signRoles ?? [])
      await this.api('POST', `${P}/gates/${gate}/submissions/${sub.seq}/approve`, { signRole });
  }

  /** DA-KHAC về trạng thái lúc dựng; `khac: "none"` thì người dùng cục bộ không có quyền trên DA-KHAC. */
  resetKhac(khac) {
    const repo = join(this.dir, 'repo-da-khac');
    git(repo, ['fetch', '-q', this.store, 'sit/KHAC']);
    git(repo, ['reset', '-q', '--hard', 'FETCH_HEAD']);
    git(repo, ['clean', '-qfdx']);
    if (khac === 'none') {
      const uf = join(repo, '.sdlc/project/users.yaml');
      const users = parse(readFileSync(uf, 'utf8'));
      users.roles = users.roles.filter((r) => r.userId !== this.local.id);
      writeFileSync(uf, USERS_HEADER + stringify(users));
      git(repo, ['commit', '-qam', 'Dữ liệu SIT: người dùng cục bộ không có quyền trên DA-KHAC']);
    }
  }

  /**
   * "Đăng nhập người dùng khác" giữa một TC (bản cài đặt chỉ có một người dùng cục bộ): người dùng cục bộ
   * mang quyền và vai trò ký hiện có của người dùng `userId` (hoặc người dùng mẫu `key`) trong DA-MAU,
   * không đặt lại dữ liệu.
   */
  switchUser({ userId, key }) {
    const id = userId ?? this.users[key];
    const uf = join(this.repo, '.sdlc/project/users.yaml');
    const users = parse(readFileSync(uf, 'utf8'));
    const role = users.roles.find((r) => r.userId === id);
    users.roles = users.roles.filter((r) => r.userId !== this.local.id);
    if (role) users.roles.push({ ...role, userId: this.local.id });
    writeFileSync(uf, USERS_HEADER + stringify(users));
    git(this.repo, ['add', '.sdlc/project/users.yaml']);
    git(this.repo, ['commit', '-q', '-m', `Dữ liệu SIT: người dùng cục bộ như ${key ?? id}`]);
    return { as: key ?? id, role: role ?? null };
  }

  /**
   * Người dùng sửa tệp trong repo DA-MAU bằng git, ngoài hệ thống (TC về tệp nguồn đổi sau khi nộp, sau
   * khi ký): `append` thêm vào cuối tệp, `replace: [cũ, mới]` thay lần xuất hiện đầu; rồi commit.
   */
  commitEdit({ path: rel, append, replace, message }) {
    const file = join(this.repo, rel);
    let text = readFileSync(file, 'utf8');
    if (replace) {
      if (!text.includes(replace[0])) throw new Error(`Không thấy "${replace[0]}" trong ${rel}`);
      text = text.replace(replace[0], replace[1]);
    }
    if (append) text = `${text.replace(/\n*$/, '\n')}${append}\n`;
    writeFileSync(file, text);
    git(this.repo, ['add', rel]);
    git(this.repo, ['commit', '-q', '-m', message ?? `Sửa ${rel} ngoài hệ thống`]);
    return { commit: git(this.repo, ['rev-parse', 'HEAD']) };
  }

  /** Người dùng cục bộ mang quyền và vai trò ký của người dùng mẫu `key`. */
  actAs(key) {
    const u = SAMPLE_USERS.find((x) => x.key === key);
    if (!u) throw new Error(`Người dùng mẫu không có: ${key}`);
    const uf = join(this.repo, '.sdlc/project/users.yaml');
    const users = parse(readFileSync(uf, 'utf8'));
    users.roles = users.roles.filter((r) => r.userId !== this.local.id);
    if (u.permissions.length > 0)
      users.roles.push({
        userId: this.local.id,
        permissions: u.permissions,
        signRoles: u.signRoles,
      });
    writeFileSync(uf, USERS_HEADER + stringify(users));
    git(this.repo, ['add', '.sdlc/project/users.yaml']);
    git(this.repo, [
      'commit',
      '-q',
      '-m',
      `Dữ liệu SIT: người dùng cục bộ như người dùng mẫu ${key}`,
    ]);
  }
}

/** Độ lệch đồng hồ của hệ thống được kiểm thử (sit-preload.mjs); `date` ISO hoặc `undefined` để bỏ. */
export function writeClock(simDir, date) {
  if (!simDir) return { offsetMs: 0 };
  const offsetMs = date ? new Date(date).getTime() - Date.now() : 0;
  if (Number.isNaN(offsetMs)) throw new Error(`Ngày không hợp lệ: ${date}`);
  writeFileSync(join(simDir, 'clock.json'), JSON.stringify({ offsetMs }));
  return { offsetMs, date: date ?? null };
}

/**
 * Máy chủ web giả lập `may-chu-gia-lap.test` (giai-doan-1.yaml, mock_web_server): /ok 200, /khong-co
 * 404, /chuyen-5-lan và /chuyen-6-lan chuyển hướng 5, 6 lần rồi 200, /loi-may-chu 503, /cham trả lời
 * sau 20 giây. `overrides` đổi mã của một đường dẫn; mọi yêu cầu được ghi nhật ký.
 */
export function startMock(port) {
  let overrides = {};
  let log = [];
  const server = http.createServer((req, res) => {
    const u = new URL(req.url ?? '/', 'http://may-chu-gia-lap.test');
    let raw = '';
    req.on('data', (c) => {
      raw += c;
    });
    req.on('end', () => {
      log.push({
        at: new Date().toISOString(),
        method: req.method,
        path: u.pathname + u.search,
        headers: req.headers,
        body: raw,
      });
      const path = u.pathname.replace(/\/$/, '');
      if (overrides[path] !== undefined) {
        res.writeHead(Number(overrides[path]));
        return res.end();
      }
      const hop = Number(u.searchParams.get('n') ?? '0');
      const redirect = (total) => {
        if (hop >= total) {
          res.writeHead(200, { 'content-type': 'text/plain' });
          return res.end('ok');
        }
        res.writeHead(302, { location: `${path}?n=${hop + 1}` });
        return res.end();
      };
      switch (path) {
        case '/ok':
          res.writeHead(200, { 'content-type': 'text/plain' });
          return res.end('ok');
        case '/chuyen-5-lan':
          return redirect(5);
        case '/chuyen-6-lan':
          return redirect(6);
        case '/loi-may-chu':
          res.writeHead(503);
          return res.end();
        case '/cham':
          return setTimeout(() => {
            res.writeHead(200);
            res.end('ok');
          }, 20_000).unref();
        // TC-S6-018: trả lời sau 35 giây (quá thời gian chờ 30 giây của TC API).
        case '/cham-35':
          return setTimeout(() => {
            res.writeHead(200);
            res.end('ok');
          }, 35_000).unref();
        // TC-S6-017: môi trường mất kết nối giữa đợt chạy (đóng kết nối không trả lời).
        case '/ngat':
          return req.socket.destroy();
        default:
          res.writeHead(404);
          return res.end();
      }
    });
  });
  return new Promise((ok) =>
    server.listen(port, '127.0.0.1', () =>
      ok({
        reset() {
          overrides = {};
          log = [];
        },
        set(o) {
          overrides = { ...overrides, ...o };
          return overrides;
        },
        log: () => log,
      }),
    ),
  );
}

/** Kịch bản của bộ giả lập Claude (claude-sim.mjs); `undefined` là chạy bình thường. */
export function writeSimScenario(simDir, scenario) {
  if (!simDir) return;
  mkdirSync(simDir, { recursive: true });
  writeFileSync(join(simDir, 'scenario.json'), JSON.stringify(scenario ?? { mode: 'ok' }));
  rmSync(join(simDir, 'calls.json'), { force: true });
}

/**
 * Xóa một thư mục của bộ khung. Trên Windows thư mục còn bị tiến trình con của lần chạy tác tử trước giữ
 * (EPERM, DEF-004 của dự án mẫu, test Windows Pha 4): dừng các tiến trình cháu của bộ khung (con của máy
 * chủ được kiểm thử; máy chủ là con trực tiếp, giữ lại) rồi thử xóa lại, tối đa 20 lần cách nhau 500 ms.
 */
function removeHeld(dir) {
  for (let i = 0; ; i += 1) {
    try {
      rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
      return;
    } catch (e) {
      if (
        i >= 20 ||
        process.platform !== 'win32' ||
        !/EPERM|EBUSY|ENOTEMPTY/.test(String(e?.code ?? e?.message))
      )
        throw e;
      if (i === 0 || i === 10) killGrandchildren();
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500);
    }
  }
}

/** Windows: dừng mọi tiến trình cháu (trở xuống) của tiến trình này, giữ con trực tiếp (máy chủ được kiểm thử). */
function killGrandchildren() {
  let list;
  try {
    list = JSON.parse(
      execFileSync(
        'powershell',
        [
          '-NoProfile',
          '-Command',
          'Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,Name | ConvertTo-Json -Compress',
        ],
        { encoding: 'utf8', stdio: 'pipe' },
      ),
    );
  } catch {
    return;
  }
  const kids = new Map();
  for (const p of list) kids.set(p.ParentProcessId, [...(kids.get(p.ParentProcessId) ?? []), p]);
  const out = [];
  const walk = (pid, depth) => {
    for (const c of kids.get(pid) ?? []) {
      if (c.ProcessId === pid) continue;
      if (depth >= 1 && c.Name !== 'conhost.exe') out.push(c.ProcessId);
      walk(c.ProcessId, depth + 1);
    }
  };
  walk(process.pid, 0);
  for (const pid of out) {
    try {
      process.kill(pid);
    } catch {
      // đã kết thúc
    }
  }
}

/** Cổng trung gian: chuyển tiếp tới `target`, phục vụ `/__sit/*`. */
export function startProxy({ port, target, control }) {
  const t = new URL(target);
  let down = false;
  const sockets = new Set();
  const json = (res, status, body) => {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(body));
  };
  const server = http.createServer(async (req, res) => {
    // Không giữ kết nối: trên Windows, fetch của Node dùng lại socket mà máy chủ này vừa đóng sau
    // `/__sit/reset` (keepAliveTimeout 5 giây) và nhận ECONNRESET, làm sản phẩm dừng cả đợt (ERR-S6-07).
    res.setHeader('connection', 'close');
    if (req.url?.startsWith('/__sit/')) {
      let raw = '';
      for await (const c of req) raw += c;
      const body = raw ? JSON.parse(raw) : {};
      try {
        const name = req.url.slice('/__sit/'.length).split('?')[0];
        if (name === 'down') {
          down = true;
          // Giữ kết nối của chính yêu cầu này để trả lời được; điểm điều khiển `/__sit/*` vẫn dùng được khi
          // hệ thống "dừng" (TC-TRC-006: chạy `sdlc check` qua `/__sit/cli` khi máy chủ web dừng).
          for (const s of sockets) if (s !== req.socket) s.destroy();
          res.setHeader('connection', 'close');
          return json(res, 200, { down });
        }
        if (name === 'up') {
          down = false;
          return json(res, 200, { down });
        }
        const out = await control(name, body, req.method);
        return json(res, out === undefined ? 404 : 200, out ?? { error: 'không có' });
      } catch (e) {
        return json(res, 500, { error: e instanceof Error ? e.message : String(e) });
      }
    }
    if (down) {
      req.socket.destroy();
      return;
    }
    const headers = { ...req.headers, host: t.host };
    if (headers.origin) headers.origin = t.origin;
    // DEF-003 (dự án mẫu): đợt SIT của sản phẩm bỏ Origin khi chạy kịch bản giao diện, máy chủ được
    // kiểm thử từ chối lệnh ghi (SYS-05); bộ khung thêm Origin cho lệnh ghi thiếu tiêu đề này.
    else if (!['GET', 'HEAD', 'OPTIONS'].includes(String(req.method).toUpperCase()))
      headers.origin = t.origin;
    if (headers.referer) headers.referer = headers.referer.replace(/^http:\/\/[^/]+/, t.origin);
    const up = http.request(
      { host: t.hostname, port: t.port, method: req.method, path: req.url, headers },
      (r) => {
        res.writeHead(r.statusCode ?? 502, { ...r.headers, connection: 'close' });
        r.pipe(res);
      },
    );
    up.on('error', () => {
      if (!res.headersSent) res.writeHead(502);
      res.end();
    });
    req.pipe(up);
  });
  server.on('connection', (s) => {
    sockets.add(s);
    s.on('close', () => sockets.delete(s));
    // Khi dừng, kết nối mới vẫn nhận để phục vụ `/__sit/*`; yêu cầu khác bị cắt ở bộ xử lý yêu cầu.
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok(server)));
}

async function main() {
  const port = Number(arg('port', '4690'));
  const sutPort = port + 1;
  if (!existsSync(CLI)) throw new Error(`Không thấy ${CLI}; chạy npm run build trước.`);
  const work = mkdtempSync(join(tmpdir(), 'sdlc-sit-harness-'));
  const binDir = join(work, 'bin');
  const simDir = join(work, 'sim');
  installSimulator(binDir, simDir);
  writeSimScenario(simDir, undefined);
  const mockPort = port + 2;
  const mock = await startMock(mockPort);
  const sut = await startSut(sutPort, binDir, simDir, mockPort);
  const address = `http://127.0.0.1:${port}`;
  // Người dùng cục bộ là người dùng mẫu A của bộ dữ liệu (du-an-mau.yaml).
  const headers = await signIn(
    sut.url,
    sut.token,
    fetch,
    'Người dùng mẫu A',
    'nguoi-dung-a@example.com',
  );
  const api = apiClient(sut.url, headers);
  const states = new SitStates({
    api,
    dir: resolve(arg('dir', join(work, 'data'))),
    sample: arg('sample'),
    home: sut.home,
  });
  states.simDir = simDir;
  states.mock = mock;
  const started = Date.now();
  await states.build();
  console.log(`Đã dựng S1 đến S6 trong ${Math.round((Date.now() - started) / 1000)} giây.`);
  await startProxy({
    port,
    target: sut.url,
    control: async (name, body, method) => {
      if (name === 'reset' && method === 'POST') return states.reset(body);
      if (name === 'claude' && method === 'POST') {
        writeSimScenario(simDir, body.scenario);
        return { claude: body.scenario ?? null };
      }
      if (name === 'claude-calls') {
        const f = join(simDir, 'calls.json');
        return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : [];
      }
      if (name === 'clock' && method === 'POST') return writeClock(simDir, body.date);
      if (name === 'mock' && method === 'POST')
        return { overrides: mock.set(body.overrides ?? {}) };
      if (name === 'mock-log') return mock.log();
      if (name === 'inspect' && method === 'POST') return states.inspect(body);
      if (name === 'switch-user' && method === 'POST') return states.switchUser(body);
      if (name === 'commit' && method === 'POST') return states.commitEdit(body);
      // TC-EVL-011: quét bí mật, dữ liệu cá nhân trong một thư mục của repo SDLC Studio (mặc định evals).
      if (name === 'scan' && method === 'POST') {
        const { scanSensitive } = await import(`./sit-fixtures.mjs?t=${Date.now()}`);
        return scanSensitive(join(ROOT, String(body.path ?? 'evals')));
      }
      if (name === 'cli' && method === 'POST')
        return runCli(sutEnv(sut.home, binDir, simDir, mockPort), states.repo, body.args ?? []);
      if (name === 'state')
        return { ...states.current, dir: states.dir, home: sut.home, users: states.users };
      // TC-S5: đọc tệp và chạy lệnh git chỉ đọc (log, show, rev-parse, branch, ls-tree, diff) trong repo DA-MAU.
      if (name === 'file' && method === 'POST') {
        const f = join(states.repo, String(body.path ?? ''));
        return { exists: existsSync(f), content: existsSync(f) ? readFileSync(f, 'utf8') : null };
      }
      // TC-AIC: đọc tệp nhật ký dưới <thư mục dữ liệu>/logs (nhật ký gọi mô hình, nhật ký vận hành).
      if (name === 'home-file' && method === 'POST') {
        const rel = String(body.path ?? '');
        if (!rel.startsWith('logs/') || rel.includes('..'))
          return { error: 'chỉ đọc được tệp dưới logs/' };
        const f = join(sut.home, rel);
        return { exists: existsSync(f), content: existsSync(f) ? readFileSync(f, 'utf8') : null };
      }
      // TC-AIC-013: tìm một chuỗi trong repo DA-MAU (tệp đang theo dõi, mọi tệp trong cây làm việc, lịch sử git
      // mọi nhánh) và trong các tệp dưới <thư mục dữ liệu>/logs; trả nơi thấy.
      if (name === 'search' && method === 'POST') {
        const text = String(body.text ?? '');
        if (text.length < 8) return { error: 'chuỗi tìm cần ít nhất 8 ký tự' };
        const found = [];
        const walk = (dir, label) => {
          if (!existsSync(dir)) return;
          for (const e of readdirSync(dir, { withFileTypes: true })) {
            const p = join(dir, e.name);
            if (e.isDirectory()) walk(p, label);
            else if (e.isFile()) {
              try {
                if (readFileSync(p).includes(text)) found.push(`${label}:${p}`);
              } catch {
                // Tệp không đọc được (bị khóa, vừa xóa): bỏ qua.
              }
            }
          }
        };
        walk(states.repo, 'repo');
        walk(join(sut.home, 'logs'), 'logs');
        try {
          const h = git(states.repo, ['log', '--all', '--format=%H', `-S${text}`]).trim();
          if (h !== '') found.push(...h.split('\n').map((c) => `history:${c}`));
        } catch {
          // Repo chưa có commit nào: không có lịch sử để tìm.
        }
        return { found };
      }
      if (name === 'git' && method === 'POST') {
        const a = body.args ?? [];
        if (!['log', 'show', 'rev-parse', 'branch', 'ls-tree', 'diff', 'cat-file'].includes(a[0]))
          return { error: `lệnh git không được phép: ${a[0]}` };
        try {
          return { code: 0, stdout: git(states.repo, a) };
        } catch (e) {
          return { code: 1, stdout: '', stderr: e instanceof Error ? e.message : String(e) };
        }
      }
      return undefined;
    },
  });
  // Phiên của hệ thống được kiểm thử, gửi kèm qua địa chỉ cổng trung gian (Origin là địa chỉ môi trường).
  const envHeaders = { Cookie: headers.Cookie, Origin: address };
  writeFileSync(join(work, 'headers.json'), JSON.stringify(envHeaders));
  console.log(`Môi trường SIT: ${address} (hệ thống được kiểm thử ${sut.url}; thư mục ${work})`);
  console.log(`Tiêu đề phiên: ${join(work, 'headers.json')}`);
  const stop = () => {
    sut.proc.kill();
    setTimeout(() => {
      rmSync(work, { recursive: true, force: true, maxRetries: 5 });
      rmSync(sut.home, { recursive: true, force: true, maxRetries: 5 });
      process.exit(0);
    }, 300);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.stack : e);
    process.exit(1);
  });
}
