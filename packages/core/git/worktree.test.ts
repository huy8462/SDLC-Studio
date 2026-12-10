import { execFileSync } from 'node:child_process';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { gitText } from './exec.js';
import { createTempRepo, tempDir, type TempRepo } from './temp-repo.js';
import { depDirs, SHARED_MARK } from './shared-deps.js';
import {
  worktreeChanges,
  discardChanges,
  runBranch,
  worktreeAdd,
  worktreeAttach,
  worktreeRemove,
} from './worktree.js';

const repos: TempRepo[] = [];
const dirs: string[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe('cây làm việc phụ (TSK-053)', () => {
  it('thêm, liệt kê thay đổi, bỏ thay đổi, gỡ trên đường dẫn có dấu cách và tiếng Việt', async () => {
    const t = await createTempRepo();
    repos.push(t);
    await t.write({ 'docs/SRS/srs-01.vi.md': '# A\n', 'README.md': '# R\n' });
    const base = tempDir('cây phụ ');
    dirs.push(base);
    const dir = join(base, 'Thư mục chạy R20261130-070809-ab12');
    const branch = runBranch('R20261130-070809-ab12');
    const wt = await worktreeAdd(t.repo, dir, branch);
    expect(wt.ok).toBe(true);
    if (!wt.ok) return;
    expect(await gitText(dir, ['config', 'core.longpaths'])).toEqual({ ok: true, value: 'true' });
    expect(await gitText(dir, ['branch', '--show-current'])).toEqual({ ok: true, value: branch });

    writeFileSync(join(dir, 'docs/SRS/srs-01.vi.md'), '# A sửa\n');
    mkdirSync(join(dir, 'docs/SRS/mới'), { recursive: true });
    writeFileSync(join(dir, 'docs/SRS/mới/tệp có dấu cách.md'), '# B\n');
    rmSync(join(dir, 'README.md'));
    const changed = await worktreeChanges(dir);
    expect(changed.ok && changed.value).toEqual([
      { path: 'README.md', kind: 'deleted' },
      { path: 'docs/SRS/mới/tệp có dấu cách.md', kind: 'added' },
      { path: 'docs/SRS/srs-01.vi.md', kind: 'modified' },
    ]);
    // Cây chính không đổi.
    expect(existsSync(join(t.repo.root, 'docs/SRS/mới'))).toBe(false);

    expect((await discardChanges(dir)).ok).toBe(true);
    expect((await worktreeChanges(dir)).ok && (await worktreeChanges(dir))).toEqual({
      ok: true,
      value: [],
    });

    expect((await worktreeRemove(t.repo, wt.value)).ok).toBe(true);
    expect(existsSync(dir)).toBe(false);
    const branches = await gitText(t.repo.root, ['branch', '--list', 'sdlc/run/*']);
    expect(branches).toEqual({ ok: true, value: '' });
    // Gỡ lần nữa vẫn thành công.
    expect((await worktreeRemove(t.repo, wt.value)).ok).toBe(true);
  });

  it('thư mục đã có thì từ chối', async () => {
    const t = await createTempRepo();
    repos.push(t);
    await t.write({ 'README.md': '# R\n' });
    const base = tempDir('cây phụ ');
    dirs.push(base);
    const r = await worktreeAdd(t.repo, base, 'sdlc/run/x');
    expect(r.ok ? '' : r.error.code).toBe('SYS-01');
  });

  it('cây của TSK dùng chung node_modules của cây chính; gói workspace trỏ vào cây phụ (TSK-150)', async () => {
    const t = await createTempRepo();
    repos.push(t);
    await t.write({
      '.gitignore': 'node_modules/\n',
      'package.json': '{"name":"goc","workspaces":["packages/*"]}\n',
      'packages/a/package.json': '{"name":"@x/a","main":"index.js"}\n',
      'packages/a/index.js': 'module.exports = "chính";\n',
      'test.js': 'require("pad"); console.log(require("@x/a"));\n',
    });
    const root = t.repo.root;
    // node_modules của cây chính: một gói thường, một gói workspace (liên kết tương đối), tệp, .bin.
    mkdirSync(join(root, 'node_modules', 'pad'), { recursive: true });
    writeFileSync(join(root, 'node_modules', 'pad', 'index.js'), 'module.exports = 1;\n');
    mkdirSync(join(root, 'node_modules', '@x'));
    symlinkSync(
      join('..', '..', 'packages', 'a'),
      join(root, 'node_modules', '@x', 'a'),
      'junction',
    );
    writeFileSync(join(root, 'node_modules', '.package-lock.json'), '{}\n');
    mkdirSync(join(root, 'packages', 'a', 'node_modules', 'b'), { recursive: true });
    expect(depDirs(root).sort()).toEqual(['node_modules', join('packages', 'a', 'node_modules')]);

    const base = tempDir('cây TSK ');
    dirs.push(base);
    const dir = join(base, 'tsk TSK-001');
    const wt = await worktreeAttach(t.repo, dir, 'tsk/TSK-001');
    expect(wt.ok).toBe(true);
    // Mã của nhánh TSK khác cây chính: gói workspace phải lấy bản của cây phụ.
    writeFileSync(join(dir, 'packages', 'a', 'index.js'), 'module.exports = "nhánh";\n');
    expect(existsSync(join(dir, 'node_modules', SHARED_MARK))).toBe(true);
    expect(realpathSync(join(dir, 'node_modules', '@x', 'a'))).toBe(
      realpathSync(join(dir, 'packages', 'a')),
    );
    expect(existsSync(join(dir, 'packages', 'a', 'node_modules', 'b'))).toBe(true);
    const out = execFileSync(process.execPath, ['test.js'], { cwd: dir, encoding: 'utf8' });
    expect(out.trim()).toBe('nhánh');
    // Liên kết không là thay đổi của cây; bỏ thay đổi (git clean) giữ node_modules.
    const changes = await worktreeChanges(dir);
    expect(changes.ok ? changes.value.map((c) => c.path) : []).toEqual(['packages/a/index.js']);
    expect((await discardChanges(dir)).ok).toBe(true);
    expect(existsSync(join(dir, 'node_modules', 'pad', 'index.js'))).toBe(true);
    // Gắn lại cây đã có vẫn dùng được; gỡ cây không chạm tới node_modules của cây chính.
    expect((await worktreeAttach(t.repo, dir, 'tsk/TSK-001')).ok).toBe(true);
    expect((await worktreeRemove(t.repo, { dir, branch: 'tsk/TSK-001' })).ok).toBe(true);
    expect(existsSync(dir)).toBe(false);
    expect(readFileSync(join(root, 'node_modules', 'pad', 'index.js'), 'utf8')).toContain('1');
    expect(lstatSync(join(root, 'node_modules', '@x', 'a')).isSymbolicLink()).toBe(true);
    expect(existsSync(join(root, 'packages', 'a', 'index.js'))).toBe(true);
  });
});
