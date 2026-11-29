#!/usr/bin/env node
// TSK-004, phép thử 2 (bước 1): git và cây làm việc phụ trên Windows (ADR-005, ADR-008, ADR-018).
//
// Cách dùng (từ thư mục tools/spikes): node windows/worktree.mjs [--count 20] [--keep]
//
// Tạo một repo tạm trong thư mục có dấu tiếng Việt và khoảng trắng, tạo N cây làm việc phụ dưới
// %APPDATA% (hệ khác: thư mục cấu hình của người dùng), commit bằng tác giả tùy ý trong từng cây,
// dò độ dài đường dẫn tối đa, gỡ các cây rồi kiểm không còn thư mục rác.
// Chạy được trên macOS và Linux để CI kiểm chéo; kết luận về Windows chỉ lấy từ lần chạy trên Windows.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { saveResult } from './common.mjs';

const IS_WIN = process.platform === 'win32';
const argv = process.argv.slice(2);
const COUNT = argv.includes('--count') ? Number(argv[argv.indexOf('--count') + 1]) : 20;
const KEEP = argv.includes('--keep');

// Cấu hình cố định cho mọi lệnh git, theo ADR-005: không phân trang, tên tệp UTF-8 nguyên dạng,
// không chạy hook của người dùng.
const GIT_FIXED = [
  '-c',
  'core.quotepath=false',
  '-c',
  'core.hooksPath=',
  '-c',
  'i18n.logOutputEncoding=utf-8',
  '-c',
  'commit.gpgsign=false',
  '--no-pager',
];
const GIT_ENV = {
  ...process.env,
  GIT_TERMINAL_PROMPT: '0',
  LC_ALL: 'C.UTF-8',
  GIT_CONFIG_NOSYSTEM: '0',
};

