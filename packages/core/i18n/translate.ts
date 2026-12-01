/**
 * Tác tử dịch `translate` (mục 5.9 của DDD-00; FR-PUB-10; TSK-065).
 *
 * Đối tượng của lần chạy là `<mã tài liệu>@<ngôn ngữ đích>`, kèm `#<mục>,<mục>` khi chỉ dịch một số
 * mục cấp 2. Đầu vào luôn có bảng thuật ngữ của gói miền (tệp ngoài repo, phiên được đọc qua
 * `--add-dir`), bản gốc và bản dịch hiện có. Đơn vị là mục cấp 2: trước khi commit một mục, bộ điều
 * phối ghi mã băm của mục gốc vào `sourceHashes` của bản dịch để đi cùng commit đó. Đơn vị ghi tệp
 * nào khác ngoài bản dịch thì bị loại (ERR-PRJ-05).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { AgentDefinition, DefinitionContext } from '../agent/definition.js';
import {
  loadDocumentFiles,
  parseDocument,
  type DocLanguage,
  type DocumentFile,
} from '../docstore/index.js';
import { git, worktreeChanges } from '../git/index.js';
import { err, ok, parseYamlValue, stringifyYaml, type Result } from '../kernel/index.js';
import { loadDomainPack } from './packs.js';
import {
  translationPair,
  translationStatus,
  updatedSourceHashes,
  type SectionTranslation,
} from './translation.js';

export const TRANSLATE_AGENT = 'translate';

/** Nội dung skill của tác tử dịch (`skills/translate/SKILL.md`). */
export const TRANSLATE_SKILL = readFileSync(
  new URL('./skills/translate/SKILL.md', import.meta.url),
  'utf8',
);

export interface TranslateTarget {
  readonly docId: string;
  readonly language: DocLanguage;
  /** Mục cấp 2 được giao; bỏ trống là mọi mục chưa đồng bộ. */
  readonly sections?: readonly string[];
}

/** Chuỗi đối tượng của lần chạy dịch. */
export function translateTarget(t: TranslateTarget): string {
  const base = `${t.docId}@${t.language}`;
  return t.sections?.length ? `${base}#${t.sections.join(',')}` : base;
}

export function parseTranslateTarget(value: string | undefined): TranslateTarget | undefined {
  const m = /^([A-Z]{2,5}(?:-[A-Z0-9]+)*)@(vi|en)(?:#([^#]+))?$/.exec(value ?? '');
  if (!m?.[1] || !m[2]) return undefined;
  const sections = m[3]
    ?.split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    docId: m[1],
    language: m[2] as DocLanguage,
    ...(sections?.length ? { sections } : {}),
  };
}

/** Đường dẫn bản dịch cạnh bản gốc: `srs-01.vi.md` thành `srs-01.en.md`. */
export const translationPath = (sourcePath: string, language: DocLanguage): string =>
  sourcePath.replace(/\.(vi|en)\.md$/, `.${language}.md`);

/** Bản gốc, bản dịch và trạng thái dịch của đối tượng tại commit của lần chạy. */
async function planOf(ctx: Pick<DefinitionContext, 'repo' | 'commit' | 'target'>): Promise<
  Result<{
    target: TranslateTarget;
    source: DocumentFile;
    path: string;
    exists: boolean;
    todo: SectionTranslation[];
  }>
> {
  const target = parseTranslateTarget(ctx.target);
  if (target === undefined) return err('SYS-02', { target: ctx.target ?? '' });
  const files = await loadDocumentFiles({ repo: ctx.repo, commit: ctx.commit });
  if (!files.ok) return files;
  const { source, translation } = translationPair(files.value, target.docId, target.language);
  if (!source) return err('SYS-03', { docId: target.docId });
  if (source.meta.language === target.language) {
    return err('SYS-02', { language: target.language, reason: 'source_language' });
  }
  const status = translationStatus(source.parsed, {
    sections: translation?.parsed.sections ?? [],
    ...(translation?.meta.sourceHashes ? { sourceHashes: translation.meta.sourceHashes } : {}),
  });
  const wanted = target.sections ? new Set(target.sections) : undefined;
  const todo = status.filter((s) => (wanted ? wanted.has(s.sectionId) : s.status !== 'in_sync'));
  return ok({
    target,
    source,
    path: translation?.path ?? translationPath(source.path, target.language),
    exists: translation !== undefined,
    todo,
  });
}

