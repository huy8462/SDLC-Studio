/**
 * Mã lân cận, bao đóng tác động và tìm mã (FR-TRC-07, FR-CHG-02; mục 4.2 của DDD-00; TSK-038).
 *
 * - `neighbors(index, code)`: mã ở tầng trên và tầng dưới trực tiếp (`CodeNeighbors`).
 * - `closure(index, codes)`: đi xuống tới mọi mã phụ thuộc, đi lên một bước tới mã cha trực tiếp
 *   của các mã ban đầu; không đi xuống từ mã cha, để danh sách không lan sang nhánh khác.
 * - `searchCodes(index, q, texts)`: theo tiền tố mã, hoặc theo cụm từ trong vùng khai báo.
 */
import { loadDocumentFiles, type LoadOptions, type Snapshot } from '../docstore/index.js';
import { readBlobs } from '../git/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import { activeEntries, compareCodes, downEdges } from './matrix.js';
import type { CodeEntry, Index } from './model.js';

/** Mã và các mã nối với nó (`CodeNeighbors` ở mục 3.2 của DDD-00). */
export interface CodeNeighbors {
  readonly entry: CodeEntry;
  readonly upper: readonly CodeEntry[];
  readonly lower: readonly CodeEntry[];
}

/** Khai báo của một mã ở bản ngôn ngữ gốc, kể cả mã Không áp dụng. */
function entryOf(index: Index, code: string): CodeEntry | undefined {
  return index.codes.find((c) => c.code === code && c.language === index.sourceLanguage);
}

/** Cạnh đi lên: ngược của `downEdges`. */
function upEdges(down: Map<string, Set<string>>): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const [a, set] of down)
    for (const b of set) {
      let up = out.get(b);
      if (!up) out.set(b, (up = new Set()));
      up.add(a);
    }
  return out;
}

function entries(index: Index, codes: Iterable<string>): CodeEntry[] {
  const out: CodeEntry[] = [];
  for (const c of [...new Set(codes)].sort(compareCodes)) {
    const e = entryOf(index, c);
    if (e) out.push(e);
  }
  return out;
}

/** `neighbors(code)`. Mã không có khai báo thì SYS-03. */
export function neighbors(index: Index, code: string): Result<CodeNeighbors> {
  const entry = entryOf(index, code);
  if (entry === undefined) return err('SYS-03', { code });
  const down = downEdges(index);
  const up = upEdges(down);
  return ok({
    entry,
    upper: entries(index, up.get(code) ?? []),
    lower: entries(index, down.get(code) ?? []),
  });
}

/**
 * `closure(codes)` cho CMP-10: các mã ban đầu, mọi mã còn hiệu lực đạt tới được khi đi xuống, và
 * mã cha trực tiếp của các mã ban đầu. Sắp theo mã.
 */
export function closure(index: Index, codes: readonly string[]): string[] {
  const active = activeEntries(index);
  const down = downEdges(index);
  const up = upEdges(down);
  const seen = new Set<string>(codes);
  const queue = [...codes];
  for (let i = 0; i < queue.length; i += 1) {
    for (const next of down.get(queue[i] as string) ?? []) {
      if (seen.has(next) || !active.has(next)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  for (const c of codes) for (const parent of up.get(c) ?? []) seen.add(parent);
  return [...seen].sort(compareCodes);
}

/** Chữ để so khi tìm: chữ thường, bỏ dấu tiếng Việt. */
export function foldText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

/** Số kết quả tối đa của `searchCodes`. */
export const SEARCH_LIMIT = 50;

/**
 * `searchCodes(q)`: trước hết các mã bắt đầu bằng `q` (không phân biệt hoa thường), sau đó các mã
 * có vùng khai báo chứa cụm từ `q` (không phân biệt hoa thường, dấu). Tối đa `SEARCH_LIMIT` mã.
 */
export function searchCodes(
  index: Index,
  q: string,
  texts: ReadonlyMap<string, string> = new Map(),
): CodeEntry[] {
  const query = q.trim();
  if (query === '') return [];
  const all = index.codes
    .filter((c) => c.language === index.sourceLanguage)
    .sort((a, b) => compareCodes(a.code, b.code));
  const upper = query.toUpperCase();
  const byPrefix = all.filter((c) => c.code.startsWith(upper));
  const phrase = foldText(query).split(/\s+/).filter(Boolean).join(' ');
  const prefixSet = new Set(byPrefix.map((c) => c.code));
  const byText = all.filter((c) => {
    if (prefixSet.has(c.code)) return false;
    const text = texts.get(c.code);
    if (text === undefined) return false;
    return foldText(text).replace(/\s+/g, ' ').includes(phrase);
  });
  const seen = new Set<string>();
  const out: CodeEntry[] = [];
  for (const c of [...byPrefix, ...byText]) {
    if (seen.has(c.code)) continue;
    seen.add(c.code);
    out.push(c);
    if (out.length >= SEARCH_LIMIT) break;
  }
  return out;
}

/**
 * Văn bản vùng khai báo của mọi mã khai báo trong tài liệu ở ngôn ngữ `language` tại `snap`, theo
 * mã; dùng cho `searchCodes`.
 */
export async function declarationTexts(
  snap: Snapshot,
  language: string,
  options: LoadOptions = {},
): Promise<Result<Map<string, string>>> {
  const files = await loadDocumentFiles(snap, options);
  if (!files.ok) return files;
  const mine = files.value.filter(
    (f) => f.meta.language === language && f.parsed.declarations.length > 0,
  );
  const blobs = await readBlobs(
    snap.repo,
    mine.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  const out = new Map<string, string>();
  for (const [i, f] of mine.entries()) {
    const lines = Buffer.from(blobs.value[i] ?? [])
      .toString('utf8')
      .split('\n');
    for (const d of f.parsed.declarations) {
      if (out.has(d.code)) continue;
      out.set(d.code, lines.slice(d.regionStart - 1, d.regionEnd).join('\n'));
    }
  }
  return ok(out);
}
