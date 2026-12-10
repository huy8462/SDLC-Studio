/**
 * Đọc và ghi hồ sơ của giai đoạn 8 (mục 2.1, 3.2 của DDD-08; TSK-169):
 *
 * - `docs/OPS/_data/alerts.yaml`: `alerts: Alert[]` (thuộc nội dung được ký).
 * - `.sdlc/stages/S8/trials/<nnn>.yaml`: một `TrialRun` (không sửa, không xóa).
 * - `.sdlc/stages/S8/updates/<REL>.yaml`: `items: UpdateItem[]` của một REL.
 * - `.sdlc/stages/S8/screenshots/index.yaml`: `screenshots: GuideShot[]`.
 * - `.sdlc/stages/S8/screenshots/failures.yaml`: `failures: CaptureStepFailure[]`.
 *
 * Sai lược đồ hoặc tên tệp không khớp nội dung là ERR-TRC-01 kèm tên tệp. Ghi: YAML với thứ tự khóa
 * cố định; `s8Writes` dựng tệp cho một lời gọi `commit` của lõi và từ chối sửa kết quả chạy thử.
 */
import { Buffer } from 'node:buffer';

import { listFiles, readBlobs, type CommitFile, type Repo } from '@sdlc-studio/core/git';
import { err, ok, parseYamlValue, stringifyYaml, type Result } from '@sdlc-studio/core/kernel';
import { compareRel } from './s7-data.js';

import {
  S8_FIELDS,
  validateAlerts,
  validateFailures,
  validateShots,
  validateTrialRun,
  validateUpdates,
  type Alert,
  type CaptureStepFailure,
  type GuideShot,
  type TrialRun,
  type UpdateItem,
} from './model.js';

export const S8_STATE_DIR = '.sdlc/stages/S8';
export const OPS_DIR = 'docs/OPS';
export const UG_DIR = 'docs/UG';
export const RN_DIR = `${OPS_DIR}/release-notes`;
export const ALERTS_FILE = `${OPS_DIR}/_data/alerts.yaml`;
export const CAPTURE_DIR = `${UG_DIR}/_data/capture`;
export const SHOTS_INDEX = `${S8_STATE_DIR}/screenshots/index.yaml`;
export const FAILURES_FILE = `${S8_STATE_DIR}/screenshots/failures.yaml`;

const FILES = {
  trials: /^\.sdlc\/stages\/S8\/trials\/(\d{3,})\.yaml$/,
  updates: /^\.sdlc\/stages\/S8\/updates\/(REL-\d+\.\d+\.\d+)\.yaml$/,
} as const;

const pad = (n: number) => String(n).padStart(3, '0');

export const s8Path = {
  trial: (seq: number) => `${S8_STATE_DIR}/trials/${pad(seq)}.yaml`,
  updates: (rel: string) => `${S8_STATE_DIR}/updates/${rel}.yaml`,
  releaseNotes: (rel: string, language: string) => `${RN_DIR}/${rel}.${language}.md`,
  capture: (ug: string) => `${CAPTURE_DIR}/${ug}.yaml`,
  image: (rel: string, language: string, ug: string, step: number) =>
    `${UG_DIR}/images/${rel}/${language}/${ug}-${step}.png`,
  original: (rel: string, language: string, ug: string, step: number) =>
    `${S8_STATE_DIR}/screenshots/${rel}/${language}/${ug}-${step}.png`,
} as const;

export interface NumberedTrial extends TrialRun {
  readonly seq: number;
}

export interface ReleaseUpdates {
  readonly rel: string;
  readonly items: readonly UpdateItem[];
}

export interface S8Data {
  readonly alerts: readonly Alert[];
  readonly trials: readonly NumberedTrial[];
  readonly updates: readonly ReleaseUpdates[];
  readonly screenshots: readonly GuideShot[];
  readonly failures: readonly CaptureStepFailure[];
}

export const EMPTY_S8_DATA: S8Data = {
  alerts: [],
  trials: [],
  updates: [],
  screenshots: [],
  failures: [],
};

/** Đường dẫn là tệp hồ sơ giai đoạn 8. */
export const isS8File = (path: string): boolean =>
  path === ALERTS_FILE ||
  path === SHOTS_INDEX ||
  path === FAILURES_FILE ||
  Object.values(FILES).some((re) => re.test(path));

