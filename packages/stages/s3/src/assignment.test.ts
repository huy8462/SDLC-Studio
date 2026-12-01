import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { parseYamlValue } from '@sdlc-studio/core/kernel';
import { describe, expect, it } from 'vitest';

import {
  assignmentRows,
  assignmentStats,
  cmpsOf,
  compressCodes,
  placeAssignment,
  renderCmpTable,
  renderFrTable,
  shortStatement,
  type FrSource,
} from './assignment.js';
import { validateRules, type AssignmentRules } from './model.js';
import { readCmpRows, readNfrAssignment, readRequirements, type CmpRow } from './tsd.js';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const read = (p: string) => readFileSync(`${root}${p}`, 'utf8');

const rulesValue = parseYamlValue(
  readFileSync(new URL('./__fixtures__/assignment-rules.yaml', import.meta.url), 'utf8'),
);
const rulesChecked = validateRules(rulesValue.ok ? rulesValue.value : undefined);
const RULES = (rulesChecked.ok ? rulesChecked.value : undefined) as AssignmentRules;

/** FR của SRS-00 đến SRS-08 bản tiếng Việt, theo thứ tự tệp. */
function srsFrs(): FrSource[] {
  return readdirSync(`${root}docs/SRS`)
    .filter((f) => /^SRS-0\d.*\.vi\.md$/.test(f))
    .sort()
    .flatMap((f) =>
      readRequirements(read(`docs/SRS/${f}`))
        .filter((r) => r.kind === 'FR')
        .map((r) => ({
          code: r.code,
          doc: f.slice(0, 6),
          statement: r.statement,
          phaseText: r.phaseText,
          ...(r.phase === undefined ? {} : { phase: r.phase }),
        })),
    );
}

const tsd = read('docs/TSD/TSD-SDLC-Studio.vi.md');
const assignDoc = read('docs/TSD/TSD-gan-yeu-cau.vi.md');

