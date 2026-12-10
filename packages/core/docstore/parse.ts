/**
 * Đọc một tệp nguồn thành mô hình tài liệu theo mục (thuật toán ở mục 3.9 của DDD tổng quan,
 * FR-DOC-01, FR-DOC-02).
 *
 * Hàm không đọc đĩa, không đọc đồng hồ và không phụ thuộc thứ tự gọi: cùng đầu vào cho cùng đầu
 * ra (NFR-11). Mọi lỗi được trả thành ERR-TRC-01 kèm tên tệp, dòng và lý do.
 */
import { createHash } from 'node:crypto';

import type { Heading, Html, Nodes, Root, RootContent, Table } from 'mdast';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

import { compileSchema, err, ok, parseYamlValue, type Result } from '../kernel/index.js';
import { CODE_REF_SOURCE, isUncodedKind, kindPrefixOf } from './code-kinds.js';
import { isDirectiveComment, parseDirective, type Directive } from './directives.js';
import { DOC_LANGUAGES, DOC_TYPES } from './doc-types.js';
import type {
  ChangelogRow,
  Declaration,
  Diagram,
  FrontMatter,
  InfoState,
  ParsedDocument,
  Reference,
  Section,
} from './model.js';

/** Kích thước tối đa của một tệp nguồn (mục 3.1 của DDD tổng quan). */
export const MAX_SOURCE_BYTES = 2 * 1024 * 1024;

/** Tăng số này khi kết quả của `parseDocument` đổi dạng, để bộ đệm theo blob tự mất hiệu lực. */
export const PARSER_VERSION = 2;

export interface ParseOptions {
  /** `optional` cho phép tệp chưa có phần đầu YAML; chỉ `sdlc migrate` dùng. Mặc định `required`. */
  readonly frontMatter?: 'required' | 'optional';
}

const FRONT_MATTER_SCHEMA = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  type: 'object',
  additionalProperties: false,
  required: ['sdlc', 'id', 'type', 'stage', 'title', 'language', 'version'],
  properties: {
    sdlc: { const: 1 },
    id: { type: 'string', pattern: '^[A-Z]{2,5}(-[A-Z0-9]+)*$' },
    type: { enum: [...DOC_TYPES] },
    stage: { type: 'integer', minimum: 1, maximum: 8 },
    title: { type: 'string', minLength: 1, maxLength: 200 },
    language: { enum: [...DOC_LANGUAGES] },
    version: { type: 'string', pattern: '^[0-9]+\\.[0-9]+$' },
    parent: { type: ['string', 'null'] },
    translationOf: { type: ['string', 'null'] },
    sourceHashes: { type: 'object', additionalProperties: { type: 'string' } },
    template: { type: 'string' },
    build: { type: 'string', pattern: '^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$' },
  },
} as const;

const checkFrontMatter = compileSchema<FrontMatter>(FRONT_MATTER_SCHEMA);
const markdown = unified().use(remarkParse).use(remarkGfm);

class ParseFailure extends Error {
  constructor(
    readonly line: number,
    readonly reason: string,
  ) {
    super(reason);
  }
}

function fail(line: number, reason: string): never {
  throw new ParseFailure(line, reason);
}

/** Chuẩn hóa tiêu đề thành khóa: viết thường, bỏ dấu, thay khoảng trắng bằng `-`. */
export function slugify(title: string): string {
  return title
    .toLowerCase()
    .replaceAll('đ', 'd')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9._-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '');
}

/** Mã băm của một đoạn dòng: bỏ khoảng trắng cuối dòng và dòng trống ở cuối rồi băm SHA-256. */
export function hashLines(lines: readonly string[]): string {
  const clean = lines.map((l) => l.replace(/[ \t]+$/, ''));
  while (clean.length > 0 && clean[clean.length - 1] === '') clean.pop();
  return createHash('sha256').update(clean.join('\n'), 'utf8').digest('hex');
}

