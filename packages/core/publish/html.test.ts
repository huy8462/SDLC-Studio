import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { parseDocument } from '../docstore/index.js';
import { err, findUp, ok } from '../kernel/index.js';
import { coverFields, exportHtml, fillTemplate, readTemplate, renderHtml } from './html.js';
import { diagramsOf, exportFileName, plainText, toPubDoc } from './model.js';

const root = findUp(import.meta.url, 'packs/default/pack.yaml');
if (root === undefined) throw new Error('Không thấy packs/default');
const PACK = join(root, '..');
const DOCS = join(PACK, '..', '..', 'docs');
const SRS00 = readFileSync(join(DOCS, 'SRS', 'SRS-00-loi-va-nen-tang-web.vi.md'), 'utf8');

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const META = {
  commit: '0123456789abcdef0123',
  exportedAt: '2026-11-30T09:00:00Z',
  language: 'vi' as const,
};
function frontMatter(path: string, text: string) {
  const parsed = parseDocument(path, new TextEncoder().encode(text));
  if (!parsed.ok || parsed.value.meta === undefined) throw new Error('Không đọc được phần đầu');
  return parsed.value.meta;
}
const SRS_META = frontMatter('docs/SRS/SRS-00-loi-va-nen-tang-web.vi.md', SRS00);
const srsDoc = (status: 'signed' | 'draft') => toPubDoc(SRS00, { ...SRS_META, ...META, status });

