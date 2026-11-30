import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { git } from '../git/index.js';
import { createTempRepo, type TempRepo } from '../git/temp-repo.js';
import { FakeClock } from '../kernel/index.js';
import { bumpVersion } from './version.js';
import { docWithChangelog } from './version.test.js';
import { diffSources, diffVersions, listVersions, versionOf } from './versions.js';

const ACTOR = { name: 'Trần Thị Soạn', email: 'soan@example.invalid' };
const PATH = 'docs/SRS/srs-01.vi.md';

describe('phiên bản của tài liệu (FR-DOC-07)', () => {
  let t: TempRepo;
  beforeEach(async () => {
    t = await createTempRepo();
    await t.write({ [PATH]: docWithChangelog('SRS-01', 'vi', '0.1') });
  });
  afterEach(() => t.dispose());

  it('versionOf đọc phần đầu YAML', () => {
    expect(versionOf(docWithChangelog('A', 'vi', '1.2'))).toBe('1.2');
    expect(versionOf('# không có phần đầu\nversion: "1.0"\n')).toBeUndefined();
  });

  it('commit của phiên bản là commit cuối cùng mang phiên bản đó; theo cả lần đổi tên', async () => {
    const edited = docWithChangelog('SRS-01', 'vi', '0.1').replace('Nội dung.', 'Nội dung sửa.');
    const last01 = await t.write({ [PATH]: edited });
    const bumped = await bumpVersion(
      t.repo,
      ACTOR,
      {
        docIds: ['SRS-01'],
        kind: 'minor',
        entry: { location: 'Mục 1', description: 'Sửa', reason: 'Nộp' },
      },
      { clock: new FakeClock('2026-11-30T05:00:00Z') },
    );
    if (!bumped.ok) throw new Error('bump');
    await git(t.repo.root, ['mv', PATH, 'docs/SRS/srs-01-moi.vi.md']);
    await git(t.repo.root, [
      '-c',
      'user.name=a',
      '-c',
      'user.email=a@b',
      'commit',
      '-qm',
      'đổi tên',
    ]);
    const head = (await git(t.repo.root, ['rev-parse', 'HEAD'])).ok;
    expect(head).toBe(true);
    const versions = await listVersions({ repo: t.repo, commit: 'HEAD' }, 'SRS-01', 'vi');
    if (!versions.ok) throw new Error(JSON.stringify(versions.error));
    expect(versions.value.map((v) => v.version)).toEqual(['0.1', '0.2']);
    expect(versions.value[0]?.commit).toBe(last01);
    expect(versions.value[1]?.change?.description).toBe('Sửa');
  });

  it('diffVersions: mục đổi có khác biệt theo dòng; phiên bản không có thì SYS-03', async () => {
    const edited = docWithChangelog('SRS-01', 'vi', '0.1').replace('Nội dung.', 'Nội dung sửa.');
    await t.write({ [PATH]: edited });
    await bumpVersion(
      t.repo,
      ACTOR,
      {
        docIds: ['SRS-01'],
        kind: 'minor',
        entry: { location: 'a', description: 'b', reason: 'c' },
      },
      { clock: new FakeClock('2026-11-30T05:00:00Z') },
    );
    const snap = { repo: t.repo, commit: 'HEAD' };
    const d = await diffVersions(snap, 'SRS-01', 'vi', '0.1', '0.2');
    if (!d.ok) throw new Error(JSON.stringify(d.error));
    // Phiên bản 0.1 cuối cùng đã có "Nội dung sửa.", nên mục 1 giống nhau; chỉ bảng đổi.
    expect(d.value.find((s) => s.id === '1')?.status).toBe('same');
    const log = d.value.find((s) => s.status === 'changed');
    expect(log?.lines?.some((l) => l.kind === '+' && l.text.includes('| 0.1 |'))).toBe(true);
    const missing = await diffVersions(snap, 'SRS-01', 'vi', '0.1', '9.9');
    expect(missing.ok ? 'ok' : missing.error.code).toBe('SYS-03');
  });

  it('diffSources gắn đúng added, removed, changed, same và giữ thứ tự', () => {
    const a = docWithChangelog('XY', 'vi', '0.1') + '\n## 2. Cũ\n\nBỏ đi.\n\n## 3. Giữ\n\nA\n';
    const b =
      docWithChangelog('XY', 'vi', '0.1').replace('Nội dung.', 'Khác.') +
      '\n## 3. Giữ\n\nA\n\n## 4. Mới\n\nThêm.\n';
    const d = diffSources('docs/SRS/x.vi.md', a, b);
    if (!d.ok) throw new Error('diff');
    expect(d.value.slice(1).map((s) => [s.id, s.status])).toEqual([
      ['bang-ghi-nhan-thay-doi', 'same'],
      ['1', 'changed'],
      ['2', 'removed'],
      ['3', 'same'],
      ['4', 'added'],
    ]);
    const lines = d.value[2]?.lines ?? [];
    expect(lines).toContainEqual({ kind: '-', text: 'Nội dung.' });
    expect(lines).toContainEqual({ kind: '+', text: 'Khác.' });
  });
});
