import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { git, gitText } from './exec.js';
import { listFiles, readBlobs, readFileAt } from './read.js';
import { commonGitDir, readHeadFromFiles } from './refs.js';
import { headCommit, openRepo, openRepoCached } from './repo.js';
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

async function revParse(root: string, ref = 'HEAD'): Promise<string> {
  const out = await gitText(root, ['rev-parse', ref]);
  if (!out.ok) throw new Error('rev-parse');
  return out.value;
}

describe('đọc HEAD từ tệp ref (NFR-09)', () => {
  it('repo chưa có commit: không đoán, headCommit trả SYS-03', async () => {
    const t = await tempRepo();
    expect(readHeadFromFiles(t.repo)).toBeUndefined();
    const head = await headCommit(t.repo);
    expect(head.ok ? head.value : head.error.code).toBe('SYS-03');
  });

  it('ref rời của nhánh: trùng git rev-parse, theo kịp commit mới', async () => {
    const t = await tempRepo();
    await t.write({ 'a.md': 'một\n' });
    expect(readHeadFromFiles(t.repo)).toBe(await revParse(t.repo.root));
    await t.write({ 'a.md': 'hai\n' });
    expect(readHeadFromFiles(t.repo)).toBe(await revParse(t.repo.root));
  });

  it('ref nằm trong packed-refs sau git pack-refs', async () => {
    const t = await tempRepo();
    await t.write({ 'a.md': 'một\n' });
    await git(t.repo.root, ['pack-refs', '--all', '--prune']);
    expect(readHeadFromFiles(t.repo)).toBe(await revParse(t.repo.root));
    // Commit mới ghi lại ref rời, ref rời thắng dòng cũ trong packed-refs.
    await t.write({ 'a.md': 'hai\n' });
    expect(readHeadFromFiles(t.repo)).toBe(await revParse(t.repo.root));
  });

  it('HEAD tách rời chứa mã commit', async () => {
    const t = await tempRepo();
    const first = await t.write({ 'a.md': 'một\n' });
    await t.write({ 'a.md': 'hai\n' });
    await git(t.repo.root, ['checkout', '-q', '--detach', first]);
    expect(readHeadFromFiles(t.repo)).toBe(first);
  });

  it('cây làm việc phụ: đọc ref ở thư mục chung', async () => {
    const t = await tempRepo();
    await t.write({ 'a.md': 'một\n' });
    const dir = tempDir();
    cleanups.push(() => removeDir(dir));
    const wt = join(dir, 'phụ');
    await git(t.repo.root, ['worktree', 'add', '-q', '-b', 'nhanh-phu', wt]);
    const opened = await openRepo(wt);
    if (!opened.ok) throw new Error('openRepo');
    expect(commonGitDir(opened.value.gitDir)).toBe(t.repo.gitDir);
    expect(readHeadFromFiles(opened.value)).toBe(await revParse(wt));
  });

  it('tệp HEAD lạ: trả undefined để hỏi git', async () => {
    const t = await tempRepo();
    await t.write({ 'a.md': 'một\n' });
    await git(t.repo.root, ['symbolic-ref', 'HEAD', 'refs/remotes/khong-co']);
    expect(readHeadFromFiles(t.repo)).toBeUndefined();
  });
});

describe('bộ nhớ của cổng git', () => {
  it('openRepoCached trả cùng repo, mở lại khi thư mục .git không còn', async () => {
    const t = await tempRepo();
    const a = await openRepoCached(t.repo.root);
    const b = await openRepoCached(t.repo.root);
    expect(a.ok && b.ok && a.value === b.value).toBe(true);
    removeDir(t.repo.root);
    const c = await openRepoCached(t.repo.root);
    expect(c.ok ? 'ok' : c.error.code).toBe('ERR-PRJ-02');
  });

  it('đọc tệp tại HEAD theo kịp commit mới; listFiles, readBlobs trả bản sao', async () => {
    const t = await tempRepo();
    await t.write({ 'docs/a.md': 'một\n' });
    const one = await readFileAt(t.repo, 'HEAD', 'docs/a.md');
    await t.write({ 'docs/a.md': 'hai\n' });
    const two = await readFileAt(t.repo, 'HEAD', 'docs/a.md');
    expect(one.ok && one.value.content).toBe('một\n');
    expect(two.ok && two.value.content).toBe('hai\n');
    const missing = await readFileAt(t.repo, 'HEAD', 'docs/khong-co.md');
    expect(missing.ok ? 'ok' : missing.error.code).toBe('SYS-03');

    const l1 = await listFiles(t.repo, 'HEAD', ['docs']);
    if (!l1.ok) throw new Error('listFiles');
    l1.value.pop();
    const l2 = await listFiles(t.repo, 'HEAD', ['docs']);
    expect(l2.ok && l2.value.length).toBe(1);

    const hash = two.ok ? two.value.blobHash : '';
    const b1 = await readBlobs(t.repo, [hash, hash]);
    if (!b1.ok) throw new Error('readBlobs');
    b1.value[0]?.fill(0);
    const b2 = await readBlobs(t.repo, [hash]);
    expect(b2.ok && Buffer.from(b2.value[0] ?? []).toString('utf8')).toBe('hai\n');
    const bad = await readBlobs(t.repo, ['0'.repeat(40)]);
    expect(bad.ok ? 'ok' : bad.error.code).toBe('SYS-03');
  });
});
