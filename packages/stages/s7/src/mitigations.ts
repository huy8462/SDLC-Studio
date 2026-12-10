/**
 * Đối chiếu biện pháp bảo mật với bảng mối đe dọa của TSD (FR-S7-09; mục 5.4 của DDD-07; CHK-S7-10;
 * TSK-164).
 *
 * Bảng mối đe dọa: bảng `declares=THREAT` của TSD bản gốc, hoặc bảng có cột "Mối đe dọa" và "Biện
 * pháp" (như gói giai đoạn 3). Mỗi dòng nhận diện bằng cột STT (không có thì số thứ tự của dòng).
 *
 * `docs/RELEASE/_data/mitigations.yaml`:
 *
 * ```yaml
 * mitigations:
 *   - threat: '1'            # STT của dòng THREAT
 *     verification: TC-0123  # mã TC, mã lần quét (SCAN-<số>) hoặc mô tả
 *     verifiedBy: huy         # bắt buộc khi kiểm chứng bằng mô tả
 *     result: passed          # passed | failed; bỏ trống là chưa có kết quả
 * ```
 *
 * Dòng THREAT không có mục, hoặc mục chưa có kết quả, là vi phạm của CHK-S7-10 (Gắn cờ).
 */
import { allTables, columnOf, declaredTables } from '@sdlc-studio/core/docstore';
import { compileSchema, ok, parseYamlValue, type Result } from '@sdlc-studio/core/kernel';

import { RELEASE_DIR } from './store.js';

export const MITIGATIONS_FILE = `${RELEASE_DIR}/_data/mitigations.yaml`;

export interface ThreatRow {
  readonly no: string;
  readonly threat: string;
  readonly mitigation: string;
  readonly file: string;
  readonly line: number;
}

export interface Mitigation {
  readonly threat: string;
  readonly verification: string;
  readonly verifiedBy?: string;
  readonly result?: 'passed' | 'failed';
}

export const validateMitigations = compileSchema<{ mitigations: Mitigation[] }>({
  type: 'object',
  additionalProperties: false,
  required: ['mitigations'],
  properties: {
    mitigations: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['threat', 'verification'],
        properties: {
          threat: { type: 'string', minLength: 1 },
          verification: { type: 'string', minLength: 1 },
          verifiedBy: { type: 'string', minLength: 1 },
          result: { enum: ['passed', 'failed'] },
        },
      },
    },
  },
});

const COLS = {
  no: /^(số|stt|no\.?|#)$/i,
  threat: /^(mối đe dọa|threats?)$/i,
  mitigation: /^(biện pháp|mitigations?)$/i,
};

/** Dòng mối đe dọa của một tệp TSD. Hàm thuần. */
export function readThreatRows(file: string, text: string): ThreatRow[] {
  const declared = declaredTables(text).filter((t) => t.kind === 'THREAT');
  const tables =
    declared.length > 0
      ? declared
      : allTables(text).filter(
          (t) => columnOf(t.header, COLS.threat) >= 0 && columnOf(t.header, COLS.mitigation) >= 0,
        );
  return tables.flatMap((t) => {
    const ni = columnOf(t.header, COLS.no);
    const ti = columnOf(t.header, COLS.threat);
    const mi = columnOf(t.header, COLS.mitigation);
    const cell = (cells: readonly string[], i: number) => (i < 0 ? '' : (cells[i] ?? '').trim());
    return t.rows.map((r, i) => ({
      no: cell(r.cells, ni) || String(i + 1),
      threat: cell(r.cells, ti),
      mitigation: cell(r.cells, mi),
      file,
      line: r.line,
    }));
  });
}

/** Đọc `mitigations.yaml` (chưa có tệp: danh sách rỗng). Sai lược đồ: ERR-TRC-01. */
export function parseMitigations(text: string | undefined): Result<Mitigation[]> {
  if (text === undefined) return ok([]);
  const v = parseYamlValue(text, MITIGATIONS_FILE);
  if (!v.ok) return v;
  const m = validateMitigations(v.value, { file: MITIGATIONS_FILE });
  return m.ok ? ok(m.value.mitigations) : m;
}

export interface MitigationGap {
  readonly threat: ThreatRow;
  readonly reason: 'missing' | 'no_result' | 'no_verifier';
}

/**
 * Dòng THREAT chưa được kiểm chứng (CHK-S7-10): không có mục trong `mitigations.yaml`, mục chưa có kết
 * quả, hoặc kiểm chứng bằng mô tả mà không có người xác nhận. Hàm thuần.
 */
export function mitigationGaps(
  threats: readonly ThreatRow[],
  mitigations: readonly Mitigation[],
): MitigationGap[] {
  const out: MitigationGap[] = [];
  const isCode = (s: string) => /^(TC-\d+|SCAN-\d+)$/.test(s.trim());
  for (const t of threats) {
    const m = mitigations.find((x) => x.threat.trim() === t.no);
    if (m === undefined) out.push({ threat: t, reason: 'missing' });
    else if (m.result === undefined) out.push({ threat: t, reason: 'no_result' });
    else if (!isCode(m.verification) && m.verifiedBy === undefined)
      out.push({ threat: t, reason: 'no_verifier' });
  }
  return out;
}
