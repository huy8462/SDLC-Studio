/**
 * Danh sách tác động của CR (FR-CHG-02, FR-CHG-03; mục 5.10 của DDD-00; TSK-069).
 *
 * `previewImpact(changedCodes)`: mỗi mã phải tồn tại và còn hiệu lực (ERR-CHG-01). Bao đóng
 * `closure` của CMP-03 cho các mã chịu tác động; mỗi mã thành một dòng gồm giai đoạn và cổng của
 * tài liệu khai báo, tài liệu, mục, mã, `source = system`. Mã khai báo trong `.sdlc` (TSK, DEF,
 * REL) cho dòng với `docId` là loại hồ sơ. Kết quả sắp theo giai đoạn, tài liệu, mã; trùng
 * (tài liệu, mục, mã) thì gộp.
 *
 * `mergeImpact(system, submitted)`: so danh sách người dùng gửi với danh sách hệ thống để xác định
 * dòng `manual_add`, `manual_remove`; dòng sửa tay thiếu lý do 5 đến 500 ký tự là ERR-CHG-02.
 */
import { loadDocumentFiles, type Snapshot } from '../docstore/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import {
  activeEntries,
  closure,
  compareCodes,
  traceIndexAt,
  type CheckOptions,
  type CodeEntry,
  type Index,
} from '../trace/index.js';
import { impactKey, type ImpactLine } from './model.js';

/** Giai đoạn của mã khai báo trong `.sdlc/stages/S<n>/...`. */
const SDLC_STAGE = /^\.sdlc\/stages\/S([1-8])\//;

const compareLines = (a: ImpactLine, b: ImpactLine): number =>
  a.stage - b.stage ||
  (a.docId < b.docId ? -1 : a.docId > b.docId ? 1 : 0) ||
  compareCodes(a.code ?? '', b.code ?? '') ||
  compareCodes(a.sectionId ?? '', b.sectionId ?? '');

/** Sắp và gộp dòng trùng (tài liệu, mục, mã); dòng đến trước được giữ. */
export function normalizeImpact(lines: readonly ImpactLine[]): ImpactLine[] {
  const seen = new Set<string>();
  const out: ImpactLine[] = [];
  for (const l of lines) {
    const key = impactKey(l);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(l);
  }
  return out.sort(compareLines);
}

/** Dòng tác động của một mã; mã không gắn được với giai đoạn nào thì bỏ. */
function lineOf(entry: CodeEntry, stageOf: (docId: string) => number | undefined): ImpactLine[] {
  if (entry.type === 'CR') return [];
  const fromSdlc = SDLC_STAGE.exec(entry.docId);
  if (fromSdlc) {
    const stage = Number(fromSdlc[1]);
    return [{ stage, docId: entry.type, code: entry.code, gate: stage, source: 'system' }];
  }
  if (entry.docId.startsWith('.sdlc/')) return [];
  const stage = stageOf(entry.docId);
  if (stage === undefined || stage < 1 || stage > 8) return [];
  return [
    {
      stage,
      docId: entry.docId,
      ...(entry.sectionId ? { sectionId: entry.sectionId } : {}),
      code: entry.code,
      gate: stage,
      source: 'system',
    },
  ];
}

/** Hàm thuần của `previewImpact` trên một chỉ mục và bảng giai đoạn của tài liệu. */
export function impactOf(
  index: Index,
  stageOf: (docId: string) => number | undefined,
  changedCodes: readonly string[],
): Result<ImpactLine[]> {
  const codes = [...new Set(changedCodes.map((c) => c.trim()).filter(Boolean))];
  if (codes.length === 0) return err('ERR-CHG-01', { reason: 'empty' });
  const active = activeEntries(index);
  const unknown = codes.find((c) => !active.has(c));
  if (unknown !== undefined) return err('ERR-CHG-01', { code: unknown });
  const lines = closure(index, codes).flatMap((c) => {
    const e = active.get(c);
    return e ? lineOf(e, stageOf) : [];
  });
  return ok(normalizeImpact(lines));
}

/** `previewImpact(changedCodes)` tại `snap.commit`. */
export async function previewImpact(
  snap: Snapshot,
  changedCodes: readonly string[],
  options: CheckOptions = {},
): Promise<Result<ImpactLine[]>> {
  const index = await traceIndexAt(snap, options);
  if (!index.ok) return index;
  const files = await loadDocumentFiles({ repo: snap.repo, commit: index.value.commit }, options);
  if (!files.ok) return files;
  const stages = new Map(files.value.map((f) => [f.meta.id, f.meta.stage] as const));
  return impactOf(index.value, (id) => stages.get(id), changedCodes);
}

const validReason = (r: string | undefined): boolean =>
  r !== undefined && r.trim().length >= 5 && r.trim().length <= 500;

const inRange = (n: unknown): boolean =>
  Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 8;

/**
 * Danh sách tác động lưu vào CR từ danh sách người dùng gửi (`submitted`) và danh sách hệ thống
 * (`system`). Dòng có trong danh sách hệ thống thì giữ nguồn `system`, trừ khi người dùng đánh dấu
 * `manual_remove`. Dòng không có trong danh sách hệ thống là `manual_add`. Dòng hệ thống không có
 * trong danh sách gửi là bị bỏ mà không có lý do: ERR-CHG-02. Dòng sửa tay thiếu lý do: ERR-CHG-02.
 */
export function mergeImpact(
  system: readonly ImpactLine[],
  submitted: readonly ImpactLine[],
): Result<ImpactLine[]> {
  const systemByKey = new Map(system.map((l) => [impactKey(l), l] as const));
  const out: ImpactLine[] = [];
  const seen = new Set<string>();
  for (const l of submitted) {
    if (!inRange(l.stage) || !inRange(l.gate) || typeof l.docId !== 'string' || l.docId === '') {
      return err('SYS-02', { field: 'impact', docId: l.docId ?? '' });
    }
    const key = impactKey(l);
    if (seen.has(key)) continue;
    seen.add(key);
    const sys = systemByKey.get(key);
    if (sys !== undefined && l.source !== 'manual_remove') {
      out.push(sys);
      continue;
    }
    const source =
      sys !== undefined ? 'manual_remove' : l.source === 'manual_remove' ? null : 'manual_add';
    // Bỏ một dòng không có trong danh sách hệ thống: không có gì để bỏ.
    if (source === null) continue;
    if (!validReason(l.reason)) {
      return err('ERR-CHG-02', { docId: l.docId, ...(l.code ? { code: l.code } : {}) });
    }
    out.push({
      stage: l.stage,
      docId: l.docId,
      ...(l.sectionId ? { sectionId: l.sectionId } : {}),
      ...(l.code ? { code: l.code } : {}),
      gate: l.gate,
      source,
      reason: (l.reason ?? '').trim(),
    });
  }
  const dropped = system.find((l) => !seen.has(impactKey(l)));
  if (dropped !== undefined) {
    return err('ERR-CHG-02', {
      docId: dropped.docId,
      ...(dropped.code ? { code: dropped.code } : {}),
    });
  }
  return ok(normalizeImpact(out));
}
