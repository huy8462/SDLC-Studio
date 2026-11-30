/**
 * Repo git tạm cho kiểm thử tích hợp (mục 10 của DDD tổng quan). Thư mục có dấu tiếng Việt và
 * khoảng trắng, giống hoàn cảnh đã thử ở TSK-004. Chỉ dùng trong kiểm thử.
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { commit, type CommitInput, type CommitOptions } from './commit.js';
import { git } from './exec.js';
import { normalizePath, openRepo, type Repo } from './repo.js';

export const TEST_AUTHOR = { name: 'Nguyễn Văn Thử', email: 'thu@example.invalid' } as const;

export interface TempRepo {
  readonly repo: Repo;
  /** Ghi các tệp (đường dẫn -> nội dung) và commit; trả mã commit. */
  write(files: Readonly<Record<string, string>>, message?: string): Promise<string>;
  commit(input: Partial<CommitInput>, options?: CommitOptions): ReturnType<typeof commit>;
  /** Xóa thư mục tạm. */
  dispose(): void;
}

/** Tạo một thư mục tạm (đường dẫn dạng dài). */
export function tempDir(prefix = 'sdlc thử nghiệm '): string {
  const dir = normalizePath(mkdtempSync(join(tmpdir(), prefix)));
  if (dir === undefined) throw new Error('Không tạo được thư mục tạm');
  return dir;
}

export function removeDir(dir: string): void {
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}

/** Tạo repo tạm với nhánh `main`, chưa có commit nào. */
export async function createTempRepo(): Promise<TempRepo> {
  const dir = tempDir();
  const init = await git(dir, ['init', '-q', '-b', 'main']);
  if (!init.ok) throw new Error(`git init thất bại: ${JSON.stringify(init.error.params)}`);
  const opened = await openRepo(dir);
  if (!opened.ok) throw new Error('Không mở được repo tạm');
  const repo = opened.value;
  const doCommit: TempRepo['commit'] = (input, options) =>
    commit(
      repo,
      {
        files: [],
        message: 'TSK-000 FR-DOC-03: kiểm thử',
        author: TEST_AUTHOR,
        trailers: { 'Sdlc-Action': 'test.write' },
        ...input,
      },
      options,
    );
  return {
    repo,
    commit: doCommit,
    write: async (files, message) => {
      const done = await doCommit({
        files: Object.entries(files).map(([path, content]) => ({ path, content })),
        ...(message === undefined ? {} : { message }),
      });
      if (!done.ok) throw new Error(`commit thất bại: ${done.error.code}`);
      return done.value.commit;
    },
    dispose: () => removeDir(dir),
  };
}
