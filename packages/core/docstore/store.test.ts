import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createTempRepo, type TempRepo } from '../git/temp-repo.js';
import { listDocuments, loadDocument, loadDocumentFiles, type Snapshot } from './store.js';

const doc = (id: string, type: string, stage: number, body: string, language = 'vi'): string =>
  `---\nsdlc: 1\nid: ${id}\ntype: ${type}\nstage: ${stage}\ntitle: Tài liệu ${id}\nlanguage: ${language}\nversion: "0.1"\n---\n# ${id}\n\n${body}`;

const BODY = '## 1. Mục một\n\nNội dung một.\n\n## 2. Mục hai\n\nNội dung hai.\n';

describe('kho tài liệu đọc qua cổng git (FR-DOC-01, FR-DOC-02)', () => {
  let t: TempRepo;
  let first: string;
  const snap = (commit: string): Snapshot => ({ repo: t.repo, commit });

  beforeEach(async () => {
    t = await createTempRepo();
    first = await t.write({
      'docs/BRD/brd-01.vi.md': doc('BRD-01', 'BRD', 1, BODY),
      'docs/SRS/srs-01.vi.md': doc('SRS-01', 'SRS', 2, BODY),
      'docs/SRS/srs-01.en.md': doc('SRS-01', 'SRS', 2, BODY, 'en'),
      'docs/SRS/README.md': '# Không phải tệp nguồn\n',
      'docs/UIUX/tokens.json': '{}\n',
    });
  });
  afterEach(() => t.dispose());

  it('liệt kê đúng tài liệu theo thư mục giai đoạn và ngôn ngữ', async () => {
    const all = await listDocuments(snap(first));
    expect(all.ok && all.value.map((d) => `${d.docId}.${d.language}`)).toEqual([
      'BRD-01.vi',
      'SRS-01.en',
      'SRS-01.vi',
    ]);
    const s2 = await listDocuments(snap(first), { stage: 2, language: 'vi' });
    expect(s2.ok && s2.value).toEqual([
      {
        docId: 'SRS-01',
        type: 'SRS',
        stage: 2,
        language: 'vi',
        version: '0.1',
        title: 'Tài liệu SRS-01',
        status: 'draft',
        contentCommit: first,
      },
    ]);
    const s1 = await listDocuments(snap(first), { stage: 1 });
    expect(s1.ok && s1.value.map((d) => d.docId)).toEqual(['BRD-01']);
  });

  it('mã băm của một mục không đổi khi mục khác đổi; contentCommit theo commit chạm tệp', async () => {
    const before = await loadDocument(snap(first), 'SRS-01', 'vi');
    const second = await t.write({
      'docs/SRS/srs-01.vi.md': doc('SRS-01', 'SRS', 2, BODY.replace('Nội dung hai.', 'Đã sửa.')),
    });
    const after = await loadDocument(snap(second), 'SRS-01', 'vi');
    expect(before.ok && after.ok).toBe(true);
    if (!before.ok || !after.ok) return;
    const hash = (r: typeof before.value, id: string): string | undefined =>
      r.sections.find((s) => s.id === id)?.hash;
    expect(hash(after.value, '1')).toBe(hash(before.value, '1'));
    expect(hash(after.value, '2')).not.toBe(hash(before.value, '2'));
    expect(after.value.document.contentCommit).toBe(second);
    // Đọc lại commit cũ vẫn cho nội dung cũ, và tài liệu không đổi giữ commit cũ.
    const old = await loadDocument(snap(first), 'SRS-01', 'vi');
    expect(old.ok && hash(old.value, '2')).toBe(hash(before.value, '2'));
    const brd = await loadDocument(snap(second), 'BRD-01', 'vi');
    expect(brd.ok && brd.value.document.contentCommit).toBe(first);
  });

  it('tài liệu không có thì SYS-03; một tệp nguồn hỏng thì ERR-TRC-01 kèm tên tệp', async () => {
    const missing = await loadDocument(snap(first), 'SRS-99', 'vi');
    expect(!missing.ok && missing.error.code).toBe('SYS-03');
    const bad = await t.write({ 'docs/SRS/srs-02.vi.md': '# Thiếu phần đầu\n' });
    const files = await loadDocumentFiles(snap(bad));
    expect(!files.ok && files.error).toMatchObject({
      code: 'ERR-TRC-01',
      params: { file: 'docs/SRS/srs-02.vi.md', line: 1 },
    });
  });
});
