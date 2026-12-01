/**
 * CHK-COR-06, 07, 08, 11 (mục 8 của DDD-00; TSK-044): cặp ngôn ngữ, chuỗi chờ xác nhận, bảng ghi
 * nhận thay đổi, số điểm mở chưa quyết định. Dữ liệu vào lấy từ ảnh chụp của cổng.
 */
import {
  DOC_TYPE_REGISTRY,
  isOpenItemPending,
  openItemsFromValue,
  OPEN_ITEMS_FILE,
  type DocLanguage,
  type DocumentFile,
  type OpenItem,
} from '../../docstore/index.js';
import type { Violation } from '../../trace/index.js';
import type { GateSnapshot } from '../snapshot.js';
import type { CheckContext, CheckDefinition } from './registry.js';

const BLOCK = () => 'block' as const;
const DEFAULT_LANGUAGES: readonly DocLanguage[] = ['vi', 'en'];

/** CHK-COR-06 (BR-COR-08): mỗi tài liệu có đủ bản ngôn ngữ, cùng tập mã khai báo, cùng phiên bản. */
function languagePairs(snap: GateSnapshot, ctx: CheckContext): Violation[] {
  const want = ctx.languages ?? DEFAULT_LANGUAGES;
  const byId = new Map<string, Map<DocLanguage, DocumentFile>>();
  for (const d of snap.docs) {
    let m = byId.get(d.meta.id);
    if (m === undefined) byId.set(d.meta.id, (m = new Map()));
    m.set(d.meta.language, d);
  }
  const out: Violation[] = [];
  for (const [docId, files] of byId) {
    const base = { kind: 'rule' as const, check: 'CHK-COR-06', docId };
    const present = want.filter((l) => files.has(l));
    for (const l of want.filter((x) => !files.has(x))) {
      out.push({ ...base, message: `Thiếu bản ngôn ngữ ${l}` });
    }
    const [first, ...rest] = present.map((l) => files.get(l) as DocumentFile);
    if (first === undefined) continue;
    const codesOf = (f: DocumentFile) => new Set(f.parsed.declarations.map((x) => x.code));
    const a = codesOf(first);
    for (const other of rest) {
      if (other.meta.version !== first.meta.version) {
        out.push({
          ...base,
          message: `Hai bản khác phiên bản: ${first.meta.language} ${first.meta.version}, ${other.meta.language} ${other.meta.version}`,
        });
      }
      const b = codesOf(other);
      for (const d of first.parsed.declarations.filter((x) => !b.has(x.code))) {
        out.push({
          ...base,
          code: d.code,
          line: d.line,
          message: `Mã ${d.code} chỉ có ở bản ${first.meta.language}`,
        });
      }
      for (const d of other.parsed.declarations.filter((x) => !a.has(x.code))) {
        out.push({
          ...base,
          code: d.code,
          line: d.line,
          message: `Mã ${d.code} chỉ có ở bản ${other.meta.language}`,
        });
      }
    }
  }
  return out;
}

/** Điểm mở của từng loại tài liệu trong ảnh chụp, theo loại; tệp sai lược đồ thành vi phạm. */
export function openItemsByType(
  snap: GateSnapshot,
  check: string,
): { items: Map<string, readonly OpenItem[]>; violations: Violation[] } {
  const items = new Map<string, readonly OpenItem[]>();
  const violations: Violation[] = [];
  for (const t of DOC_TYPE_REGISTRY) {
    const path = `${t.dir}/_data/${OPEN_ITEMS_FILE}`;
    if (!snap.data.has(path)) continue;
    const r = openItemsFromValue(snap.data.get(path), path);
    if (r.ok) items.set(t.type, r.value);
    else
      violations.push({
        kind: 'rule',
        check,
        message: `Tệp điểm mở ${path} sai lược đồ (${r.error.code})`,
      });
  }
  return { items, violations };
}

const PENDING = /\((?:chờ xác nhận|to be confirmed|pending confirmation), Open item (\d+)\)/giu;

/** CHK-COR-07: số n của "(chờ xác nhận, Open item n)" có trong tệp điểm mở của loại tài liệu. */
function pendingRefs(snap: GateSnapshot): Violation[] {
  const { items, violations } = openItemsByType(snap, 'CHK-COR-07');
  const out = [...violations];
  for (const d of snap.docs) {
    const known = new Set((items.get(d.meta.type) ?? []).map((i) => i.no));
    const lines = (snap.texts.get(d.path) ?? '').split('\n');
    for (const [k, line] of lines.entries()) {
      for (const m of line.matchAll(PENDING)) {
        const n = Number(m[1]);
        if (known.has(n)) continue;
        out.push({
          kind: 'rule',
          check: 'CHK-COR-07',
          docId: d.meta.id,
          line: k + 1,
          message: `Open item ${n} không có trong ${d.meta.type}/_data/${OPEN_ITEMS_FILE}`,
        });
      }
    }
  }
  return out;
}

/** CHK-COR-08: dòng cuối của bảng ghi nhận thay đổi có "Phiên bản mới" bằng `version`. */
function changelog(snap: GateSnapshot): Violation[] {
  const out: Violation[] = [];
  for (const d of snap.docs) {
    const rows = d.parsed.changelog;
    const last = rows.at(-1);
    const base = { kind: 'rule' as const, check: 'CHK-COR-08', docId: d.meta.id };
    if (last === undefined) {
      out.push({
        ...base,
        message: `Chưa có bảng ghi nhận thay đổi (phiên bản ${d.meta.version})`,
      });
    } else if (last.newVersion.trim() !== d.meta.version) {
      out.push({
        ...base,
        line: last.line,
        message: `Dòng cuối của bảng ghi nhận thay đổi ghi phiên bản ${last.newVersion}, phiên bản hiện tại là ${d.meta.version}`,
      });
    }
  }
  return out;
}

/** CHK-COR-11: số điểm mở chưa quyết định của các loại tài liệu thuộc giai đoạn. */
function pendingCount(snap: GateSnapshot): { value: string; violations: Violation[] } {
  const { items, violations } = openItemsByType(snap, 'CHK-COR-11');
  const types = new Set(snap.docs.map((d) => d.meta.type));
  const stageTypes = DOC_TYPE_REGISTRY.filter((t) => t.stage === snap.gate).map((t) => t.type);
  let n = 0;
  for (const t of new Set([...types, ...stageTypes])) {
    n += (items.get(t) ?? []).filter(isOpenItemPending).length;
  }
  return { value: String(n), violations };
}

export const COR_DOC_CHECKS: readonly CheckDefinition[] = [
  {
    code: 'CHK-COR-06',
    kind: BLOCK,
    gates: 'all',
    run: (s, c) => ({ violations: languagePairs(s, c) }),
  },
  { code: 'CHK-COR-07', kind: BLOCK, gates: 'all', run: (s) => ({ violations: pendingRefs(s) }) },
  { code: 'CHK-COR-08', kind: BLOCK, gates: 'all', run: (s) => ({ violations: changelog(s) }) },
  { code: 'CHK-COR-11', kind: () => 'stat', gates: 'all', run: (s) => pendingCount(s) },
];