function textOf(node: Nodes): string {
  if ('value' in node && node.type !== 'html') return node.value;
  if ('children' in node) return (node.children as Nodes[]).map(textOf).join('');
  return '';
}

const startLine = (node: Nodes): number => node.position?.start.line ?? 1;
const endLine = (node: Nodes): number => node.position?.end.line ?? startLine(node);

interface FrontMatterSplit {
  readonly meta?: FrontMatter;
  /** Nội dung với các dòng của phần đầu YAML thay bằng dòng trống, để số dòng không lệch. */
  readonly body: string;
}

function splitFrontMatter(path: string, text: string, required: boolean): FrontMatterSplit {
  if (!text.startsWith('---\n')) {
    if (required) fail(1, 'thiếu phần đầu YAML');
    return { body: text };
  }
  const lines = text.split('\n');
  const close = lines.indexOf('---', 1);
  if (close === -1) fail(1, 'phần đầu YAML không có dòng đóng ---');
  const parsed = parseYamlValue(lines.slice(1, close).join('\n') + '\n', path);
  if (!parsed.ok)
    fail(1, `phần đầu YAML không đọc được: ${String(parsed.error.params['reason'] ?? '')}`);
  const checked = checkFrontMatter(parsed.value, { file: path });
  if (!checked.ok) fail(1, `phần đầu YAML sai: ${String(checked.error.params['reason'] ?? '')}`);
  const body = lines.map((l, i) => (i <= close ? '' : l)).join('\n');
  return { meta: checked.value, body };
}

interface Region {
  readonly code: string;
  readonly start: number;
  readonly end: number;
}

const RANGE = new RegExp(
  `(${CODE_REF_SOURCE})(?:\\s+(?:đến|to)\\s+(?:(${CODE_REF_SOURCE})|(\\d+)(?![\\d.-])))?`,
  'g',
);

/** Mở chuỗi dạng khoảng (`FR-PRJ-01 đến 03`) thành từng mã; không phải khoảng hợp lệ thì trả rỗng. */
function expandRange(first: string, last: string): string[] {
  const a = /^(.*[-.])(\d+)$/.exec(first);
  const b = /^(.*[-.])(\d+)$/.exec(last);
  if (!a?.[1] || !a[2] || !b?.[1] || !b[2] || a[1] !== b[1]) return [];
  const from = Number(a[2]);
  const to = Number(b[2]);
  if (to <= from || to - from > 999) return [];
  const width = a[2].length;
  const out: string[] = [];
  for (let n = from; n <= to; n += 1) out.push(a[1] + String(n).padStart(width, '0'));
  return out;
}

/**
 * Các mã được tham chiếu trong một chuỗi văn bản, kèm vị trí ký tự của mã đầu mỗi cụm. Mã nằm
 * giữa hai đầu của một khoảng (không được viết ra) có `ranged: true`: chỉ mục chỉ giữ tham chiếu
 * này khi mã có khai báo (mục 3.5 của DDD tổng quan, CR-007).
 */
export function findCodeRefs(text: string): { code: string; index: number; ranged?: true }[] {
  const out: { code: string; index: number; ranged?: true }[] = [];
  for (const m of text.matchAll(RANGE)) {
    const first = m[1] ?? '';
    const index = m.index;
    let last = m[2];
    if (last === undefined && m[3] !== undefined) {
      const head = /^(.*[-.])\d+$/.exec(first);
      last = head?.[1] ? head[1] + m[3] : undefined;
    }
    const expanded = last === undefined ? [] : expandRange(first, last);
    if (expanded.length > 0) {
      expanded.forEach((code, i) => {
        const inner = i > 0 && i < expanded.length - 1;
        out.push(inner ? { code, index, ranged: true } : { code, index });
      });
    } else {
      out.push({ code: first, index });
      if (m[2] !== undefined) out.push({ code: m[2], index });
    }
  }
  return out;
}

const PROPOSED = /\((?:đề xuất|proposed)\)/gi;
const UNCONFIRMED = /\((?:chờ xác nhận|to be confirmed), Open item (\d+)\)/gi;
const NOT_APPLICABLE = /(?:Không áp dụng|Not applicable):\s*(\S.*)$/i;

