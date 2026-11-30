import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { rename } from 'node:fs/promises';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { FakeClock } from '../kernel/index.js';
import { COMMITTER_NAME, formatCommitMessage, writeFileAtomic } from './commit.js';
import { gitText } from './exec.js';
import { acquireLock, LOCK_FILE } from './lock.js';
import { blobHash, readFileAt } from './read.js';
import { createTempRepo, TEST_AUTHOR, type TempRepo } from './temp-repo.js';

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const c of cleanups.splice(0)) c();
});

async function tempRepo(): Promise<TempRepo> {
  const t = await createTempRepo();
  cleanups.push(t.dispose);
  return t;
}

async function commitCount(t: TempRepo): Promise<number> {
  const out = await gitText(t.repo.root, ['rev-list', '--count', 'HEAD']);
  return out.ok ? Number(out.value) : 0;
}

/** Mọi tệp trong cây làm việc (trừ .git), để kiểm không còn tệp tạm. */
function workFiles(dir: string, base = ''): string[] {
  return readdirSync(join(dir, base), { withFileTypes: true }).flatMap((e) => {
    if (e.name === '.git') return [];
    const rel = base ? `${base}/${e.name}` : e.name;
    return e.isDirectory() ? workFiles(dir, rel) : [rel];
  });
}

function eperm(): Error {
  return Object.assign(new Error('EPERM: operation not permitted, rename'), { code: 'EPERM' });
}

