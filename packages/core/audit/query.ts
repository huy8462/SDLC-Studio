/**
 * Tra cứu bản ghi lưu vết (điểm cuối `listAudit`, mục 7 của DDD tổng quan: nhận khoảng thời gian
 * để giới hạn) và kiểm lịch sử lưu vết cho `sdlc doctor` (mục 9 của DDD tổng quan).
 */
import { git, listFiles, readBlobs, type Repo } from '../git/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import { AUDIT_DIR, type AuditRecord } from './audit.js';

export interface AuditQuery {
  /** Ngày đầu, dạng `YYYY-MM-DD` theo giờ UTC, tính cả ngày đó. */
  readonly from?: string;
  /** Ngày cuối, dạng `YYYY-MM-DD` theo giờ UTC, tính cả ngày đó. */
  readonly to?: string;
  /** Chỉ lấy một thao tác. */
  readonly action?: string;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_FILE = /^\.sdlc\/audit\/(\d{4}-\d{2})\.jsonl$/;

function validDate(d: string): boolean {
  return DATE.test(d) && !Number.isNaN(new Date(`${d}T00:00:00Z`).getTime());
}

/**
 * Bản ghi lưu vết của repo tại `commit`, lọc theo khoảng ngày và thao tác, theo thứ tự thời gian.
 * Chỉ đọc các tệp tháng giao với khoảng. Ngày sai dạng: SYS-02; dòng hỏng: ERR-TRC-01 kèm tệp và
 * dòng.
 */
export async function listAudit(
  repo: Repo,
  query: AuditQuery = {},
  commit = 'HEAD',
): Promise<Result<AuditRecord[]>> {
  for (const [field, value] of [
    ['from', query.from],
    ['to', query.to],
  ] as const) {
    if (value !== undefined && !validDate(value)) return err('SYS-02', { field, value });
  }
  const files = await listFiles(repo, commit, [AUDIT_DIR]);
  if (!files.ok) return files;
  const fromMonth = query.from?.slice(0, 7);
  const toMonth = query.to?.slice(0, 7);
  const months = files.value.filter((f) => {
    const month = MONTH_FILE.exec(f.path)?.[1];
    if (month === undefined) return false;
    return (
      (fromMonth === undefined || month >= fromMonth) && (toMonth === undefined || month <= toMonth)
    );
  });
  const blobs = await readBlobs(
    repo,
    months.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  const out: AuditRecord[] = [];
  for (const [n, f] of months.entries()) {
    const text = Buffer.from(blobs.value[n] ?? new Uint8Array()).toString('utf8');
    const lines = text.split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i]?.trim() ?? '';
      if (line === '') continue;
      let record: AuditRecord;
      try {
        record = JSON.parse(line) as AuditRecord;
      } catch (e) {
        return err('ERR-TRC-01', { file: f.path, line: i + 1, reason: 'JSON' }, e);
      }
      const day = typeof record.at === 'string' ? record.at.slice(0, 10) : '';
      if (query.from !== undefined && day < query.from) continue;
      if (query.to !== undefined && day > query.to) continue;
      if (query.action !== undefined && record.action !== query.action) continue;
      out.push(record);
    }
  }
  // Sắp ổn định theo thời điểm; cùng thời điểm thì giữ thứ tự ghi.
  return ok(
    out
      .map((r, i) => ({ r, i }))
      .sort((a, b) => (a.r.at < b.r.at ? -1 : a.r.at > b.r.at ? 1 : a.i - b.i))
      .map((x) => x.r),
  );
}

/** Kết quả kiểm lịch sử lưu vết: tệp có dòng bị sửa hoặc xóa trong lịch sử git. */
export interface AuditHistoryCheck {
  readonly ok: boolean;
  readonly files: readonly string[];
}

/**
 * Kiểm lịch sử git của `.sdlc/audit`: bản ghi chỉ được ghi thêm, nên mọi dòng bị bỏ đi trong một
 * commit (dòng bắt đầu bằng `-` trong khác biệt) là dấu hiệu bản ghi bị sửa hoặc xóa.
 */
export async function checkAuditHistory(
  repo: Repo,
  ref = 'HEAD',
): Promise<Result<AuditHistoryCheck>> {
  const head = await git(repo.root, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]);
  if (!head.ok) return ok({ ok: true, files: [] }); // Repo chưa có commit.
  const out = await git(repo.root, [
    'log',
    '--format=',
    '-p',
    '--no-color',
    '--no-ext-diff',
    '--no-renames',
    '-U0',
    ref,
    '--',
    AUDIT_DIR,
  ]);
  if (!out.ok) return out;
  const files = new Set<string>();
  let current = '';
  for (const line of out.value.toString('utf8').split('\n')) {
    const header = /^diff --git a\/(.+) b\/(.+)$/.exec(line);
    if (header) {
      current = header[1] ?? '';
      continue;
    }
    if (line.startsWith('---') || line.startsWith('+++')) continue;
    if (line.startsWith('-') && current !== '') files.add(current);
  }
  return ok({ ok: files.size === 0, files: [...files].sort() });
}