describe('bảng gán FR, NFR vào CMP (TSK-091)', () => {
  it('quy tắc gán: mặc định theo nhóm, ghi đè thay hoặc thêm', () => {
    expect(RULES).toBeDefined();
    expect(cmpsOf(RULES, 'FR-PRJ-01')).toEqual(['CMP-05']);
    expect(cmpsOf(RULES, 'FR-PRJ-03')).toEqual(['CMP-05', 'CMP-02']);
    expect(cmpsOf(RULES, 'FR-PUB-06')).toEqual(['CMP-09', 'CMP-06']);
    expect(cmpsOf({ defaults: [], overrides: [] }, 'FR-X-01')).toEqual([]);
  });

  it('rút gọn dãy mã và tóm tắt yêu cầu như gen.py', () => {
    expect(compressCodes(['FR-A-01', 'FR-A-02', 'FR-A-03', 'FR-A-05', 'FR-B-01'])).toBe(
      'FR-A-01 đến 03, FR-A-05, FR-B-01',
    );
    expect(compressCodes(['FR-A-01', 'FR-A-02'])).toBe('FR-A-01, FR-A-02');
    expect(shortStatement('a (chờ xác nhận, Open item 3)')).toBe('a');
    const long = 'từ '.repeat(60).trim();
    expect([...shortStatement(long)].length).toBeLessThanOrEqual(110);
    expect(shortStatement(long).endsWith(' ...')).toBe(true);
  });

  it('bảng gán của SDLC-Studio giống tệp do gen.py sinh', () => {
    const cmps = readCmpRows(tsd);
    expect(cmps).toHaveLength(28);
    const nfrRows = readNfrAssignment(tsd);
    expect(nfrRows).toHaveLength(20);
    const rows = assignmentRows(srsFrs(), [], nfrRows, RULES);
    expect(rows.filter((r) => r.kind === 'FR')).toHaveLength(219);
    const frTable = renderFrTable(rows);
    const cmpTable = renderCmpTable(rows, cmps);
    const sec3 = assignDoc.slice(
      assignDoc.indexOf('## 3. Gán FR vào CMP') + '## 3. Gán FR vào CMP'.length,
      assignDoc.indexOf('## 4. '),
    );
    const sec4 = assignDoc.slice(assignDoc.indexOf('## 4. ')).split('\n').slice(2).join('\n');
    // Tệp bảng gán sinh lần cuối ở CR-008; FR-CHG-01 đổi cột Pha ở Pha 1 (CR-013) nên chỉ dòng đó
    // khác. Tệp được sinh lại bằng gói giai đoạn 3 ở TSK-111.
    const want = sec3.trim().split('\n');
    const got = frTable.split('\n');
    expect(got).toHaveLength(want.length);
    const differ = got.filter((l, i) => l !== want[i]).map((l) => l.split(' | ')[0]);
    expect(differ).toEqual(['| FR-CHG-01']);
    expect(cmpTable).toBe(sec4.trim());
  });

  it('thống kê theo pha: FR pha sau chưa gán không bị tính; CMP rỗng trừ hạ tầng có ADR', () => {
    const cmps: CmpRow[] = [
      {
        code: 'CMP-01',
        name: 'A',
        responsibility: '',
        kind: 'business',
        adrs: [],
        location: '',
        line: 1,
      },
      {
        code: 'CMP-02',
        name: 'B',
        responsibility: '',
        kind: 'shared',
        adrs: ['ADR-001'],
        location: '',
        line: 2,
      },
      {
        code: 'CMP-03',
        name: 'C',
        responsibility: '',
        kind: 'business',
        adrs: [],
        location: '',
        line: 3,
      },
    ];
    const rows = assignmentRows(
      [
        { code: 'FR-A-01', doc: 'SRS-00', statement: '', phaseText: '0', phase: 0 },
        { code: 'FR-B-01', doc: 'SRS-00', statement: '', phaseText: '1', phase: 1 },
        { code: 'FR-C-01', doc: 'SRS-00', statement: '', phaseText: '3', phase: 3 },
      ],
      [{ code: 'NFR-01', kind: 'NFR', statement: '', phase: 0, phaseText: '0', line: 1 }],
      [],
      { defaults: [{ group: 'A', cmps: ['CMP-01'] }], overrides: [] },
    );
    expect(assignmentStats(rows, cmps, 2, new Set(['ADR-001']))).toEqual({
      unassignedRequirements: ['FR-B-01', 'NFR-01'],
      emptyComponents: ['CMP-03'],
    });
  });

  it('đặt bảng gán sinh ra vào khối GEN của TSD (mục 5.3 của DDD-03)', () => {
    const tables = {
      ASSIGN_FR: '| FR | CMP chính |\n|---|---|\n| FR-A-01 | CMP-01 |',
      ASSIGN_CMP: '',
    };
    const tsd = '# TSD\n\n## 8. Gán yêu cầu vào thành phần\n\nQuy tắc.\n\n## 9. Triển khai\n\nX.\n';
    const placed = placeAssignment(
      new Map([
        ['docs/TSD/tsd.vi.md', tsd],
        ['docs/TSD/adr.vi.md', '# ADR\n'],
      ]),
      tables,
    );
    expect([...placed.keys()]).toEqual(['docs/TSD/tsd.vi.md']);
    expect(placed.get('docs/TSD/tsd.vi.md')).toBe(
      '# TSD\n\n## 8. Gán yêu cầu vào thành phần\n\nQuy tắc.\n\n<!-- GEN:ASSIGN_FR:BEGIN -->\n' +
        '| FR | CMP chính |\n|---|---|\n| FR-A-01 | CMP-01 |\n<!-- GEN:ASSIGN_FR:END -->\n\n## 9. Triển khai\n\nX.\n',
    );
    // Đã có khối: chỉ thay phần giữa; đúng đầu ra thì không đổi.
    const again = placed.get('docs/TSD/tsd.vi.md') ?? '';
    expect(placeAssignment(new Map([['docs/TSD/tsd.vi.md', again]]), tables).size).toBe(0);
    const changed = placeAssignment(new Map([['docs/TSD/tsd.vi.md', again]]), {
      ...tables,
      ASSIGN_FR: '| FR | CMP chính |\n|---|---|\n| FR-A-01 | CMP-02 |',
    });
    expect(changed.get('docs/TSD/tsd.vi.md')).toContain(
      '| FR-A-01 | CMP-02 |\n<!-- GEN:ASSIGN_FR:END -->',
    );
    // TSD đã có bảng gán viết tay (bộ TSD cũ): để nguyên cho CHK-S3-03 so.
    const hand = '# TSD\n\n| FR | CMP chính |\n|---|---|\n| FR-A-01 | CMP-09 |\n';
    expect(placeAssignment(new Map([['docs/TSD/tsd.vi.md', hand]]), tables).size).toBe(0);
  });
});