describe('commit (git.commitFiles, NFR-12)', () => {
  it('một lời gọi tạo đúng 1 commit có dòng cuối Sdlc-Action, tác giả là người sửa', async () => {
    const t = await tempRepo();
    await t.write({ 'docs/a.md': 'một\n' });
    expect(await commitCount(t)).toBe(1);

    const done = await t.commit({
      files: [
        { path: 'docs/a.md', content: 'hai\n' },
        { path: 'docs/SRS/b.md', content: 'mới\n' },
      ],
      message: 'TSK-006 FR-DOC-03: lưu mục 4.2',
      trailers: { 'Sdlc-Cr': 'CR-07', 'Sdlc-Action': 'document.save' },
    });
    expect(done.ok && done.value.created).toBe(true);
    expect(await commitCount(t)).toBe(2);

    const shown = await gitText(t.repo.root, ['log', '-1', '--format=%an|%ae|%cn|%B']);
    expect(shown.ok && shown.value).toBe(
      `${TEST_AUTHOR.name}|${TEST_AUTHOR.email}|${COMMITTER_NAME}|` +
        'TSK-006 FR-DOC-03: lưu mục 4.2\n\nSdlc-Action: document.save\nSdlc-Cr: CR-07\n',
    );
    const action = await gitText(t.repo.root, [
      'log',
      '-1',
      '--format=%(trailers:key=Sdlc-Action,valueonly)',
    ]);
    expect(action.ok && action.value.trim()).toBe('document.save');
    const head = done.ok ? done.value.commit : '';
    const a = await readFileAt(t.repo, head, 'docs/a.md');
    const b = await readFileAt(t.repo, head, 'docs/SRS/b.md');
    expect(a.ok && a.value.content).toBe('hai\n');
    expect(b.ok && b.value.content).toBe('mới\n');
    const status = await gitText(t.repo.root, ['status', '--porcelain']);
    expect(status.ok && status.value).toBe('');
  });

  it('tệp chỉ khác đầu nhánh ở CRLF (git của Windows, core.autocrlf=true) không bị coi là sửa ngoài', async () => {
    const t = await tempRepo();
    await t.write({ 'docs/a.md': 'một\nhai\n' });
    writeFileSync(join(t.repo.root, 'docs/a.md'), 'một\r\nhai\r\n');
    const done = await t.commit({
      files: [{ path: 'docs/a.md', content: 'ba\n' }],
      message: 'lưu',
      trailers: { 'Sdlc-Action': 'document.save' },
    });
    expect(done.ok).toBe(true);
    writeFileSync(join(t.repo.root, 'docs/a.md'), 'ba có sửa\r\n');
    const dirty = await t.commit({
      files: [{ path: 'docs/a.md', content: 'bốn\n' }],
      message: 'lưu',
      trailers: { 'Sdlc-Action': 'document.save' },
    });
    expect(!dirty.ok && dirty.error.code).toBe('ERR-DOC-02');
  });

  it('không đổi cấu hình git của người dùng và không đụng tệp khác đang sửa dở', async () => {
    const t = await tempRepo();
    await t.write({ 'docs/a.md': 'a\n', 'docs/khac.md': 'khác\n' });
    writeFileSync(join(t.repo.root, 'docs/khac.md'), 'người dùng đang sửa\n');
    writeFileSync(join(t.repo.root, 'nhap.txt'), 'tệp ngoài\n');
    const done = await t.commit({ files: [{ path: 'docs/a.md', content: 'b\n' }] });
    expect(done.ok).toBe(true);
    const changed = await gitText(t.repo.root, ['show', '--name-only', '--format=', 'HEAD']);
    expect(changed.ok && changed.value).toBe('docs/a.md');
    expect(readFileSync(join(t.repo.root, 'docs/khac.md'), 'utf8')).toBe('người dùng đang sửa\n');
    const name = await gitText(t.repo.root, ['config', '--local', '--get', 'user.name']);
    expect(name.ok).toBe(false);
  });

  it('xóa tệp và thêm tệp trong cùng một commit', async () => {
    const t = await tempRepo();
    await t.write({ 'docs/cu.md': 'cũ\n' });
    const done = await t.commit({
      files: [{ path: 'docs/moi.md', content: 'mới\n' }],
      deletes: ['docs/cu.md'],
    });
    expect(done.ok).toBe(true);
    expect(await commitCount(t)).toBe(2);
    expect(existsSync(join(t.repo.root, 'docs/cu.md'))).toBe(false);
    const gone = await blobHash(t.repo, 'docs/cu.md');
    expect(gone.ok).toBe(false);
  });

  it('tệp có thay đổi ngoài chưa commit: ERR-DOC-02, không commit, không ghi đè', async () => {
    const t = await tempRepo();
    await t.write({ 'docs/a.md': 'gốc\n' });
    writeFileSync(join(t.repo.root, 'docs/a.md'), 'sửa bằng trình soạn thảo ngoài\n');
    const done = await t.commit({ files: [{ path: 'docs/a.md', content: 'từ web\n' }] });
    expect(done.ok).toBe(false);
    if (!done.ok)
      expect(done.error).toMatchObject({ code: 'ERR-DOC-02', params: { file: 'docs/a.md' } });
    expect(await commitCount(t)).toBe(1);
    expect(readFileSync(join(t.repo.root, 'docs/a.md'), 'utf8')).toBe(
      'sửa bằng trình soạn thảo ngoài\n',
    );
  });

  it('tệp mới do bên ngoài tạo trùng đường dẫn sắp ghi: ERR-DOC-02', async () => {
    const t = await tempRepo();
    await t.write({ 'docs/a.md': 'a\n' });
    writeFileSync(join(t.repo.root, 'docs/b.md'), 'bên ngoài tạo\n');
    const done = await t.commit({ files: [{ path: 'docs/b.md', content: 'từ web\n' }] });
    expect(done.ok).toBe(false);
    if (!done.ok) expect(done.error.code).toBe('ERR-DOC-02');
  });

  it('baseBlobHash lệch với đầu nhánh: ERR-DOC-02; khớp thì commit', async () => {
    const t = await tempRepo();
    await t.write({ 'docs/a.md': 'một\n' });
    const opened = await blobHash(t.repo, 'docs/a.md');
    if (!opened.ok) throw new Error(opened.error.code);
    await t.write({ 'docs/a.md': 'người khác đã lưu\n' });

    const stale = await t.commit({
      files: [{ path: 'docs/a.md', content: 'của tôi\n', baseBlobHash: opened.value }],
    });
    expect(stale.ok).toBe(false);
    if (!stale.ok) expect(stale.error.code).toBe('ERR-DOC-02');
    expect(await commitCount(t)).toBe(2);

    const now = await blobHash(t.repo, 'docs/a.md');
    const fresh = await t.commit({
      files: [{ path: 'docs/a.md', content: 'của tôi\n', baseBlobHash: now.ok ? now.value : '' }],
    });
    expect(fresh.ok).toBe(true);
    expect(await commitCount(t)).toBe(3);
  });

  it('lỗi giữa chừng không để lại tệp dở: cây làm việc về đúng đầu nhánh, trả ERR-PRJ-04', async () => {
    const t = await tempRepo();
    await t.write({ 'docs/a.md': 'gốc\n', 'docs/chan': 'đây là tệp, không phải thư mục\n' });
    const before = workFiles(t.repo.root).sort();
    const done = await t.commit({
      files: [
        { path: 'docs/a.md', content: 'đã đổi\n' },
        { path: 'docs/moi.md', content: 'mới\n' },
        // Thư mục cha là một tệp nên bước ghi thứ ba lỗi.
        { path: 'docs/chan/x.md', content: 'không ghi được\n' },
      ],
    });
    expect(done.ok).toBe(false);
    if (!done.ok) expect(done.error.code).toBe('ERR-PRJ-04');
    expect(await commitCount(t)).toBe(1);
    expect(workFiles(t.repo.root).sort()).toEqual(before);
    expect(readFileSync(join(t.repo.root, 'docs/a.md'), 'utf8')).toBe('gốc\n');
    const status = await gitText(t.repo.root, ['status', '--porcelain']);
    expect(status.ok && status.value).toBe('');
    expect(existsSync(join(t.repo.gitDir, LOCK_FILE))).toBe(false);
  });

  it('git commit thất bại (hook từ chối): hoàn tác cả tệp sửa lẫn tệp mới, trả ERR-PRJ-04', async () => {
    const t = await tempRepo();
    await t.write({ 'docs/a.md': 'gốc\n' });
    mkdirSync(join(t.repo.gitDir, 'hooks'), { recursive: true });
    writeFileSync(join(t.repo.gitDir, 'hooks', 'pre-commit'), '#!/bin/sh\nexit 1\n', {
      mode: 0o755,
    });
    const done = await t.commit({
      files: [
        { path: 'docs/a.md', content: 'đã đổi\n' },
        { path: 'docs/moi.md', content: 'mới\n' },
      ],
    });
    expect(done.ok).toBe(false);
    if (!done.ok) expect(done.error.code).toBe('ERR-PRJ-04');
    expect(await commitCount(t)).toBe(1);
    expect(workFiles(t.repo.root)).toEqual(['docs/a.md']);
    expect(readFileSync(join(t.repo.root, 'docs/a.md'), 'utf8')).toBe('gốc\n');
    const status = await gitText(t.repo.root, ['status', '--porcelain']);
    expect(status.ok && status.value).toBe('');
  });

  it('nội dung trùng đầu nhánh: không tạo commit rỗng', async () => {
    const t = await tempRepo();
    const first = await t.write({ 'docs/a.md': 'a\n' });
    const done = await t.commit({ files: [{ path: 'docs/a.md', content: 'a\n' }] });
    expect(done.ok && done.value).toEqual({ commit: first, created: false });
    expect(await commitCount(t)).toBe(1);
  });

  it('ghi được tệp có đường dẫn dài hơn 260 ký tự (core.longpaths)', async () => {
    const t = await tempRepo();
    const long = `docs/${'thư mục dài '.repeat(8).trim()}/${'a'.repeat(120)}/${'b'.repeat(60)}.md`;
    expect(join(t.repo.root, long).length).toBeGreaterThan(260);
    const done = await t.commit({ files: [{ path: long, content: 'dài\n' }] });
    expect(done.ok).toBe(true);
    const read = await readFileAt(t.repo, 'HEAD', long);
    expect(read.ok && read.value.content).toBe('dài\n');
  });
});

