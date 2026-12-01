import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { gitText } from './exec.js';
import { createTempRepo, tempDir, type TempRepo } from './temp-repo.js';
import {
  worktreeChanges,
  discardChanges,
  runBranch,
  worktreeAdd,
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
});