/** Đọc một tệp nguồn. `bytes` là nội dung nguyên byte của tệp tại một commit. */
export function parseDocument(
  path: string,
  bytes: Uint8Array,
  options: ParseOptions = {},
): Result<ParsedDocument> {
  try {
    return ok(parse(path, bytes, options));
  } catch (e) {
    if (e instanceof ParseFailure) {
      return err('ERR-TRC-01', { file: path, line: e.line, reason: e.reason });
    }
    throw e;
  }
}

function decode(bytes: Uint8Array): string {
  if (bytes.byteLength > MAX_SOURCE_BYTES) fail(1, 'tệp lớn hơn 2 MB');
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) fail(1, 'tệp có BOM');
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    const loose = new TextDecoder('utf-8').decode(bytes);
    const at = loose.indexOf('�');
    fail(loose.slice(0, Math.max(at, 0)).split('\n').length, 'tệp không phải UTF-8 hợp lệ');
  }
  const cr = text.indexOf('\r');
  if (cr !== -1) fail(text.slice(0, cr).split('\n').length, 'tệp có ký tự CR; chỉ dùng LF');
  return text;
}

function parse(path: string, bytes: Uint8Array, options: ParseOptions): ParsedDocument {
  const text = decode(bytes);
  const { meta, body } = splitFrontMatter(path, text, options.frontMatter !== 'optional');
  const lines = text.split('\n');
  if (lines[lines.length - 1] === '') lines.pop();
  const lineCount = lines.length;
  const root: Root = markdown.parse(body);
  const nodes = root.children;

  // Chỉ thị ở cấp ngoài cùng; chỉ thị lồng trong khối khác là lỗi.
  const directives = new Map<number, Directive>();
  nodes.forEach((node, i) => {
    if (node.type === 'html') {
      if (!isDirectiveComment(node.value)) return;
      const d = parseDirective(node.value);
      if (!d.ok) fail(startLine(node), d.reason);
      directives.set(i, d.directive);
    } else {
      assertNoNestedDirective(node);
    }
  });

  const sections = buildSections(nodes, directives, lines);
  const sectionAt = (line: number): string => {
    let id = '';
    for (const s of sections) {
      if (s.lineStart > line) break;
      if (s.lineEnd >= line) id = s.id;
    }
    return id;
  };

  const declarations: Declaration[] = [];
  const references: Reference[] = [];
  const diagrams: Diagram[] = [];
  const infoStates: InfoState[] = [];
  const changelog: ChangelogRow[] = [];
  const declaringTables = new Map<number, string>();

  // Vùng khai báo của các chỉ thị sdlc:item.
  const regions: Region[] = [];
  const itemIndexes = [...directives].filter(([, d]) => d.name === 'item').map(([i]) => i);
  for (const [i, d] of directives) {
    const node = nodes[i] as Html;
    // Chú thích HTML thường (không phải chỉ thị) nằm giữa chỉ thị và khối của nó được bỏ qua.
    let at = i + 1;
    while (isPlainComment(nodes[at]) && !directives.has(at)) at += 1;
    const next = nodes[at];
    const line = startLine(node);
    if (d.name === 'changelog') {
      if (next?.type !== 'table') fail(line, 'sau sdlc:changelog phải là một bảng');
      changelog.push(...readChangelog(next));
    } else if (d.name === 'diagram') {
      if (next?.type !== 'code' || next.lang !== 'mermaid') {
        fail(line, 'sau sdlc:diagram phải là một khối mã mermaid');
      }
      diagrams.push({ type: d.type, ref: d.ref, sectionId: sectionAt(startLine(next)), line });
    } else if (d.name === 'table') {
      if (next?.type !== 'table') fail(line, 'sau sdlc:table phải là một bảng');
      declaringTables.set(at, d.declares);
    } else if (d.name === 'steps' || d.name === 'rollback') {
      if (next?.type !== 'table') fail(line, `sau sdlc:${d.name} phải là một bảng`);
    } else {
      if (!next || directives.has(at)) {
        fail(line, 'sau sdlc:item phải là một tiêu đề hoặc một khối');
      }
      const nextItem = itemIndexes.find((j) => j > i);
      const level = next.type === 'heading' ? next.depth : 6;
      let end = lineCount;
      for (let j = at + 1; j < nodes.length; j += 1) {
        const n = nodes[j] as RootContent;
        if (j === nextItem || (n.type === 'heading' && n.depth <= level)) {
          end = startLine(n) - 1;
          break;
        }
      }
      regions.push({ code: d.code, start: line, end });
      declarations.push({
        code: d.code,
        kind: kindPrefixOf(d.code),
        via: 'item',
        sectionId: sectionAt(startLine(next)),
        line,
        regionStart: line,
        regionEnd: end,
        status: d.na ? 'not_applicable' : 'active',
        ...(d.na ? { reason: d.na.reason } : {}),
      });
    }
  }
  const regionAt = (line: number): string | undefined =>
    regions.find((r) => r.start <= line && line <= r.end)?.code;

  const collect = (node: Nodes, from: string | undefined): void => {
    if (node.type === 'code' || node.type === 'inlineCode' || node.type === 'html') return;
    if (node.type === 'text') {
      const base = startLine(node);
      const lineOf = (index: number): number => base + countNewlines(node.value, index);
      for (const ref of findCodeRefs(node.value)) {
        if (ref.code === from) continue;
        const line = lineOf(ref.index);
        references.push({
          code: ref.code,
          sectionId: sectionAt(line),
          line,
          ...(from === undefined ? {} : { from }),
          ...(ref.ranged ? { ranged: true as const } : {}),
        });
      }
      for (const m of node.value.matchAll(PROPOSED)) {
        const line = lineOf(m.index);
        infoStates.push({ state: 'proposed', sectionId: sectionAt(line), line });
      }
      for (const m of node.value.matchAll(UNCONFIRMED)) {
        const line = lineOf(m.index);
        infoStates.push({
          state: 'unconfirmed',
          openItem: Number(m[1]),
          sectionId: sectionAt(line),
          line,
        });
      }
      return;
    }
    if ('children' in node) for (const child of node.children as Nodes[]) collect(child, from);
  };

  nodes.forEach((node, i) => {
    const declares = declaringTables.get(i);
    if (node.type === 'table' && declares !== undefined && !isUncodedKind(declares)) {
      readDeclaringTable(node, declares, sectionAt, declarations, collect);
    } else {
      collect(node, regionAt(startLine(node)));
    }
  });

  const byLine = <T extends { line: number }>(a: T, b: T): number => a.line - b.line;
  return {
    path,
    ...(meta === undefined ? {} : { meta }),
    lineCount,
    sections,
    declarations: declarations.sort(byLine),
    references,
    diagrams,
    infoStates: infoStates.sort(byLine),
    changelog,
  };
}

