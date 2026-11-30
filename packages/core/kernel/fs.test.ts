import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { removeDir, tempDir } from '../git/temp-repo.js';
import { acquireFileLock, writeFileAtomic } from './fs.js';

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) removeDir(d);
});
const dir = (): string => {
  const d = tempDir('sdlc kernel fs ');
  dirs.push(d);
  return d;
};

describe('kernel/fs: ghi nguyên tử và khóa tệp dùng chung', () => {
  it('khóa tệp: bên thứ hai chờ hết hạn thì nhận mã lỗi do nơi gọi chọn', async () => {
    const path = join(dir(), 'x.lock');
    const first = await acquireFileLock(path);
    expect(first.ok).toBe(true);
    const second = await acquireFileLock(path, { waitMs: 50, pollMs: 10, timeoutCode: 'SYS-01' });
    expect(second.ok || second.error.code).toBe('SYS-01');
    if (first.ok) await first.value.release();
    const third = await acquireFileLock(path, { waitMs: 50, pollMs: 10 });
    expect(third.ok).toBe(true);
    if (third.ok) await third.value.release();
  });

  it('ghi nguyên tử tạo thư mục cha và thay nội dung', async () => {
    const file = join(dir(), 'a', 'b.txt');
    await writeFileAtomic(file, 'một');
    await writeFileAtomic(file, 'hai');
    expect(await readFile(file, 'utf8')).toBe('hai');
  });
});
