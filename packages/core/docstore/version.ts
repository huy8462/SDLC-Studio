/**
 * Phiên bản M.n và bảng ghi nhận thay đổi (FR-DOC-07; `bumpVersion` ở mục 5.1 của DDD-00; mục 3.7
 * của DDD tổng quan; TSK-034).
 *
 * Số phiên bản tăng khi nộp vào cổng, không tăng khi ký. Chỉ bộ máy cổng (CMP-04) gọi
 * `bumpVersion`. Bản gốc và bản dịch của một tài liệu luôn cùng số (BR-COR-08).
 */
import { commit, headCommit, readFileAt, type CommitOptions, type Repo } from '../git/index.js';
import { err, ok, type Clock, type Result } from '../kernel/index.js';
import type { Actor } from './codes.js';
import type { ParsedDocument } from './model.js';
import { loadDocumentFiles, type DocumentFile } from './store.js';

/** `minor`: tăng phần n (0.1 lên 0.2); `major`: bản chính, tăng M và đặt n về 0 (1.3 lên 2.0). */
export type BumpKind = 'minor' | 'major';

const VERSION = /^(\d+)\.(\d+)$/;

/** Phiên bản kế tiếp. Chuỗi sai dạng M.n là lỗi lập trình nên ném ngoại lệ. */
export function nextVersion(version: string, kind: BumpKind): string {
  const m = VERSION.exec(version);
  if (!m) throw new TypeError(`Phiên bản không đúng dạng M.n: ${version}`);
  const major = Number(m[1]);
  const minor = Number(m[2]);
  return kind === 'major' ? `${major + 1}.0` : `${major}.${minor + 1}`;
}

/** So hai phiên bản M.n: âm khi `a` cũ hơn `b`. */
export function compareVersions(a: string, b: string): number {
  const pa = VERSION.exec(a);
  const pb = VERSION.exec(b);
  if (!pa || !pb) return a < b ? -1 : a > b ? 1 : 0;
  return Number(pa[1]) - Number(pb[1]) || Number(pa[2]) - Number(pb[2]);
}

/** Ngày theo dạng của bảng ghi nhận thay đổi, ví dụ `30/11/2026` (giờ địa phương của máy). */
export function changelogDate(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${date.getFullYear()}`;
}

/** Nội dung một dòng mới của bảng ghi nhận thay đổi (5 cột chữ; cột phiên bản do hàm điền). */
export interface ChangelogEntry {
  readonly date: string;
  readonly location: string;
  readonly description: string;
  readonly reason: string;
}

function cell(text: string): string {
  return text.replace(/\r?\n/g, ' ').replaceAll('|', '\\|').trim();
}

/**
 * Văn bản tệp sau khi đặt `version` mới ở phần đầu YAML và thêm một dòng vào cuối bảng ghi nhận
 * thay đổi. Tệp không có bảng thì chỉ đổi `version` (CHK-COR-08 sẽ báo). Hàm thuần.
 */
export function applyBump(
  text: string,
  parsed: Pick<ParsedDocument, 'changelog'>,
  oldVersion: string,
  newVersion: string,
  entry: ChangelogEntry,
): string {
  const lines = text.split('\n');
  // Phần đầu YAML: từ dòng 1 (---) tới dòng --- kế tiếp.
  const end = lines.indexOf('---', 1);
  for (let i = 1; i < end; i += 1) {
    if (/^version:\s*/.test(lines[i] ?? '')) {
      lines[i] = `version: "${newVersion}"`;
      break;
    }
  }
  const last = parsed.changelog[parsed.changelog.length - 1];
  if (last !== undefined) {
    const row = `| ${[oldVersion, entry.date, entry.location, entry.description, entry.reason, newVersion].map(cell).join(' | ')} |`;
    lines.splice(last.line, 0, row);
  }
  return lines.join('\n');
}

export interface BumpInput {
  readonly docIds: readonly string[];
  readonly kind: BumpKind;
  readonly entry: Omit<ChangelogEntry, 'date'>;
}

export interface BumpOptions extends CommitOptions {
  readonly clock: Clock;
  readonly trailers?: Readonly<Record<string, string>>;
}

export interface BumpOutput {
  readonly commit: string;
  /** Phiên bản cũ và mới theo mã tài liệu. */
  readonly versions: Readonly<Record<string, { readonly from: string; readonly to: string }>>;
}

/**
 * Tăng phiên bản của các tài liệu `docIds` (cả bản gốc và bản dịch) và thêm dòng bảng ghi nhận
 * thay đổi, trong đúng một commit `gate.bump`. Phiên bản mới tính từ bản gốc. Tài liệu không có
 * thì SYS-03.
 */
export async function bumpVersion(
  repo: Repo,
  actor: Actor,
  input: BumpInput,
  options: BumpOptions,
): Promise<Result<BumpOutput>> {
  const head = await headCommit(repo);
  if (!head.ok) return head;
  const files = await loadDocumentFiles({ repo, commit: head.value });
  if (!files.ok) return files;
  const date = changelogDate(options.clock.now());
  const writes: { path: string; content: string; baseBlobHash: string }[] = [];
  const versions: Record<string, { from: string; to: string }> = {};
  for (const docId of input.docIds) {
    const group = files.value.filter((f) => f.meta.id === docId);
    const source: DocumentFile | undefined = group.find((f) => !f.meta.translationOf) ?? group[0];
    if (source === undefined) return err('SYS-03', { docId });
    const from = source.meta.version;
    const to = nextVersion(from, input.kind);
    versions[docId] = { from, to };
    for (const f of group) {
      const current = await readFileAt(repo, head.value, f.path);
      if (!current.ok) return current;
      writes.push({
        path: f.path,
        content: applyBump(current.value.content, f.parsed, f.meta.version, to, {
          ...input.entry,
          date,
        }),
        baseBlobHash: f.blobHash,
      });
    }
  }
  const summary = Object.entries(versions)
    .map(([id, v]) => `${id} ${v.from} lên ${v.to}`)
    .join(', ');
  const done = await commit(
    repo,
    {
      files: writes,
      message: `Tăng phiên bản khi nộp: ${summary}`,
      trailers: { ...options.trailers, 'Sdlc-Action': 'gate.bump' },
      author: actor,
    },
    options,
  );
  if (!done.ok) return done;
  return ok({ commit: done.value.commit, versions });
}
