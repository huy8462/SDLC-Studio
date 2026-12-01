/**
 * Các phiên bản của một tài liệu và so sánh hai phiên bản theo mục (FR-DOC-07, FR-DOC-08;
 * `diffVersions` ở mục 5.1 của DDD-00; TSK-035).
 *
 * Commit của phiên bản `v` là commit `gate.bump` đặt `version = v` (nội dung lúc nộp vào cổng); tệp
 * chưa từng qua cổng ở phiên bản đó thì là commit cuối cùng mang `version = v` ở phần đầu YAML.
 * Phiên bản được sắp tăng dần theo số. `draft` là bản đang soạn.
 */
import { diffLines } from 'diff';

import { logWithPaths, readBlobs } from '../git/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import type { DocLanguage } from './doc-types.js';
import type { ChangelogRow, Section } from './model.js';
import { parseDocument } from './parse.js';
import { loadDocument, type LoadOptions, type Snapshot } from './store.js';
import { compareVersions } from './version.js';

/** Một phiên bản của tài liệu (phần tử của `listVersions`). */
export interface DocumentVersion {
  readonly version: string;
  /** Commit `gate.bump` đặt phiên bản này, nếu không có thì commit cuối cùng mang phiên bản này. */
  readonly commit: string;
  readonly at: string;
  readonly authorName: string;
  /** Dòng bảng ghi nhận thay đổi có cột "phiên bản mới" bằng `version`, đọc từ bản hiện tại. */
  readonly change?: Omit<ChangelogRow, 'line'>;
}

const VERSION_LINE = /^version:\s*["']?(\d+\.\d+)["']?\s*$/m;

/** Đọc `version` từ phần đầu YAML mà không phân tích cả tệp. */
export function versionOf(text: string): string | undefined {
  if (!text.startsWith('---\n')) return undefined;
  const end = text.indexOf('\n---', 4);
  return VERSION_LINE.exec(text.slice(0, end === -1 ? undefined : end))?.[1];
}

interface Located {
  readonly path: string;
  readonly changelog: readonly ChangelogRow[];
}

async function locate(
  snap: Snapshot,
  docId: string,
  language: DocLanguage,
  options: LoadOptions,
): Promise<Result<Located>> {
  const loaded = await loadDocument(snap, docId, language, options);
  if (!loaded.ok) return loaded;
  return ok({ path: loaded.value.file.path, changelog: loaded.value.file.parsed.changelog });
}

/** Các phiên bản của tài liệu `docId` ở ngôn ngữ `language`, cũ nhất trước. */
export async function listVersions(
  snap: Snapshot,
  docId: string,
  language: DocLanguage,
  options: LoadOptions = {},
): Promise<Result<DocumentVersion[]>> {
  const doc = await locate(snap, docId, language, options);
  if (!doc.ok) return doc;
  const history = await logWithPaths(snap.repo, doc.value.path, snap.commit);
  if (!history.ok) return history;
  const blobs = await readBlobs(
    snap.repo,
    history.value.map((h) => `${h.commit}:${h.path}`),
  );
  if (!blobs.ok) return blobs;
  // Lịch sử mới nhất trước: lần đầu gặp một phiên bản là commit cuối cùng mang phiên bản đó.
  const seen = new Map<string, DocumentVersion>();
  for (const [i, h] of history.value.entries()) {
    const v = versionOf(Buffer.from(blobs.value[i] ?? []).toString('utf8'));
    if (v === undefined) continue;
    const known = seen.get(v);
    if (known !== undefined) {
      // Commit nộp vào cổng là bản chính thức của phiên bản, kể cả khi sau đó còn sửa tiếp.
      if (h.action === 'gate.bump')
        seen.set(v, { ...known, commit: h.commit, at: h.at, authorName: h.authorName });
      continue;
    }
    const row = doc.value.changelog.findLast((r) => r.newVersion === v);
    const change = row
      ? {
          oldVersion: row.oldVersion,
          date: row.date,
          location: row.location,
          description: row.description,
          reason: row.reason,
          newVersion: row.newVersion,
        }
      : undefined;
    seen.set(v, {
      version: v,
      commit: h.commit,
      at: h.at,
      authorName: h.authorName,
      ...(change ? { change } : {}),
    });
  }
  return ok([...seen.values()].sort((a, b) => compareVersions(a.version, b.version)));
}

export const SECTION_DIFF_STATUSES = ['added', 'removed', 'changed', 'same'] as const;
export type SectionDiffStatus = (typeof SECTION_DIFF_STATUSES)[number];

/** Một dòng của khác biệt: `+` thêm, `-` bớt, ` ` giữ nguyên. */
export interface DiffLine {
  readonly kind: '+' | '-' | ' ';
  readonly text: string;
}

/** Khác biệt của một mục giữa hai phiên bản (phần tử của `compareVersions`). */
export interface SectionDiff {
  readonly id: string;
  readonly title: string;
  readonly level: number;
  readonly status: SectionDiffStatus;
  /** Khác biệt theo dòng; mục `added` toàn dòng `+`, mục `removed` toàn dòng `-`, mục `same` không có. */
  readonly lines?: readonly DiffLine[];
}

function sectionBody(lines: readonly string[], s: Section, all: readonly Section[]): string {
  // Nội dung riêng của mục: tới tiêu đề kế tiếp (kể cả mục con), để mục cha không lặp mục con.
  const next = all.find((x) => x.lineStart > s.lineStart);
  const end = next ? next.lineStart - 1 : s.lineEnd;
  return lines
    .slice(s.lineStart - 1, end)
    .join('\n')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n+$/, '');
}

