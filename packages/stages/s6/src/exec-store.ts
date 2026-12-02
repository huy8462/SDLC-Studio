/**
 * Đọc và ghi tệp dữ liệu phần thực thi của giai đoạn 6 (mục 3.2 của DDD-06; TSK-134):
 *
 * - `.sdlc/stages/S6/runs/SIT-<nnn>.yaml`: một `TestRun`, `seq` khớp số trong tên tệp.
 * - `.sdlc/stages/S6/defects/DEF-<nnn>.yaml`: một `Defect`, `code` khớp tên tệp.
 * - `.sdlc/stages/S6/uat/<mã UC>-<bản build>.yaml`: một `UatResult`, khớp tên tệp.
 * - `.sdlc/stages/S6/evidence/SIT-<nnn>/<TC>/...`: bằng chứng (ảnh chụp, yêu cầu và phản hồi đã che);
 *   không đọc ở đây, chỉ dựng đường dẫn.
 *
 * Đọc tại một commit (`readS6Exec`) hoặc từ giá trị YAML đã đọc (`s6ExecFrom`, cho ảnh chụp của bộ
 * máy cổng). Sai lược đồ hoặc tên tệp không khớp nội dung là ERR-TRC-01 kèm tên tệp. Ghi: YAML với
 * thứ tự khóa cố định, đọc rồi ghi lại cho đúng văn bản đã ghi.
 */
import { Buffer } from 'node:buffer';

import { listFiles, readBlobs, type Repo } from '@sdlc-studio/core/git';
import { err, ok, parseYamlValue, stringifyYaml, type Result } from '@sdlc-studio/core/kernel';

import {
  EXEC_FIELDS,
  validateDefect,
  validateTestRun,
  validateUatResult,
  type Defect,
  type TestRun,
  type UatResult,
} from './exec-model.js';
import { S6_STATE_DIR } from './store.js';

export const S6_EXEC_DIRS = {
  runs: `${S6_STATE_DIR}/runs`,
  defects: `${S6_STATE_DIR}/defects`,
  uat: `${S6_STATE_DIR}/uat`,
  evidence: `${S6_STATE_DIR}/evidence`,
} as const;

const RUN_FILE = /^\.sdlc\/stages\/S6\/runs\/SIT-(\d{3,})\.yaml$/;
const DEFECT_FILE = /^\.sdlc\/stages\/S6\/defects\/(DEF-\d{3,})\.yaml$/;
const UAT_FILE = /^\.sdlc\/stages\/S6\/uat\/([^/]+)\.yaml$/;

/** Mã đợt chạy `SIT-<nnn>` (ít nhất 3 chữ số). */
export const runCode = (seq: number): string => `SIT-${String(seq).padStart(3, '0')}`;
export const runPath = (seq: number): string => `${S6_EXEC_DIRS.runs}/${runCode(seq)}.yaml`;
export const defectPath = (code: string): string => `${S6_EXEC_DIRS.defects}/${code}.yaml`;
export const uatPath = (uc: string, build: string): string =>
  `${S6_EXEC_DIRS.uat}/${uc}-${build}.yaml`;
/** Thư mục bằng chứng của một TC trong một đợt chạy. */
export const evidenceDir = (seq: number, tc: string): string =>
  `${S6_EXEC_DIRS.evidence}/${runCode(seq)}/${tc}`;

/** Dữ liệu phần thực thi. Danh sách đã sắp: đợt theo `seq`, DEF theo số, UAT theo UC rồi bản build. */
export interface S6Exec {
  readonly runs: readonly TestRun[];
  readonly defects: readonly Defect[];
  readonly uat: readonly UatResult[];
}

export const EMPTY_S6_EXEC: S6Exec = { runs: [], defects: [], uat: [] };

/** Mọi đường dẫn có thể là tệp phần thực thi (để bộ thu thập lọc). */
export const isS6ExecFile = (path: string): boolean =>
  RUN_FILE.test(path) || DEFECT_FILE.test(path) || UAT_FILE.test(path);

const defNumber = (code: string): number => Number(code.slice(4));

