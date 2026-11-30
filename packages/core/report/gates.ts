/**
 * Báo cáo cổng (CMP-11; `getGateReport`; FR-GAT-17; SCR-18; TSK-047): số lần nộp, số lần không đạt,
 * số lần trả lại, tỷ lệ qua cổng ngay lần đầu theo BR-COR-23, thời gian chờ ký trung bình.
 */
import {
  fullySigned,
  readGateInputs,
  type ActiveCr,
  type GateInputs,
  type GateRecords,
} from '../gate/index.js';
import type { Repo } from '../git/index.js';
import { ok, type Result } from '../kernel/index.js';
import type { Project } from '../project/model.js';
import { truncate1 } from '../trace/index.js';

/** Số liệu cho BR-COR-23 của một phạm vi. */
export interface FirstPass {
  /** D: số tài liệu có ít nhất một lần nộp. */
  readonly documents: number;
  /** C: số tài liệu trong D mà lần nộp đầu đạt CHK Chặn và không bị trả lại. */
  readonly firstPass: number;
  /** C ÷ D × 100 cắt bỏ tới 1 chữ số thập phân; D = 0 thì `null`. */
  readonly rate: string | null;
}

/**
 * `firstPassRate(scope)` (BR-COR-23; mục 5.4 của DDD-00): với mỗi tài liệu lấy lần nộp có `seq`
 * nhỏ nhất chứa nó, trong các cổng của phạm vi. Hàm thuần.
 */
export function firstPassRate(
  scope: readonly Pick<GateRecords, 'submissions' | 'returns'>[],
): FirstPass {
  const first = new Map<string, boolean>();
  for (const records of scope) {
    for (const s of [...records.submissions].sort((a, b) => a.seq - b.seq)) {
      for (const d of s.documents) {
        if (first.has(d.docId)) continue;
        first.set(d.docId, s.result === 'pass' && !records.returns.has(s.seq));
      }
    }
  }
  const documents = first.size;
  const firstPass = [...first.values()].filter(Boolean).length;
  return { documents, firstPass, rate: truncate1(firstPass, documents) };
}

/** Một dòng của báo cáo cổng; `gate` vắng là dòng của cả dự án. */
export interface GateReportRow extends FirstPass {
  readonly gate?: number;
  readonly submissions: number;
  readonly failed: number;
  readonly returned: number;
  readonly signed: number;
  /** Số phút trung bình từ lúc nộp tới chữ ký cuối của các lần nộp đủ chữ ký, làm tròn xuống. */
  readonly avgWaitMinutes?: number;
}

const minutes = (from: string, to: string) =>
  Math.max(0, (new Date(to).getTime() - new Date(from).getTime()) / 60_000);

function row(inputs: readonly GateInputs[], gate?: number): GateReportRow {
  let submissions = 0;
  let failed = 0;
  let returned = 0;
  let signed = 0;
  let wait = 0;
  for (const i of inputs) {
    submissions += i.records.submissions.length;
    failed += i.records.submissions.filter((s) => s.result === 'fail').length;
    returned += i.records.returns.size;
    for (const s of i.records.submissions) {
      if (!fullySigned(i, s.seq)) continue;
      signed += 1;
      const last = i.records.signoffs
        .filter((x) => x.submissionSeq === s.seq && x.commit === s.commit)
        .map((x) => x.signedAt)
        .sort()
        .at(-1);
      if (last !== undefined) wait += minutes(s.submittedAt, last);
    }
  }
  return {
    ...(gate === undefined ? {} : { gate }),
    submissions,
    failed,
    returned,
    signed,
    ...firstPassRate(inputs.map((i) => i.records)),
    ...(signed > 0 ? { avgWaitMinutes: Math.floor(wait / signed) } : {}),
  };
}

/** Báo cáo của 8 cổng và dòng cả dự án (cuối bảng) tại `commit`. */
export async function gateReport(
  repo: Repo,
  project: Pick<Project, 'gates'>,
  activeCrs: readonly ActiveCr[] = [],
  commit = 'HEAD',
): Promise<Result<{ rows: GateReportRow[] }>> {
  const inputs = await readGateInputs(repo, commit, project, activeCrs);
  if (!inputs.ok) return inputs;
  return ok({
    rows: [...inputs.value.map((i) => row([i], i.gate)), row(inputs.value)],
  });
}
