/**
 * Lưu một mục của tài liệu (FR-DOC-03; `saveSection` ở mục 5.1 của DDD-00).
 *
 * Mốc M0.2 thực hiện các bước 2, 4, 5, 6 của thiết kế. Bước 1 (kiểm quyền, CMP-05), bước 3 (tài
 * liệu Đã ký, CMP-04) và bước 7 (gọi `checkTrace`, do nơi gọi làm để CMP-01 không phụ thuộc
 * ngược vào CMP-03) thuộc các TSK sau.
 */
import { commit, headCommit, readFileAt, type CommitOptions, type Repo } from '../git/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import { parseCode } from './code-kinds.js';
import { readCounters, type Actor } from './codes.js';
import type { DocLanguage } from './doc-types.js';
import { parseDocument } from './parse.js';
import { loadDocumentFiles } from './store.js';

/**
 * Kiểm tra riêng của gói giai đoạn trên toàn văn tệp sau khi thay mục, trước khi commit (DDD-08 mục 5.1:
 * `saveSection` trên tài liệu vận hành từ chối khi có ERR-S8-06 hoặc ERR-S8-08; TSK-170). Lỗi thì không
 * commit và trả đúng lỗi đó. Hàm thuần; lõi không biết gói nào đăng ký (ADR-011).
 */
export type SaveGuard = (path: string, text: string) => Result<void>;

export interface SaveOptions extends CommitOptions {
  /** Ngôn ngữ của bản được sửa. Mặc định `vi`. */
  readonly language?: DocLanguage;
  /** Dòng cuối thêm vào thông điệp commit, ví dụ `Sdlc-Cr`. */
  readonly trailers?: Readonly<Record<string, string>>;
  /** Kiểm tra của gói giai đoạn trước khi commit. */
  readonly guards?: readonly SaveGuard[];
}

export interface SaveOutput {
  readonly commit: string;
  /** `false` khi nội dung gửi vào trùng nội dung đang có nên không tạo commit. */
  readonly created: boolean;
  /** Mã băm của mục sau khi lưu; dùng làm `baseHash` cho lần lưu kế tiếp. */
  readonly hash: string;
}

/** Thay các dòng `lineStart..lineEnd` (đếm từ 1) của `text` bằng `content`. */
export function replaceLines(
  text: string,
  lineStart: number,
  lineEnd: number,
  content: string,
): string {
  const lines = text.split('\n');
  if (lines[lines.length - 1] === '') lines.pop();
  const body = content.replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n');
  const tail = lines.slice(lineEnd);
  // Giữ một dòng trống giữa mục vừa thay và phần đứng sau nó.
  const next = [
    ...lines.slice(0, lineStart - 1),
    ...body,
    ...(tail.length > 0 ? [''] : []),
    ...tail,
  ];
  return next.join('\n') + '\n';
}

/**
 * Thay nội dung đúng một mục trong tệp nguồn và tạo đúng một commit ghi người sửa.
 *
 * - Mã băm hiện tại của mục khác `baseHash`: ERR-DOC-02, không commit.
 * - Tệp sau khi thay không đọc được: ERR-TRC-01, không ghi.
 * - Mã khai báo cũ biến mất, hoặc mã khai báo mới chưa được cấp qua `allocateCode`: ERR-DOC-04.
 */
export async function saveSection(
  repo: Repo,
  actor: Actor,
  docId: string,
  sectionId: string,
  content: string,
  baseHash: string,
  options: SaveOptions = {},
): Promise<Result<SaveOutput>> {
  const language = options.language ?? 'vi';
  const head = await headCommit(repo);
  if (!head.ok) return head;
  const files = await loadDocumentFiles({ repo, commit: head.value });
  if (!files.ok) return files;
  const file = files.value.find((f) => f.meta.id === docId && f.meta.language === language);
  if (!file) return err('SYS-03', { docId, language });
  const section = file.parsed.sections.find((s) => s.id === sectionId);
  if (!section) return err('SYS-03', { docId, sectionId });
  if (section.hash !== baseHash) return err('ERR-DOC-02', { file: file.path });

  const current = await readFileAt(repo, head.value, file.path);
  if (!current.ok) return current;
  const text = replaceLines(current.value.content, section.lineStart, section.lineEnd, content);
  const parsed = parseDocument(file.path, Buffer.from(text, 'utf8'));
  if (!parsed.ok) return parsed;

  const before = new Set(file.parsed.declarations.map((d) => d.code));
  const after = new Set(parsed.value.declarations.map((d) => d.code));
  const lost = [...before].find((code) => !after.has(code));
  if (lost !== undefined) return err('ERR-DOC-04', { code: lost });
  const added = [...after].filter((code) => !before.has(code));
  if (added.length > 0) {
    const counters = await readCounters(repo, head.value);
    if (!counters.ok) return counters;
    const unallocated = added.find((code) => {
      const parts = parseCode(code);
      return !parts || parts.number > (counters.value.counters[parts.counterKey] ?? 0);
    });
    if (unallocated !== undefined) return err('ERR-DOC-04', { code: unallocated });
  }

  for (const guard of options.guards ?? []) {
    const g = guard(file.path, text);
    if (!g.ok) return g;
  }

  const done = await commit(
    repo,
    {
      files: [{ path: file.path, content: text, baseBlobHash: file.blobHash }],
      message: `Lưu mục ${sectionId} của ${docId}`,
      trailers: { ...options.trailers, 'Sdlc-Action': 'document.save' },
      author: actor,
    },
    options,
  );
  if (!done.ok) return done;
  const saved = parsed.value.sections.find((s) => s.lineStart === section.lineStart);
  return ok({ ...done.value, hash: saved?.hash ?? '' });
}
