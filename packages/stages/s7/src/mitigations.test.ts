/** Đối chiếu biện pháp với bảng THREAT của TSD (TSK-164; FR-S7-09; CHK-S7-10). */
import { describe, expect, it } from 'vitest';

import { mitigationGaps, parseMitigations, readThreatRows } from './mitigations.js';

const TSD = [
  '## 10. Mô hình mối đe dọa',
  '',
  '| STT | Tài sản | Ranh giới | Mối đe dọa | Biện pháp | NFR hoặc CMP |',
  '|---|---|---|---|---|---|',
  ...Array.from(
    { length: 10 },
    (_, i) => `| ${i + 1} | Repo | Web | Mối đe dọa ${i + 1} | Biện pháp ${i + 1} | NFR-1${i} |`,
  ),
  '',
].join('\n');

describe('mitigationGaps', () => {
  it('ví dụ của kế hoạch: TSD có 10 dòng THREAT, tệp có 9 thì báo đúng 1', () => {
    const threats = readThreatRows('docs/TSD/TSD.vi.md', TSD);
    expect(threats).toHaveLength(10);
    const yaml = `mitigations:\n${Array.from(
      { length: 9 },
      (_, i) => `  - threat: '${i + 1}'\n    verification: TC-00${i + 1}\n    result: passed\n`,
    ).join('')}`;
    const m = parseMitigations(yaml);
    expect(m.ok).toBe(true);
    const gaps = mitigationGaps(threats, m.ok ? m.value : []);
    expect(gaps.map((g) => [g.threat.no, g.reason])).toEqual([['10', 'missing']]);
  });

  it('chưa có kết quả, hoặc kiểm chứng bằng mô tả không có người xác nhận, cũng là vi phạm', () => {
    const threats = readThreatRows('t', TSD).slice(0, 2);
    const gaps = mitigationGaps(threats, [
      { threat: '1', verification: 'SCAN-3' },
      { threat: '2', verification: 'Xem lại cấu hình', result: 'passed' },
    ]);
    expect(gaps.map((g) => g.reason)).toEqual(['no_result', 'no_verifier']);
    expect(parseMitigations('mitigations: [{threat: 1}]').ok).toBe(false);
  });
});
