/**
 * Dựng chỉ mục truy vết cho một commit (FR-TRC-01; `buildIndex` ở mục 5.3 của DDD-00).
 *
 * Chỉ mục gồm ba bảng: mã được khai báo, tham chiếu, liên kết. Kết quả chỉ phụ thuộc nội dung của
 * commit (NFR-11): mọi bảng được sắp theo thứ tự cố định.
 */
import {
  kindOfCode,
  loadDocumentFiles,
  type DocLanguage,
  type DocumentFile,
  type LoadOptions,
  type Snapshot,
} from '../docstore/index.js';
import { readFileAt } from '../git/index.js';
import { ok, parseYamlValue, timed, type Result } from '../kernel/index.js';
import type { CodeEntry, Index, IndexLink, IndexRef, LinkDirection } from './model.js';

/** Một mã nạp từ tệp YAML trong `.sdlc`: vị trí khai báo là tệp YAML, không gắn với một ngôn ngữ. */
export type LoadedCode = Omit<CodeEntry, 'language'>;

/** Một tham chiếu từ mã nạp từ `.sdlc` tới mã khác (ví dụ `frCodes`, `cmp` của một task). */
export interface LoadedRef {
  readonly from: string;
  readonly to: string;
  readonly docId: string;
  readonly sectionId: string;
  readonly line: number;
}

export interface LoadedCodes {
  readonly codes: readonly LoadedCode[];
  readonly refs: readonly LoadedRef[];
}

/**
 * Bộ chuyển nạp mã khai báo bằng tệp YAML trong `.sdlc` (TSK, DEF, REL, CR); do gói giai đoạn
 * cung cấp (mục 5.3 của DDD-00).
 */
export type CodeLoader = (snap: Snapshot) => Promise<Result<LoadedCodes>>;

export const NO_LOADED_CODES: LoadedCodes = { codes: [], refs: [] };

export interface BuildOptions extends LoadOptions {
  /** Ngôn ngữ gốc. Bỏ trống thì đọc `sourceLanguage` ở `.sdlc/project/project.yaml`, mặc định `vi`. */
  readonly sourceLanguage?: DocLanguage;
  readonly loaders?: readonly CodeLoader[];
}

export const PROJECT_FILE = '.sdlc/project/project.yaml';

const cmp = (a: string | number, b: string | number): number => (a < b ? -1 : a > b ? 1 : 0);

function direction(from: string, to: string): LinkDirection {
  const a = kindOfCode(from)?.layer;
  const b = kindOfCode(to)?.layer;
  if (a === undefined || b === undefined) return 'none';
  return b < a ? 'up' : b > a ? 'down' : 'same';
}

