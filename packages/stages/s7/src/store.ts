/**
 * Đọc và ghi hồ sơ của giai đoạn 7 ở `.sdlc/stages/S7/` (mục 2.1, 3.2 của DDD-07; TSK-159):
 *
 * - `perf/<bản build>.yaml`: `results: PerfResult[]` của bản build (kết quả thô ở `perf/raw/`, không đọc).
 * - `permits/<nnn>.yaml`: một `PentestPermit` (tệp văn bản đính kèm cùng thư mục, không đọc ở đây).
 * - `scans/<nnn>.yaml`, `findings/<nnn>.yaml`: một `ScanRun`, một `SecurityFinding`.
 * - `checklist/<REL>.yaml`: `items: ChecklistItem[]` của một REL.
 * - `drills/<nnn>.yaml`: một `RollbackDrill`.
 * - `evidence/<REL>.yaml`, `releases/<REL>.yaml`: một `EvidencePack`, một `Release`.
 *
 * Kịch bản tải ở `docs/RELEASE/perf/scenarios.yaml` (`scenarios: PerfScenario[]`).
 *
 * Đọc tại một commit (`readS7Data`) hoặc từ giá trị YAML đã đọc (`s7DataFrom`, cho ảnh chụp của bộ máy
 * cổng). Sai lược đồ, tên tệp không khớp nội dung hoặc khóa lặp là ERR-TRC-01 kèm tên tệp. Ghi: YAML
 * với thứ tự khóa cố định (`formatS7`); `s7Writes` dựng tệp cho một lời gọi `commit` của lõi (một đơn
 * vị là một commit) và từ chối sửa văn bản cho phép, lần quét đã ghi (không sửa, không xóa).
 */
import { Buffer } from 'node:buffer';

import { listFiles, readBlobs, type CommitFile, type Repo } from '@sdlc-studio/core/git';
import { err, ok, parseYamlValue, stringifyYaml, type Result } from '@sdlc-studio/core/kernel';

import {
  S7_FIELDS,
  validateChecklist,
  validateDrill,
  validateEvidencePack,
  validateFinding,
  validatePerfResults,
  validatePermit,
  validateRelease,
  validateScanRun,
  validateScenarios,
  type ChecklistItem,
  type EvidencePack,
  type PentestPermit,
  type PerfResult,
  type PerfScenario,
  type Release,
  type RollbackDrill,
  type ScanRun,
  type SecurityFinding,
} from './model.js';

export const S7_STATE_DIR = '.sdlc/stages/S7';
export const RELEASE_DIR = 'docs/RELEASE';
export const SCENARIOS_FILE = `${RELEASE_DIR}/perf/scenarios.yaml`;
export const PERF_RAW_DIR = `${S7_STATE_DIR}/perf/raw`;

const NUM = '(\\d{3,})';
const REL = '(REL-\\d+\\.\\d+\\.\\d+)';
const FILES = {
  perf: new RegExp(`^\\.sdlc/stages/S7/perf/([A-Za-z0-9][A-Za-z0-9._-]*)\\.yaml$`),
  permits: new RegExp(`^\\.sdlc/stages/S7/permits/${NUM}\\.yaml$`),
  scans: new RegExp(`^\\.sdlc/stages/S7/scans/${NUM}\\.yaml$`),
  findings: new RegExp(`^\\.sdlc/stages/S7/findings/${NUM}\\.yaml$`),
  checklist: new RegExp(`^\\.sdlc/stages/S7/checklist/${REL}\\.yaml$`),
  drills: new RegExp(`^\\.sdlc/stages/S7/drills/${NUM}\\.yaml$`),
  evidence: new RegExp(`^\\.sdlc/stages/S7/evidence/${REL}\\.yaml$`),
  releases: new RegExp(`^\\.sdlc/stages/S7/releases/${REL}\\.yaml$`),
} as const;
type Kind = keyof typeof FILES;

const pad = (n: number) => String(n).padStart(3, '0');

/** Đường dẫn tệp của từng loại hồ sơ. */
export const s7Path = {
  perf: (build: string) => `${S7_STATE_DIR}/perf/${build}.yaml`,
  permit: (id: number) => `${S7_STATE_DIR}/permits/${pad(id)}.yaml`,
  scan: (id: number) => `${S7_STATE_DIR}/scans/${pad(id)}.yaml`,
  finding: (id: number) => `${S7_STATE_DIR}/findings/${pad(id)}.yaml`,
  checklist: (rel: string) => `${S7_STATE_DIR}/checklist/${rel}.yaml`,
  drill: (n: number) => `${S7_STATE_DIR}/drills/${pad(n)}.yaml`,
  evidence: (rel: string) => `${S7_STATE_DIR}/evidence/${rel}.yaml`,
  release: (rel: string) => `${S7_STATE_DIR}/releases/${rel}.yaml`,
} as const;

