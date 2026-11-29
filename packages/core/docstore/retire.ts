/**
 * Bỏ một mục có mã (FR-DOC-06, BR-COR-05; `retireItem` ở mục 5.1 của DDD-00).
 *
 * Mục không bị xóa: dòng bảng nhận ghi chú `Không áp dụng: <lý do>` ở cột cuối, chỉ thị
 * `sdlc:item` nhận `status=na reason="..."` (mục 3.4 của DDD tổng quan). Mã vẫn chiếm chỗ nên
 * `allocateCode` không cấp lại.
 */
import { commit, headCommit, readFileAt, type CommitOptions, type Repo } from '../git/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import type { Actor } from './codes.js';
import { formatItemDirective } from './directives.js';
import type { DocLanguage } from './doc-types.js';
import { parseDocument } from './parse.js';
import { loadDocumentFiles } from './store.js';

export interface RetireOptions extends CommitOptions {
  /** Ngôn ngữ của bản được sửa. Mặc định `vi`. */
  readonly language?: DocLanguage;
}

export interface RetireOutput {
  readonly commit: string;
  /** `false` khi mã đã ở trạng thái Không áp dụng từ trước. */
  readonly created: boolean;
}

const NOTE: Readonly<Record<DocLanguage, string>> = { vi: 'Không áp dụng', en: 'Not applicable' };

/** Vị trí các dấu `|` phân ô của một dòng bảng (bỏ qua `\|`). */
function pipePositions(line: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < line.length; i += 1) {
    if (line[i] === '\\') i += 1;
    else if (line[i] === '|') out.push(i);
  }
  return out;
}

/** Thêm ghi chú vào ô cuối của một dòng bảng Markdown, giữ nguyên các ô khác. */
export function annotateLastCell(line: string, note: string): string {
  const pipes = pipePositions(line);
  const closed = /\|\s*$/.test(line);
  const end = closed ? (pipes[pipes.length - 1] ?? line.length) : line.length;
  const start = (closed ? pipes[pipes.length - 2] : pipes[pipes.length - 1]) ?? -1;
  const cell = line.slice(start + 1, end).trim();
  const text = cell === '' ? note : `${cell}; ${note}`;
  return `${line.slice(0, start + 1)} ${text} ${line.slice(end)}`.trimEnd();
}

/**
 * Đánh dấu một mã là Không áp dụng kèm lý do, trong đúng một commit. Thiếu lý do thì ERR-DOC-04;
 * mã không được khai báo trong tài liệu nào thì SYS-03.
 */
export async function retireItem(
  repo: Repo,
  actor: Actor,
  code: string,
  reason: string,
  options: RetireOptions = {},
): Promise<Result<RetireOutput>> {
  const why = reason.replace(/\s+/g, ' ').trim();
  if (why === '') return err('ERR-DOC-04', { code });
  const language = options.language ?? 'vi';
  const head = await headCommit(repo);
  if (!head.ok) return head;
  const files = await loadDocumentFiles({ repo, commit: head.value });
  if (!files.ok) return files;
  const file = files.value.find(
    (f) => f.meta.language === language && f.parsed.declarations.some((d) => d.code === code),
  );
  const declaration = file?.parsed.declarations.find((d) => d.code === code);
  if (!file || !declaration) return err('SYS-03', { code });
  if (declaration.status === 'not_applicable') return ok({ commit: head.value, created: false });

  const current = await readFileAt(repo, head.value, file.path);
  if (!current.ok) return current;
  const lines = current.value.content.split('\n');
  const at = declaration.line - 1;
  const line = lines[at] ?? '';
  lines[at] =
    declaration.via === 'item'
      ? formatItemDirective(code, why)
      : annotateLastCell(line, `${NOTE[language]}: ${why.replaceAll('|', '\\|')}`);
  const text = lines.join('\n');
  const parsed = parseDocument(file.path, Buffer.from(text, 'utf8'));
  if (!parsed.ok) return parsed;
  const retired = parsed.value.declarations.find((d) => d.code === code);
  if (retired?.status !== 'not_applicable') {
    return err('ERR-TRC-01', {
      file: file.path,
      line: declaration.line,
      reason: 'không ghi được ghi chú',
    });
  }
  const done = await commit(
    repo,
    {
      files: [{ path: file.path, content: text, baseBlobHash: file.blobHash }],
      message: `Bỏ ${code}: ${NOTE[language].toLowerCase()}`,
      trailers: { 'Sdlc-Action': 'document.retire' },
      author: actor,
    },
    options,
  );
  return done.ok ? ok({ commit: done.value.commit, created: done.value.created }) : done;
}