function isPlainComment(node: RootContent | undefined): boolean {
  return node?.type === 'html' && /^<!--[\s\S]*-->$/.test(node.value.trim());
}

function countNewlines(text: string, until: number): number {
  let n = 0;
  for (let i = text.indexOf('\n'); i !== -1 && i < until; i = text.indexOf('\n', i + 1)) n += 1;
  return n;
}

function assertNoNestedDirective(node: Nodes): void {
  if (node.type === 'html' && isDirectiveComment(node.value)) {
    fail(startLine(node), 'chỉ thị sdlc phải đứng riêng một dòng ở cấp ngoài cùng');
  }
  if ('children' in node)
    for (const child of node.children as Nodes[]) assertNoNestedDirective(child);
}

function buildSections(
  nodes: readonly RootContent[],
  directives: ReadonlyMap<number, Directive>,
  lines: readonly string[],
): Section[] {
  interface Open {
    id: string;
    title: string;
    level: number;
    lineStart: number;
  }
  const heads: Open[] = [];
  const stack: Open[] = [];
  const seen = new Map<string, number>();
  nodes.forEach((node, i) => {
    if (node.type !== 'heading') return;
    const heading: Heading = node;
    const title = textOf(heading).trim();
    while (stack.length > 0 && (stack[stack.length - 1] as Open).level >= heading.depth)
      stack.pop();
    const numbered = /^(\d+(?:\.\d+)*)\.?(?:\s|$)/.exec(title);
    let id: string;
    if (numbered?.[1]) {
      id = numbered[1];
    } else {
      const slug = slugify(title);
      if (slug === '') fail(startLine(heading), 'tiêu đề trống');
      const parent = [...stack].reverse().find((s) => s.level >= 2);
      id = parent ? `${parent.id}/${slug}` : slug;
    }
    const line = startLine(heading);
    const first = seen.get(id);
    if (first !== undefined) fail(line, `mục trùng khóa "${id}" với dòng ${first}`);
    seen.set(id, line);
    // Chỉ thị sdlc:item đứng ngay trước tiêu đề thuộc về mục của tiêu đề đó.
    let b = i - 1;
    while (isPlainComment(nodes[b]) && !directives.has(b)) b -= 1;
    const before = nodes[b];
    const attached = before && directives.get(b)?.name === 'item' ? startLine(before) : line;
    const open: Open = { id, title, level: heading.depth, lineStart: attached };
    heads.push(open);
    stack.push(open);
  });
  return heads.map((h, i) => {
    const next = heads.slice(i + 1).find((n) => n.level <= h.level);
    const lineEnd = next ? next.lineStart - 1 : lines.length;
    return {
      id: h.id,
      title: h.title,
      level: h.level,
      lineStart: h.lineStart,
      lineEnd,
      hash: hashLines(lines.slice(h.lineStart - 1, lineEnd)),
    };
  });
}

