/**
 * Đọc và ghi tệp CR trong repo (TSK-068; mục 5.10 của DDD-00).
 *
 * Đọc: mọi CR tại một commit, kiểm lược đồ (sai là ERR-TRC-01 kèm tên tệp) và kiểm tên tệp trùng
 * mã CR. Ghi: mỗi thao tác là một commit; tệp CR chỉ được tạo mới hoặc ghi lại khi còn đúng mã băm
 * blob lúc đọc (ghi chen ngang là ERR-DOC-02).
 */
import { Buffer } from 'node:buffer';

import { listFiles, readBlobs, type Repo } from '../git/index.js';
import { err, ok, parseYamlValue, stringifyYaml, type Result } from '../kernel/index.js';
import { CR_DIR, crPath, type CrRecord } from './model.js';
import { validateCr } from './schema.js';

/** Một CR đã đọc kèm vị trí tệp và mã băm blob (để ghi lại có kiểm). */
export interface StoredCr {
  readonly record: CrRecord;
  readonly path: string;
  readonly blobHash: string;
  /** Văn bản tệp, để bộ nạp mã tìm dòng của khóa. */
  readonly text: string;
}

const FILE = /^\.sdlc\/cr\/(CR-[0-9]{2,})\.yaml$/;

/** Phân tích một tệp CR. Hàm thuần. */
export function parseCrFile(path: string, text: string): Result<CrRecord> {
  const value = parseYamlValue(text, path);
  if (!value.ok) return value;
  const record = validateCr(value.value, { file: path });
  if (!record.ok) return record;
  const name = FILE.exec(path)?.[1];
  if (name !== record.value.code) {
    return err('ERR-TRC-01', { file: path, line: 1, reason: 'tên tệp khác mã CR' });
  }
  return record;
}

/** Mọi CR tại `commitRef`, sắp theo số của mã. Dự án chưa có CR thì danh sách rỗng. */
export async function readCrs(repo: Repo, commitRef: string): Promise<Result<StoredCr[]>> {
  const listed = await listFiles(repo, commitRef, [CR_DIR]);
  if (!listed.ok) return listed;
  const files = listed.value.filter((f) => FILE.test(f.path));
  const blobs = await readBlobs(
    repo,
    files.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  const out: StoredCr[] = [];
  for (const [i, f] of files.entries()) {
    const text = Buffer.from(blobs.value[i] ?? new Uint8Array()).toString('utf8');
    const record = parseCrFile(f.path, text);
    if (!record.ok) return record;
    out.push({ record: record.value, path: f.path, blobHash: f.blobHash, text });
  }
  out.sort((a, b) => crNumber(a.record.code) - crNumber(b.record.code));
  return ok(out);
}

/** Số của mã CR (`CR-07` là 7). */
export const crNumber = (code: string): number => Number(code.slice(3));

/** Nội dung tệp CR: thứ tự khóa cố định theo lược đồ để diff dễ đọc. */
export function formatCr(record: CrRecord): string {
  const ordered: Record<string, unknown> = {
    code: record.code,
    title: record.title,
    description: record.description,
    changedCodes: [...record.changedCodes],
    createdBy: record.createdBy,
    createdAt: record.createdAt,
    impact: record.impact,
    systemImpact: record.systemImpact,
    ...(record.decision ? { decision: record.decision } : {}),
  };
  return stringifyYaml(ordered);
}

export { crPath };
