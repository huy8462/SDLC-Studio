import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { bundledPacksDir, listDomainPacks, loadDomainPack } from './packs.js';

const ROOT = bundledPacksDir();
if (ROOT === undefined) throw new Error('Không thấy packs/');
const DEFAULT = join(ROOT, 'default');

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
/** Bản sao của thư mục `packs/` để sửa tệp. */
function copy(): string {
  const d = mkdtempSync(join(tmpdir(), 'sdlc packs '));
  dirs.push(d);
  cpSync(DEFAULT, join(d, 'default'), { recursive: true });
  return d;
}

describe('nạp gói miền (TSK-064)', () => {
  it('gói mặc định: DomainPackInfo đủ bảy thuộc tính, thuật ngữ và từ mơ hồ đếm đúng', () => {
    const r = loadDomainPack(DEFAULT);
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    const p = r.value;
    expect(p.info).toMatchObject({
      name: 'default',
      version: '0.1.0',
      documentTypes: ['BRD', 'OPS', 'RELEASE', 'SRS', 'TEST', 'UG'],
      formats: ['html', 'docx'],
      glossaryCount: p.glossary.length,
      vagueWordCount: (p.vagueWords.vi?.length ?? 0) + (p.vagueWords.en?.length ?? 0),
      extraChecks: [],
      languages: ['vi'],
      source: 'packs/default',
    });
    expect(p.info.templates).toContainEqual({ id: 'brd@1', type: 'BRD', language: 'vi' });
    expect(p.info.vagueWords).toHaveLength(p.info.vagueWordCount);
    expect(p.info.vagueWords?.[0]).toMatchObject({ language: 'vi', word: 'nhanh' });
    expect(p.glossary.length).toBeGreaterThan(5);
    expect(p.glossary.find((t) => t.vi === 'điểm mở')).toEqual({
      vi: 'điểm mở',
      en: 'open item',
      avoid: ['vấn đề tồn đọng'],
    });
    expect(p.info.vagueWordCount).toBeGreaterThan(5);
  });

  it('gói sai lược đồ không được nạp: ERR-TRC-01 nêu tệp và chỗ sai; danh sách bỏ qua gói đó', () => {
    const root = copy();
    cpSync(join(root, 'default'), join(root, 'hong'), { recursive: true });
    writeFileSync(join(root, 'hong', 'glossary.yaml'), 'terms:\n  - vi: chỉ có tiếng Việt\n');
    const r = loadDomainPack(join(root, 'hong'));
    expect(r.ok ? '' : r.error.code).toBe('ERR-TRC-01');
    expect(r.ok ? '' : String(r.error.params['file'])).toContain('glossary.yaml');
    const list = listDomainPacks(root);
    expect(list.packs.map((p) => p.info.name)).toEqual(['default']);
    expect(list.rejected.map((x) => x.code)).toEqual(['ERR-TRC-01']);
  });

  it('pack.yaml thiếu trường, khóa lạ, mã CHK sai dạng, tệp khung không có: không nạp', () => {
    const root = copy();
    const dir = join(root, 'default');
    const base = (extra: string) =>
      [
        'schemaVersion: 1',
        'name: default',
        'version: 0.1.0',
        'title: { vi: Mặc định }',
        'languages: [vi]',
        'formats: [html]',
        'glossary: glossary.yaml',
        'vagueWords: vague-words.yaml',
        extra,
      ].join('\n');
    const cases: [string, string][] = [
      [base('templates: []'), 'ERR-TRC-01'], // thiếu extraChecks
      [base('templates: []\nextraChecks: []\nkhac: 1'), 'ERR-TRC-01'],
      [base('templates: []\nextraChecks: [CHK sai]'), 'ERR-TRC-01'],
      [
        base(
          'templates: [{ id: x@1, type: SRS, language: vi, file: khong-co.md }]\nextraChecks: []',
        ),
        'SYS-03',
      ],
    ];
    for (const [text, code] of cases) {
      writeFileSync(join(dir, 'pack.yaml'), text);
      const r = loadDomainPack(dir);
      expect(r.ok ? '' : r.error.code, text).toBe(code);
    }
    writeFileSync(join(dir, 'pack.yaml'), base('templates: []\nextraChecks: [CHK-SAMPLE-01]'));
    const r = loadDomainPack(dir);
    expect(r.ok && r.value.info.extraChecks).toEqual(['CHK-SAMPLE-01']);
    expect(listDomainPacks(join(root, 'khong-co'))).toEqual({ packs: [], rejected: [] });
  });
});
