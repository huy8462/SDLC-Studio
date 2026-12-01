/**
 * CHK-COR-01 đến 04 (mục 8 của DDD-00; TSK-044): bọc kiểm tra truy vết của CMP-03 theo phạm vi
 * `docs(g)`. Mã trùng (CHK-COR-02) xét trên toàn dự án nhưng chỉ báo nhóm có ít nhất một vị trí
 * thuộc `docs(g)`; mã mồ côi (CHK-COR-04) chỉ xét loại mã thuộc `layers` của giai đoạn.
 */
import { findViolations, type Violation } from '../../trace/index.js';
import type { GateSnapshot } from '../snapshot.js';
import type { CheckContext, CheckDefinition } from './registry.js';

const BLOCK = () => 'block' as const;

/** Mã tài liệu của `docs(g)`. */
export const docIdsOf = (snap: GateSnapshot): Set<string> =>
  new Set(snap.docs.map((d) => d.meta.id));

/** Vi phạm truy vết của chỉ mục trong ảnh chụp, tính một lần cho mỗi ảnh chụp. */
const TRACE = new WeakMap<GateSnapshot, Violation[]>();
function traceViolations(snap: GateSnapshot): Violation[] {
  let v = TRACE.get(snap);
  if (v === undefined) TRACE.set(snap, (v = findViolations(snap.index)));
  return v;
}

const inDocs = (snap: GateSnapshot, check: string) => {
  const ids = docIdsOf(snap);
  return traceViolations(snap).filter((v) => v.check === check && ids.has(v.docId ?? ''));
};

function duplicates(snap: GateSnapshot): Violation[] {
  const ids = docIdsOf(snap);
  const touched = new Set(snap.index.codes.filter((c) => ids.has(c.docId)).map((c) => c.code));
  return traceViolations(snap).filter((v) => v.check === 'CHK-COR-02' && touched.has(v.code ?? ''));
}

function orphans(snap: GateSnapshot, ctx: CheckContext): Violation[] {
  const ids = docIdsOf(snap);
  const layers = new Set(
    ctx.layers ?? snap.index.codes.filter((c) => ids.has(c.docId)).map((c) => c.type),
  );
  const typeOf = new Map(snap.index.codes.map((c) => [c.code, c.type]));
  // Mã do bộ nạp của gói giai đoạn đọc từ hồ sơ `.sdlc/` (TSK của giai đoạn 5) không thuộc tài liệu nào:
  // xét theo tầng của giai đoạn.
  return traceViolations(snap).filter(
    (v) =>
      v.check === 'CHK-COR-04' &&
      (ids.has(v.docId ?? '') || (v.docId ?? '').startsWith('.sdlc/')) &&
      layers.has(typeOf.get(v.code ?? '') ?? ''),
  );
}

export const COR_TRACE_CHECKS: readonly CheckDefinition[] = [
  {
    code: 'CHK-COR-01',
    kind: BLOCK,
    gates: 'all',
    run: (snap) => ({ violations: inDocs(snap, 'CHK-COR-01') }),
  },
  {
    code: 'CHK-COR-02',
    kind: BLOCK,
    gates: 'all',
    run: (snap) => ({ violations: duplicates(snap) }),
  },
  {
    code: 'CHK-COR-03',
    kind: BLOCK,
    gates: 'all',
    run: (snap) => ({ violations: inDocs(snap, 'CHK-COR-03') }),
  },
  {
    code: 'CHK-COR-04',
    kind: BLOCK,
    gates: 'all',
    run: (snap, ctx) => ({ violations: orphans(snap, ctx) }),
  },
];