/** Biên bản diễn tập kèm số thứ tự lấy từ tên tệp (thực thể không có mã riêng). */
export interface NumberedDrill extends RollbackDrill {
  readonly seq: number;
}

export interface ReleaseChecklist {
  readonly rel: string;
  readonly items: readonly ChecklistItem[];
}

/** Hồ sơ giai đoạn 7. Danh sách đã sắp theo số thứ tự hoặc mã. */
export interface S7Data {
  readonly perf: readonly PerfResult[];
  readonly permits: readonly PentestPermit[];
  readonly scans: readonly ScanRun[];
  readonly findings: readonly SecurityFinding[];
  readonly checklists: readonly ReleaseChecklist[];
  readonly drills: readonly NumberedDrill[];
  readonly evidence: readonly EvidencePack[];
  readonly releases: readonly Release[];
  readonly scenarios: readonly PerfScenario[];
}

export const EMPTY_S7_DATA: S7Data = {
  perf: [],
  permits: [],
  scans: [],
  findings: [],
  checklists: [],
  drills: [],
  evidence: [],
  releases: [],
  scenarios: [],
};

/** Đường dẫn là tệp hồ sơ giai đoạn 7 hoặc tệp kịch bản tải (để bộ thu thập lọc). */
export const isS7File = (path: string): boolean =>
  path === SCENARIOS_FILE || Object.values(FILES).some((re) => re.test(path));

const kindOf = (path: string): [Kind, string] | undefined => {
  for (const k of Object.keys(FILES) as Kind[]) {
    const m = FILES[k].exec(path);
    if (m) return [k, m[1] ?? ''];
  }
  return undefined;
};

/** Thứ tự phiên bản của mã REL (so từng số). */
export function compareRel(a: string, b: string): number {
  const nums = (s: string) => s.slice(4).split('.').map(Number);
  const x = nums(a);
  const y = nums(b);
  for (let i = 0; i < 3; i += 1) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

/** Hồ sơ giai đoạn 7 từ giá trị YAML đã đọc theo đường dẫn. Đường dẫn khác bị bỏ qua. Hàm thuần. */
export function s7DataFrom(data: ReadonlyMap<string, unknown>): Result<S7Data> {
  const out = {
    perf: [] as PerfResult[],
    permits: [] as PentestPermit[],
    scans: [] as ScanRun[],
    findings: [] as SecurityFinding[],
    checklists: [] as ReleaseChecklist[],
    drills: [] as NumberedDrill[],
    evidence: [] as EvidencePack[],
    releases: [] as Release[],
    scenarios: [] as PerfScenario[],
  };
  const bad = (file: string, path: string, reason: string) =>
    err('ERR-TRC-01', { file, path, reason });
  for (const [path, value] of data) {
    if (path === SCENARIOS_FILE) {
      const s = validateScenarios(value, { file: path });
      if (!s.ok) return s;
      out.scenarios = s.value.scenarios;
      continue;
    }
    const k = kindOf(path);
    if (k === undefined) continue;
    const [kind, key] = k;
    const file = { file: path };
    switch (kind) {
      case 'perf': {
        const r = validatePerfResults(value, file);
        if (!r.ok) return r;
        const i = r.value.results.findIndex((x) => x.build !== key);
        if (i >= 0) return bad(path, `/results/${i}/build`, `bản build phải là ${key}`);
        out.perf.push(...r.value.results);
        break;
      }
      case 'permits': {
        const r = validatePermit(value, file);
        if (!r.ok) return r;
        if (r.value.id !== Number(key)) return bad(path, '/id', `số phải là ${Number(key)}`);
        out.permits.push(r.value);
        break;
      }
      case 'scans': {
        const r = validateScanRun(value, file);
        if (!r.ok) return r;
        if (r.value.id !== Number(key)) return bad(path, '/id', `số phải là ${Number(key)}`);
        out.scans.push(r.value);
        break;
      }
      case 'findings': {
        const r = validateFinding(value, file);
        if (!r.ok) return r;
        if (r.value.id !== Number(key)) return bad(path, '/id', `số phải là ${Number(key)}`);
        out.findings.push(r.value);
        break;
      }
      case 'checklist': {
        const r = validateChecklist(value, file);
        if (!r.ok) return r;
        const keys = r.value.items.map((x) => x.key);
        const dup = keys.find((x, i) => keys.indexOf(x) !== i);
        if (dup !== undefined) return bad(path, '/items', `mục ${dup} lặp lại`);
        out.checklists.push({ rel: key, items: r.value.items });
        break;
      }
      case 'drills': {
        const r = validateDrill(value, file);
        if (!r.ok) return r;
        out.drills.push({ seq: Number(key), ...r.value });
        break;
      }
      case 'evidence': {
        const r = validateEvidencePack(value, file);
        if (!r.ok) return r;
        if (r.value.rel !== key) return bad(path, '/rel', `mã phải là ${key}`);
        out.evidence.push(r.value);
        break;
      }
      case 'releases': {
        const r = validateRelease(value, file);
        if (!r.ok) return r;
        if (r.value.code !== key) return bad(path, '/code', `mã phải là ${key}`);
        out.releases.push(r.value);
        break;
      }
    }
  }
  const byId = <T extends { id: number }>(a: T, b: T) => a.id - b.id;
  out.perf.sort((a, b) => a.build.localeCompare(b.build) || a.at.localeCompare(b.at));
  out.permits.sort(byId);
  out.scans.sort(byId);
  out.findings.sort(byId);
  out.checklists.sort((a, b) => compareRel(a.rel, b.rel));
  out.drills.sort((a, b) => a.seq - b.seq);
  out.evidence.sort((a, b) => compareRel(a.rel, b.rel));
  out.releases.sort((a, b) => compareRel(a.code, b.code));
  return ok(out);
}

export interface S7Read {
  readonly data: S7Data;
  /** Mã băm blob theo đường dẫn, để ghi có điều kiện. */
  readonly blobs: ReadonlyMap<string, string>;
}

/** Hồ sơ giai đoạn 7 tại `commitRef`. Thư mục chưa có thì danh sách rỗng. */
export async function readS7Data(repo: Repo, commitRef: string): Promise<Result<S7Read>> {
  const listed = await listFiles(repo, commitRef, [S7_STATE_DIR, `${RELEASE_DIR}/perf`]);
  if (!listed.ok) return listed;
  const files = listed.value.filter((f) => isS7File(f.path));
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
  const data = s7DataFrom(values);
  if (!data.ok) return data;
  return ok({ data: data.value, blobs: new Map(files.map((f) => [f.path, f.blobHash])) });
}

function ordered(value: object, fields: readonly string[]): Record<string, unknown> {
  const v = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const f of fields) if (v[f] !== undefined) out[f] = v[f];
  return out;
}

