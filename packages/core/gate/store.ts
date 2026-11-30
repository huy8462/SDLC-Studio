/**
 * Đọc và ghi hồ sơ cổng trong repo (TSK-041; mục 2.2 của DDD tổng quan).
 *
 * Đọc: mọi hồ sơ của một cổng tại một commit, kiểm lược đồ (sai là ERR-TRC-01 kèm tên tệp). Ghi:
 * mỗi thao tác là một commit; hồ sơ chỉ được thêm mới, ghi đè một hồ sơ đã có là lỗi lập trình và
 * ném ngoại lệ. Riêng `<seq>.resolutions.yaml` được ghi lại với dòng mới nối vào cuối.
 */
import { Buffer } from 'node:buffer';

import {
  commit,
  listFiles,
  readBlobs,
  type CommitAppend,
  type CommitAuthor,
  type CommitOptions,
  type Repo,
} from '../git/index.js';
import { ok, parseYamlValue, stringifyYaml, type Result, type Validator } from '../kernel/index.js';
import {
  gatePaths,
  type Flag,
  type ResolutionEntry,
  type ReturnRecord,
  type Review,
  type Signoff,
  type Submission,
} from './model.js';
import {
  validateResolutions,
  validateReturn,
  validateReview,
  validateSignoff,
  validateSubmission,
} from './schema.js';

/** Mọi hồ sơ của một cổng tại một commit. */
export interface GateRecords {
  readonly gate: number;
  /** Sắp theo `seq` tăng dần. */
  readonly submissions: readonly Submission[];
  readonly reviews: ReadonlyMap<number, Review>;
  readonly resolutions: ReadonlyMap<number, readonly ResolutionEntry[]>;
  readonly returns: ReadonlyMap<number, ReturnRecord>;
  /** Sắp theo lần nộp rồi vai trò ký. */
  readonly signoffs: readonly Signoff[];
}

export const EMPTY_RECORDS = (gate: number): GateRecords => ({
  gate,
  submissions: [],
  reviews: new Map(),
  resolutions: new Map(),
  returns: new Map(),
  signoffs: [],
});

function parse<T>(path: string, bytes: Uint8Array, validate: Validator<T>): Result<T> {
  const value = parseYamlValue(Buffer.from(bytes).toString('utf8'), path);
  if (!value.ok) return value;
  return validate(value.value, { file: path });
}

