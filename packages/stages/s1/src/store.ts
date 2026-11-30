/**
 * Đọc và ghi tệp dữ liệu của giai đoạn 1 (mục 3 của DDD-01; TSK-076).
 *
 * Đọc: tại một commit (`readS1Data`) hoặc từ ảnh chụp của bộ máy cổng (`s1DataFrom`, giá trị YAML
 * đã đọc theo đường dẫn). Sai lược đồ hoặc số thứ tự lặp lại là ERR-TRC-01 kèm tên tệp. Tệp chưa có
 * thì danh sách rỗng (phiếu ý tưởng thì `undefined`). Ghi: `s1File` cho nội dung tệp với thứ tự khóa
 * cố định như openapi.yaml, để bên gọi đưa vào một lời gọi `commit` của lõi.
 */
import { Buffer } from 'node:buffer';

import { OPEN_ITEM_FIELDS, openItemsFromValue } from '@sdlc-studio/core/docstore';
import { listFiles, readBlobs, type Repo } from '@sdlc-studio/core/git';
import { err, ok, parseYamlValue, stringifyYaml, type Result } from '@sdlc-studio/core/kernel';

import {
  FIELDS,
  validateClaims,
  validateDataPoints,
  validateIdea,
  validateMarketReview,
  validateQuestions,
  validateSources,
  type Claim,
  type ClarifyQuestion,
  type DataPoint,
  type IdeaBrief,
  type MarketReview,
  type OpenItem,
  type Source,
} from './model.js';

export const S1_DATA_DIR = 'docs/BRD/_data';
export const ATTACHMENTS_DIR = `${S1_DATA_DIR}/attachments`;
export const S1_STATE_DIR = '.sdlc/stages/S1';
export const MARKET_REVIEW_PATH = `${S1_STATE_DIR}/market-review.yaml`;

/** Đường dẫn của từng tệp dữ liệu giai đoạn 1. */
export const S1_FILES = {
  idea: `${S1_DATA_DIR}/idea.yaml`,
  questions: `${S1_DATA_DIR}/questions.yaml`,
  sources: `${S1_DATA_DIR}/sources.yaml`,
  dataPoints: `${S1_DATA_DIR}/data-points.yaml`,
  claims: `${S1_DATA_DIR}/claims.yaml`,
  openItems: `${S1_DATA_DIR}/open-items.yaml`,
} as const;

export type S1FileKind = keyof typeof S1_FILES;

/** Dữ liệu giai đoạn 1 tại một commit. */
export interface S1Data {
  readonly idea?: IdeaBrief;
  readonly questions: readonly ClarifyQuestion[];
  readonly sources: readonly Source[];
  readonly dataPoints: readonly DataPoint[];
  readonly claims: readonly Claim[];
  readonly openItems: readonly OpenItem[];
}

/** Mã băm blob của từng tệp đã đọc, để ghi lại có kiểm (ERR-DOC-02). */
export type S1BlobHashes = Partial<Record<S1FileKind, string>>;

export const EMPTY_S1_DATA: S1Data = {
  questions: [],
  sources: [],
  dataPoints: [],
  claims: [],
  openItems: [],
};

type ListKind = Exclude<S1FileKind, 'idea' | 'openItems'>;

const LIST_VALIDATORS = {
  questions: validateQuestions,
  sources: validateSources,
  dataPoints: validateDataPoints,
  claims: validateClaims,
} as const;

/** Khóa số thứ tự của từng loại danh sách. */
const KEY: Record<ListKind, 'id' | 'no'> = {
  questions: 'id',
  sources: 'no',
  dataPoints: 'id',
  claims: 'id',
};

function parseList<K extends ListKind>(kind: K, value: unknown): Result<NonNullable<S1Data[K]>> {
  const file = S1_FILES[kind];
  const checked = LIST_VALIDATORS[kind](value ?? { items: [] }, { file });
  if (!checked.ok) return checked;
  const seen = new Set<number>();
  for (const item of checked.value.items as unknown as readonly Record<string, unknown>[]) {
    const n = item[KEY[kind]] as number;
    if (seen.has(n)) return err('ERR-TRC-01', { file, path: '/items', reason: `số ${n} lặp lại` });
    seen.add(n);
  }
  return ok(checked.value.items as unknown as NonNullable<S1Data[K]>);
}

/**
 * Dữ liệu giai đoạn 1 từ giá trị YAML đã đọc theo đường dẫn (`GateSnapshot.data`). Hàm thuần.
 */