/** Ghi `translationOf` và `sourceHashes` vào phần đầu YAML của tệp bản dịch. */
export function withSourceHashes(
  text: string,
  docId: string,
  hashes: Readonly<Record<string, string>>,
): Result<string> {
  const m = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/.exec(text);
  if (!m) return err('ERR-TRC-01', { reason: 'front_matter' });
  const parsed = parseYamlValue(m[1] ?? '', 'front matter');
  if (!parsed.ok) return parsed;
  const meta = { ...(parsed.value as Record<string, unknown>) };
  meta['translationOf'] = docId;
  meta['sourceHashes'] = Object.fromEntries(
    Object.entries(hashes).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })),
  );
  return ok(`---\n${stringifyYaml(meta)}---\n${text.slice(m[0].length)}`);
}

/** Định nghĩa tác tử dịch; `packDir` tìm thư mục gói miền của dự án trong bản cài đặt. */
export function translateDefinition(
  packDir: (name: string) => string | undefined,
): AgentDefinition {
  return {
    agentType: TRANSLATE_AGENT,
    stages: 'any',
    compose: false,
    skill: TRANSLATE_SKILL,
    writeDirs: ['docs'],
    allowedTools: ['Read', 'Write', 'Edit', 'Glob', 'Grep'],
    beforeEmptyUnit: true,
    precondition: async (ctx) => {
      const plan = await planOf(ctx);
      return plan.ok ? ok(undefined) : plan;
    },
    inputs: async (ctx) => {
      const dir = packDir(ctx.project.domainPack);
      if (dir === undefined) return err('SYS-03', { domainPack: ctx.project.domainPack });
      const pack = loadDomainPack(dir);
      if (!pack.ok) return pack;
      const plan = await planOf(ctx);
      if (!plan.ok) return plan;
      const glossary = join(dir, 'glossary.yaml');
      return ok([
        plan.value.source.path,
        ...(plan.value.exists ? [plan.value.path] : []),
        glossary,
      ]);
    },
    beforeUnit: async (dir, unit, ctx) => {
      const plan = await planOf(ctx);
      if (!plan.ok) return plan;
      const { path, source, target } = plan.value;
      const changed = await worktreeChanges(dir);
      if (!changed.ok) return changed;
      const others = changed.value.filter((c) => c.path !== path);
      if (others.length > 0) {
        return err('ERR-PRJ-05', { files: others.map((c) => c.path).join(', ') });
      }
      let text: string;
      try {
        text = readFileSync(join(dir, path), 'utf8');
      } catch {
        // Đơn vị không đổi tệp và bản dịch chưa có: không có gì để ghi.
        if (changed.value.length === 0) return ok(undefined);
        return err('SYS-03', { path });
      }
      const parsed = parseDocument(path, new TextEncoder().encode(text));
      if (!parsed.ok) return parsed;
      const status = translationStatus(source.parsed, {
        sections: parsed.value.sections,
        ...(parsed.value.meta?.sourceHashes
          ? { sourceHashes: parsed.value.meta.sourceHashes }
          : {}),
      });
      // Mục đã dịch trong đơn vị này: mục được báo, cùng các mục được giao có nội dung đổi so với
      // mốc trước của cây phụ (tác tử có thể dịch vài mục rồi mới báo).
      const previous = await git(dir, ['show', `HEAD:${path}`]);
      const before = previous.ok ? parseDocument(path, new Uint8Array(previous.value)) : undefined;
      const oldHash = new Map(
        (before?.ok ? before.value.sections : []).map((s) => [s.id, s.hash] as const),
      );
      const assigned = new Set(plan.value.todo.map((s) => s.sectionId));
      const newHash = new Map(parsed.value.sections.map((s) => [s.id, s.hash] as const));
      // Đơn vị cuối (khi phiên hoàn tất) mang tên đối tượng `<mã>@<ngôn ngữ>`: tác tử đã xử lý hết
      // các mục được giao, kể cả mục nó xác nhận bản dịch đã đúng mà không sửa tệp.
      const final = unit.includes('@');
      const done = status
        .filter((s) => s.translationSectionId !== undefined)
        .filter((s) => {
          const t = s.translationSectionId ?? s.sectionId;
          if (s.sectionId === unit || t === unit) return true;
          if (!assigned.has(s.sectionId)) return false;
          return final || oldHash.get(t) !== newHash.get(t);
        })
        .map((s) => s.sectionId);
      const next = withSourceHashes(
        text,
        target.docId,
        updatedSourceHashes(parsed.value.meta?.sourceHashes, status, done),
      );
      if (!next.ok) return next;
      writeFileSync(join(dir, path), next.value);
      return ok(undefined);
    },
  };
}
