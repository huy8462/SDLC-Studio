/**
 * Chuyển tệp Markdown sẵn có sang định dạng tệp nguồn (mục 3.9 và 2.2 của DDD tổng quan; TR-01,
 * TR-02 của SRS tổng quan; FR-DOC-01).
 *
 * Với mỗi tệp `.md` trong thư mục của một loại tài liệu: thêm hậu tố ngôn ngữ `.vi.md`; thêm phần
 * đầu YAML lấy từ bảng thuộc tính ở đầu tệp; thêm `sdlc:table` trước bảng có cột đầu tên "Mã" và
 * mọi ô cột đầu khớp cùng một loại mã; thêm `sdlc:changelog` trước bảng ghi nhận thay đổi. Nội
 * dung không bị sửa: chỉ có dòng chỉ thị và phần đầu YAML được chèn, và địa chỉ của liên kết tới
 * tệp bị đổi tên được sửa sang tên mới. Chạy lần hai không đổi gì.
 *
 * Một mã chỉ có một nơi khai báo: tài liệu của giai đoạn sớm nhất có bảng "Mã" chứa mã đó. Bảng ở
 * tài liệu sau mà mọi mã đều đã có nơi khai báo thì không nhận chỉ thị và vào danh sách "không
 * chắc"; bảng chỉ lặp lại một phần vẫn nhận chỉ thị, kèm ghi chú trong danh sách đó (CR-007).
 *
 * Các hàm ở đây thuần, không đọc đĩa; lệnh `sdlc migrate` lo việc đọc, ghi và commit.
 */
import type { Nodes, Root, Table } from 'mdast';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

import { stringifyYaml } from '../kernel/index.js';
import { codeKind, kindPrefixOf, matchesKind } from './code-kinds.js';
import { isDirectiveComment } from './directives.js';
import {
  DOC_TYPE_REGISTRY,
  DOCS_ROOT,
  docTypeOfPath,
  SOURCE_FILE_PATTERN,
  type DocLanguage,
} from './doc-types.js';
import { parseDocument } from './parse.js';

const markdown = unified().use(remarkParse).use(remarkGfm);

/** Một bảng mà lệnh không chắc có khai báo mã hay không; người dùng quyết định. */
export interface UncertainTable {
  readonly line: number;
  readonly reason: string;
}

export interface MigratedFile {
  readonly kind: 'migrated';
  readonly path: string;
  readonly newPath: string;
  readonly content: string;
  /** `false` khi tệp đã đúng định dạng: không đổi tên, không đổi nội dung. */
  readonly changed: boolean;
  readonly frontMatterAdded: boolean;
  readonly changelogAdded: boolean;
  /** Các bảng được thêm `sdlc:table`: dòng trong tệp gốc, loại mã, số dòng khai báo. */
  readonly tables: readonly {
    readonly line: number;
    readonly declares: string;
    readonly rows: number;
  }[];
  readonly uncertain: readonly UncertainTable[];
  /** Mọi mã được khai báo trong tệp sau khi chuyển (bằng bảng hoặc `sdlc:item`). */
  readonly declared: readonly string[];
}

export interface MigrateSourceOptions {
  /** Mã đã có nơi khai báo ở tài liệu của giai đoạn sớm hơn. */
  readonly declared?: ReadonlySet<string>;
}

export interface SkippedFile {
  readonly kind: 'skipped';
  readonly path: string;
  readonly reason: string;
}

export type MigrateOutcome = MigratedFile | SkippedFile;

function textOf(node: Nodes): string {
  if ('value' in node && node.type !== 'html') return node.value;
  if ('children' in node) return (node.children as Nodes[]).map(textOf).join('');
  return '';
}

const firstCells = (table: Table): string[] =>
  table.children.slice(1).map((row) => (row.children[0] ? textOf(row.children[0]).trim() : ''));
const headerCell = (table: Table, i: number): string => {
  const cell = table.children[0]?.children[i];
  return cell ? textOf(cell).trim() : '';
};

interface Attributes {
  readonly id?: string;
  readonly version?: string;
}