/** Nội dung tệp của từng loại hồ sơ, thứ tự khóa cố định. */
export const formatS7 = {
  perf: (results: readonly PerfResult[]) =>
    stringifyYaml({ results: results.map((r) => ordered(r, S7_FIELDS.PerfResult)) }),
  permit: (p: PentestPermit) => stringifyYaml(ordered(p, S7_FIELDS.PentestPermit)),
  scan: (s: ScanRun) => stringifyYaml(ordered(s, S7_FIELDS.ScanRun)),
  finding: (f: SecurityFinding) => stringifyYaml(ordered(f, S7_FIELDS.SecurityFinding)),
  checklist: (items: readonly ChecklistItem[]) =>
    stringifyYaml({ items: items.map((x) => ordered(x, S7_FIELDS.ChecklistItem)) }),
  drill: (d: RollbackDrill) => stringifyYaml(ordered(d, S7_FIELDS.RollbackDrill)),
  evidence: (e: EvidencePack) =>
    stringifyYaml({
      ...ordered(e, S7_FIELDS.EvidencePack),
      components: e.components.map((c) => ordered(c, S7_FIELDS.EvidenceComponent)),
    }),
  release: (r: Release) => stringifyYaml(ordered(r, S7_FIELDS.Release)),
  scenarios: (list: readonly PerfScenario[]) =>
    stringifyYaml({ scenarios: list.map((s) => ordered(s, S7_FIELDS.PerfScenario)) }),
} as const;

/** Số thứ tự kế tiếp của một loại hồ sơ đánh số. */
export const nextId = (list: readonly { id: number }[]): number =>
  list.reduce((m, x) => Math.max(m, x.id), 0) + 1;
export const nextDrillSeq = (list: readonly NumberedDrill[]): number =>
  list.reduce((m, x) => Math.max(m, x.seq), 0) + 1;

/** Tệp không sửa, không xóa được sau khi ghi (mục 4 của DDD-07). */
const IMMUTABLE = [FILES.permits, FILES.scans];

/**
 * Tệp cho một lời gọi `commit` của lõi: tệp đã có nhận `baseBlobHash` từ lần đọc (lệch thì ERR-DOC-02),
 * tệp mới nhận `''` (đã có thì ERR-DOC-02). Sửa văn bản cho phép hoặc lần quét đã ghi: SYS-02 kèm
 * đường dẫn, không tạo commit.
 */
export function s7Writes(
  read: Pick<S7Read, 'blobs'>,
  writes: readonly { readonly path: string; readonly content: string | Uint8Array }[],
): Result<CommitFile[]> {
  const out: CommitFile[] = [];
  for (const w of writes) {
    const base = read.blobs.get(w.path);
    if (base !== undefined && IMMUTABLE.some((re) => re.test(w.path)))
      return err('SYS-02', { field: w.path, reason: 'không sửa được sau khi ghi' });
    out.push({ path: w.path, content: w.content, baseBlobHash: base ?? '' });
  }
  return ok(out);
}