/** Hồ sơ của cổng `gate` tại `commit` (`HEAD`, tên nhánh hoặc mã commit). */
export async function readGateRecords(
  repo: Repo,
  commitRef: string,
  gate: number,
): Promise<Result<GateRecords>> {
  const listed = await listFiles(repo, commitRef, [
    `.sdlc/gates/G${gate}`,
    gatePaths.signoffs(gate),
  ]);
  if (!listed.ok) return listed;
  const files = listed.value.filter((f) => f.path.endsWith('.yaml'));
  const blobs = await readBlobs(
    repo,
    files.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  const submissions: Submission[] = [];
  const reviews = new Map<number, Review>();
  const resolutions = new Map<number, ResolutionEntry[]>();
  const returns = new Map<number, ReturnRecord>();
  const signoffs: Signoff[] = [];
  const subDir = `${gatePaths.submissions(gate)}/`;
  const retDir = `${gatePaths.returns(gate)}/`;
  const signDir = `${gatePaths.signoffs(gate)}/`;
  for (const [i, f] of files.entries()) {
    const bytes = blobs.value[i] ?? new Uint8Array();
    const name = f.path.slice(f.path.lastIndexOf('/') + 1);
    const seq = Number(/^(\d+)/.exec(name)?.[1] ?? NaN);
    if (f.path.startsWith(subDir)) {
      if (/^\d+\.yaml$/.test(name)) {
        const r = parse(f.path, bytes, validateSubmission);
        if (!r.ok) return r;
        submissions.push(r.value);
      } else if (/^\d+\.review\.yaml$/.test(name)) {
        const r = parse(f.path, bytes, validateReview);
        if (!r.ok) return r;
        reviews.set(seq, r.value);
      } else if (/^\d+\.resolutions\.yaml$/.test(name)) {
        const r = parse(f.path, bytes, validateResolutions);
        if (!r.ok) return r;
        resolutions.set(seq, [...r.value.resolutions]);
      }
    } else if (f.path.startsWith(retDir) && /^\d+\.yaml$/.test(name)) {
      const r = parse(f.path, bytes, validateReturn);
      if (!r.ok) return r;
      returns.set(seq, r.value);
    } else if (f.path.startsWith(signDir) && /^\d+-.+\.yaml$/.test(name)) {
      const r = parse(f.path, bytes, validateSignoff);
      if (!r.ok) return r;
      signoffs.push(r.value);
    }
  }
  submissions.sort((a, b) => a.seq - b.seq);
  signoffs.sort(
    (a, b) =>
      a.submissionSeq - b.submissionSeq ||
      (a.signRole < b.signRole ? -1 : a.signRole > b.signRole ? 1 : 0),
  );
  return ok({ gate, submissions, reviews, resolutions, returns, signoffs });
}

/** Lần nộp có `seq` lớn nhất (`sub(g)`); chưa có thì `undefined`. */
export function lastSubmission(records: GateRecords): Submission | undefined {
  return records.submissions.at(-1);
}

/** Điểm gắn cờ của lần nộp kèm cách xử lý mới nhất của từng điểm. */
export function flagsOf(records: GateRecords, seq: number): Flag[] {
  const review = records.reviews.get(seq);
  if (review === undefined) return [];
  const latest = new Map<number, ResolutionEntry>();
  for (const e of records.resolutions.get(seq) ?? []) latest.set(e.flagId, e);
  return review.flags.map((f) => {
    const r = latest.get(f.id);
    return r ? { ...f, resolution: r.resolution, resolvedBy: r.resolvedBy } : f;
  });
}

/** Một hồ sơ để ghi: đường dẫn và giá trị. */
export interface RecordWrite {
  readonly path: string;
  readonly value: unknown;
  /** Cho phép ghi lại tệp đã có; chỉ dùng cho `<seq>.resolutions.yaml`. */
  readonly replace?: boolean;
}

export interface WriteRecordsInput {
  readonly records: readonly RecordWrite[];
  /** Tệp ghi thêm cùng commit, ví dụ dòng lưu vết. */
  readonly appends?: readonly CommitAppend[];
  readonly message: string;
  readonly action: string;
  readonly author: CommitAuthor;
  readonly trailers?: Readonly<Record<string, string>>;
}

/**
 * Ghi hồ sơ cổng trong đúng một commit. Hồ sơ đã có ở đầu nhánh mà không đánh dấu `replace` thì
 * ném `TypeError`: hồ sơ cổng không được sửa (FR-GAT-11).
 */
export async function writeGateRecords(
  repo: Repo,
  input: WriteRecordsInput,
  options: CommitOptions = {},
): Promise<Result<{ commit: string }>> {
  const dirs = [...new Set(input.records.map((r) => r.path.slice(0, r.path.lastIndexOf('/'))))];
  const existing = await listFiles(repo, 'HEAD', dirs);
  if (!existing.ok) return existing;
  const have = new Set(existing.value.map((e) => e.path));
  for (const r of input.records) {
    if (have.has(r.path) && !r.replace) {
      throw new TypeError(`Hồ sơ cổng đã có, không được ghi đè: ${r.path}`);
    }
  }
  const done = await commit(
    repo,
    {
      files: input.records.map((r) => ({ path: r.path, content: stringifyYaml(r.value) })),
      ...(input.appends ? { appends: input.appends } : {}),
      message: input.message,
      trailers: { ...input.trailers, 'Sdlc-Action': input.action },
      author: input.author,
    },
    options,
  );
  return done.ok ? ok({ commit: done.value.commit }) : done;
}
