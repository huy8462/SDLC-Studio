/**
 * Tạo CR và sửa danh sách tác động (`createCr`, `editImpact` ở mục 5.10 của DDD-00; FR-CHG-01 đến
 * 03; TSK-069). Quyền do lớp dự án kiểm (`cr.create`, `cr.editImpact`).
 *
 * `createCr` lập danh sách hệ thống bằng `previewImpact` tại đầu nhánh, lưu riêng ở `systemImpact`
 * (không sửa sau khi tạo; bộ đề tính BR-COR-24 trên danh sách này), so với danh sách người dùng gửi
 * để có dòng sửa tay. Mã CR cấp qua `.sdlc/counters.yaml` trong cùng commit với tệp CR.
 */
import { formatCounters, readCounters } from '../docstore/index.js';
import { commit, headCommit, type CommitOptions, type Repo } from '../git/index.js';
import { err, ok, timestamp, type Clock, type Result } from '../kernel/index.js';
import type { CheckOptions } from '../trace/index.js';
import { mergeImpact, previewImpact } from './impact.js';
import { crPath, type CrRecord, type ImpactLine } from './model.js';
import { crNumber, formatCr, readCrs } from './store.js';

/** Người thực hiện: phần của `Actor` mà CMP-10 cần. */
export interface CrActor {
  readonly userId: string;
  readonly displayName: string;
  readonly email: string;
}

export interface CrCallOptions extends CommitOptions {
  readonly clock: Clock;
  /** Bộ nạp mã và bộ đệm chỉ mục, như của kiểm tra truy vết. */
  readonly trace?: CheckOptions;
}

export interface CreateCrInput {
  readonly title: string;
  readonly description: string;
  readonly changedCodes: readonly string[];
  readonly impact: readonly ImpactLine[];
}

const author = (a: CrActor) => ({ name: a.displayName, email: a.email });
const MAX_ATTEMPTS = 5;

/** Mã CR có số lớn nhất giữa bộ đếm và tệp CR đang có, cộng 1. */
const nextCode = (counter: number, existing: readonly string[]): string => {
  const n = Math.max(counter, ...existing.map(crNumber), 0) + 1;
  return `CR-${String(n).padStart(2, '0')}`;
};

export async function createCr(
  repo: Repo,
  actor: CrActor,
  input: CreateCrInput,
  options: CrCallOptions,
): Promise<Result<{ cr: CrRecord; commit: string }>> {
  const title = input.title.trim();
  const description = input.description.trim();
  if (title.length < 1 || title.length > 150) return err('SYS-02', { field: 'title' });
  if (description.length < 10 || description.length > 5000) {
    return err('SYS-02', { field: 'description' });
  }
  const changedCodes = [...new Set(input.changedCodes.map((c) => c.trim()).filter(Boolean))];
  for (let attempt = 1; ; attempt += 1) {
    const head = await headCommit(repo);
    if (!head.ok) return head;
    const system = await previewImpact({ repo, commit: head.value }, changedCodes, options.trace);
    if (!system.ok) return system;
    const impact = mergeImpact(system.value, input.impact);
    if (!impact.ok) return impact;
    const [counters, crs] = await Promise.all([
      readCounters(repo, head.value),
      readCrs(repo, head.value),
    ]);
    if (!counters.ok) return counters;
    if (!crs.ok) return crs;
    const code = nextCode(
      counters.value.counters['CR'] ?? 0,
      crs.value.map((c) => c.record.code),
    );
    const cr: CrRecord = {
      code,
      title,
      description,
      changedCodes,
      createdBy: actor.userId,
      createdAt: timestamp(options.clock),
      impact: impact.value,
      systemImpact: system.value,
    };
    const done = await commit(
      repo,
      {
        files: [
          {
            path: '.sdlc/counters.yaml',
            content: formatCounters({ ...counters.value.counters, CR: crNumber(code) }),
            baseBlobHash: counters.value.blobHash,
          },
          { path: crPath(code), content: formatCr(cr), baseBlobHash: '' },
        ],
        message: `Tạo ${code}: ${title}`,
        trailers: { 'Sdlc-Action': 'cr.create', 'Sdlc-Cr': code },
        author: author(actor),
      },
      options,
    );
    if (done.ok) return ok({ cr, commit: done.value.commit });
    if (done.error.code !== 'ERR-DOC-02' || attempt >= MAX_ATTEMPTS) return done;
  }
}

/**
 * `editImpact`: thay danh sách tác động của CR còn Mới (chưa có quyết định); `systemImpact` giữ
 * nguyên. CR không có: SYS-03; CR đã có quyết định: SYS-02 (`reason: decided`).
 */
export async function editImpact(
  repo: Repo,
  actor: CrActor,
  code: string,
  impact: readonly ImpactLine[],
  options: CommitOptions = {},
): Promise<Result<{ cr: CrRecord; commit: string }>> {
  const head = await headCommit(repo);
  if (!head.ok) return head;
  const crs = await readCrs(repo, head.value);
  if (!crs.ok) return crs;
  const stored = crs.value.find((c) => c.record.code === code);
  if (stored === undefined) return err('SYS-03', { crCode: code });
  if (stored.record.decision !== undefined)
    return err('SYS-02', { crCode: code, reason: 'decided' });
  const merged = mergeImpact(stored.record.systemImpact, impact);
  if (!merged.ok) return merged;
  const cr: CrRecord = { ...stored.record, impact: merged.value };
  const done = await commit(
    repo,
    {
      files: [{ path: stored.path, content: formatCr(cr), baseBlobHash: stored.blobHash }],
      message: `Sửa danh sách tác động của ${code}`,
      trailers: { 'Sdlc-Action': 'cr.editImpact', 'Sdlc-Cr': code },
      author: author(actor),
    },
    options,
  );
  return done.ok ? ok({ cr, commit: done.value.commit }) : done;
}
