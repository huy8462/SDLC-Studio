import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import {
  adrStatusOf,
  readAdrDetails,
  readAdrRows,
  readCmpRows,
  readNfrAssignment,
  readRequirements,
  readTechRows,
  readThreats,
} from './tsd.js';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8');
const tsd = read('docs/TSD/TSD-SDLC-Studio.vi.md');
const adr = read('docs/TSD/TSD-ADR.vi.md');

describe('đọc TSD của SDLC-Studio (TSK-091)', () => {
  it('sổ ADR: 23 dòng bảng và 23 mục chi tiết 6 dòng', () => {
    const rows = readAdrRows(adr);
    expect(rows).toHaveLength(23);
    expect(rows[0]).toMatchObject({ code: 'ADR-001', status: 'proposed' });
    expect(rows[0]?.nfrs).toEqual(['NFR-03', 'NFR-14', 'NFR-16', 'NFR-19']);
    const details = readAdrDetails(adr);
    expect(details.map((d) => d.code)).toEqual(rows.map((r) => r.code));
    expect(details[0]?.context).toMatch(/^Sản phẩm là nền tảng web/);
    expect(details[0]?.nfrs).toBe('NFR-03, NFR-14, NFR-16, NFR-19');
  });

  it('bảng CMP, công nghệ, gán NFR, mối đe dọa', () => {
    const cmps = readCmpRows(tsd);
    expect(cmps).toHaveLength(28);
    expect(cmps[1]).toMatchObject({ code: 'CMP-02', kind: 'shared', adrs: ['ADR-005'] });
    expect(cmps[0]?.location).toBe('packages/core/docstore');
    const tech = readTechRows(tsd);
    expect(tech.length).toBeGreaterThan(20);
    expect(tech[0]).toMatchObject({ name: 'Node.js', license: 'MIT', adrs: ['ADR-002'] });
    expect(readNfrAssignment(tsd)).toHaveLength(20);
    const threats = readThreats(tsd);
    expect(threats).toHaveLength(16);
    expect(threats[0]?.owners).toEqual(['NFR-13', 'CMP-13', 'CMP-14']);
  });

  it('FR, NFR của SRS kèm pha', () => {
    const reqs = readRequirements(read('docs/SRS/SRS-03-danh-gia-ky-thuat-tsd-ddd.vi.md'));
    expect(reqs.filter((r) => r.kind === 'FR')).toHaveLength(14);
    expect(reqs[0]).toMatchObject({ code: 'FR-S3-01', phase: 2, phaseText: '2' });
  });

  it('nhãn trạng thái ADR', () => {
    expect(adrStatusOf('Đã chọn')).toBe('chosen');
    // Nhãn hiển thị của SCR-41 (strings.json), người sửa tay TSD có thể chép lại.
    expect(adrStatusOf('Đã chấp nhận')).toBe('chosen');
    expect(adrStatusOf('Bị thay thế bởi ADR-024')).toBe('superseded');
    expect(adrStatusOf('Proposed')).toBe('proposed');
    expect(adrStatusOf('?')).toBeUndefined();
  });

  it('bảng có chỉ thị TECH, THREAT được ưu tiên hơn bảng nhận theo tên cột', () => {
    const text = [
      '<!-- sdlc:table declares=TECH -->',
      '| Tên | Phiên bản | Giấy phép | Lý do chọn | ADR |',
      '|---|---|---|---|---|',
      '| Vite | 7 | MIT | Build | ADR-010 |',
      '',
      '| Tên | Phiên bản | Giấy phép | Lý do chọn | ADR |',
      '|---|---|---|---|---|',
      '| Khác | 1 | MIT | x | ADR-001 |',
      '',
      '<!-- sdlc:table declares=THREAT -->',
      '| STT | Tài sản | Ranh giới | Mối đe dọa | Biện pháp | NFR hoặc CMP |',
      '|---|---|---|---|---|---|',
      '| 1 | TS-1 | RG-1 | Lộ khóa | | NFR-13 |',
    ].join('\n');
    expect(readTechRows(text).map((t) => t.name)).toEqual(['Vite']);
    expect(readThreats(text)).toEqual([
      expect.objectContaining({ no: '1', mitigation: '', owners: ['NFR-13'] }),
    ]);
  });
});
