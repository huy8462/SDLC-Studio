import { chmodSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
  checkGitVersion,
  gitText,
  isSupportedGitVersion,
  parseGitVersion,
  GIT_FIXED_ARGS,
} from './exec.js';
import {
  canWrite,
  checkRepo,
  headCommit,
  isRepo,
  normalizePath,
  openRepo,
  repoPath,
} from './repo.js';
import { createTempRepo, removeDir, tempDir, type TempRepo } from './temp-repo.js';

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const c of cleanups.splice(0)) c();
});

async function tempRepo(): Promise<TempRepo> {
  const t = await createTempRepo();
  cleanups.push(t.dispose);
  return t;
}

describe('chạy lệnh git', () => {
  it('cấu hình cố định có core.longpaths=true (yêu cầu thay đổi số 6)', () => {
    expect(GIT_FIXED_ARGS).toContain('core.longpaths=true');
    expect(GIT_FIXED_ARGS).toContain('core.quotepath=false');
    expect(GIT_FIXED_ARGS).toContain('core.autocrlf=false');
  });

  it('đọc số phiên bản git, kể cả dạng của Windows', () => {
    expect(parseGitVersion('git version 2.55.0.windows.5')).toEqual([2, 55, 0]);
    expect(parseGitVersion('git version 2.43.0')).toEqual([2, 43, 0]);
    expect(parseGitVersion('không phải git')).toBeUndefined();
  });

  it('chấp nhận git từ 2.40, từ chối bản thấp hơn', () => {
    expect(isSupportedGitVersion([2, 40, 0])).toBe(true);
    expect(isSupportedGitVersion([3, 0, 0])).toBe(true);
    expect(isSupportedGitVersion([2, 39, 5])).toBe(false);
    expect(isSupportedGitVersion([1, 99, 0])).toBe(false);
  });

  it('máy đang chạy kiểm thử có git đạt phiên bản tối thiểu', async () => {
    const v = await checkGitVersion();
    expect(v.ok).toBe(true);
  });

  it('không có lệnh git thì trả SYS-07', async () => {
    const v = await checkGitVersion({ binary: 'git-khong-ton-tai-sdlc' });
    expect(v.ok).toBe(false);
    if (!v.ok) expect(v.error.code).toBe('SYS-07');
  });

  it('lệnh git thất bại trả mã lỗi do nơi gọi chọn', async () => {
    const { repo } = await tempRepo();
    const out = await gitText(repo.root, ['rev-parse', 'khong-co'], { failCode: 'SYS-03' });
    expect(out.ok).toBe(false);
    if (!out.ok) expect(out.error.code).toBe('SYS-03');
  });
});

describe('kiểm repo (git.checkRepo, FR-PRJ-03)', () => {
  it('thư mục không phải repo: isRepo sai, openRepo trả ERR-PRJ-02', async () => {
    const dir = tempDir();
    cleanups.push(() => removeDir(dir));
    expect(await isRepo(dir)).toBe(false);
    const opened = await openRepo(dir);
    expect(opened.ok).toBe(false);
    if (!opened.ok) expect(opened.error.code).toBe('ERR-PRJ-02');
    const check = await checkRepo(dir);
    expect(check.ok && check.value).toEqual({ isRepo: false, writable: false });
  });

  it('thư mục không tồn tại: ERR-PRJ-02', async () => {
    const opened = await openRepo(join(tempDir(), 'không có'));
    expect(opened.ok).toBe(false);
    if (!opened.ok) expect(opened.error.code).toBe('ERR-PRJ-02');
  });

  it('repo hợp lệ: ghi được, có nhánh và commit đầu nhánh', async () => {
    const t = await tempRepo();
    const commit = await t.write({ 'docs/a.md': 'a\n' });
    expect(await isRepo(t.repo.root)).toBe(true);
    const check = await checkRepo(t.repo.root);
    expect(check.ok && check.value).toEqual({
      isRepo: true,
      writable: true,
      root: t.repo.root,
      branch: 'main',
      head: commit,
    });
    const head = await headCommit(t.repo);
    expect(head.ok && head.value).toBe(commit);
    expect(readdirSync(t.repo.gitDir).some((f) => f.startsWith('sdlc-write-probe'))).toBe(false);
  });

  it('mở repo từ thư mục con trả về gốc của repo', async () => {
    const t = await tempRepo();
    mkdirSync(join(t.repo.root, 'docs', 'SRS'), { recursive: true });
    const opened = await openRepo(join(t.repo.root, 'docs', 'SRS'));
    expect(opened.ok && opened.value.root).toBe(t.repo.root);
  });

  it('repo chưa có commit: headCommit trả SYS-03', async () => {
    const t = await tempRepo();
    const head = await headCommit(t.repo);
    expect(head.ok).toBe(false);
    if (!head.ok) expect(head.error.code).toBe('SYS-03');
  });

  it('repo chỉ đọc (giả lập lỗi EACCES khi ghi): writable sai', async () => {
    const t = await tempRepo();
    const denied = Object.assign(new Error('EACCES'), { code: 'EACCES' });
    const probe = { writeFile: () => Promise.reject(denied), rm: () => Promise.resolve() };
    expect(await canWrite(t.repo, probe)).toBe(false);
    const check = await checkRepo(t.repo.root, { probe });
    expect(check.ok && check.value.isRepo).toBe(true);
    expect(check.ok && check.value.writable).toBe(false);
  });

  // Quyền của thư mục chỉ chặn được ghi trên hệ POSIX với người dùng thường.
  const posixUser = process.platform !== 'win32' && process.getuid?.() !== 0;
  it.skipIf(!posixUser)(
    'repo chỉ đọc thật (thư mục .git không cho ghi): writable sai',
    async () => {
      const t = await tempRepo();
      chmodSync(t.repo.gitDir, 0o555);
      cleanups.unshift(() => chmodSync(t.repo.gitDir, 0o755));
      expect(await canWrite(t.repo)).toBe(false);
    },
  );

  it('checkRepo với configure ghi core.longpaths=true vào cấu hình cục bộ của repo', async () => {
    const t = await tempRepo();
    const before = await gitText(t.repo.root, ['config', '--local', '--get', 'core.longpaths']);
    expect(before.ok).toBe(false);
    await checkRepo(t.repo.root, { configure: true });
    const after = await gitText(t.repo.root, ['config', '--local', '--get', 'core.longpaths']);
    expect(after.ok && after.value).toBe('true');
  });

  it('đường dẫn gốc được chuẩn hóa về dạng dài đã giải liên kết', async () => {
    const t = await tempRepo();
    expect(normalizePath(t.repo.root)).toBe(t.repo.root);
    expect(t.repo.root).not.toMatch(/~\d/);
  });
});

describe('đường dẫn trong repo', () => {
  it('chuẩn hóa dấu gạch chéo', () => {
    expect(repoPath('docs\\SRS\\a.md')).toBe('docs/SRS/a.md');
    expect(repoPath('./docs/a.md')).toBe('docs/a.md');
  });

  it.each(['', '/etc/passwd', '../ngoai.md', 'docs/../../x', '.git/config', 'C:\\x', 'a//b'])(
    'từ chối %j',
    (p) => {
      expect(() => repoPath(p)).toThrow(TypeError);
    },
  );
});
