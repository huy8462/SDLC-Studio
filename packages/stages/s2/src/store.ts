/**
 * Đọc và ghi tệp dữ liệu của giai đoạn 2 (mục 2.1, mục 3 của DDD-02; TSK-082).
 *
 * Đọc: tại một commit (`readS2Data`) hoặc từ ảnh chụp của bộ máy cổng (`s2DataFrom`). Sai lược đồ
 * hoặc số thứ tự lặp lại là ERR-TRC-01 kèm tên tệp; tệp chưa có thì danh sách rỗng. Trạng thái duyệt
 * danh sách chức năng là giá trị tính: Đã duyệt khi `listHash` bằng SHA-256 của `functions.yaml`.
 */
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';

import { OPEN_ITEM_FIELDS, openItemsFromValue } from '@sdlc-studio/core/docstore';
import { listFiles, readBlobs, type Repo } from '@sdlc-studio/core/git';
import { err, ok, parseYamlValue, stringifyYaml, type Result } from '@sdlc-studio/core/kernel';

import {
  FIELDS,
  validateApproval,
  validateExamples,
  validateFunctions,
  validateReviewLines,
  type BrdReviewLine,
  type FunctionItem,
  type FunctionListApproval,
  type NumericExample,
  type OpenItem,
} from './model.js';

export const S2_DATA_DIR = 'docs/SRS/_data';
export const S2_STATE_DIR = '.sdlc/stages/S2';
export const APPROVAL_PATH = `${S2_STATE_DIR}/function-approval.yaml`;

export const S2_FILES = {
  brdReview: `${S2_DATA_DIR}/brd-review.yaml`,
  functions: `${S2_DATA_DIR}/functions.yaml`,
  examples: `${S2_DATA_DIR}/examples.yaml`,
  openItems: `${S2_DATA_DIR}/open-items.yaml`,
} as const;

export type S2FileKind = keyof typeof S2_FILES;

export interface S2Data {
  readonly brdReview: readonly BrdReviewLine[];
  readonly functions: readonly FunctionItem[];
  readonly examples: readonly NumericExample[];
  readonly openItems: readonly OpenItem[];
}

export type S2BlobHashes = Partial<Record<S2FileKind, string>>;

export const EMPTY_S2_DATA: S2Data = { brdReview: [], functions: [], examples: [], openItems: [] };

/** SHA-256 của nội dung `functions.yaml` (dấu nội dung của lần duyệt). */
export function listHash(content: string | Uint8Array): string {
  return createHash('sha256').update(content).digest('hex');
}

/** Danh sách đã duyệt khi bản ghi duyệt có và `listHash` khớp nội dung hiện tại. */
export function isApproved(
  approval: FunctionListApproval | undefined,
  functionsContent: string | Uint8Array | undefined,
): boolean {
  return (
    approval !== undefined &&
    functionsContent !== undefined &&
    approval.listHash === listHash(functionsContent)
  );
}

function unique<T>(
  file: string,
  items: readonly T[],
  key: (x: T) => number | string,
): Result<void> {
  const seen = new Set<number | string>();
  for (const x of items) {
    const k = key(x);
    if (seen.has(k)) return err('ERR-TRC-01', { file, path: '/items', reason: `số ${k} lặp lại` });
    seen.add(k);
  }
  return ok(undefined);
}

/** Dữ liệu giai đoạn 2 từ giá trị YAML đã đọc theo đường dẫn. Hàm thuần. */
export function s2DataFrom(data: ReadonlyMap<string, unknown>): Result<S2Data> {
  const empty = { items: [] };
  const review = validateReviewLines(data.get(S2_FILES.brdReview) ?? empty, {
    file: S2_FILES.brdReview,
  });
  if (!review.ok) return review;
  const u1 = unique(S2_FILES.brdReview, review.value.items, (x) => x.id);
  if (!u1.ok) return u1;
  const functions = validateFunctions(data.get(S2_FILES.functions) ?? empty, {
    file: S2_FILES.functions,
  });
  if (!functions.ok) return functions;
  const u2 = unique(S2_FILES.functions, functions.value.items, (x) => x.no);
  if (!u2.ok) return u2;
  const examples = validateExamples(data.get(S2_FILES.examples) ?? empty, {
    file: S2_FILES.examples,
  });
  if (!examples.ok) return examples;
  const openItems = openItemsFromValue(data.get(S2_FILES.openItems), S2_FILES.openItems);
  if (!openItems.ok) return openItems;
  return ok({
    brdReview: review.value.items,
    functions: functions.value.items,
    examples: examples.value.items,
    openItems: openItems.value,
  });
}

