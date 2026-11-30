import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { unzipSync, strFromU8 } from 'fflate';
import { afterEach, describe, expect, it } from 'vitest';

import { parseDocument } from '../docstore/index.js';
import { findUp, ok } from '../kernel/index.js';
import { exportDocx, pngSize, readDocxTemplate, renderDocx } from './docx.js';
import { toPubDoc } from './model.js';

const root = findUp(import.meta.url, 'packs/default/pack.yaml');
if (root === undefined) throw new Error('Không thấy packs/default');
const PACK = join(root, '..');
const SRS_PATH = 'docs/SRS/SRS-00-loi-va-nen-tang-web.vi.md';
const SRS00 = readFileSync(join(PACK, '..', '..', SRS_PATH), 'utf8');
const parsed = parseDocument(SRS_PATH, new TextEncoder().encode(SRS00));
if (!parsed.ok || parsed.value.meta === undefined) throw new Error('SRS-00');
const META = parsed.value.meta;
const EXTRA = {
  commit: 'abcdef0123456789',
  exportedAt: '2026-11-30T09:00:00Z',
  language: 'vi' as const,
};

/** PNG 1×1 hợp lệ. */
const PNG = Uint8Array.from(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  ),
);

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const tmp = () => {
  const d = mkdtempSync(join(tmpdir(), 'sdlc docx '));
  dirs.push(d);
  return d;
};

function files(bytes: Uint8Array) {
  const z = unzipSync(bytes);
  return { names: Object.keys(z), text: (n: string) => strFromU8(z[n] ?? new Uint8Array()) };
}

describe('xuất DOCX (TSK-060)', () => {
  it('SRS-00: OOXML hợp lệ, tiêu đề cấp 1 đến 3 đúng kiểu, bảng, nhãn Bản nháp ở đầu trang', async () => {
    const t = readDocxTemplate(PACK, 'SRS');
    if (!t.ok) throw new Error(JSON.stringify(t.error));
    const doc = toPubDoc(SRS00, { ...META, ...EXTRA, status: 'awaiting_sign' });
    const pngs = new Map(
      doc.blocks.flatMap((b) => (b.kind === 'diagram' ? [[b.id, PNG] as const] : [])),
    );
    const z = files(await renderDocx(doc, t.value, pngs));
    expect(z.names).toEqual(
      expect.arrayContaining(['[Content_Types].xml', 'word/document.xml', 'word/styles.xml']),
    );
    const body = z.text('word/document.xml');
    for (const s of ['Heading1', 'Heading2', 'Heading3', 'Title']) {
      expect(body).toContain(`<w:pStyle w:val="${s}"/>`);
    }
    expect(body).toContain('<w:tbl>');
    expect(body).toContain('FR-PRJ-01');
    expect(body).not.toContain('sdlc:');
    const headers = z.names
      .filter((n) => /^word\/header\d*\.xml$/.test(n))
      .map(z.text)
      .join('');
    expect(headers).toContain('Bản nháp');
    const footers = z.names
      .filter((n) => /^word\/footer\d*\.xml$/.test(n))
      .map(z.text)
      .join('');
    for (const v of [
      'Mã tài liệu: SRS-00',
      `Phiên bản: ${META.version}`,
      'Chờ ký',
      'Tiếng Việt',
      'abcdef012345',
      '2026-11-30T09:00:00Z',
    ]) {
      expect(footers).toContain(v);
    }
    expect(z.text('word/styles.xml')).toContain('Arial');
    if (pngs.size > 0) expect(z.names.some((n) => n.startsWith('word/media/'))).toBe(true);
  });

  it('tài liệu Đã ký: không có nhãn; tên tệp không có -draft; ghi tệp qua tệp tạm', async () => {
    const out = tmp();
    const doc = toPubDoc(SRS00, { ...META, ...EXTRA, status: 'signed' });
    const r = await exportDocx(doc, {
      packDir: PACK,
      outDir: out,
      render: (ds) => Promise.resolve(ok(ds.map((d) => ({ id: d.id, png: PNG })))),
    });
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    expect(r.value.fileName).toBe(`SRS-00-${META.version}.vi.docx`);
    expect(readdirSync(out)).toEqual([r.value.fileName]);
    const z = files(readFileSync(r.value.path));
    const headers = z.names
      .filter((n) => /^word\/header\d*\.xml$/.test(n))
      .map(z.text)
      .join('');
    expect(headers).not.toContain('Bản nháp');
  });

  it('thiếu template hoặc template sai lược đồ: ERR-PUB-01', async () => {
    const doc = toPubDoc('# T', {
      id: 'TSD-00',
      type: 'TSD',
      title: 'T',
      version: '0.1',
      status: 'draft',
      ...EXTRA,
    });
    expect(await exportDocx(doc, { packDir: PACK, outDir: tmp() })).toMatchObject({
      ok: false,
      error: { code: 'ERR-PUB-01' },
    });
    const pack = tmp();
    mkdirSync(join(pack, 'templates', 'SRS'), { recursive: true });
    writeFileSync(join(pack, 'templates', 'SRS', 'template.docx.json'), '{"schemaVersion": 1}');
    expect(readDocxTemplate(pack, 'SRS')).toMatchObject({
      ok: false,
      error: { code: 'ERR-PUB-01' },
    });
    expect(pngSize(PNG)).toEqual({ width: 1, height: 1 });
  });
});