/** Hồ sơ giai đoạn 8 từ giá trị YAML đã đọc theo đường dẫn. Đường dẫn khác bị bỏ qua. Hàm thuần. */
export function s8DataFrom(data: ReadonlyMap<string, unknown>): Result<S8Data> {
  const out = {
    alerts: [] as Alert[],
    trials: [] as NumberedTrial[],
    updates: [] as ReleaseUpdates[],
    screenshots: [] as GuideShot[],
    failures: [] as CaptureStepFailure[],
  };
  const bad = (file: string, path: string, reason: string) =>
    err('ERR-TRC-01', { file, path, reason });
  for (const [path, value] of data) {
    const file = { file: path };
    if (path === ALERTS_FILE) {
      const r = validateAlerts(value, file);
      if (!r.ok) return r;
      out.alerts = r.value.alerts;
      continue;
    }
    if (path === SHOTS_INDEX) {
      const r = validateShots(value, file);
      if (!r.ok) return r;
      out.screenshots = r.value.screenshots;
      continue;
    }
    if (path === FAILURES_FILE) {
      const r = validateFailures(value, file);
      if (!r.ok) return r;
      out.failures = r.value.failures;
      continue;
    }
    const t = FILES.trials.exec(path);
    if (t) {
      const r = validateTrialRun(value, file);
      if (!r.ok) return r;
      out.trials.push({ seq: Number(t[1]), ...r.value });
      continue;
    }
    const u = FILES.updates.exec(path);
    if (u) {
      const r = validateUpdates(value, file);
      if (!r.ok) return r;
      const i = r.value.items.findIndex((x) => x.rel !== u[1]);
      if (i >= 0) return bad(path, `/items/${i}/rel`, `mã phải là ${u[1] ?? ''}`);
      out.updates.push({ rel: u[1] ?? '', items: r.value.items });
    }
  }
  out.trials.sort((a, b) => a.seq - b.seq);
  out.updates.sort((a, b) => compareRel(a.rel, b.rel));
  return ok(out);
}

export interface S8Read {
  readonly data: S8Data;
  readonly blobs: ReadonlyMap<string, string>;
}

/** Hồ sơ giai đoạn 8 tại `commitRef`. Thư mục chưa có thì danh sách rỗng. */
export async function readS8Data(repo: Repo, commitRef: string): Promise<Result<S8Read>> {
  const listed = await listFiles(repo, commitRef, [S8_STATE_DIR, `${OPS_DIR}/_data`]);
  if (!listed.ok) return listed;
  const files = listed.value.filter((f) => isS8File(f.path));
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
  const data = s8DataFrom(values);
  if (!data.ok) return data;
  return ok({ data: data.value, blobs: new Map(files.map((f) => [f.path, f.blobHash])) });
}

function ordered(value: object, fields: readonly string[]): Record<string, unknown> {
  const v = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const f of fields) if (v[f] !== undefined) out[f] = v[f];
  return out;
}

export const formatS8 = {
  alerts: (alerts: readonly Alert[]) =>
    stringifyYaml({ alerts: alerts.map((a) => ordered(a, S8_FIELDS.Alert)) }),
  trial: (t: TrialRun) => stringifyYaml(ordered(t, S8_FIELDS.TrialRun)),
  updates: (items: readonly UpdateItem[]) =>
    stringifyYaml({ items: items.map((x) => ordered(x, S8_FIELDS.UpdateItem)) }),
  shots: (shots: readonly GuideShot[]) =>
    stringifyYaml({ screenshots: shots.map((x) => ordered(x, S8_FIELDS.GuideShot)) }),
  failures: (list: readonly CaptureStepFailure[]) =>
    stringifyYaml({ failures: list.map((x) => ordered(x, S8_FIELDS.CaptureStepFailure)) }),
} as const;

export const nextTrialSeq = (list: readonly NumberedTrial[]): number =>
  list.reduce((m, x) => Math.max(m, x.seq), 0) + 1;

/**
 * Tệp cho một lời gọi `commit` của lõi: tệp đã có nhận `baseBlobHash` từ lần đọc, tệp mới nhận `''`.
 * Sửa kết quả chạy thử đã ghi: SYS-02 kèm đường dẫn (mục 3.2: không sửa, không xóa).
 */
export function s8Writes(
  read: Pick<S8Read, 'blobs'>,
  writes: readonly { readonly path: string; readonly content: string | Uint8Array }[],
): Result<CommitFile[]> {
  const out: CommitFile[] = [];
  for (const w of writes) {
    const base = read.blobs.get(w.path);
    if (base !== undefined && FILES.trials.test(w.path))
      return err('SYS-02', { field: w.path, reason: 'không sửa được sau khi ghi' });
    out.push({ path: w.path, content: w.content, baseBlobHash: base ?? '' });
  }
  return ok(out);
}