export function s1DataFrom(data: ReadonlyMap<string, unknown>): Result<S1Data> {
  let idea: IdeaBrief | undefined;
  if (data.has(S1_FILES.idea)) {
    const v = validateIdea(data.get(S1_FILES.idea), { file: S1_FILES.idea });
    if (!v.ok) return v;
    idea = v.value;
  }
  const questions = parseList('questions', data.get(S1_FILES.questions));
  if (!questions.ok) return questions;
  const sources = parseList('sources', data.get(S1_FILES.sources));
  if (!sources.ok) return sources;
  const dataPoints = parseList('dataPoints', data.get(S1_FILES.dataPoints));
  if (!dataPoints.ok) return dataPoints;
  const claims = parseList('claims', data.get(S1_FILES.claims));
  if (!claims.ok) return claims;
  const openItems = openItemsFromValue(data.get(S1_FILES.openItems), S1_FILES.openItems);
  if (!openItems.ok) return openItems;
  return ok({
    ...(idea ? { idea } : {}),
    questions: questions.value,
    sources: sources.value,
    dataPoints: dataPoints.value,
    claims: claims.value,
    openItems: openItems.value,
  });
}

/** Dữ liệu giai đoạn 1 tại `commitRef`, kèm mã băm blob của từng tệp có mặt. */
export async function readS1Data(
  repo: Repo,
  commitRef: string,
): Promise<Result<{ data: S1Data; blobs: S1BlobHashes }>> {
  const listed = await listFiles(repo, commitRef, [S1_DATA_DIR]);
  if (!listed.ok) return listed;
  const kinds = Object.keys(S1_FILES) as S1FileKind[];
  const present = kinds.flatMap((k) => {
    const e = listed.value.find((f) => f.path === S1_FILES[k]);
    return e ? [{ kind: k, blobHash: e.blobHash }] : [];
  });
  const read = await readBlobs(
    repo,
    present.map((p) => p.blobHash),
  );
  if (!read.ok) return read;
  const values = new Map<string, unknown>();
  const blobs: S1BlobHashes = {};
  for (const [i, p] of present.entries()) {
    const path = S1_FILES[p.kind];
    const v = parseYamlValue(Buffer.from(read.value[i] ?? []).toString('utf8'), path);
    if (!v.ok) return v;
    values.set(path, v.value);
    blobs[p.kind] = p.blobHash;
  }
  const data = s1DataFrom(values);
  if (!data.ok) return data;
  return ok({ data: data.value, blobs });
}

/** Bản ghi rà soát báo cáo thị trường tại `commitRef`; chưa có thì `undefined`. */
export async function readMarketReview(
  repo: Repo,
  commitRef: string,
): Promise<Result<{ review?: MarketReview; blobHash?: string }>> {
  const listed = await listFiles(repo, commitRef, [S1_STATE_DIR]);
  if (!listed.ok) return listed;
  const entry = listed.value.find((f) => f.path === MARKET_REVIEW_PATH);
  if (!entry) return ok({});
  const read = await readBlobs(repo, [entry.blobHash]);
  if (!read.ok) return read;
  const v = parseYamlValue(Buffer.from(read.value[0] ?? []).toString('utf8'), MARKET_REVIEW_PATH);
  if (!v.ok) return v;
  const review = validateMarketReview(v.value, { file: MARKET_REVIEW_PATH });
  if (!review.ok) return review;
  return ok({ review: review.value, blobHash: entry.blobHash });
}

/** Sắp khóa của một đối tượng theo danh sách, bỏ khóa không có giá trị. */
function ordered(value: object, fields: readonly string[]): Record<string, unknown> {
  const v = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const f of fields) if (v[f] !== undefined) out[f] = v[f];
  return out;
}

/** Nội dung một tệp dữ liệu giai đoạn 1, thứ tự khóa cố định để diff dễ đọc. */
export function formatS1File<K extends S1FileKind>(
  kind: K,
  value: K extends 'idea' ? IdeaBrief : NonNullable<S1Data[K]>,
): string {
  if (kind === 'idea') return stringifyYaml(ordered(value as IdeaBrief, FIELDS.IdeaBrief));
  const fields: readonly string[] =
    kind === 'openItems'
      ? OPEN_ITEM_FIELDS
      : FIELDS[
          (
            {
              questions: 'ClarifyQuestion',
              sources: 'Source',
              dataPoints: 'DataPoint',
              claims: 'Claim',
            } as const
          )[kind as ListKind]
        ];
  return stringifyYaml({ items: (value as readonly object[]).map((x) => ordered(x, fields)) });
}

/** Tệp cho lời gọi `commit` của lõi. */
export function s1File<K extends S1FileKind>(
  kind: K,
  value: K extends 'idea' ? IdeaBrief : NonNullable<S1Data[K]>,
  baseBlobHash?: string,
): { path: string; content: string; baseBlobHash?: string } {
  return {
    path: S1_FILES[kind],
    content: formatS1File(kind, value),
    ...(baseBlobHash === undefined ? {} : { baseBlobHash }),
  };
}

/** Nội dung tệp bản ghi rà soát báo cáo thị trường. */
export function formatMarketReview(review: MarketReview): string {
  return stringifyYaml(ordered(review, ['reviewer', 'at', 'contentCommit']));
}
