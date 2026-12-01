/**
 * Đọc và ghi tệp dữ liệu của giai đoạn 3 (mục 2.1, mục 3 của DDD-03; TSK-090).
 *
 * Đọc: tại một commit (`readS3Data`) hoặc từ ảnh chụp của bộ máy cổng (`s3DataFrom`). Sai lược đồ là
 * ERR-TRC-01 kèm tên tệp; tệp chưa có thì danh sách rỗng (quy tắc gán chưa có là `undefined`).
 * Ghi: nội dung YAML với thứ tự khóa cố định, để hai lần lưu cùng dữ liệu cho cùng tệp.
 */
import { Buffer } from 'node:buffer';

import { OPEN_ITEM_FIELDS, openItemsFromValue } from '@sdlc-studio/core/docstore';
import { listFiles, readBlobs, type Repo } from '@sdlc-studio/core/git';
import { err, ok, parseYamlValue, stringifyYaml, type Result } from '@sdlc-studio/core/kernel';

import {
  FIELDS,
  validateConstraints,
  validateOptions,
  validateRules,
  type ArchDecision,
  type ArchOption,
  type AssignmentRules,
  type OpenItem,
  type TechConstraint,
} from './model.js';

export const TSD_DIR = 'docs/TSD';
export const DDD_DIR = 'docs/DDD';
export const S3_DATA_DIR = `${TSD_DIR}/_data`;
export const DDD_DATA_DIR = `${DDD_DIR}/_data`;

export const S3_FILES = {
  constraints: `${S3_DATA_DIR}/constraints.yaml`,
  options: `${S3_DATA_DIR}/options.yaml`,
  rules: `${S3_DATA_DIR}/assignment-rules.yaml`,
  openItems: `${S3_DATA_DIR}/open-items.yaml`,
} as const;

export type S3FileKind = keyof typeof S3_FILES;

export interface S3Data {
  readonly constraints: readonly TechConstraint[];
  readonly decisions: readonly ArchDecision[];
  readonly options: readonly ArchOption[];
  readonly rules?: AssignmentRules;
  readonly openItems: readonly OpenItem[];
}

export type S3BlobHashes = Partial<Record<S3FileKind, string>>;

export const EMPTY_S3_DATA: S3Data = {
  constraints: [],
  decisions: [],
  options: [],
  openItems: [],
};

/** Tên đã chuẩn hóa để so sánh: bỏ khoảng trắng thừa, không phân biệt hoa thường (mục 5.1). */
export function normName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi');
}

/** Dữ liệu giai đoạn 3 từ giá trị YAML đã đọc theo đường dẫn. Hàm thuần. */
export function s3DataFrom(data: ReadonlyMap<string, unknown>): Result<S3Data> {
  const constraints = validateConstraints(data.get(S3_FILES.constraints) ?? { items: [] }, {
    file: S3_FILES.constraints,
  });
  if (!constraints.ok) return constraints;
  const options = validateOptions(data.get(S3_FILES.options) ?? { items: [] }, {
    file: S3_FILES.options,
  });
  if (!options.ok) return options;
  const keys = new Set<string>();
  for (const d of options.value.decisions ?? []) {
    if (keys.has(d.key))
      return err('ERR-TRC-01', {
        file: S3_FILES.options,
        path: '/decisions',
        reason: `khóa ${d.key} lặp lại`,
      });
    keys.add(d.key);
  }
  const chosen = new Set<string>();
  for (const o of options.value.items) {
    if (!o.chosen) continue;
    if (chosen.has(o.decisionKey))
      return err('ERR-TRC-01', {
        file: S3_FILES.options,
        path: '/items',
        reason: `quyết định ${o.decisionKey} có hơn một phương án được chọn`,
      });
    chosen.add(o.decisionKey);
  }
  const rawRules = data.get(S3_FILES.rules);
  let rules: AssignmentRules | undefined;
  if (rawRules !== undefined) {
    const r = validateRules(rawRules, { file: S3_FILES.rules });
    if (!r.ok) return r;
    rules = r.value;
  }
  const openItems = openItemsFromValue(data.get(S3_FILES.openItems), S3_FILES.openItems);
  if (!openItems.ok) return openItems;
  return ok({
    constraints: constraints.value.items,
    decisions: options.value.decisions ?? [],
    options: options.value.items,
    ...(rules ? { rules } : {}),
    openItems: openItems.value,
  });
}

export interface S3Read {
  readonly data: S3Data;
  readonly blobs: S3BlobHashes;
}

/** Dữ liệu giai đoạn 3 tại `commitRef`. */
export async function readS3Data(repo: Repo, commitRef: string): Promise<Result<S3Read>> {
  const listed = await listFiles(repo, commitRef, [S3_DATA_DIR]);
  if (!listed.ok) return listed;
  const kinds = Object.keys(S3_FILES) as S3FileKind[];
  const present = kinds.flatMap((k) => {
    const e = listed.value.find((f) => f.path === S3_FILES[k]);
    return e ? [{ path: S3_FILES[k], kind: k, blobHash: e.blobHash }] : [];
  });
  const read = await readBlobs(
    repo,
    present.map((p) => p.blobHash),
  );
  if (!read.ok) return read;
  const values = new Map<string, unknown>();
  const blobs: S3BlobHashes = {};
  for (const [i, p] of present.entries()) {
    const v = parseYamlValue(Buffer.from(read.value[i] ?? []).toString('utf8'), p.path);
    if (!v.ok) return v;
    values.set(p.path, v.value);
    blobs[p.kind] = p.blobHash;
  }
  const data = s3DataFrom(values);
  return data.ok ? ok({ data: data.value, blobs }) : data;
}

function ordered(value: object, fields: readonly string[]): Record<string, unknown> {
  const v = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const f of fields) if (v[f] !== undefined) out[f] = v[f];
  return out;
}

const option = (o: ArchOption) => ({
  ...ordered(o, FIELDS.ArchOption),
  ratings: o.ratings.map((r) => ordered(r, FIELDS.NfrRating)),
});

/** Nội dung `constraints.yaml`. */
export function formatConstraints(items: readonly TechConstraint[]): string {
  return stringifyYaml({ items: items.map((c) => ordered(c, FIELDS.TechConstraint)) });
}

/** Nội dung `options.yaml`. */
export function formatOptions(
  decisions: readonly ArchDecision[],
  items: readonly ArchOption[],
): string {
  return stringifyYaml({
    ...(decisions.length > 0
      ? { decisions: decisions.map((d) => ordered(d, FIELDS.ArchDecision)) }
      : {}),
    items: items.map(option),
  });
}

/** Nội dung `assignment-rules.yaml`. */
export function formatRules(rules: AssignmentRules): string {
  return stringifyYaml({
    defaults: rules.defaults.map((r) => ordered(r, ['group', 'cmps'])),
    overrides: rules.overrides.map((r) => ordered(r, ['fr', 'mode', 'cmps'])),
  });
}

/** Nội dung `open-items.yaml` của TSD. */
export function formatOpenItems(items: readonly OpenItem[]): string {
  return stringifyYaml({ items: items.map((x) => ordered(x, OPEN_ITEM_FIELDS)) });
}

/** Tệp cho lời gọi `commit` của lõi. */
export function s3File(
  kind: S3FileKind,
  content: string,
  baseBlobHash?: string,
): { path: string; content: string; baseBlobHash?: string } {
  return {
    path: S3_FILES[kind],
    content,
    ...(baseBlobHash === undefined ? {} : { baseBlobHash }),
  };
}