function git(cwd, args, { extra = [], allowFail = false } = {}) {
  try {
    const out = execFileSync('git', [...GIT_FIXED, ...extra, ...args], {
      cwd,
      env: GIT_ENV,
      encoding: 'utf8',
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { ok: true, out: out.trim() };
  } catch (e) {
    if (!allowFail)
      throw new Error(
        `git ${args.join(' ')} lỗi: ${(e.stderr || e.message || '').toString().trim()}`,
      );
    return { ok: false, out: (e.stderr || e.message || '').toString().trim().slice(0, 300) };
  }
}

function userDataDir() {
  if (IS_WIN && process.env.APPDATA) return process.env.APPDATA;
  if (process.platform === 'darwin')
    return path.join(os.homedir(), 'Library', 'Application Support');
  return process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
}

function rmrf(p) {
  fs.rmSync(p, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}

const steps = [];
function step(name, fn) {
  const t = Date.now();
  try {
    const detail = fn();
    steps.push({ name, pass: true, ms: Date.now() - t, ...(detail ?? {}) });
    console.log(`  ĐẠT        ${name} (${Date.now() - t} ms)`);
    return detail;
  } catch (e) {
    steps.push({
      name,
      pass: false,
      ms: Date.now() - t,
      error: String(e.message || e).slice(0, 600),
    });
    console.log(`  KHÔNG ĐẠT  ${name}: ${String(e.message || e).slice(0, 300)}`);
    return null;
  }
}

const stamp = `${process.pid}-${Date.now().toString(36)}`;
const baseRepoDir = path.join(os.tmpdir(), `SDLC Studio thử nghiệm ${stamp}`, 'Dự án mẫu số 1');
const dataRoot = path.join(userDataDir(), `sdlc-studio-spike-${stamp}`);
const wtRoot = path.join(dataRoot, 'wt');
const AUTHOR = 'Nguyễn Văn Thử <thu@example.invalid>';

console.log(`Repo tạm: ${baseRepoDir}`);
console.log(`Thư mục cây làm việc phụ: ${wtRoot}`);
console.log(`git: ${git(os.tmpdir(), ['--version']).out}`);

step('Tạo repo trong thư mục có dấu tiếng Việt và khoảng trắng', () => {
  fs.mkdirSync(baseRepoDir, { recursive: true });
  git(baseRepoDir, ['init', '-q', '-b', 'main']);
  fs.mkdirSync(path.join(baseRepoDir, 'docs'), { recursive: true });
  fs.writeFileSync(
    path.join(baseRepoDir, 'docs', 'brd.md'),
    '# BRD\n\nNội dung có dấu: yêu cầu nghiệp vụ.\n',
    'utf8',
  );
  fs.writeFileSync(path.join(baseRepoDir, '.gitattributes'), '* text=auto eol=lf\n', 'utf8');
  git(baseRepoDir, ['add', '-A']);
  git(baseRepoDir, ['commit', '-q', '-m', 'khởi tạo: tài liệu mẫu', `--author=${AUTHOR}`], {
    extra: ['-c', 'user.name=SDLC Studio', '-c', 'user.email=sdlc@example.invalid'],
  });
});

step('Đường dẫn repo đọc lại từ git đúng UTF-8', () => {
  const top = git(baseRepoDir, ['rev-parse', '--show-toplevel']).out;
  const same =
    path.resolve(top).normalize('NFC').toLowerCase() ===
    fs.realpathSync.native(baseRepoDir).normalize('NFC').toLowerCase();
  if (!same) throw new Error(`git trả "${top}", khác "${baseRepoDir}"`);
  const log = git(baseRepoDir, ['log', '-1', '--format=%an|%ae|%s']).out;
  if (log !== 'Nguyễn Văn Thử|thu@example.invalid|khởi tạo: tài liệu mẫu')
    throw new Error(`log trả "${log}"`);
  return { toplevelLength: top.length };
});

const worktrees = [];
step(`Tạo ${COUNT} cây làm việc phụ`, () => {
  fs.mkdirSync(wtRoot, { recursive: true });
  for (let i = 1; i <= COUNT; i += 1) {
    const code = `TSK-${String(i).padStart(3, '0')}`;
    const dir = path.join(wtRoot, code);
    git(baseRepoDir, ['worktree', 'add', '-q', '-b', `tsk/${code}`, dir, 'main']);
    worktrees.push({ code, dir });
  }
  const listed = git(baseRepoDir, ['worktree', 'list', '--porcelain'])
    .out.split('\n')
    .filter((l) => l.startsWith('worktree ')).length;
  if (listed !== COUNT + 1) throw new Error(`git liệt kê ${listed} cây, mong đợi ${COUNT + 1}`);
  return {
    worktreePathLength: worktrees[0].dir.length,
    example: worktrees[0].dir.replace(userDataDir(), IS_WIN ? '%APPDATA%' : '<dữ liệu người dùng>'),
  };
});

step('Commit bằng tác giả tùy ý trong từng cây làm việc phụ', () => {
  for (const w of worktrees) {
    const f = path.join(w.dir, 'packages', 'core', 'docstore', `${w.code.toLowerCase()}.ts`);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, `// ${w.code}: tệp thử\nexport const ma = '${w.code}';\n`, 'utf8');
    git(w.dir, ['add', '-A']);
    git(
      w.dir,
      [
        'commit',
        '-q',
        '-m',
        `${w.code} FR-DOC-03: tệp thử có dấu tiếng Việt`,
        `--author=${AUTHOR}`,
      ],
      { extra: ['-c', 'user.name=SDLC Studio', '-c', 'user.email=sdlc@example.invalid'] },
    );
    const who = git(w.dir, ['log', '-1', '--format=%an <%ae>|%cn']).out;
    if (who !== `${AUTHOR}|SDLC Studio`) throw new Error(`${w.code}: tác giả đọc lại là "${who}"`);
  }
  const branches = git(baseRepoDir, [
    'for-each-ref',
    '--format=%(refname:short)',
    'refs/heads/tsk',
  ]).out.split('\n').length;
  if (branches !== COUNT) throw new Error(`có ${branches} nhánh tsk, mong đợi ${COUNT}`);
});

// Dò độ dài đường dẫn: ghi tệp bằng Node rồi `git add` và commit, với và không có core.longpaths.
const lengthProbe = [];
step('Dò độ dài đường dẫn tuyệt đối trong cây làm việc phụ', () => {
  if (!worktrees.length) throw new Error('không có cây làm việc phụ');
  const w = worktrees[0];
  const targets = [200, 240, 248, 255, 259, 260, 261, 300, 400];
  for (const target of targets) {
    const row = { target, nodeWrite: null, gitAdd: null, gitAddLongpaths: null };
    // Dựng đường dẫn có độ dài tuyệt đối đúng bằng target, mỗi đoạn tối đa 40 ký tự.
    let rel = 'deep';
    let abs = path.join(w.dir, rel);
    while (abs.length + 1 + 40 + 8 < target) {
      rel = path.join(rel, 'd'.repeat(40));
      abs = path.join(w.dir, rel);
    }
    const remain = target - abs.length - 1;
    if (remain < 4) {
      row.note = 'thư mục gốc đã dài hơn mốc';
      lengthProbe.push(row);
      continue;
    }
    const file = path.join(abs, `${'f'.repeat(remain - 3)}.md`);
    row.actualLength = file.length;
    try {
      fs.mkdirSync(abs, { recursive: true });
      fs.writeFileSync(file, `độ dài ${target}\n`, 'utf8');
      row.nodeWrite = fs.readFileSync(file, 'utf8').length > 0;
    } catch (e) {
      row.nodeWrite = false;
      row.nodeError = e.code || String(e.message).slice(0, 120);
    }
    if (row.nodeWrite) {
      const relFile = path.relative(w.dir, file).replaceAll('\\', '/');
      const plain = git(w.dir, ['add', '--', relFile], {
        extra: ['-c', 'core.longpaths=false'],
        allowFail: true,
      });
      row.gitAdd = plain.ok;
      if (!plain.ok) row.gitAddError = plain.out.slice(0, 160);
      const lp = git(w.dir, ['add', '--', relFile], {
        extra: ['-c', 'core.longpaths=true'],
        allowFail: true,
      });
      row.gitAddLongpaths = lp.ok;
      if (!lp.ok) row.gitAddLongpathsError = lp.out.slice(0, 160);
    }
    lengthProbe.push(row);
    console.log(
      `     ${String(target).padStart(3)} ký tự: Node ghi=${row.nodeWrite} git add=${row.gitAdd} git add (longpaths)=${row.gitAddLongpaths}`,
    );
  }
  const c = git(
    w.dir,
    ['commit', '-q', '-m', 'TSK-001 FR-DOC-03: tệp đường dẫn dài', `--author=${AUTHOR}`],
    {
      extra: [
        '-c',
        'core.longpaths=true',
        '-c',
        'user.name=SDLC Studio',
        '-c',
        'user.email=sdlc@example.invalid',
      ],
      allowFail: true,
    },
  );
  const st = git(w.dir, ['status', '--porcelain'], {
    extra: ['-c', 'core.longpaths=true'],
    allowFail: true,
  });
  return {
    commitWithLongpaths: c.ok,
    statusAfterCommitOk: st.ok,
    systemLongPathsEnabled: longPathsRegistry(),
  };
});

function longPathsRegistry() {
  if (!IS_WIN) return null;
  try {
    const out = execFileSync(
      'reg.exe',
      ['query', 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\FileSystem', '/v', 'LongPathsEnabled'],
      { encoding: 'utf8', windowsHide: true },
    );
    return /0x1\b/.test(out);
  } catch {
    return null;
  }
}

step('Gộp tiến nhanh một nhánh tsk vào main (merge --ff-only)', () => {
  const last = worktrees[worktrees.length - 1];
  git(baseRepoDir, ['merge', '--ff-only', '-q', `tsk/${last.code}`]);
  const head = git(baseRepoDir, ['log', '-1', '--format=%s']).out;
  if (!head.startsWith(last.code)) throw new Error(`HEAD của main là "${head}"`);
});

if (!KEEP) {
  step('Gỡ các cây làm việc phụ', () => {
    const errors = [];
    for (const w of worktrees) {
      const r = git(baseRepoDir, ['worktree', 'remove', '--force', w.dir], {
        extra: ['-c', 'core.longpaths=true'],
        allowFail: true,
      });
      if (!r.ok) errors.push(`${w.code}: ${r.out.slice(0, 200)}`);
    }
    git(baseRepoDir, ['worktree', 'prune']);
    const left = git(baseRepoDir, ['worktree', 'list', '--porcelain'])
      .out.split('\n')
      .filter((l) => l.startsWith('worktree ')).length;
    if (errors.length) throw new Error(`gỡ lỗi ${errors.length} cây: ${errors[0]}`);
    if (left !== 1) throw new Error(`còn ${left - 1} cây làm việc phụ trong danh sách của git`);
  });

  step('Không còn thư mục rác', () => {
    const leftovers = fs.existsSync(wtRoot) ? fs.readdirSync(wtRoot) : [];
    const admin = path.join(baseRepoDir, '.git', 'worktrees');
    const adminLeft = fs.existsSync(admin) ? fs.readdirSync(admin) : [];
    if (leftovers.length || adminLeft.length)
      throw new Error(
        `còn ${leftovers.length} thư mục dưới wt (${leftovers.slice(0, 3).join(', ')}), ${adminLeft.length} mục trong .git/worktrees`,
      );
    return { leftovers: 0 };
  });

  step('Xóa các nhánh tsk và dọn thư mục tạm', () => {
    for (const w of worktrees) git(baseRepoDir, ['branch', '-D', '-q', `tsk/${w.code}`]);
    rmrf(dataRoot);
    rmrf(path.dirname(baseRepoDir));
    if (fs.existsSync(dataRoot) || fs.existsSync(path.dirname(baseRepoDir)))
      throw new Error('thư mục tạm chưa xóa hết');
  });
} else {
  console.log('  (--keep: giữ lại repo tạm và các cây làm việc phụ)');
}

// Mốc dài nhất mà cả Node và git (không bật core.longpaths) đều xử lý được.
const safe = lengthProbe.filter((r) => r.nodeWrite && r.gitAdd).map((r) => r.actualLength);
const pass = steps.every((s) => s.pass);
saveResult('worktree', {
  pass,
  count: COUNT,
  git: git(os.tmpdir(), ['--version']).out,
  repoDirLength: baseRepoDir.length,
  worktreeRootLength: wtRoot.length,
  maxLengthWithoutLongpaths: safe.length ? Math.max(...safe) : null,
  lengthProbe,
  steps,
});
console.log(pass ? '\nKẾT QUẢ: ĐẠT' : '\nKẾT QUẢ: KHÔNG ĐẠT');
console.log('Đã ghi kết quả vào tools/spikes/windows/results');
process.exit(pass ? 0 : 1);
