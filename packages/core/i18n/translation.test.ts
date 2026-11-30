import { afterEach, describe, expect, it } from 'vitest';

import { parseDocument } from '../docstore/index.js';
import { createTempRepo, type TempRepo } from '../git/temp-repo.js';
import {
  documentTranslationStatus,
  markStale,
  translationStatus,
  updatedSourceHashes,
  withinSection,
} from './translation.js';

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

const SOURCE = (scope: string) =>
  [
    '---',
    'sdlc: 1',
    'id: SRS-01',
    'type: SRS',
    'stage: 2',
    'title: Đặc tả mẫu',
    'language: vi',
    'version: "0.1"',
    '---',
    '# SRS-01. Đặc tả mẫu',
    '',
    '## 1. Phạm vi',
    '',
    scope,
    '',
    '## 2. Yêu cầu',
    '',
    '### 2.1. Chức năng',
    '',
    'Hệ thống tạo dự án.',
    '',
    '## 3. Phụ lục',
    '',
    'Không có.',
    '',
  ].join('\n');

function sectionsOf(path: string, text: string) {
  const p = parseDocument(path, new TextEncoder().encode(text));
  if (!p.ok) throw new Error(JSON.stringify(p.error));
  return p.value.sections;
}

const TRANSLATION = (hashes: Record<string, string>, extra = '') =>
  [
    '---',
    'sdlc: 1',
    'id: SRS-01',
    'type: SRS',
    'stage: 2',
    'title: Sample specification',
    'language: en',
    'version: "0.1"',
    'translationOf: SRS-01',
    'sourceHashes:',
    ...Object.entries(hashes).map(([k, v]) => `  "${k}": ${v}`),
    '---',
    '# SRS-01. Sample specification',
    '',
    '## 1. Scope',
    '',
    'Small project.',
    '',
    '## 2. Requirements',
    '',
    '### 2.1. Functions',
    '',
    'The system creates projects.',
    '',
    extra,
  ].join('\n');

describe('trạng thái dịch theo mục (TSK-064)', () => {
  it('mục cấp 2 của bản gốc: in_sync, stale khi mã băm khác hoặc chưa ghi, missing khi thiếu mục', () => {
    const src = sectionsOf('docs/SRS/srs-01.vi.md', SOURCE('Dự án nhỏ.'));
    const h = Object.fromEntries(src.map((s) => [s.id, s.hash]));
    const status = translationStatus(
      { sections: src },
      { sections: [{ id: '1' }, { id: '2' }, { id: '2.1' }], sourceHashes: { 1: h['1'] ?? '' } },
    );
    expect(status.map((s) => [s.sectionId, s.status])).toEqual([
      ['1', 'in_sync'],
      ['2', 'stale'],
      ['3', 'missing'],
    ]);
    expect(status[0]?.title).toBe('1. Phạm vi');
    expect(withinSection('2.1', '2')).toBe(true);
    expect(withinSection('2/uc-1', '2')).toBe(true);
    expect(withinSection('21', '2')).toBe(false);
    expect(markStale([{ id: '1' }, { id: '2' }, { id: '2.1' }], status)).toEqual([
      { id: '1' },
      { id: '2', translationStale: true },
      { id: '2.1', translationStale: true },
    ]);
    expect(updatedSourceHashes({ 1: 'x', 9: 'cũ' }, status, ['2'])).toEqual({
      1: 'x',
      2: h['2'],
    });
  });

  it('mục không đánh số (tiêu đề khác ngôn ngữ) ghép theo thứ tự, không bị coi là missing', () => {
    const src = [
      { id: 'bang-ghi-nhan-thay-doi', title: 'Bảng ghi nhận thay đổi', level: 2, hash: 'a' },
      { id: '1', title: '1. Phạm vi', level: 2, hash: 'b' },
      { id: 'phu-luc', title: 'Phụ lục', level: 2, hash: 'c' },
    ];
    const status = translationStatus(
      { sections: src },
      {
        sections: [
          { id: 'change-log', level: 2 },
          { id: '1', level: 2 },
          { id: 'appendix', level: 2 },
          { id: 'appendix/notes', level: 3 },
        ],
        sourceHashes: { 'bang-ghi-nhan-thay-doi': 'a', 1: 'b', 'phu-luc': 'cũ' },
      },
    );
    expect(status.map((s) => [s.sectionId, s.translationSectionId, s.status])).toEqual([
      ['bang-ghi-nhan-thay-doi', 'change-log', 'in_sync'],
      ['1', '1', 'in_sync'],
      ['phu-luc', 'appendix', 'stale'],
    ]);
    expect(
      markStale([{ id: 'change-log' }, { id: 'appendix' }, { id: 'appendix/notes' }], status),
    ).toEqual([
      { id: 'change-log' },
      { id: 'appendix', translationStale: true },
      { id: 'appendix/notes', translationStale: true },
    ]);
  });

  it('sửa một mục gốc làm đúng mục đó của bản dịch thành stale', async () => {
    const t = await createTempRepo();
    repos.push(t);
    const src = sectionsOf('docs/SRS/srs-01.vi.md', SOURCE('Dự án nhỏ.'));
    const hashes = Object.fromEntries(src.filter((s) => s.level === 2).map((s) => [s.id, s.hash]));
    await t.write({
      'docs/SRS/srs-01.vi.md': SOURCE('Dự án nhỏ.'),
      'docs/SRS/srs-01.en.md': TRANSLATION(hashes, '## 3. Appendix\n\nNone.\n'),
    });
    const before = await documentTranslationStatus(
      { repo: t.repo, commit: 'HEAD' },
      'SRS-01',
      'en',
    );
    expect(before.ok && before.value.map((s) => s.status)).toEqual([
      'in_sync',
      'in_sync',
      'in_sync',
    ]);
    await t.write({ 'docs/SRS/srs-01.vi.md': SOURCE('Dự án nhỏ, một người dùng.') });
    const after = await documentTranslationStatus({ repo: t.repo, commit: 'HEAD' }, 'SRS-01', 'en');
    expect(after.ok && after.value.map((s) => `${s.sectionId}:${s.status}`)).toEqual([
      '1:stale',
      '2:in_sync',
      '3:in_sync',
    ]);
    const self = await documentTranslationStatus({ repo: t.repo, commit: 'HEAD' }, 'SRS-01', 'vi');
    expect(self.ok && self.value).toEqual([]);
    const none = await documentTranslationStatus({ repo: t.repo, commit: 'HEAD' }, 'SRS-09', 'en');
    expect(none.ok ? '' : none.error.code).toBe('SYS-03');
  });

  it('chưa có bản dịch: mọi mục missing', async () => {
    const t = await createTempRepo();
    repos.push(t);
    await t.write({ 'docs/SRS/srs-01.vi.md': SOURCE('Dự án nhỏ.') });
    const r = await documentTranslationStatus({ repo: t.repo, commit: 'HEAD' }, 'SRS-01', 'en');
    expect(r.ok && r.value.map((s) => s.status)).toEqual(['missing', 'missing', 'missing']);
  });
});
