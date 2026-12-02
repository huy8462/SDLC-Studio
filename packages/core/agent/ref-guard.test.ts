/**
 * Bộ canh ref của lần chạy tác tử (TSK-113; cờ bảo mật 2, 3 của review cổng 3).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { git, gitText } from '../git/index.js';
import { createTempRepo, type TempRepo } from '../git/temp-repo.js';
import { unsafeTools } from './definition.js';
import { checkRefs, snapshotRefs } from './ref-guard.js';

let t: TempRepo;

beforeEach(async () => {
  t = await createTempRepo();
  await t.write({ 'a.md': 'a\n' });
});

afterEach(() => t.dispose());

const head = async (ref = 'main') =>
  (await gitText(t.repo.root, ['rev-parse', ref])).ok
    ? ((await gitText(t.repo.root, ['rev-parse', ref])) as { value: string }).value
    : '';

/** Commit "của tác tử": không qua `commit()` của lõi. */
async function agentCommit(file: string): Promise<void> {
  const root = t.repo.root;
  await git(root, [
    '-c',
    'user.name=x',
    '-c',
    'user.email=x@x',
    'commit',
    '-q',
    '--allow-empty',
    '-m',
    file,
  ]);
}

describe('checkRefs', () => {
  it('nhánh chính chỉ tiến bằng commit của lõi: không vi phạm', async () => {
    const before = await snapshotRefs(t.repo.root);
    await t.write({ 'b.md': 'b\n' });
    expect(await checkRefs(t.repo.root, before, () => false)).toEqual([]);
  });

  it('tác tử commit thẳng lên nhánh chính: vi phạm, nhánh trở về commit cũ', async () => {
    const old = await head();
    const before = await snapshotRefs(t.repo.root);
    await agentCommit('ghi tắt');
    const v = await checkRefs(t.repo.root, before, () => false);
    expect(v).toHaveLength(1);
    expect(v[0]).toMatchObject({ ref: 'refs/heads/main', before: old, restored: true });
    expect(await head()).toBe(old);
  });

  it('tác tử tạo nhánh và đổi ref bằng update-ref: xóa nhánh mới; nhánh của lần chạy được phép', async () => {
    const before = await snapshotRefs(t.repo.root);
    await git(t.repo.root, ['update-ref', 'refs/heads/gia-mao', 'HEAD']);
    await git(t.repo.root, ['update-ref', 'refs/heads/sdlc/run/R-1', 'HEAD']);
    const v = await checkRefs(t.repo.root, before, (r) => r === 'refs/heads/sdlc/run/R-1');
    expect(v.map((x) => [x.ref, x.restored])).toEqual([['refs/heads/gia-mao', true]]);
    const left = await gitText(t.repo.root, ['for-each-ref', '--format=%(refname)']);
    expect(left.ok && left.value.split('\n')).toEqual([
      'refs/heads/main',
      'refs/heads/sdlc/run/R-1',
    ]);
  });

  it('commit giả danh lõi lẫn với commit của lõi: báo nhưng không viết lại lịch sử', async () => {
    const before = await snapshotRefs(t.repo.root);
    await git(t.repo.root, [
      '-c',
      'user.name=SDLC Studio',
      '-c',
      'user.email=sdlc-studio@localhost',
      'commit',
      '-q',
      '--allow-empty',
      '-m',
      'giả danh',
    ]);
    const now = await head();
    const v = await checkRefs(t.repo.root, before, () => false);
    expect(v).toHaveLength(1);
    expect(v[0]?.restored).toBe(false);
    expect(await head()).toBe(now);
  });
});

describe('lệnh shell được phép của tác tử (TSK-113 bước 2)', () => {
  it('chỉ nhận quy tắc `Bash(...)` hẹp, từ chối shell tự do và lệnh git đổi ref', () => {
    expect(unsafeTools(['Read', 'Write', 'Edit', 'Grep'])).toEqual([]);
    expect(
      unsafeTools(['Bash(npm run build)', 'Bash(npx vitest run:*)', 'Bash(git status)']),
    ).toEqual([]);
    expect(unsafeTools(['Bash(git diff:*)', 'Bash(git add:*)', 'Bash(git commit:*)'])).toEqual([]);
    expect(unsafeTools(['Bash', 'PowerShell', 'Bash()', 'Bash(*)', 'Bash(:*)'])).toEqual([
      'Bash',
      'PowerShell',
      'Bash()',
      'Bash(*)',
      'Bash(:*)',
    ]);
    expect(
      unsafeTools([
        'Bash(git push:*)',
        'Bash(git update-ref:*)',
        'Bash(git checkout main)',
        'Bash(git reset --hard:*)',
        'Bash(git -C . branch -f main)',
        'Bash(git:*)',
      ]),
    ).toEqual([
      'Bash(git push:*)',
      'Bash(git update-ref:*)',
      'Bash(git checkout main)',
      'Bash(git reset --hard:*)',
      'Bash(git -C . branch -f main)',
      'Bash(git:*)',
    ]);
  });
});
