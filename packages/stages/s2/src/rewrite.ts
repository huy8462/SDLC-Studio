/**
 * Phạm vi được sửa khi viết lại một mục (mục 5.4 của DDD-02; FR-S2-12, BR-S2-22; TSK-084).
 *
 * Tập mục được phép sửa = mục được chọn, cộng mọi mục (trong mọi tệp SRS) có ít nhất một tham chiếu
 * tới một mã khai báo trong mục được chọn. Sau phiên, so từng mục cấp 2 của từng tệp đã đổi: mục
 * ngoài tập có nội dung khác trước thì cả đơn vị bị loại (ERR-S2-03). Mục cấp 2 chứa một mục con được
 * phép thì phần ngoài mục con đó phải giữ nguyên. Mã đã khai báo trong mục được chọn không được mất.
 */
import type { DocumentFile, Section } from '@sdlc-studio/core/docstore';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';

/** Mục được chọn: `<mã tài liệu>#<mục>`, giá trị `target` của lần chạy. */
export function rewriteTarget(docId: string, sectionId: string): string {
  return `${docId}#${sectionId}`;
}

export function parseRewriteTarget(
  target: string | undefined,
): { docId: string; sectionId: string } | undefined {
  const i = (target ?? '').indexOf('#');
  if (target === undefined || i <= 0 || i === target.length - 1) return undefined;
  return { docId: target.slice(0, i), sectionId: target.slice(i + 1) };
}

/** Mục `s` nằm trong (hoặc là) mục `root`, theo khoảng dòng (khóa mục đánh số không lồng nhau). */
const inside = (s: Section, root: Section) =>
  root.lineStart <= s.lineStart && s.lineEnd <= root.lineEnd;

/** Tập mục được phép sửa theo đường dẫn tệp, và mã khai báo trong mục được chọn. */
export interface RewriteScope {
  readonly path: string;
  readonly sectionId: string;
  readonly allowed: ReadonlyMap<string, ReadonlySet<string>>;
  readonly codes: readonly string[];
}

/**
 * Tập mục được phép của BR-S2-22 trên các tệp SRS `files` (bản gốc và bản dịch). Không có tài liệu
 * hay mục được chọn thì SYS-03.
 */
export function rewriteScope(
  files: readonly DocumentFile[],
  docId: string,
  sectionId: string,
): Result<RewriteScope> {
  // DEF-P4-004: tài liệu song ngữ có hai tệp cùng mã; chọn tệp ngôn ngữ gốc (không có
  // `translationOf`), không lấy tệp đầu tiên theo tên (thường là bản dịch `.en.md`).
  const same = files.filter((f) => f.meta.id === docId);
  const doc = same.find((f) => !f.meta.translationOf) ?? same[0];
  const root = doc?.parsed.sections.find((s) => s.id === sectionId);
  if (!doc || !root) return err('SYS-03', { docId, sectionId });
  const codes = [
    ...new Set(
      doc.parsed.declarations
        .filter((d) => root.lineStart <= d.line && d.line <= root.lineEnd)
        .map((d) => d.code),
    ),
  ];
  const set = new Set(codes);
  const allowed = new Map<string, Set<string>>([[doc.path, new Set([sectionId])]]);
  // Bản dịch của tài liệu được chọn: cùng khóa mục được sửa theo (DEF-P4-004).
  for (const f of same) {
    if (f === doc || !f.parsed.sections.some((s) => s.id === sectionId)) continue;
    allowed.set(f.path, new Set([sectionId]));
  }
  for (const f of files) {
    for (const r of f.parsed.references) {
      if (!set.has(r.code)) continue;
      const s = allowed.get(f.path) ?? new Set<string>();
      s.add(r.sectionId);
      allowed.set(f.path, s);
    }
  }
  return ok({ path: doc.path, sectionId, allowed, codes });
}

/** Mục cấp 2 `s` nằm trong một mục được phép. */
const isAllowed = (s: Section, all: readonly Section[], allowed: ReadonlySet<string>) =>
  all.some((a) => allowed.has(a.id) && inside(s, a));

/** Văn bản của mục `s`, bỏ các dòng thuộc mục con được phép. */
function ownText(
  lines: readonly string[],
  s: Section,
  all: readonly Section[],
  allowed: ReadonlySet<string>,
) {
  const skip = all.filter((c) => c.id !== s.id && allowed.has(c.id) && inside(c, s));
  const out: string[] = [];
  for (let l = s.lineStart; l <= s.lineEnd; l += 1) {
    if (skip.some((c) => c.lineStart <= l && l <= c.lineEnd)) continue;
    out.push(lines[l - 1] ?? '');
  }
  return out.join('\n');
}

/** Phần trước mục cấp 2 đầu tiên (phần đầu YAML, tiêu đề tài liệu). */
function preamble(lines: readonly string[], sections: readonly Section[]): string {
  const first = sections
    .filter((s) => s.level === 2)
    .reduce((m, s) => Math.min(m, s.lineStart), lines.length + 1);
  return lines.slice(0, first - 1).join('\n');
}