export interface S2Read {
  readonly data: S2Data;
  readonly blobs: S2BlobHashes;
  /** Nội dung `functions.yaml` (để tính trạng thái duyệt). */
  readonly functionsText?: string;
  readonly approval?: FunctionListApproval;
  readonly approvalBlob?: string;
}

/** Dữ liệu giai đoạn 2 và bản ghi duyệt danh sách chức năng tại `commitRef`. */
export async function readS2Data(repo: Repo, commitRef: string): Promise<Result<S2Read>> {
  const listed = await listFiles(repo, commitRef, [S2_DATA_DIR, S2_STATE_DIR]);
  if (!listed.ok) return listed;
  const kinds = Object.keys(S2_FILES) as S2FileKind[];
  const present: { path: string; kind: S2FileKind | 'approval'; blobHash: string }[] =
    kinds.flatMap((k) => {
      const e = listed.value.find((f) => f.path === S2_FILES[k]);
      return e ? [{ path: S2_FILES[k], kind: k, blobHash: e.blobHash }] : [];
    });
  const approvalEntry = listed.value.find((f) => f.path === APPROVAL_PATH);
  if (approvalEntry) {
    present.push({ path: APPROVAL_PATH, kind: 'approval', blobHash: approvalEntry.blobHash });
  }
  const read = await readBlobs(
    repo,
    present.map((p) => p.blobHash),
  );
  if (!read.ok) return read;
  const values = new Map<string, unknown>();
  const blobs: S2BlobHashes = {};
  let functionsText: string | undefined;
  let approval: FunctionListApproval | undefined;
  for (const [i, p] of present.entries()) {
    const content = Buffer.from(read.value[i] ?? []).toString('utf8');
    const v = parseYamlValue(content, p.path);
    if (!v.ok) return v;
    if (p.kind === 'approval') {
      const a = validateApproval(v.value, { file: APPROVAL_PATH });
      if (!a.ok) return a;
      approval = a.value;
      continue;
    }
    values.set(p.path, v.value);
    blobs[p.kind] = p.blobHash;
    if (p.kind === 'functions') functionsText = content;
  }
  const data = s2DataFrom(values);
  if (!data.ok) return data;
  return ok({
    data: data.value,
    blobs,
    ...(functionsText === undefined ? {} : { functionsText }),
    ...(approval && approvalEntry ? { approval, approvalBlob: approvalEntry.blobHash } : {}),
  });
}

function ordered(value: object, fields: readonly string[]): Record<string, unknown> {
  const v = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const f of fields) if (v[f] !== undefined) out[f] = v[f];
  return out;
}

const KIND_FIELDS: Record<S2FileKind, readonly string[]> = {
  brdReview: FIELDS.BrdReviewLine,
  functions: FIELDS.FunctionItem,
  examples: FIELDS.NumericExample,
  openItems: OPEN_ITEM_FIELDS,
};

/** Nội dung một tệp dữ liệu giai đoạn 2, thứ tự khóa cố định. */
export function formatS2File<K extends S2FileKind>(kind: K, value: S2Data[K]): string {
  return stringifyYaml({
    items: (value as readonly object[]).map((x) => ordered(x, KIND_FIELDS[kind])),
  });
}

/** Tệp cho lời gọi `commit` của lõi. */
export function s2File<K extends S2FileKind>(
  kind: K,
  value: S2Data[K],
  baseBlobHash?: string,
): { path: string; content: string; baseBlobHash?: string } {
  return {
    path: S2_FILES[kind],
    content: formatS2File(kind, value),
    ...(baseBlobHash === undefined ? {} : { baseBlobHash }),
  };
}

export function formatApproval(a: FunctionListApproval): string {
  return stringifyYaml(ordered(a, FIELDS.FunctionListApproval));
}