/** Dữ liệu phần thực thi từ giá trị YAML đã đọc theo đường dẫn. Đường dẫn khác bị bỏ qua. */
export function s6ExecFrom(data: ReadonlyMap<string, unknown>): Result<S6Exec> {
  const runs: TestRun[] = [];
  const defects: Defect[] = [];
  const uat: UatResult[] = [];
  const mismatch = (file: string, path: string, reason: string) =>
    err('ERR-TRC-01', { file, path, reason });
  for (const [path, value] of data) {
    const run = RUN_FILE.exec(path);
    const def = DEFECT_FILE.exec(path);
    const u = UAT_FILE.exec(path);
    if (run) {
      const r = validateTestRun(value, { file: path });
      if (!r.ok) return r;
      if (r.value.seq !== Number(run[1]))
        return mismatch(path, '/seq', `số thứ tự phải là ${Number(run[1])}`);
      runs.push(r.value);
    } else if (def) {
      const d = validateDefect(value, { file: path });
      if (!d.ok) return d;
      if (d.value.code !== def[1]) return mismatch(path, '/code', `mã phải là ${def[1]}`);
      defects.push(d.value);
    } else if (u) {
      const x = validateUatResult(value, { file: path });
      if (!x.ok) return x;
      if (`${x.value.uc}-${x.value.build}` !== u[1])
        return mismatch(path, '/uc', `tên tệp phải là ${x.value.uc}-${x.value.build}.yaml`);
      uat.push(x.value);
    }
  }
  runs.sort((a, b) => a.seq - b.seq);
  defects.sort((a, b) => defNumber(a.code) - defNumber(b.code));
  uat.sort((a, b) => (a.uc === b.uc ? a.build.localeCompare(b.build) : a.uc.localeCompare(b.uc)));
  return ok({ runs, defects, uat });
}

export interface S6ExecRead {
  readonly data: S6Exec;
  /** Mã băm blob theo đường dẫn, để ghi có điều kiện. */
  readonly blobs: ReadonlyMap<string, string>;
}

/** Dữ liệu phần thực thi tại `commitRef`. Thư mục chưa có thì danh sách rỗng. */
export async function readS6Exec(repo: Repo, commitRef: string): Promise<Result<S6ExecRead>> {
  const listed = await listFiles(repo, commitRef, [
    S6_EXEC_DIRS.runs,
    S6_EXEC_DIRS.defects,
    S6_EXEC_DIRS.uat,
  ]);
  if (!listed.ok) return listed;
  const files = listed.value.filter((f) => isS6ExecFile(f.path));
  const read = await readBlobs(
    repo,
    files.map((f) => f.blobHash),
  );
  if (!read.ok) return read;
  const values = new Map<string, unknown>();
  for (const [i, f] of files.entries()) {
    const v = parseYamlValue(Buffer.from(read.value[i] ?? []).toString('utf8'), f.path);
    if (!v.ok) return v;
    values.set(f.path, v.value);
  }
  const data = s6ExecFrom(values);
  if (!data.ok) return data;
  return ok({ data: data.value, blobs: new Map(files.map((f) => [f.path, f.blobHash])) });
}

function ordered(value: object, fields: readonly string[]): Record<string, unknown> {
  const v = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const f of fields) if (v[f] !== undefined) out[f] = v[f];
  return out;
}

const steps = (list: TestRun['results'][number]['steps']) =>
  list.map((s) => ordered(s, EXEC_FIELDS.StepResult));

/** Nội dung `runs/SIT-<nnn>.yaml`. */
export function formatTestRun(run: TestRun): string {
  return stringifyYaml({
    ...ordered(run, EXEC_FIELDS.TestRun),
    results: run.results.map((r) => ({
      ...ordered(r, EXEC_FIELDS.TcResult),
      steps: steps(r.steps),
    })),
  });
}

/** Nội dung `defects/DEF-<nnn>.yaml`. */
export function formatDefect(d: Defect): string {
  return stringifyYaml({
    ...ordered(d, EXEC_FIELDS.Defect),
    history: d.history.map((h) => ordered(h, EXEC_FIELDS.StatusChange)),
  });
}

/** Nội dung `uat/<UC>-<bản build>.yaml`. */
export function formatUatResult(u: UatResult): string {
  return stringifyYaml({ ...ordered(u, EXEC_FIELDS.UatResult), steps: steps(u.steps) });
}

/** Số thứ tự đợt chạy kế tiếp. */
export const nextRunSeq = (runs: readonly Pick<TestRun, 'seq'>[]): number =>
  runs.reduce((m, r) => Math.max(m, r.seq), 0) + 1;

/**
 * Mã DEF kế tiếp (`DEF-<nnn>`): lớn hơn mọi DEF đang có và số đã cấp ở `.sdlc/counters.yaml`
 * (`counted`), để mã của DEF đã bỏ không được cấp lại (BR-COR-05).
 */
export function nextDefectCode(defects: readonly Pick<Defect, 'code'>[], counted = 0): string {
  const max = defects.reduce((m, d) => Math.max(m, defNumber(d.code)), counted);
  return `DEF-${String(max + 1).padStart(3, '0')}`;
}
