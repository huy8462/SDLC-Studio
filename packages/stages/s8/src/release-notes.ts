/**
 * Release notes theo REL (mục 5.5 của DDD-08; FR-S8-10; BR-S8-25; TSK-173).
 *
 * - `releaseNotesPrecondition`: dự án chưa có REL nào: ERR-S8-07; REL không có: SYS-02 trường `rel`.
 * - Tác tử `release-notes` viết 4 phần của template ở hai ngôn ngữ; trước khi commit đơn vị, mỗi mã FR
 *   và DEF của REL phải có trong mỗi tệp (`releaseNotesGaps`), thiếu thì đơn vị bị loại và nêu mã thiếu.
 * - `getReleaseNotes`: tệp của một ngôn ngữ; `frCodes`, `defCodes` là các mã tìm thấy trong tệp.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { headCommit, readFileAt, type Repo } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import { authorize, type Actor, type OpenedProject } from '@sdlc-studio/core/project';
import { readReleases, type Release } from './s7-data.js';

import { LANGUAGES, type Language, type ReleaseNotes } from './model.js';
import { s8Path } from './store.js';
import { codesIn } from './text.js';

/** Mã FR, DEF của REL chưa được nêu trong văn bản (BR-S8-25). Hàm thuần. */
export function releaseNotesGaps(
  text: string,
  release: Pick<Release, 'frCodes' | 'defCodes'>,
): string[] {
  const found = new Set([...codesIn(text, 'FR'), ...codesIn(text, 'DEF')]);
  return [...release.frCodes, ...(release.defCodes ?? [])].filter((c) => !found.has(c));
}

/** Điều kiện trước của `composeReleaseNotes` và tác tử `release-notes`. */
export async function releaseNotesPrecondition(
  repo: Repo,
  commitRef: string,
  rel: string,
): Promise<Result<Release>> {
  const s7 = await readReleases(repo, commitRef);
  if (!s7.ok) return s7;
  if (s7.value.length === 0) return err('ERR-S8-07', {});
  const release = s7.value.find((r) => r.code === rel);
  return release === undefined
    ? err('SYS-02', { field: 'rel', value: rel, reason: 'không có REL' })
    : ok(release);
}

/**
 * Kiểm đơn vị của tác tử trong cây phụ `dir` (bước kiểm của `commitUnit`): mỗi ngôn ngữ có tệp
 * `REL-<phiên bản>.<ngôn ngữ>.md` và mỗi tệp nêu đủ mã của REL. Thiếu: SYS-02 kèm mã thiếu.
 */
export async function checkReleaseNotesUnit(
  dir: string,
  release: Pick<Release, 'code' | 'frCodes' | 'defCodes'>,
  languages: readonly Language[] = LANGUAGES,
): Promise<Result<void>> {
  for (const language of languages) {
    const path = s8Path.releaseNotes(release.code, language);
    let text: string;
    try {
      text = await readFile(join(dir, path), 'utf8');
    } catch {
      return err('SYS-02', { field: 'releaseNotes', file: path, reason: 'chưa có tệp' });
    }
    const missing = releaseNotesGaps(text, release);
    if (missing.length > 0)
      return err('SYS-02', {
        field: 'releaseNotes',
        file: path,
        reason: `thiếu mã của ${release.code}`,
        missing: missing.join(', '),
      });
  }
  return ok(undefined);
}

/** `getReleaseNotes` (FR-S8-10). Tệp chưa có: SYS-03. */
export async function getReleaseNotes(
  opened: OpenedProject,
  actor: Actor,
  rel: string,
  rawLanguage?: string,
): Promise<Result<ReleaseNotes>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const language: Language =
    rawLanguage === 'en' || rawLanguage === 'vi'
      ? rawLanguage
      : opened.project.value.sourceLanguage === 'en'
        ? 'en'
        : 'vi';
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const release = await releaseNotesPrecondition(opened.repo, head.value, rel);
  if (!release.ok) return release;
  const path = s8Path.releaseNotes(rel, language);
  const file = await readFileAt(opened.repo, head.value, path);
  if (!file.ok) return err('SYS-03', { rel, language, file: path });
  const text = file.value.content;
  return ok({
    rel,
    language,
    frCodes: codesIn(text, 'FR'),
    defCodes: codesIn(text, 'DEF'),
    content: text,
    missing: releaseNotesGaps(text, release.value),
  });
}
