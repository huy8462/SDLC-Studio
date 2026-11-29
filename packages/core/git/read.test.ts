import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  blobHash,
  changedFiles,
  lastCommitTouching,
  listFiles,
  log,
  readBlobs,
  readFileAt,
} from './read.js';
import { createTempRepo, TEST_AUTHOR, type TempRepo } from './temp-repo.js';

let t: TempRepo;
let c1: string;
let c2: string;
let c3: string;

beforeAll(async () => {
  t = await createTempRepo();
  c1 = await t.write(
    {
      'docs/SRS/srs-00.vi.md': '# Bản một\n',
      'docs/BRD/brd.vi.md': '# BRD\n',
      '.sdlc/counters.yaml': 'FR-PRJ: 1\n',
      'README.md': 'đọc tôi\n',
    },
    'TSK-000 FR-DOC-03: commit một',
  );
  c2 = await t.write(
    { 'docs/SRS/srs-00.vi.md': '# Bản hai\nDòng có dấu tiếng Việt: yêu cầu\n' },
    'TSK-000 FR-DOC-03: commit hai',
  );
  const third = await t.commit({
    files: [{ path: 'docs/SRS/Tài liệu mới.vi.md', content: 'mới\n' }],
    deletes: ['docs/BRD/brd.vi.md'],
    message: 'TSK-000 FR-DOC-03: commit ba',
  });
  if (!third.ok) throw new Error(third.error.code);
  c3 = third.value.commit;
});

afterAll(() => t.dispose());

describe('đọc tệp tại commit (git.readFile)', () => {
  it('đọc đúng nội dung tệp ở hai commit khác nhau', async () => {
    const a = await readFileAt(t.repo, c1, 'docs/SRS/srs-00.vi.md');
    const b = await readFileAt(t.repo, c2, 'docs/SRS/srs-00.vi.md');
    expect(a.ok && a.value.content).toBe('# Bản một\n');
    expect(b.ok && b.value.content).toBe('# Bản hai\nDòng có dấu tiếng Việt: yêu cầu\n');
    expect(a.ok && b.ok && a.value.blobHash !== b.value.blobHash).toBe(true);
    expect(b.ok && Buffer.from(b.value.bytes).toString('utf8')).toBe(b.ok && b.value.content);
  });

  it('không đọc cây làm việc: tệp ở commit cũ không đổi dù đầu nhánh đã đổi', async () => {
    const a = await readFileAt(t.repo, c1, 'docs/BRD/brd.vi.md');
    expect(a.ok && a.value.content).toBe('# BRD\n');
  });

  it('tệp không có ở commit: SYS-03', async () => {
    const a = await readFileAt(t.repo, c3, 'docs/BRD/brd.vi.md');
    expect(a.ok).toBe(false);
    if (!a.ok) expect(a.error.code).toBe('SYS-03');
  });

  it('blobHash trùng mã băm trong readFileAt và mặc định đọc đầu nhánh', async () => {
    const h = await blobHash(t.repo, 'docs/SRS/srs-00.vi.md');
    const f = await readFileAt(t.repo, c3, 'docs/SRS/srs-00.vi.md');
    expect(h.ok && f.ok && h.value === f.value.blobHash).toBe(true);
  });

  it('readBlobs đọc nhiều blob một lần, đúng thứ tự', async () => {
    const files = await listFiles(t.repo, c3);
    if (!files.ok) throw new Error(files.error.code);
    const blobs = await readBlobs(
      t.repo,
      files.value.map((f) => f.blobHash),
    );
    if (!blobs.ok) throw new Error(blobs.error.code);
    for (const [i, f] of files.value.entries()) {
      const one = await readFileAt(t.repo, c3, f.path);
      expect(one.ok && Buffer.from(blobs.value[i] ?? []).toString('utf8')).toBe(
        one.ok && one.value.content,
      );
    }
    const none = await readBlobs(t.repo, []);
    expect(none.ok && none.value).toEqual([]);
  });
});

describe('liệt kê tệp, lịch sử, tệp đã đổi', () => {
  it('listFiles liệt kê docs và .sdlc theo commit, sắp theo đường dẫn, giữ tên có dấu', async () => {
    const at1 = await listFiles(t.repo, c1);
    expect(at1.ok && at1.value.map((f) => f.path)).toEqual([
      '.sdlc/counters.yaml',
      'docs/BRD/brd.vi.md',
      'docs/SRS/srs-00.vi.md',
    ]);
    const at3 = await listFiles(t.repo, c3, ['docs']);
    expect(at3.ok && at3.value.map((f) => f.path)).toEqual([
      'docs/SRS/Tài liệu mới.vi.md',
      'docs/SRS/srs-00.vi.md',
    ]);
    const none = await listFiles(t.repo, c1, ['khong-co']);
    expect(none.ok && none.value).toEqual([]);
  });

  it('log trả lịch sử của tệp, mới nhất trước, kèm tác giả', async () => {
    const entries = await log(t.repo, 'docs/SRS/srs-00.vi.md');
    if (!entries.ok) throw new Error(entries.error.code);
    expect(entries.value.map((e) => e.commit)).toEqual([c2, c1]);
    expect(entries.value[0]).toMatchObject({
      authorName: TEST_AUTHOR.name,
      authorEmail: TEST_AUTHOR.email,
      subject: 'TSK-000 FR-DOC-03: commit hai',
    });
    expect(entries.value[0]?.at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
  });

  it('lastCommitTouching trả commit gần nhất chạm tới tập tệp', async () => {
    const last = await lastCommitTouching(t.repo, ['docs/SRS/srs-00.vi.md', 'README.md']);
    expect(last.ok && last.value?.commit).toBe(c2);
    const none = await lastCommitTouching(t.repo, ['khong/co.md']);
    expect(none.ok && none.value).toBeUndefined();
  });

  it('changedFiles liệt kê tệp thêm, sửa, xóa giữa hai commit', async () => {
    const a = await changedFiles(t.repo, c1, c2);
    expect(a.ok && a.value).toEqual([{ status: 'M', path: 'docs/SRS/srs-00.vi.md' }]);
    const b = await changedFiles(t.repo, c2, c3);
    expect(b.ok && b.value).toEqual([
      { status: 'D', path: 'docs/BRD/brd.vi.md' },
      { status: 'A', path: 'docs/SRS/Tài liệu mới.vi.md' },
    ]);
    const c = await changedFiles(t.repo, c1, c3, ['docs/BRD']);
    expect(c.ok && c.value).toEqual([{ status: 'D', path: 'docs/BRD/brd.vi.md' }]);
  });
});