function readChangelog(table: Table): ChangelogRow[] {
  return table.children.slice(1).map((row) => {
    const cells = row.children.map((c) => textOf(c).trim());
    if (cells.length !== 6) fail(startLine(row), 'bảng ghi nhận thay đổi phải có đúng 6 cột');
    const [
      oldVersion = '',
      date = '',
      location = '',
      description = '',
      reason = '',
      newVersion = '',
    ] = cells;
    return { oldVersion, date, location, description, reason, newVersion, line: startLine(row) };
  });
}

function readDeclaringTable(
  table: Table,
  declares: string,
  sectionAt: (line: number) => string,
  declarations: Declaration[],
  collect: (node: Nodes, from: string | undefined) => void,
): void {
  const [header, ...rows] = table.children;
  if (!header) return;
  const columns = header.children.length;
  const phaseColumn = header.children.findIndex((c) => /^(pha|phase)$/i.test(textOf(c).trim()));
  for (const row of rows) {
    const line = startLine(row);
    if (row.children.length !== columns) {
      fail(
        line,
        `bảng khai báo mã lệch cột: dòng có ${row.children.length} ô, tiêu đề có ${columns}`,
      );
    }
    const [first, ...rest] = row.children;
    const code = first ? textOf(first).trim() : '';
    const last = rest[rest.length - 1];
    const na = last ? NOT_APPLICABLE.exec(textOf(last).trim()) : null;
    const phaseCell = phaseColumn > 0 ? row.children[phaseColumn] : undefined;
    const phaseText = phaseCell ? textOf(phaseCell).trim() : '';
    declarations.push({
      code,
      kind: declares,
      via: 'table',
      sectionId: sectionAt(line),
      line,
      regionStart: line,
      regionEnd: endLine(row),
      status: na ? 'not_applicable' : 'active',
      ...(na?.[1] ? { reason: na[1].trim() } : {}),
      ...(/^[0-4]$/.test(phaseText) ? { phase: Number(phaseText) } : {}),
    });
    for (const cell of rest) collect(cell, code);
  }
}