describe('khóa ghi .git/sdlc.lock', () => {
  it('khóa đang bị giữ quá thời gian chờ: SYS-06, không commit', async () => {
    const t = await tempRepo();
    await t.write({ 'docs/a.md': 'a\n' });
    const held = await acquireLock(t.repo);
    if (!held.ok) throw new Error(held.error.code);
    const done = await t.commit(
      { files: [{ path: 'docs/a.md', content: 'b\n' }] },
      { lock: { waitMs: 150, pollMs: 20 } },
    );
    expect(done.ok).toBe(false);
    if (!done.ok) expect(done.error.code).toBe('SYS-06');
    expect(await commitCount(t)).toBe(1);
    await held.value.release();
    const again = await t.commit({ files: [{ path: 'docs/a.md', content: 'b\n' }] });
    expect(again.ok).toBe(true);
  });

  it('thời gian chờ mặc định là 30 giây, khóa cũ là 60 giây', async () => {
    const lock = await import('./lock.js');
    expect(lock.LOCK_WAIT_MS).toBe(30_000);
    expect(lock.LOCK_STALE_MS).toBe(60_000);
  });

  it('tệp khóa ghi mã tiến trình và thời điểm; nhả khóa thì tệp mất', async () => {
    const t = await tempRepo();
    const clock = new FakeClock('2026-11-29T07:00:00Z');
    const lock = await acquireLock(t.repo, { clock });
    if (!lock.ok) throw new Error(lock.error.code);
    const record = JSON.parse(readFileSync(lock.value.path, 'utf8')) as unknown;
    expect(record).toEqual({ pid: process.pid, at: '2026-11-29T07:00:00Z' });
    await lock.value.release();
    await lock.value.release();
    expect(existsSync(lock.value.path)).toBe(false);
  });

  it('khóa cũ hơn 60 giây của tiến trình đã chết bị gỡ', async () => {
    const t = await tempRepo();
    const clock = new FakeClock('2026-11-29T07:02:00Z');
    const path = join(t.repo.gitDir, LOCK_FILE);
    writeFileSync(path, JSON.stringify({ pid: 999_999_999, at: '2026-11-29T07:00:59Z' }));
    const lock = await acquireLock(t.repo, {
      clock,
      waitMs: 500,
      pollMs: 10,
      isAlive: () => false,
    });
    expect(lock.ok).toBe(true);
  });

  it('khóa cũ nhưng tiến trình còn sống, hoặc khóa mới của tiến trình đã chết: không gỡ', async () => {
    const t = await tempRepo();
    const clock = new FakeClock('2026-11-29T07:02:00Z');
    const path = join(t.repo.gitDir, LOCK_FILE);
    writeFileSync(path, JSON.stringify({ pid: 4242, at: '2026-11-29T07:00:00Z' }));
    const alive = await acquireLock(t.repo, { clock, waitMs: 80, pollMs: 10, isAlive: () => true });
    expect(alive.ok).toBe(false);
    writeFileSync(path, JSON.stringify({ pid: 4242, at: '2026-11-29T07:01:30Z' }));
    const young = await acquireLock(t.repo, {
      clock,
      waitMs: 80,
      pollMs: 10,
      isAlive: () => false,
    });
    expect(young.ok).toBe(false);
    if (!young.ok) expect(young.error.code).toBe('SYS-06');
    expect(existsSync(path)).toBe(true);
  });

  it('hai lời gọi commit đồng thời đều thành công, mỗi lời gọi một commit', async () => {
    const t = await tempRepo();
    await t.write({ 'docs/a.md': 'a\n' });
    const results = await Promise.all(
      ['b', 'c', 'd'].map((n) =>
        t.commit({ files: [{ path: `docs/${n}.md`, content: `${n}\n` }] }),
      ),
    );
    expect(results.every((r) => r.ok && r.value.created)).toBe(true);
    expect(await commitCount(t)).toBe(4);
  });
});

