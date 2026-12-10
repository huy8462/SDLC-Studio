/**
 * Mở giai đoạn và trạng thái của cả 8 cổng (mục 4.7 của DDD-00; BR-COR-01, BR-COR-25; TSK-043).
 *
 * `stageOpen` và `gateStates` là hàm thuần. `readGateInputs` đọc hồ sơ cổng và `contentCommit(g)`
 * của mọi cổng tại một commit, giữ kết quả theo mã commit đầy đủ vì hồ sơ không đổi sau khi ghi.
 */
import { effectiveImpact, type CrRecord } from '../change/model.js';
import { readCrs } from '../change/store.js';
import type { Repo } from '../git/index.js';
import { ok, type Result } from '../kernel/index.js';
import { GATE_COUNT, type Project } from '../project/model.js';
import { resolveCommit } from '../trace/index.js';
import type { GatePart, GateState, GateStatus } from './model.js';
import { contentCommitOf, STAGE_PREREQUISITES } from './snapshot.js';

export { STAGE_PREREQUISITES };
import {
  gateStatus,
  missingSignRoles,
  openCrs,
  signedOrOptional,
  sub,
  type ActiveCr,
  type GateInputs,
} from './state.js';
import { readGateRecords } from './store.js';

const keyOf = (stage: number, part: GatePart) =>
  part === 'whole' ? String(stage) : `${stage}.${part}`;

/** `stageOpen(g, part)`. Giai đoạn 6 có hai phần; giai đoạn khác chỉ có `whole`. */
export function stageOpen(
  stage: number,
  part: GatePart,
  isSignedOrOptional: (gate: number) => boolean,
): boolean {
  const pre = STAGE_PREREQUISITES[keyOf(stage, part)];
  if (pre === undefined) throw new TypeError(`Giai đoạn không có phần này: ${stage} ${part}`);
  return pre.every(isSignedOrOptional);
}

/** Phần đang mở của giai đoạn: giai đoạn 6 là `execution` khi phần thực hiện đã mở. */
export function stagePart(stage: number, isSignedOrOptional: (gate: number) => boolean): GatePart {
  if (stage !== 6) return 'whole';
  return stageOpen(6, 'execution', isSignedOrOptional) ? 'execution' : 'design';
}

/** Chuỗi phía trước của cổng `g`: bao đóng của quan hệ "đứng ngay trước" (FR-CHG-06). */
export function upstreamGates(gate: number): number[] {
  const direct = (g: number) => [
    ...new Set(
      Object.entries(STAGE_PREREQUISITES)
        .filter(([k]) => Number(k.split('.')[0]) === g)
        .flatMap(([, v]) => v),
    ),
  ];
  const seen = new Set<number>();
  const stack = direct(gate);
  while (stack.length > 0) {
    const g = stack.pop() ?? 0;
    if (seen.has(g)) continue;
    seen.add(g);
    stack.push(...direct(g));
  }
  return [...seen].sort((a, b) => a - b);
}

/** Cổng đứng trước chưa Đã ký (và không phải cổng không bắt buộc) của giai đoạn `stage`, phần `part`. */
export function missingPrerequisites(
  stage: number,
  part: GatePart,
  isSignedOrOptional: (gate: number) => boolean,
): number[] {
  return (STAGE_PREREQUISITES[keyOf(stage, part)] ?? []).filter((g) => !isSignedOrOptional(g));
}

/** Trạng thái của 8 cổng theo thứ tự số cổng; cổng sau chỉ phụ thuộc cổng số nhỏ hơn. */
export function gateStates(inputs: readonly GateInputs[]): GateState[] {
  return evaluateGates(inputs).states;
}

