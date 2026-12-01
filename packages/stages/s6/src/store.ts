/**
 * Đọc và ghi tệp dữ liệu phần thiết kế test của giai đoạn 6 (mục 2.1, 3, 5.1, 5.2 của DDD-06;
 * TSK-105): bản ghi duyệt bộ test case `.sdlc/stages/S6/tc-approval.yaml` và bảng ngưỡng của BR
 * `docs/TEST/_data/br-thresholds.yaml`.
 *
 * Đọc: tại một commit (`readS6Data`) hoặc từ giá trị YAML đã đọc (`s6DataFrom`, dùng cho ảnh chụp
 * của bộ máy cổng). Sai lược đồ hoặc BR lặp lại là ERR-TRC-01 kèm tên tệp; chưa có bản ghi duyệt thì
 * `approval` là `undefined` (bộ test case Chưa duyệt), chưa có bảng ngưỡng thì danh sách rỗng.
 * Ghi: YAML với thứ tự khóa cố định, để đọc rồi ghi lại cho đúng văn bản đã ghi.
 */
import { Buffer } from 'node:buffer';

import { listFiles, readBlobs, type Repo } from '@sdlc-studio/core/git';
import { err, ok, parseYamlValue, stringifyYaml, type Result } from '@sdlc-studio/core/kernel';

import {
  FIELDS,
  validateBrThresholds,
  validateTcApproval,
  type BrThreshold,
  type ExpectedEdit,
  type TestCaseApproval,
} from './model.js';

export const TEST_DIR = 'docs/TEST';
export const S6_DATA_DIR = `${TEST_DIR}/_data`;
export const S6_STATE_DIR = '.sdlc/stages/S6';

export const S6_FILES = {
  approval: `${S6_STATE_DIR}/tc-approval.yaml`,
  thresholds: `${S6_DATA_DIR}/br-thresholds.yaml`,
} as const;

export type S6FileKind = keyof typeof S6_FILES;

export interface S6Data {
  /** Bản ghi duyệt; `undefined` khi bộ test case chưa được duyệt lần nào. */
  readonly approval?: TestCaseApproval;
  readonly thresholds: readonly BrThreshold[];
}

export type S6BlobHashes = Partial<Record<S6FileKind, string>>;

export const EMPTY_S6_DATA: S6Data = { thresholds: [] };

/** Dữ liệu phần thiết kế test từ giá trị YAML đã đọc theo đường dẫn. Hàm thuần. */
export function s6DataFrom(data: ReadonlyMap<string, unknown>): Result<S6Data> {
  const rawApproval = data.get(S6_FILES.approval);
  let approval: TestCaseApproval | undefined;
  if (rawApproval !== undefined) {
    const a = validateTcApproval(rawApproval, { file: S6_FILES.approval });
    if (!a.ok) return a;
    approval = a.value;
  }
  const thresholds = validateBrThresholds(data.get(S6_FILES.thresholds) ?? { items: [] }, {
    file: S6_FILES.thresholds,
  });
  if (!thresholds.ok) return thresholds;
  const seen = new Set<string>();
  for (const t of thresholds.value.items) {
    if (seen.has(t.br))
      return err('ERR-TRC-01', {
        file: S6_FILES.thresholds,
        path: '/items',
        reason: `${t.br} lặp lại`,
      });
    seen.add(t.br);
  }
  return ok({ ...(approval ? { approval } : {}), thresholds: thresholds.value.items });
}

export interface S6Read {
  readonly data: S6Data;
  readonly blobs: S6BlobHashes;
}

/** Dữ liệu phần thiết kế test tại `commitRef`, kèm mã băm blob của tệp có mặt (để ghi có điều kiện). */
export async function readS6Data(repo: Repo, commitRef: string): Promise<Result<S6Read>> {
  const kinds = Object.keys(S6_FILES) as S6FileKind[];
  const listed = await listFiles(
    repo,
    commitRef,
    kinds.map((k) => S6_FILES[k]),
  );
  if (!listed.ok) return listed;
  const present = kinds.flatMap((k) => {
    const e = listed.value.find((f) => f.path === S6_FILES[k]);
    return e ? [{ path: S6_FILES[k], kind: k, blobHash: e.blobHash }] : [];
  });
  const read = await readBlobs(
    repo,
    present.map((p) => p.blobHash),
  );
  if (!read.ok) return read;
  const values = new Map<string, unknown>();
  const blobs: S6BlobHashes = {};
  for (const [i, p] of present.entries()) {
    const v = parseYamlValue(Buffer.from(read.value[i] ?? []).toString('utf8'), p.path);
    if (!v.ok) return v;
    values.set(p.path, v.value);
    blobs[p.kind] = p.blobHash;
  }
  const data = s6DataFrom(values);
  return data.ok ? ok({ data: data.value, blobs }) : data;
}

function ordered(value: object, fields: readonly string[]): Record<string, unknown> {
  const v = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const f of fields) if (v[f] !== undefined) out[f] = v[f];
  return out;
}

/** Nội dung `tc-approval.yaml`. */
export function formatTcApproval(a: TestCaseApproval): string {
  return stringifyYaml({
    ...ordered(a, FIELDS.TestCaseApproval),
    expectedEdits: a.expectedEdits.map((e) => ordered(e, FIELDS.ExpectedEdit)),
  });
}

/** Nội dung `br-thresholds.yaml`. */
export function formatBrThresholds(items: readonly BrThreshold[]): string {
  return stringifyYaml({ items: items.map((t) => ordered(t, FIELDS.BrThreshold)) });
}

/** Thêm một lần sửa kết quả mong đợi vào cuối lịch sử. Hàm thuần. */
export function appendExpectedEdit(a: TestCaseApproval, edit: ExpectedEdit): TestCaseApproval {
  return { ...a, expectedEdits: [...a.expectedEdits, edit] };
}

/** Ngưỡng người soạn đã sửa cho `br`, nếu có. */
export function thresholdOf(items: readonly BrThreshold[], br: string): BrThreshold | undefined {
  return items.find((t) => t.br === br);
}

/** Đặt ngưỡng của một BR: thay dòng sẵn có tại chỗ, chưa có thì thêm vào cuối. Hàm thuần. */
export function upsertThreshold(
  items: readonly BrThreshold[],
  t: BrThreshold,
): readonly BrThreshold[] {
  const i = items.findIndex((x) => x.br === t.br);
  return i < 0 ? [...items, t] : items.map((x, j) => (j === i ? t : x));
}

/** Tệp cho lời gọi `commit` của lõi. */
export function s6File(
  kind: S6FileKind,
  content: string,
  baseBlobHash?: string,
): { path: string; content: string; baseBlobHash?: string } {
  return {
    path: S6_FILES[kind],
    content,
    ...(baseBlobHash === undefined ? {} : { baseBlobHash }),
  };
}