describe('trình xuất bản HTML (TSK-059)', () => {
  it('mô hình trung gian: tiêu đề, bảng, sơ đồ; bỏ chỉ thị sdlc', () => {
    const doc = toPubDoc(
      [
        '---',
        'id: X-01',
        '---',
        '# X-01. Tên',
        '',
        '<!-- sdlc:table declares=FR -->',
        '| Mã | **Mô tả** |',
        '|---|---|',
        '| FR-1 | Có `mã` và [liên kết](https://example.invalid) |',
        '',
        '- một',
        '  - hai',
        '',
        '```mermaid',
        'flowchart LR',
        '  A-->B',
        '```',
      ].join('\n'),
      { id: 'X-01', type: 'SRS', title: 'Tên', version: '0.1', status: 'draft', ...META },
    );
    expect(doc.blocks.map((b) => b.kind)).toEqual(['heading', 'table', 'list', 'diagram']);
    const table = doc.blocks[1];
    if (table?.kind !== 'table') throw new Error('bảng');
    expect(table.header[1]).toEqual([{ text: 'Mô tả', bold: true }]);
    expect(table.rows[0]?.[1]).toEqual([
      { text: 'Có ' },
      { text: 'mã', code: true },
      { text: ' và ' },
      { text: 'liên kết', href: 'https://example.invalid' },
    ]);
    const list = doc.blocks[2];
    expect(list?.kind === 'list' && list.items.map((i) => [i.depth, plainText(i.runs)])).toEqual([
      [0, 'một'],
      [1, 'hai'],
    ]);
    expect(diagramsOf(doc)).toEqual([{ id: 'X-01#1', source: 'flowchart LR\n  A-->B' }]);
    expect(doc.meta.commit).toBe('0123456789ab');
  });

  it('HTML của SRS-00: trang đầu đủ 6 thông tin; chưa ký có nhãn Bản nháp và tên -draft', () => {
    const template = readTemplate(PACK, 'SRS', 'html');
    if (!template.ok) throw new Error(template.error.code);
    const draft = srsDoc('draft');
    const html = renderHtml(draft, template.value, new Map([['SRS-00#1', '<svg id="s1"></svg>']]));
    expect(coverFields(draft.meta).map(([k]) => k)).toEqual([
      'Mã tài liệu',
      'Phiên bản',
      'Trạng thái',
      'Ngôn ngữ',
      'Commit nguồn',
      'Thời điểm xuất',
    ]);
    for (const v of [
      'SRS-00',
      draft.meta.version,
      'Đang soạn',
      'Tiếng Việt',
      '0123456789ab',
      '2026-11-30T09:00:00Z',
    ]) {
      expect(html).toContain(`<dd>${v}</dd>`);
    }
    expect(html).toContain('<div class="draft" role="note">Bản nháp</div>');
    expect(html).toContain('<body class="is-draft">');
    expect(html).toContain('<svg id="s1"></svg>');
    expect(html).not.toContain('sdlc:');
    expect(html).not.toMatch(/<script|<link /);
    expect(exportFileName(draft.meta, 'html')).toBe(`SRS-00-${draft.meta.version}.vi-draft.html`);

    const signed = srsDoc('signed');
    const html2 = renderHtml(signed, template.value);
    expect(html2).not.toContain('class="draft"');
    expect(html2).toContain('<dd>Đã ký</dd>');
    expect(exportFileName(signed.meta, 'html')).toBe(`SRS-00-${signed.meta.version}.vi.html`);
  });

  it('bản tiếng Anh dùng nhãn tiếng Anh; khung thoát ký tự', () => {
    const doc = toPubDoc('# A', {
      id: 'BRD-01',
      type: 'BRD',
      title: 'A <b>',
      version: '1.0',
      status: 'awaiting_sign',
      ...META,
      language: 'en',
    });
    const t = readTemplate(PACK, 'BRD', 'html');
    if (!t.ok) throw new Error(t.error.code);
    const html = renderHtml(doc, t.value);
    expect(html).toContain('<title>BRD-01. A &lt;b&gt;</title>');
    expect(html).toContain('<dd>Awaiting sign-off</dd>');
    expect(html).toContain('>Draft</div>');
    expect(fillTemplate('{{a}}|{{{a}}}|{{b}}', { a: '<x>' })).toBe('&lt;x&gt;|<x>|');
  });

  it('ảnh của bước UG nhúng dạng dữ liệu nội tuyến, rộng tối đa vùng in (FR-S8-12)', () => {
    const doc = toPubDoc(
      '# HD\n\n| STT | Thao tác | Ảnh |\n|---|---|---|\n| 1 | Bấm | images/REL-0.1.0/vi/UG-01-1.png |\n',
      { id: 'UG-HD', type: 'UG', title: 'HD', version: '0.1', status: 'draft', ...META },
    );
    const t = readTemplate(PACK, 'UG', 'html');
    if (!t.ok) throw new Error(t.error.code);
    const html = renderHtml(
      doc,
      t.value,
      new Map(),
      new Map([['images/REL-0.1.0/vi/UG-01-1.png', new Uint8Array([1, 2])]]),
    );
    expect(html).toContain('<img src="data:image/png;base64,AQI="');
    expect(html).toContain('max-width:100%');
  });

  it('ghi tệp qua tệp tạm; gói thiếu khung: ERR-PUB-01; sơ đồ lỗi: ERR-PUB-02, không có tệp', async () => {
    const out = mkdtempSync(join(tmpdir(), 'sdlc xuat ban '));
    dirs.push(out);
    const doc = srsDoc('draft');
    const r = await exportHtml(doc, {
      packDir: PACK,
      outDir: out,
      render: (ds) =>
        Promise.resolve(ok(ds.map((d) => ({ id: d.id, svg: `<svg data-id="${d.id}"/>` })))),
    });
    if (!r.ok) throw new Error(r.error.code);
    expect(readdirSync(out)).toEqual([r.value.fileName]);
    expect(readFileSync(r.value.path, 'utf8')).toContain('data-id="SRS-00#1"');

    const tsd = toPubDoc('# T', {
      id: 'TSD-00',
      type: 'TSD',
      title: 'T',
      version: '0.1',
      status: 'draft',
      ...META,
    });
    expect(await exportHtml(tsd, { packDir: PACK, outDir: out })).toMatchObject({
      ok: false,
      error: { code: 'ERR-PUB-01' },
    });
    const empty = mkdtempSync(join(tmpdir(), 'sdlc xuat ban loi '));
    dirs.push(empty);
    const bad = await exportHtml(doc, {
      packDir: PACK,
      outDir: empty,
      render: () => Promise.resolve(err('ERR-PUB-02', { diagram: 'SRS-00#1', line: 2 })),
    });
    expect(bad).toMatchObject({ ok: false, error: { code: 'ERR-PUB-02' } });
    expect(readdirSync(empty)).toEqual([]);
    expect(existsSync(join(out, 'x'))).toBe(false);
  });
});
