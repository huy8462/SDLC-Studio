/**
 * Cấp mã định danh (FR-DOC-05, BR-COR-05; mục 5.1 của DDD-00).
 *
 * Số đã cấp của từng tiền tố đầy đủ (`FR-PRJ`, `BO`, `UC-4`) nằm ở `.sdlc/counters.yaml`. Số kế
 * tiếp là số lớn nhất giữa giá trị trong tệp và số lớn nhất đang được khai báo trong tài liệu, cộng
 * 1. Vì số đã cấp không giảm, mã của mục đã bỏ không bao giờ được cấp lại.
 */
import { commit, headCommit, readFileAt, type CommitOptions, type Repo } from '../git/index.js';
import { err, ok, parseYamlValue, stringifyYaml, type Result } from '../kernel/index.js';
import { formatCode, isCounterKey, parseCode } from './code-kinds.js';
import { loadDocumentFiles, type DocumentFile } from './store.js';

export const COUNTERS_PATH = '.sdlc/counters.yaml';
const HEADER =
  '# Số thứ tự lớn nhất đã cấp cho từng loại mã. SDLC Studio ghi tệp này; không sửa tay.\n';

/** Người thực hiện một thao tác ghi; thành tác giả của commit. */
export interface Actor {
  readonly name: string;
  readonly email: string;
}

export type Counters = Readonly<Record<string, number>>;

export interface CountersFile {
  readonly counters: Counters;
  /** Mã băm blob của tệp; chuỗi rỗng khi tệp chưa có. */
  readonly blobHash: string;
}

/** Đọc `.sdlc/counters.yaml` tại một commit. Chưa có tệp thì bộ đếm rỗng. */
export async function readCounters(repo: Repo, commitId: string): Promise<Result<CountersFile>> {
  const file = await readFileAt(repo, commitId, COUNTERS_PATH);
  if (!file.ok) {
    return file.error.code === 'SYS-03' ? ok({ counters: {}, blobHash: '' }) : file;
  }
  const parsed = parseYamlValue(file.value.content, COUNTERS_PATH);
  if (!parsed.ok) return parsed;
  const value = parsed.value ?? {};
  const bad =
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.entries(value).some(
      ([k, v]) => !isCounterKey(k) || !Number.isInteger(v) || (v as number) < 0,
    );
  if (bad) return err('ERR-TRC-01', { file: COUNTERS_PATH, line: 1, reason: 'bộ đếm sai dạng' });
  return ok({ counters: value as Counters, blobHash: file.value.blobHash });
}

/** Nội dung tệp bộ đếm, khóa sắp theo bảng chữ cái để kết quả không phụ thuộc thứ tự cấp. */
export function formatCounters(counters: Counters): string {
  const sorted = Object.fromEntries(
    Object.entries(counters).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
  return HEADER + stringifyYaml(sorted);
}

/** Số lớn nhất đang được khai báo trong các tài liệu cho một tiền tố đầy đủ. */
export function maxDeclared(files: readonly DocumentFile[], counterKey: string): number {
  let max = 0;
  for (const file of files) {
    for (const d of file.parsed.declarations) {
      const parts = parseCode(d.code);
      if (parts?.counterKey === counterKey && parts.number > max) max = parts.number;
    }
  }
  return max;
}

export interface AllocateOutput {
  readonly code: string;
  readonly commit: string;
}

const MAX_ATTEMPTS = 5;

/**
 * Cấp mã kế tiếp cho một tiền tố đầy đủ và ghi `.sdlc/counters.yaml` trong đúng một commit. Việc
 * ghi đi qua khóa ghi của cổng git và kiểm mã băm blob của tệp bộ đếm, nên hai lần cấp không bao
 * giờ trả cùng một mã; lần cấp bị chen ngang được làm lại.
 *
 * Tiền tố không có trong sổ loại mã, hoặc hết số theo định dạng của loại, thì trả SYS-02.
 */
export async function allocateCode(
  repo: Repo,
  actor: Actor,
  counterKey: string,
  options: CommitOptions = {},
): Promise<Result<AllocateOutput>> {
  if (!isCounterKey(counterKey)) return err('SYS-02', { field: 'prefix', value: counterKey });
  for (let attempt = 1; ; attempt += 1) {
    const head = await headCommit(repo);
    if (!head.ok) return head;
    const file = await readCounters(repo, head.value);
    if (!file.ok) return file;
    const docs = await loadDocumentFiles({ repo, commit: head.value });
    if (!docs.ok) return docs;
    const next =
      Math.max(file.value.counters[counterKey] ?? 0, maxDeclared(docs.value, counterKey)) + 1;
    const code = formatCode(counterKey, next);
    if (code === undefined) return err('SYS-02', { field: 'prefix', value: counterKey });
    const done = await commit(
      repo,
      {
        files: [
          {
            path: COUNTERS_PATH,
            content: formatCounters({ ...file.value.counters, [counterKey]: next }),
            baseBlobHash: file.value.blobHash,
          },
        ],
        message: `Cấp mã ${code}`,
        trailers: { 'Sdlc-Action': 'code.allocate' },
        author: actor,
      },
      options,
    );
    if (done.ok) return ok({ code, commit: done.value.commit });
    if (done.error.code !== 'ERR-DOC-02' || attempt >= MAX_ATTEMPTS) return done;
  }
}