function whole(kind: '+' | '-', body: string): DiffLine[] {
  return body.split('\n').map((text) => ({ kind, text }));
}

/** So hai văn bản tệp nguồn theo mục, ghép theo `sectionId`. Hàm thuần. */
export function diffSources(path: string, from: string, to: string): Result<SectionDiff[]> {
  const a = parseDocument(path, Buffer.from(from, 'utf8'));
  if (!a.ok) return a;
  const b = parseDocument(path, Buffer.from(to, 'utf8'));
  if (!b.ok) return b;
  const la = from.split('\n');
  const lb = to.split('\n');
  const before = new Map(a.value.sections.map((s) => [s.id, s]));
  const out: SectionDiff[] = [];
  const done = new Set<string>();
  for (const s of b.value.sections) {
    done.add(s.id);
    const old = before.get(s.id);
    const base = { id: s.id, title: s.title, level: s.level };
    if (old === undefined) {
      out.push({
        ...base,
        status: 'added',
        lines: whole('+', sectionBody(lb, s, b.value.sections)),
      });
      continue;
    }
    const x = sectionBody(la, old, a.value.sections);
    const y = sectionBody(lb, s, b.value.sections);
    if (x === y) {
      out.push({ ...base, status: 'same' });
      continue;
    }
    const lines: DiffLine[] = [];
    for (const part of diffLines(x + '\n', y + '\n')) {
      const kind = part.added ? '+' : part.removed ? '-' : ' ';
      for (const text of part.value.replace(/\n$/, '').split('\n')) lines.push({ kind, text });
    }
    out.push({ ...base, status: 'changed', lines });
  }
  // Mục bị bỏ đứng sau mục đứng trước nó trong bản cũ.
  for (const s of a.value.sections) {
    if (done.has(s.id)) continue;
    const prev = a.value.sections.filter((x) => x.lineStart < s.lineStart && done.has(x.id)).at(-1);
    const at = prev ? out.findIndex((d) => d.id === prev.id) + 1 : 0;
    out.splice(at, 0, {
      id: s.id,
      title: s.title,
      level: s.level,
      status: 'removed',
      lines: whole('-', sectionBody(la, s, a.value.sections)),
    });
    done.add(s.id);
  }
  return ok(out);
}

/** Giá trị của `from` hoặc `to` chỉ bản đang soạn: tệp tại commit của `snap` (trường 3 của SCR-08). */
export const DRAFT_VERSION = 'draft';

/**
 * `diffVersions(docId, from, to)`: khác biệt theo mục giữa hai phiên bản của tài liệu; `draft` là
 * bản đang soạn. Phiên bản không có trong lịch sử thì SYS-03.
 */
export async function diffVersions(
  snap: Snapshot,
  docId: string,
  language: DocLanguage,
  from: string,
  to: string,
  options: LoadOptions = {},
): Promise<Result<SectionDiff[]>> {
  const versions = await listVersions(snap, docId, language, options);
  if (!versions.ok) return versions;
  const doc = await locate(snap, docId, language, options);
  if (!doc.ok) return doc;
  const history = await logWithPaths(snap.repo, doc.value.path, snap.commit);
  if (!history.ok) return history;
  const draft = { commit: snap.commit };
  const pick = (v: string) =>
    v === DRAFT_VERSION ? draft : versions.value.find((x) => x.version === v);
  const a = pick(from);
  const b = pick(to);
  if (a === undefined) return err('SYS-03', { docId, version: from });
  if (b === undefined) return err('SYS-03', { docId, version: to });
  const pathAt = (c: string) =>
    c === snap.commit
      ? doc.value.path
      : (history.value.find((h) => h.commit === c)?.path ?? doc.value.path);
  const blobs = await readBlobs(snap.repo, [
    `${a.commit}:${pathAt(a.commit)}`,
    `${b.commit}:${pathAt(b.commit)}`,
  ]);
  if (!blobs.ok) return blobs;
  const text = (i: number) => Buffer.from(blobs.value[i] ?? []).toString('utf8');
  return diffSources(doc.value.path, text(0), text(1));
}