/** Như `gateStates`, kèm hàm "Đã ký hoặc không bắt buộc" của từng cổng. */
export function evaluateGates(inputs: readonly GateInputs[]): {
  states: GateState[];
  okOf: (gate: number) => boolean;
} {
  const byGate = new Map(inputs.map((i) => [i.gate, i]));
  const statuses = new Map<number, GateStatus>();
  const ok_ = (g: number) => {
    const i = byGate.get(g);
    const st = statuses.get(g);
    return i !== undefined && st !== undefined && signedOrOptional(i, st);
  };
  const out: GateState[] = [];
  for (const i of [...inputs].sort((a, b) => a.gate - b.gate)) {
    // Giai đoạn 6 mở khi phần thiết kế mở.
    const open = stageOpen(i.gate, i.gate === 6 ? 'design' : 'whole', ok_);
    const status = gateStatus(i, open);
    statuses.set(i.gate, status);
    const last = sub(i);
    const reopenedBy = openCrs(i).map((c) => c.code);
    const missing = last && status === 'awaiting_sign' ? missingSignRoles(i, last.seq) : [];
    out.push({
      gate: i.gate,
      status,
      ...(last ? { lastSubmission: last.seq } : {}),
      ...(missing.length > 0 ? { missingSignRoles: missing } : {}),
      ...(reopenedBy.length > 0 ? { reopenedBy } : {}),
      part: stagePart(i.gate, ok_),
    });
  }
  return { states: out, okOf: ok_ };
}

const INPUTS = new Map<string, { list: readonly GateInputs[]; crs: readonly ActiveCr[] }>();
const INPUTS_LIMIT = 200;

/**
 * CR đã duyệt (Đã duyệt, Đang thực hiện hoặc Đã đóng) dưới dạng bộ máy cổng cần; `openCrs(g)` tự bỏ
 * cổng đã được ký lại sau lúc duyệt, nên CR Đã đóng không còn mở lại cổng nào (TSK-070).
 */
export function activeCrsOf(records: readonly CrRecord[]): ActiveCr[] {
  return records.flatMap((cr) =>
    cr.decision?.approved === true
      ? [
          {
            code: cr.code,
            approvedAt: cr.decision.at,
            reopenedGates: [...(cr.decision.reopenedGates ?? [])],
            impactDocs: [...new Set(effectiveImpact(cr.impact).map((l) => l.docId))],
          },
        ]
      : [],
  );
}

/**
 * Dữ liệu vào của 8 cổng tại `commitRef`. Cấu hình cổng lấy từ `project`. CR đang hiệu lực đọc từ
 * `.sdlc/cr` tại cùng commit; nơi gọi truyền `activeCrs` khi cần thay (kiểm thử).
 */
export async function readGateInputs(
  repo: Repo,
  commitRef: string,
  project: Pick<Project, 'gates'>,
  activeCrs?: readonly ActiveCr[],
): Promise<Result<readonly GateInputs[]>> {
  const resolved = await resolveCommit({ repo, commit: commitRef });
  if (!resolved.ok) return resolved;
  const commit = resolved.value;
  const key = `${repo.root}\0${commit}`;
  let base = INPUTS.get(key);
  if (base === undefined) {
    const crs = await readCrs(repo, commit);
    if (!crs.ok) return crs;
    const list: GateInputs[] = [];
    for (let g = 1; g <= GATE_COUNT; g += 1) {
      const [records, content] = await Promise.all([
        readGateRecords(repo, commit, g),
        contentCommitOf(repo, commit, g),
      ]);
      if (!records.ok) return records;
      if (!content.ok) return content;
      list.push({ gate: g, records: records.value, contentCommit: content.value });
    }
    base = { list, crs: activeCrsOf(crs.value.map((c) => c.record)) };
    if (INPUTS.size >= INPUTS_LIMIT) INPUTS.clear();
    INPUTS.set(key, base);
  }
  const crs = activeCrs ?? base.crs;
  return ok(
    base.list.map((i) => {
      const config = project.gates.find((c) => c.gate === i.gate);
      return { ...i, ...(config ? { config } : {}), activeCrs: crs };
    }),
  );
}