describe('ghi nguyên tử (yêu cầu thay đổi số 6)', () => {
  it('đổi tên bị từ chối EPERM thì thử lại cho tới khi được', async () => {
    const t = await tempRepo();
    const file = join(t.repo.root, 'a.txt');
    writeFileSync(file, 'cũ');
    let calls = 0;
    await writeFileAtomic(file, 'mới', {
      renameRetryMs: 5,
      rename: async (from, to) => {
        calls += 1;
        if (calls < 4) throw eperm();
        await rename(from, to);
      },
    });
    expect(calls).toBe(4);
    expect(readFileSync(file, 'utf8')).toBe('mới');
    expect(readdirSync(t.repo.root).filter((f) => f.includes('sdlc-tmp'))).toEqual([]);
  });

  it('hết thời gian thử lại: xóa tệp tạm, tệp đích còn nguyên, commit trả ERR-PRJ-04', async () => {
    const t = await tempRepo();
    await t.write({ 'docs/a.md': 'gốc\n' });
    const done = await t.commit(
      { files: [{ path: 'docs/a.md', content: 'mới\n' }] },
      { rename: () => Promise.reject(eperm()), renameRetryMs: 5, renameMaxMs: 40 },
    );
    expect(done.ok).toBe(false);
    if (!done.ok) expect(done.error.code).toBe('ERR-PRJ-04');
    expect(workFiles(t.repo.root)).toEqual(['docs/a.md']);
    expect(readFileSync(join(t.repo.root, 'docs/a.md'), 'utf8')).toBe('gốc\n');
  });

  it('lỗi không thuộc EPERM, EBUSY, EACCES thì không thử lại', async () => {
    const t = await tempRepo();
    let calls = 0;
    const failing = (): Promise<void> => {
      calls += 1;
      return Promise.reject(Object.assign(new Error('ENOSPC'), { code: 'ENOSPC' }));
    };
    await expect(
      writeFileAtomic(join(t.repo.root, 'a.txt'), 'x', { rename: failing }),
    ).rejects.toThrow('ENOSPC');
    expect(calls).toBe(1);
  });

  it('mặc định thử lại mỗi 50 ms, tối đa 5 giây', async () => {
    const c = await import('./commit.js');
    expect(c.RENAME_RETRY_MS).toBe(50);
    expect(c.RENAME_MAX_MS).toBe(5_000);
  });
});

describe('thông điệp commit', () => {
  it('các dòng cuối theo thứ tự cố định, dòng khác xếp sau', () => {
    expect(
      formatCommitMessage('TSK-006 FR-DOC-03: lưu\n', {
        'Sdlc-Task': 'TSK-006',
        Zeta: 'z',
        'Sdlc-Gate': 'G2',
        'Sdlc-Action': 'document.save',
        Alpha: 'a',
      }),
    ).toBe(
      'TSK-006 FR-DOC-03: lưu\n\nSdlc-Action: document.save\nSdlc-Task: TSK-006\nSdlc-Gate: G2\nAlpha: a\nZeta: z\n',
    );
  });

  it('không có dòng cuối thì chỉ có nội dung; khóa sai hoặc thông điệp trống là lỗi lập trình', () => {
    expect(formatCommitMessage('a')).toBe('a\n');
    expect(() => formatCommitMessage('a', { 'sai khóa': 'x' })).toThrow(TypeError);
    expect(() => formatCommitMessage('a', { Khoa: 'x\ny' })).toThrow(TypeError);
    expect(() => formatCommitMessage('  ')).toThrow(TypeError);
  });
});