/** Đọc mã tài liệu và phiên bản từ bảng thuộc tính (bảng đầu tiên có cột đầu "Thuộc tính"). */
function readAttributes(root: Root): Attributes {
  const table = root.children.find(
    (n): n is Table => n.type === 'table' && /^(thuộc tính|attribute)$/i.test(headerCell(n, 0)),
  );
  if (!table) return {};
  const value = (name: RegExp): string | undefined => {
    const row = table.children
      .slice(1)
      .find((r) => r.children[0] && name.test(textOf(r.children[0]).trim()));
    return row?.children[1] ? textOf(row.children[1]).trim() : undefined;
  };
  const version = /\d+\.\d+/.exec(value(/^(phiên bản|version)$/i) ?? '')?.[0];
  const id = value(/^(mã tài liệu|document code)$/i);
  return { ...(id === undefined ? {} : { id }), ...(version === undefined ? {} : { version }) };
}

function frontMatterText(meta: Record<string, unknown>): string {
  // `version` luôn để trong dấu nháy (mục 3.2 của DDD tổng quan) để không bị đọc thành số.
  const { version, ...rest } = meta;
  const lines = stringifyYaml(rest).trimEnd().split('\n');
  const at = lines.findIndex((l) => l.startsWith('language:'));
  lines.splice(at + 1, 0, `version: "${String(version)}"`);
  return `---\n${lines.join('\n')}\n---\n`;
}

/**
 * Chuyển một tệp. `path` là đường dẫn trong repo, dùng dấu `/`. Tệp không thuộc thư mục của một
 * loại tài liệu, hoặc không có bảng thuộc tính để lập phần đầu YAML, thì bị bỏ qua kèm lý do.
 */
export function migrateSource(
  path: string,
  text: string,
  options: MigrateSourceOptions = {},
): MigrateOutcome {
  const skip = (reason: string): SkippedFile => ({ kind: 'skipped', path, reason });
  if (!path.startsWith(`${DOCS_ROOT}/`) || !path.endsWith('.md')) {
    return skip('không phải tệp Markdown trong docs/');
  }
  const type = docTypeOfPath(path);
  if (!type) return skip('thư mục không thuộc sổ loại tài liệu');
  if (text.includes('\r')) return skip('tệp có ký tự CR; chỉ dùng LF');

  const hasFrontMatter = text.startsWith('---\n');
  const lines = text.split('\n');
  const close = hasFrontMatter ? lines.indexOf('---', 1) : -1;
  if (hasFrontMatter && close === -1) return skip('phần đầu YAML không có dòng đóng ---');
  const body = lines.map((l, i) => (i <= close ? '' : l)).join('\n');
  const root: Root = markdown.parse(body);
  const nodes = root.children;

  let head = '';
  if (!hasFrontMatter) {
    const attributes = readAttributes(root);
    if (attributes.id === undefined) return skip('không có bảng thuộc tính với dòng "Mã tài liệu"');
    if (!/^[A-Z]{2,5}(-[A-Z0-9]+)*$/.test(attributes.id)) {
      return skip(`mã tài liệu "${attributes.id}" không đúng định dạng`);
    }
    if (attributes.version === undefined)
      return skip('bảng thuộc tính không có dòng "Phiên bản" dạng M.n');
    const h1 = nodes.find((n) => n.type === 'heading' && n.depth === 1);
    const title = (h1 ? textOf(h1).trim() : attributes.id).slice(0, 200);
    const language: DocLanguage = SOURCE_FILE_PATTERN.exec(path)?.[1] === 'en' ? 'en' : 'vi';
    head = frontMatterText({
      sdlc: 1,
      id: attributes.id,
      type: type.type,
      stage: type.stage,
      title,
      language,
      version: attributes.version,
    });
  }

  // Chèn chỉ thị từ dưới lên để số dòng của các bảng phía trên không lệch.
  const inserts: { line: number; text: string }[] = [];
  const tables: { line: number; declares: string; rows: number }[] = [];
  const uncertain: UncertainTable[] = [];
  let changelogAdded = false;
  // Mã đã có nơi khai báo: ở tài liệu sớm hơn, hoặc ở bảng phía trên của chính tệp này.
  const taken = new Set(options.declared ?? []);
  nodes.forEach((node, i) => {
    if (node.type !== 'table') return;
    const before = nodes[i - 1];
    if (before?.type === 'html' && isDirectiveComment(before.value)) return;
    const line = node.position?.start.line ?? 1;
    const columns = node.children[0]?.children.length ?? 0;
    if (/^(phiên bản cũ|old version)$/i.test(headerCell(node, 0)) && columns === 6) {
      inserts.push({ line, text: '<!-- sdlc:changelog -->' });
      changelogAdded = true;
      return;
    }
    if (!/^(mã|code)$/i.test(headerCell(node, 0))) return;
    const cells = firstCells(node);
    const declares = kindPrefixOf(cells[0] ?? '');
    if (cells.length === 0) {
      uncertain.push({ line, reason: 'bảng có cột "Mã" nhưng không có dòng dữ liệu' });
    } else if (!codeKind(declares)) {
      uncertain.push({
        line,
        reason: `cột "Mã" không chứa mã của sổ loại mã (ví dụ "${cells[0] ?? ''}")`,
      });
    } else if (!cells.every((c) => matchesKind(c, declares))) {
      const odd = cells.find((c) => !matchesKind(c, declares)) ?? '';
      uncertain.push({ line, reason: `cột "Mã" không cùng một loại ${declares} (ví dụ "${odd}")` });
    } else if (node.children.some((row) => row.children.length !== columns)) {
      uncertain.push({ line, reason: 'bảng có dòng lệch số cột' });
    } else if (cells.every((c) => taken.has(c))) {
      uncertain.push({
        line,
        reason: `mọi mã đã có nơi khai báo ở tài liệu của giai đoạn sớm hơn (ví dụ ${cells[0] ?? ''}); bảng không nhận chỉ thị`,
      });
    } else {
      // Bảng lặp lại một phần vẫn là nơi khai báo của các mã còn lại; các mã lặp sẽ bị
      // CHK-COR-02 báo cho tới khi nội dung được sửa.
      const repeated = cells.filter((c) => taken.has(c));
      if (repeated.length > 0) {
        uncertain.push({
          line,
          reason: `bảng nhận chỉ thị, nhưng ${repeated.length} trong ${cells.length} mã đã có nơi khai báo ở tài liệu của giai đoạn sớm hơn (ví dụ ${repeated[0] ?? ''}); sdlc check sẽ báo mã trùng`,
        });
      }
      for (const c of cells) taken.add(c);
      inserts.push({ line, text: `<!-- sdlc:table declares=${declares} -->` });
      tables.push({ line, declares, rows: cells.length });
    }
  });
  for (const insert of [...inserts].sort((a, b) => b.line - a.line)) {
    lines.splice(insert.line - 1, 0, insert.text);
  }

  const content = head + lines.join('\n');
  const newPath = SOURCE_FILE_PATTERN.test(path) ? path : path.replace(/\.md$/, '.vi.md');
  const checked = parseDocument(newPath, Buffer.from(content, 'utf8'));
  if (!checked.ok) {
    return skip(
      `sau khi chuyển vẫn không đọc được: dòng ${String(checked.error.params['line'])}, ${String(checked.error.params['reason'])}`,
    );
  }
  return {
    kind: 'migrated',
    path,
    newPath,
    content,
    changed: newPath !== path || content !== text,
    frontMatterAdded: head !== '',
    changelogAdded,
    tables,
    uncertain,
    declared: checked.value.declarations.map((d) => d.code),
  };
}

