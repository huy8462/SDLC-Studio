import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { findUp, ok } from '../kernel/index.js';
import {
  checkExportRequest,
  createExport,
  listExports,
  newExportId,
  readExport,
  type ExportSource,
} from './exports.js';

const pack = findUp(import.meta.url, 'packs/default/pack.yaml');
if (pack === undefined) throw new Error('Không thấy packs/default');
const PACK = join(pack, '..');
const NOW = new Date('2026-11-30T09:00:00.123Z');
const COMMIT = 'a'.repeat(40);

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const tmp = () => {
  const d = mkdtempSync(join(tmpdir(), 'sdlc exports '));
  dirs.push(d);
  return d;
};

const SOURCE = [
  '---',
  'sdlc: 1',
  'id: SRS-01',
  '---',
  '# SRS-01. Mẫu',
  '',
  '```mermaid',
  'flowchart LR',
  '  A --> B',
  '```',
].join('\n');
const DOC: ExportSource = {
  kind: 'document',
  source: SOURCE,
  meta: { id: 'SRS-01', type: 'SRS', title: 'Mẫu', version: '0.1', status: 'signed' },
};

describe('kho bản xuất (TSK-062)', () => {
  it('mã bản xuất theo thời điểm; kiểm định dạng theo loại', () => {
    expect(newExportId(NOW)).toMatch(/^20261130T090000Z-[0-9a-f]{6}$/);
    expect(
      checkExportRequest({ kind: 'document', docId: 'X', format: 'html', language: 'vi' }).ok,
    ).toBe(true);
    expect(checkExportRequest({ kind: 'trace_matrix', format: 'xlsx', language: 'en' }).ok).toBe(
      true,
    );
    const bad = checkExportRequest({
      kind: 'spec_table',
      docId: '',
      format: 'xlsx',
      language: 'vi',
    });
    expect(bad.ok ? '' : bad.error.params['fields']).toBe('body.docId');
  });

  it('tạo, liệt kê, đọc lại; tài liệu Đã ký không có nhãn nháp; sơ đồ vẽ qua bộ vẽ truyền vào', async () => {
    const dir = tmp();
    const calls: boolean[] = [];
    const render = async (d: readonly { id: string }[], png: boolean) => {
      calls.push(png);
      return ok(d.map((x) => ({ id: x.id, svg: '<svg data-x="1"></svg>' })));
    };
    const r = await createExport(
      { kind: 'document', docId: 'SRS-01', format: 'html', language: 'vi' },
      DOC,
      { dir, packDir: PACK, commit: COMMIT, now: NOW, render },
    );
    if (!r.ok) throw new Error(r.error.code);
    expect(r.value).toMatchObject({ draft: false, fileName: 'SRS-01-0.1.vi.html', commit: COMMIT });
    expect(calls).toEqual([false]);
    expect(listExports(dir)).toEqual([r.value]);
    const file = readExport(dir, r.value.id);
    expect(file.ok && file.value.data.toString('utf8')).toContain('<svg data-x="1"></svg>');
    expect(listExports(join(dir, 'không có'))).toEqual([]);
  });

  it('lỗi giữa chừng không để lại bản xuất dở; thư mục lạ và mã sai dạng bị bỏ qua', async () => {
    const dir = tmp();
    const failed = await createExport(
      { kind: 'document', docId: 'SRS-01', format: 'html', language: 'vi' },
      { ...DOC, meta: { ...DOC.meta, type: 'TSD' } },
      { dir, packDir: PACK, commit: COMMIT, now: NOW },
    );
    expect(failed.ok ? '' : failed.error.code).toBe('ERR-PUB-01');
    expect(readdirSync(dir)).toEqual([]);
    mkdirSync(join(dir, 'rác'));
    mkdirSync(join(dir, '20261130T090000Z-000000'));
    writeFileSync(join(dir, '20261130T090000Z-000000', 'export.json'), '{');
    expect(listExports(dir)).toEqual([]);
    for (const id of ['../x', 'rác', '20261130T090000Z-000000']) {
      const r = readExport(dir, id);
      expect(r.ok ? '' : r.error.code).toBe('SYS-03');
    }
  });
});