export interface ParsedText {
  readonly text: string;
  readonly sections: readonly Section[];
}

/**
 * Mục cấp 2 (theo khóa) của một tệp đã đổi nằm ngoài tập được phép mà nội dung khác trước. Phần
 * trước mục cấp 2 đầu tiên đổi thì ghi `(đầu tài liệu)`.
 */
export function sectionsOutOfScope(
  base: ParsedText,
  next: ParsedText,
  allowed: ReadonlySet<string>,
): string[] {
  const bl = base.text.split('\n');
  const nl = next.text.split('\n');
  const out: string[] = [];
  if (preamble(bl, base.sections) !== preamble(nl, next.sections)) out.push('(đầu tài liệu)');
  const top = (ss: readonly Section[]) => ss.filter((s) => s.level === 2);
  const ids = [...new Set([...top(base.sections), ...top(next.sections)].map((s) => s.id))];
  for (const id of ids) {
    const b = base.sections.find((s) => s.id === id);
    const n = next.sections.find((s) => s.id === id);
    if ((b && isAllowed(b, base.sections, allowed)) || (n && isAllowed(n, next.sections, allowed)))
      continue;
    if (!b || !n) {
      out.push(id);
      continue;
    }
    if (ownText(bl, b, base.sections, allowed) !== ownText(nl, n, next.sections, allowed))
      out.push(id);
  }
  return out;
}

/**
 * Văn bản giữ phần hợp lệ của một tệp đã đổi (DEF-P4-008; ERR-S2-03 "giữ phần hợp lệ"): mục cấp 2
 * ngoài phạm vi (`sectionsOutOfScope`) lấy lại văn bản cũ, trừ mục con được phép lấy theo bản mới;
 * mục cấp 2 mới ngoài phạm vi bị bỏ, mục cũ bị xóa ngoài phạm vi được đặt lại sau mục đứng trước nó;
 * đầu tài liệu đổi thì lấy lại đầu cũ. Mục được phép giữ nguyên bản mới. Hàm thuần.
 */
export function keepInScope(base: ParsedText, next: ParsedText, allowed: ReadonlySet<string>): string {
  const bl = base.text.split('\n');
  const nl = next.text.split('\n');
  const bad = new Set(sectionsOutOfScope(base, next, allowed));
  if (bad.size === 0) return next.text;
  const top = (ss: readonly Section[]) =>
    ss.filter((s) => s.level === 2).sort((a, b) => a.lineStart - b.lineStart);
  const linesOf = (lines: readonly string[], s: Section) => lines.slice(s.lineStart - 1, s.lineEnd);
  const head = (lines: readonly string[], ss: readonly Section[]) => {
    const first = top(ss)[0];
    return lines.slice(0, first === undefined ? lines.length : first.lineStart - 1);
  };
  // Mục cấp 2 ngoài phạm vi: văn bản cũ, mục con được phép (ngoài cùng) lấy theo bản mới.
  const restored = (b: Section): string[] => {
    const subs = base.sections.filter(
      (c) => c.id !== b.id && allowed.has(c.id) && inside(c, b),
    );
    const outer = subs.filter((c) => !subs.some((o) => o !== c && inside(c, o)));
    const out: string[] = [];
    for (let l = b.lineStart; l <= b.lineEnd; l += 1) {
      const c = outer.find((x) => x.lineStart <= l && l <= x.lineEnd);
      if (c === undefined) out.push(bl[l - 1] ?? '');
      else if (l === c.lineStart) {
        const n = next.sections.find((x) => x.id === c.id);
        out.push(...(n ? linesOf(nl, n) : linesOf(bl, c)));
      }
    }
    return out;
  };
  const blocks: { id: string; lines: string[] }[] = [];
  for (const n of top(next.sections)) {
    if (!bad.has(n.id)) {
      blocks.push({ id: n.id, lines: linesOf(nl, n) });
      continue;
    }
    const b = base.sections.find((s) => s.id === n.id);
    if (b) blocks.push({ id: n.id, lines: restored(b) });
  }
  const bTop = top(base.sections);
  bTop.forEach((b, i) => {
    if (!bad.has(b.id) || blocks.some((x) => x.id === b.id)) return;
    const prev = i === 0 ? undefined : bTop[i - 1]?.id;
    const at = prev === undefined ? -1 : blocks.findIndex((x) => x.id === prev);
    blocks.splice(at + 1, 0, { id: b.id, lines: restored(b) });
  });
  const pre = bad.has('(đầu tài liệu)') ? head(bl, base.sections) : head(nl, next.sections);
  const lines = [...pre, ...blocks.flatMap((x) => x.lines)];
  // Giữ dòng cuối như bản mới (mục cuối có thể không gồm dòng trống sau ký tự xuống dòng cuối).
  const covered = top(next.sections).reduce((m, s) => Math.max(m, s.lineEnd), pre.length);
  return [...lines, ...nl.slice(covered)].join('\n');
}
