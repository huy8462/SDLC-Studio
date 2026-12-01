/**
 * Trạng thái của bản dịch theo mục (`translationStatus` ở mục 5.9 của DDD-00; FR-PUB-06, FR-PUB-07;
 * ADR-019; TSK-064).
 *
 * Với mỗi mục cấp 2 của bản gốc: bản dịch không có mục cùng định danh là `missing`; có mục mà
 * `sourceHashes[định danh]` khác mã băm hiện tại của mục gốc (hoặc chưa ghi) là `stale`; bằng nhau
 * là `in_sync`. Mục con của một mục `stale` hoặc `missing` mang dấu "chưa cập nhật" cùng mục cha.
 */
import {
  loadDocumentFiles,
  type DocLanguage,
  type DocumentFile,
  type LoadOptions,
  type Section,
  type Snapshot,
} from '../docstore/index.js';
import { err, ok, type Result } from '../kernel/index.js';

export type TranslationState = 'in_sync' | 'stale' | 'missing';

export interface SectionTranslation {
  readonly sectionId: string;
  readonly title: string;
  readonly status: TranslationState;
  /** Mã băm hiện tại của mục gốc; tác tử dịch ghi giá trị này vào `sourceHashes` sau khi dịch. */
  readonly sourceHash: string;
  /**
   * Định danh của mục tương ứng trong bản dịch. Bằng `sectionId` với mục đánh số; mục không đánh số
   * (định danh lấy từ tiêu đề, khác nhau giữa hai ngôn ngữ) ghép theo thứ tự.
   */
  readonly translationSectionId?: string;
}

const numbered = (id: string): boolean => /^\d/.test(id);

/**
 * Ghép mục cấp 2 của bản gốc với mục của bản dịch: cùng định danh; mục không đánh số chưa ghép
 * được thì ghép theo thứ tự với mục không đánh số của bản dịch mà bản gốc không có.
 */
function matchSections(
  source: readonly string[],
  translation: readonly string[],
): Map<string, string> {
  const present = new Set(translation);
  const known = new Set(source);
  const out = new Map<string, string>();
  const spare = translation.filter((id) => !numbered(id) && !known.has(id));
  for (const id of source) {
    if (present.has(id)) out.set(id, id);
    else if (!numbered(id)) {
      const t = spare.shift();
      if (t !== undefined) out.set(id, t);
    }
  }
  return out;
}

/** Mục cấp 2 là đơn vị so sánh và đơn vị dịch. */
export const TRANSLATION_LEVEL = 2;

/** Trạng thái từng mục cấp 2 của bản gốc trong bản dịch. */
export function translationStatus(
  source: { readonly sections: readonly Pick<Section, 'id' | 'title' | 'level' | 'hash'>[] },
  translation: {
    readonly sections: readonly (Pick<Section, 'id'> & { readonly level?: number })[];
    readonly sourceHashes?: Readonly<Record<string, string>>;
  },
): SectionTranslation[] {
  const top = source.sections.filter((s) => s.level === TRANSLATION_LEVEL);
  const match = matchSections(
    top.map((s) => s.id),
    translation.sections
      .filter((s) => s.level === undefined || s.level === TRANSLATION_LEVEL)
      .map((s) => s.id),
  );
  return top.map((s) => {
    const t = match.get(s.id);
    return {
      sectionId: s.id,
      title: s.title,
      sourceHash: s.hash,
      ...(t !== undefined ? { translationSectionId: t } : {}),
      status:
        t === undefined
          ? 'missing'
          : translation.sourceHashes?.[s.id] === s.hash
            ? 'in_sync'
            : 'stale',
    };
  });
}

/** Mục `id` có nằm trong (hoặc là) mục cấp 2 `top` không: `4` chứa `4.1`, `4/uc-1` . */
export const withinSection = (id: string, top: string): boolean =>
  id === top || id.startsWith(`${top}.`) || id.startsWith(`${top}/`);

/** Gắn dấu `translationStale` cho các mục của bản dịch thuộc mục cấp 2 chưa đồng bộ. */
export function markStale<S extends Pick<Section, 'id'>>(
  sections: readonly S[],
  status: readonly SectionTranslation[],
): (S & { translationStale?: true })[] {
  const lagging = status
    .filter((s) => s.status !== 'in_sync')
    .map((s) => s.translationSectionId ?? s.sectionId);
  return sections.map((s) =>
    lagging.some((top) => withinSection(s.id, top)) ? { ...s, translationStale: true } : s,
  );
}

/** `sourceHashes` mới sau khi dịch xong các mục `done`: giữ mục khác, ghi mã băm mục gốc. */
export function updatedSourceHashes(
  current: Readonly<Record<string, string>> | undefined,
  status: readonly SectionTranslation[],
  done: readonly string[],
): Record<string, string> {
  const next: Record<string, string> = { ...current };
  for (const s of status) if (done.includes(s.sectionId)) next[s.sectionId] = s.sourceHash;
  // Mục đã bỏ khỏi bản gốc không còn khóa.
  const keep = new Set(status.map((s) => s.sectionId));
  return Object.fromEntries(Object.entries(next).filter(([k]) => keep.has(k)));
}

/** Bản gốc và bản dịch ở `language` của tài liệu `docId` trong các tệp đã đọc. */
export function translationPair(
  files: readonly DocumentFile[],
  docId: string,
  language: DocLanguage,
): { source?: DocumentFile; translation?: DocumentFile } {
  const same = files.filter((f) => f.meta.id === docId);
  const source = same.find((f) => !f.meta.translationOf);
  const translation = same.find((f) => f.meta.language === language && !!f.meta.translationOf);
  return { ...(source ? { source } : {}), ...(translation ? { translation } : {}) };
}

/**
 * Trạng thái dịch của tài liệu `docId` sang `language` tại `snap.commit` (`getTranslationStatus`).
 * Không có bản gốc: SYS-03. `language` là ngôn ngữ của bản gốc: danh sách rỗng. Chưa có bản dịch:
 * mọi mục `missing`.
 */
export async function documentTranslationStatus(
  snap: Snapshot,
  docId: string,
  language: DocLanguage,
  options: LoadOptions = {},
): Promise<Result<SectionTranslation[]>> {
  const files = await loadDocumentFiles(snap, options);
  if (!files.ok) return files;
  const { source, translation } = translationPair(files.value, docId, language);
  if (!source) return err('SYS-03', { docId });
  if (source.meta.language === language) return ok([]);
  return ok(
    translationStatus(source.parsed, {
      sections: translation?.parsed.sections ?? [],
      ...(translation?.meta.sourceHashes ? { sourceHashes: translation.meta.sourceHashes } : {}),
    }),
  );
}