const FENCE = /^\s*(```|~~~)/;
const LINK = /(\]\()([^()\s#]+\.md)((?:#[^()\s]*)?\))/g;

function resolveLink(fromPath: string, dest: string): string | undefined {
  if (/^[a-z][a-z0-9+.-]*:/i.test(dest) || dest.startsWith('/')) return undefined;
  let decoded: string;
  try {
    decoded = decodeURIComponent(dest);
  } catch {
    return undefined;
  }
  const parts = fromPath.split('/').slice(0, -1);
  for (const part of decoded.split('/')) {
    if (part === '.' || part === '') continue;
    if (part === '..') {
      if (parts.length === 0) return undefined;
      parts.pop();
    } else {
      parts.push(part);
    }
  }
  return parts.join('/');
}

/**
 * Sửa địa chỉ của liên kết Markdown trỏ tới tệp bị đổi tên: phần tên tệp nhận tên mới, phần còn
 * lại của dòng giữ nguyên. Không đụng tới khối mã. `renamed` là đường dẫn cũ -> đường dẫn mới.
 */
export function rewriteLinks(
  path: string,
  text: string,
  renamed: ReadonlyMap<string, string>,
): { content: string; count: number } {
  let count = 0;
  let fenced = false;
  const lines = text.split('\n').map((line) => {
    if (FENCE.test(line)) {
      fenced = !fenced;
      return line;
    }
    if (fenced) return line;
    return line.replace(LINK, (whole, open: string, dest: string, close: string) => {
      const target = resolveLink(path, dest);
      const next = target === undefined ? undefined : renamed.get(target);
      if (next === undefined) return whole;
      const oldBase = target?.split('/').pop() ?? '';
      const newBase = next.split('/').pop() ?? '';
      const stem = oldBase.replace(/\.md$/, '');
      count += 1;
      // Tên mới là tên cũ thêm hậu tố ngôn ngữ: chỉ thay đuôi `.md`, giữ nguyên cách viết còn lại.
      const fixed = newBase.startsWith(`${stem}.`)
        ? dest.replace(/\.md$/, newBase.slice(stem.length))
        : dest.slice(0, dest.lastIndexOf('/') + 1) + encodeURI(newBase);
      return `${open}${fixed}${close}`;
    });
  });
  return { content: lines.join('\n'), count };
}

export interface MigrationPlan {
  /** Kết quả của từng tệp trong `docs/`, sắp theo đường dẫn. */
  readonly outcomes: readonly MigrateOutcome[];
  /** Tệp được sửa địa chỉ liên kết (đường dẫn trước khi đổi tên) và số liên kết đã sửa. */
  readonly links: readonly { readonly path: string; readonly count: number }[];
  /** Tệp cần ghi (đường dẫn mới -> nội dung) và tệp cần xóa (đường dẫn cũ đã đổi tên). */
  readonly writes: readonly { readonly path: string; readonly content: string }[];
  readonly deletes: readonly string[];
}

const byPath = (a: { path: string }, b: { path: string }): number =>
  a.path < b.path ? -1 : a.path > b.path ? 1 : 0;

/** Thứ tự của loại tài liệu trong sổ: giai đoạn sớm trước; tệp ngoài sổ xếp cuối. */
function stageOrder(path: string): number {
  const at = DOC_TYPE_REGISTRY.findIndex((t) => path.startsWith(`${t.dir}/`));
  return at === -1 ? DOC_TYPE_REGISTRY.length : at;
}

/**
 * Lập kế hoạch chuyển đổi cho một tập tệp Markdown của repo. Tệp trong `docs/` được chuyển theo
 * thứ tự giai đoạn để tài liệu sớm nhất là nơi khai báo của mỗi mã; mọi tệp (kể cả tệp bị bỏ qua
 * và tệp ngoài `docs/`) được sửa liên kết tới các tệp bị đổi tên.
 */
export function planMigration(
  files: readonly { readonly path: string; readonly content: string }[],
): MigrationPlan {
  const sorted = [...files].sort(byPath);
  const existing = new Set(sorted.map((f) => f.path));
  const declared = new Set<string>();
  const outcomeOf = new Map<string, MigrateOutcome>();
  const inDocs = sorted.filter((f) => f.path.startsWith(`${DOCS_ROOT}/`));
  for (const f of [...inDocs].sort(
    (a, b) => stageOrder(a.path) - stageOrder(b.path) || byPath(a, b),
  )) {
    let outcome = migrateSource(f.path, f.content, { declared });
    if (
      outcome.kind === 'migrated' &&
      outcome.newPath !== f.path &&
      existing.has(outcome.newPath)
    ) {
      outcome = { kind: 'skipped', path: f.path, reason: `đã có tệp ${outcome.newPath}` };
    }
    if (outcome.kind === 'migrated') for (const code of outcome.declared) declared.add(code);
    outcomeOf.set(f.path, outcome);
  }
  const outcomes = inDocs.flatMap((f) => outcomeOf.get(f.path) ?? []);

  const renamed = new Map<string, string>();
  for (const o of outcomes) {
    if (o.kind === 'migrated' && o.newPath !== o.path) renamed.set(o.path, o.newPath);
  }
  const links: { path: string; count: number }[] = [];
  const writes: { path: string; content: string }[] = [];
  for (const f of sorted) {
    const outcome = outcomeOf.get(f.path);
    const migrated = outcome?.kind === 'migrated' ? outcome : undefined;
    const fixed = rewriteLinks(f.path, migrated?.content ?? f.content, renamed);
    if (fixed.count > 0) links.push({ path: f.path, count: fixed.count });
    if (migrated?.changed || fixed.count > 0) {
      writes.push({ path: migrated?.newPath ?? f.path, content: fixed.content });
    }
  }
  return { outcomes, links, writes, deletes: [...renamed.keys()].sort() };
}