/** Lập ba bảng của chỉ mục từ các tệp nguồn đã đọc. Hàm thuần. */
export function indexFromFiles(
  commit: string,
  files: readonly DocumentFile[],
  sourceLanguage: DocLanguage,
  loaded: LoadedCodes = NO_LOADED_CODES,
): Index {
  // Mã nạp từ `.sdlc` không có bản dịch: ghi một dòng cho mỗi ngôn ngữ có trong dự án để tham
  // chiếu từ bản dịch cũng tìm thấy khai báo.
  const languages = [...new Set([sourceLanguage, ...files.map((f) => f.meta.language)])].sort();
  const codes: CodeEntry[] = languages.flatMap((language) =>
    loaded.codes.map((c) => ({ ...c, language })),
  );
  const refs: IndexRef[] = languages.flatMap((language) =>
    loaded.refs.map((r) => ({ ...r, language })),
  );
  const ranged = new Set<IndexRef>();
  for (const file of files) {
    const { id: docId, language } = file.meta;
    for (const d of file.parsed.declarations) {
      codes.push({
        code: d.code,
        type: d.kind,
        docId,
        language,
        sectionId: d.sectionId,
        line: d.line,
        status: d.status,
        ...(d.reason === undefined ? {} : { reason: d.reason }),
        ...(d.phase === undefined ? {} : { phase: d.phase }),
      });
    }
    for (const r of file.parsed.references) {
      const ref: IndexRef = {
        ...(r.from === undefined ? {} : { from: r.from }),
        to: r.code,
        docId,
        language,
        sectionId: r.sectionId,
        line: r.line,
      };
      refs.push(ref);
      if (r.ranged) ranged.add(ref);
    }
  }
  // Khoảng mã chỉ mở ra các mã có khai báo (mục 3.5 của DDD tổng quan): mã nằm giữa hai đầu của
  // khoảng mà không có khai báo trong cùng ngôn ngữ thì không thành tham chiếu.
  const declaredIn = new Map<string, Set<string>>();
  for (const c of codes) {
    let set = declaredIn.get(c.language);
    if (!set) declaredIn.set(c.language, (set = new Set()));
    set.add(c.code);
  }
  for (let i = refs.length - 1; i >= 0; i -= 1) {
    const r = refs[i];
    if (r && ranged.has(r) && !declaredIn.get(r.language)?.has(r.to)) refs.splice(i, 1);
  }
  codes.sort(
    (a, b) =>
      cmp(a.code, b.code) ||
      cmp(a.language, b.language) ||
      cmp(a.docId, b.docId) ||
      a.line - b.line,
  );
  refs.sort(
    (a, b) =>
      cmp(a.docId, b.docId) ||
      cmp(a.language, b.language) ||
      a.line - b.line ||
      cmp(a.to, b.to) ||
      cmp(a.from ?? '', b.from ?? ''),
  );
  // Liên kết: tham chiếu nằm trong vùng khai báo, trên bản ngôn ngữ gốc, tới một mã có khai báo.
  const known = new Set(codes.filter((c) => c.language === sourceLanguage).map((c) => c.code));
  const seen = new Set<string>();
  const links: IndexLink[] = [];
  for (const r of refs) {
    if (r.from === undefined || r.language !== sourceLanguage || !known.has(r.to)) continue;
    const key = `${r.from}\0${r.to}\0${r.docId}\0${r.line}`;
    if (seen.has(key)) continue;
    seen.add(key);
    links.push({
      from: r.from,
      to: r.to,
      docId: r.docId,
      line: r.line,
      direction: direction(r.from, r.to),
    });
  }
  links.sort(
    (a, b) => cmp(a.from, b.from) || cmp(a.to, b.to) || cmp(a.docId, b.docId) || a.line - b.line,
  );
  return { commit, sourceLanguage, codes, refs, links };
}

async function projectLanguage(snap: Snapshot): Promise<DocLanguage> {
  const file = await readFileAt(snap.repo, snap.commit, PROJECT_FILE);
  if (!file.ok) return 'vi';
  const parsed = parseYamlValue(file.value.content, PROJECT_FILE);
  const lang = parsed.ok
    ? (parsed.value as { sourceLanguage?: unknown } | null)?.sourceLanguage
    : '';
  return lang === 'en' ? 'en' : 'vi';
}

/**
 * Dựng chỉ mục của một commit. Một tệp nguồn lỗi làm cả lần dựng dừng với ERR-TRC-01 kèm tên tệp
 * và dòng. Có `cache` thì chỉ tệp có mã băm blob chưa gặp mới được phân tích lại.
 */
export async function buildIndex(
  snap: Snapshot,
  options: BuildOptions = {},
): Promise<Result<Index>> {
  const files = await loadDocumentFiles(snap, options);
  if (!files.ok) return files;
  return timed('index', async () => {
    const codes: LoadedCode[] = [];
    const refs: LoadedRef[] = [];
    for (const loader of options.loaders ?? []) {
      const entries = await loader(snap);
      if (!entries.ok) return entries;
      codes.push(...entries.value.codes);
      refs.push(...entries.value.refs);
    }
    const language = options.sourceLanguage ?? (await projectLanguage(snap));
    return ok(indexFromFiles(snap.commit, files.value, language, { codes, refs }));
  });
}
