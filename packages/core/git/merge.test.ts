/** `mergeTask` (TSK-129 bước 2; mục 5.5 của DDD-05; BR-S5-05). */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { gitText } from './exec.js';
import { mergeTask } from './merge.js';
import { createTempRepo, removeDir, tempDir, type TempRepo } from './temp-repo.js';

const repos: TempRepo[] = [];
const dirs: string[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
  for (const d of dirs.splice(0)) removeDir(d);
});

async function repoWithBranch(mainChange?: string) {
  const t = await createTempRepo();
  repos.push(t);
  await t.write({ 'src/a.ts': 'export const a = 1;\n', 'src/b.ts': 'export const b = 1;\n' });
  const g = (...a: string[]) =>
    execFileSync('git', ['-c', 'user.name=Tác tử', '-c', 'user.email=t@x', ...a], {
      cwd: t.repo.root,
    });
  g('branch', 'tsk/TSK-001');
  const wt = join(tempDir(), 'cây TSK');
  dirs.push(wt, join(wt, '..'));
  g('worktree', 'add', '-q', wt, 'tsk/TSK-001');
  writeFileSync(join(wt, 'src/a.ts'), 'export const a = 2;\n');
  execFileSync(
    'git',
    ['-c', 'user.name=T', '-c', 'user.email=t@x', 'commit', '-qam', 'TSK-001: a\n\nRefs: FR-AB-01'],
    { cwd: wt },
  );
  if (mainChange) await t.write({ 'src/a.ts': mainChange });
  else await t.write({ 'src/b.ts': 'export const b = 2;\n' });
  return t;
}

const author = { name: 'Lan', email: 'lan@example.invalid' };

describe('mergeTask', () => {
  it('gộp hai cha vào nhánh chính đang checkout, không chuyển nhánh; tác giả là người nhận', async () => {
    const t = await repoWithBranch();
    const r = await mergeTask(t.repo, {
      branch: 'tsk/TSK-001',
      message: 'TSK-001: merge',
      trailers: { 'Sdlc-Action': 's5.task.accept', 'Sdlc-Task': 'TSK-001', Refs: 'FR-AB-01' },
      author,
    });
    if (!r.ok || !r.value.merged) throw new Error(JSON.stringify(r));
    const parents = await gitText(t.repo.root, ['log', '-1', '--format=%P|%an|%cn|%s', 'HEAD']);
    expect(parents.ok && parents.value.split('|').slice(1)).toEqual([
      'Lan',
      'SDLC Studio',
      'TSK-001: merge',
    ]);
    expect(parents.ok && parents.value.split('|')[0]?.split(' ')).toHaveLength(2);
    expect(await gitText(t.repo.root, ['symbolic-ref', '--short', 'HEAD'])).toEqual({
      ok: true,
      value: 'main',
    });
    expect(readFileSync(join(t.repo.root, 'src/a.ts'), 'utf8')).toBe('export const a = 2;\n');
    expect(readFileSync(join(t.repo.root, 'src/b.ts'), 'utf8')).toBe('export const b = 2;\n');
    const status = await gitText(t.repo.root, ['status', '--porcelain']);
    expect(status).toEqual({ ok: true, value: '' });
  });

  it('BR-S5-05: xung đột thì trả tệp xung đột; nhánh chính và cây làm việc không đổi', async () => {
    const t = await repoWithBranch('export const a = 3;\n');
    const before = await gitText(t.repo.root, ['rev-parse', 'HEAD']);
    const r = await mergeTask(t.repo, { branch: 'tsk/TSK-001', message: 'TSK-001: merge', author });
    expect(r).toEqual({ ok: true, value: { merged: false, conflicts: ['src/a.ts'] } });
    expect(await gitText(t.repo.root, ['rev-parse', 'HEAD'])).toEqual(before);
    expect(readFileSync(join(t.repo.root, 'src/a.ts'), 'utf8')).toBe('export const a = 3;\n');
    expect(await gitText(t.repo.root, ['status', '--porcelain'])).toEqual({ ok: true, value: '' });
  });
});
