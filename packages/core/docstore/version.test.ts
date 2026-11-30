import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { gitText, readFileAt } from '../git/index.js';
import { createTempRepo, type TempRepo } from '../git/temp-repo.js';
import { FakeClock } from '../kernel/index.js';
import { parseDocument } from './parse.js';
import { applyBump, bumpVersion, changelogDate, compareVersions, nextVersion } from './version.js';

const ACTOR = { name: 'Trần Thị Soạn', email: 'soan@example.invalid' };

export function docWithChangelog(id: string, language: 'vi' | 'en', version: string): string {
  return `---
sdlc: 1
id: ${id}
type: SRS
stage: 2
title: Tài liệu mẫu
language: ${language}
version: "${version}"
${language === 'en' ? `translationOf: vi\n` : ''}---
# ${id}. Tài liệu mẫu

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày | Vị trí | Mô tả | Lý do | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 01/11/2026 | Toàn bộ | Lập | Mới | ${version} |

## 1. Phạm vi

Nội dung.
`;
}

describe('phiên bản M.n (FR-DOC-07)', () => {
  it('tăng phần n, bản chính tăng M và đặt n về 0', () => {
    expect(nextVersion('0.1', 'minor')).toBe('0.2');
    expect(nextVersion('0.9', 'minor')).toBe('0.10');
    expect(nextVersion('1.3', 'major')).toBe('2.0');
    expect(() => nextVersion('1', 'minor')).toThrow(TypeError);
  });

  it('so phiên bản theo số, không theo chuỗi', () => {
    expect(compareVersions('0.10', '0.9')).toBeGreaterThan(0);
    expect(compareVersions('1.0', '0.12')).toBeGreaterThan(0);
    expect(compareVersions('0.2', '0.2')).toBe(0);
  });

  it('ngày của bảng có dạng dd/mm/yyyy', () => {
    expect(changelogDate(new Date(2026, 10, 30, 12))).toBe('30/11/2026');
  });

  it('applyBump đổi version và thêm đúng một dòng sau dòng cuối của bảng (CHK-COR-08)', () => {
    const text = docWithChangelog('SRS-01', 'vi', '0.1');
    const parsed = parseDocument('docs/SRS/srs-01.vi.md', Buffer.from(text));
    if (!parsed.ok) throw new Error('parse');
    const out = applyBump(text, parsed.value, '0.1', '0.2', {
      date: '30/11/2026',
      location: 'Mục 1',
      description: 'Sửa | phạm vi',
      reason: 'Nộp cổng 2',
    });
    const again = parseDocument('docs/SRS/srs-01.vi.md', Buffer.from(out));
    if (!again.ok) throw new Error('parse lại');
    expect(again.value.meta?.version).toBe('0.2');
    const last = again.value.changelog.at(-1);
    expect(last?.oldVersion).toBe('0.1');
    expect(last?.newVersion).toBe('0.2');
    expect(last?.description).toBe('Sửa | phạm vi');
    expect(again.value.changelog).toHaveLength(2);
    expect(out.split('\n').length).toBe(text.split('\n').length + 1);
  });
});

describe('bumpVersion (FR-DOC-07, BR-COR-08)', () => {
  let t: TempRepo;
  beforeEach(async () => {
    t = await createTempRepo();
    await t.write({
      'docs/SRS/srs-01.vi.md': docWithChangelog('SRS-01', 'vi', '0.1'),
      'docs/SRS/srs-01.en.md': docWithChangelog('SRS-01', 'en', '0.1'),
      'docs/SRS/srs-02.vi.md': docWithChangelog('SRS-02', 'vi', '1.3'),
    });
  });
  afterEach(() => t.dispose());

  it('một lời gọi là một commit gate.bump; bản gốc và bản dịch cùng số', async () => {
    const before = await gitText(t.repo.root, ['rev-list', '--count', 'HEAD']);
    const done = await bumpVersion(
      t.repo,
      ACTOR,
      {
        docIds: ['SRS-01', 'SRS-02'],
        kind: 'minor',
        entry: { location: 'Toàn bộ', description: 'Nộp', reason: 'Cổng 2' },
      },
      { clock: new FakeClock('2026-11-30T05:00:00Z') },
    );
    if (!done.ok) throw new Error(JSON.stringify(done.error));
    expect(done.value.versions).toEqual({
      'SRS-01': { from: '0.1', to: '0.2' },
      'SRS-02': { from: '1.3', to: '1.4' },
    });
    const after = await gitText(t.repo.root, ['rev-list', '--count', 'HEAD']);
    expect(Number(after.ok && after.value)).toBe(Number(before.ok && before.value) + 1);
    const body = await gitText(t.repo.root, ['log', '-1', '--format=%B']);
    expect(body.ok && body.value).toContain('Sdlc-Action: gate.bump');
    for (const path of ['docs/SRS/srs-01.vi.md', 'docs/SRS/srs-01.en.md']) {
      const f = await readFileAt(t.repo, 'HEAD', path);
      expect(f.ok && f.value.content).toContain('version: "0.2"');
      expect(f.ok && f.value.content).toContain(
        '| 0.1 | 30/11/2026 | Toàn bộ | Nộp | Cổng 2 | 0.2 |',
      );
    }
  });

  it('bản chính tăng M; tài liệu không có thì SYS-03', async () => {
    const major = await bumpVersion(
      t.repo,
      ACTOR,
      {
        docIds: ['SRS-02'],
        kind: 'major',
        entry: { location: 'a', description: 'b', reason: 'c' },
      },
      { clock: new FakeClock('2026-11-30T05:00:00Z') },
    );
    expect(major.ok && major.value.versions['SRS-02']?.to).toBe('2.0');
    const missing = await bumpVersion(
      t.repo,
      ACTOR,
      {
        docIds: ['SRS-09'],
        kind: 'minor',
        entry: { location: 'a', description: 'b', reason: 'c' },
      },
      { clock: new FakeClock() },
    );
    expect(missing.ok ? 'ok' : missing.error.code).toBe('SYS-03');
  });
});
