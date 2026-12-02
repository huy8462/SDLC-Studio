/**
 * Mô hình trung gian của trình xuất bản (`PubDoc`, mục 5.8 của DDD-00; TSK-059).
 *
 * Cây Markdown của tệp nguồn (remark, GFM) được chuyển thành các khối `heading`, `paragraph`,
 * `table`, `list`, `code`, `quote`, `image`, `diagram`. Chú thích HTML (chỉ thị `sdlc:` và chú thích
 * khác) bị bỏ. Chữ trong khối là dãy `Run` có định dạng phẳng (đậm, nghiêng, mã, liên kết) để bộ
 * sinh HTML và DOCX dùng chung.
 */
import { isPngPath } from './images.js';
import type { Content, Parent, PhrasingContent, Root, RootContent, TableCell } from 'mdast';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

import type { DocumentStatus, FrontMatter } from '../docstore/index.js';

export interface Run {
  readonly text: string;
  readonly bold?: true;
  readonly italic?: true;
  readonly code?: true;
  readonly href?: string;
}

export type PubBlock =
  | { readonly kind: 'heading'; readonly level: number; readonly runs: readonly Run[] }
  | { readonly kind: 'paragraph'; readonly runs: readonly Run[] }
  | { readonly kind: 'quote'; readonly runs: readonly Run[] }
  | {
      readonly kind: 'list';
      readonly ordered: boolean;
      /** Mỗi mục một dòng; `depth` từ 0 cho danh sách lồng. */
      readonly items: readonly { readonly depth: number; readonly runs: readonly Run[] }[];
    }
  | {
      readonly kind: 'table';
      readonly header: readonly (readonly Run[])[];
      readonly rows: readonly (readonly (readonly Run[])[])[];
    }
  | { readonly kind: 'code'; readonly lang?: string; readonly text: string }
  | { readonly kind: 'image'; readonly alt: string; readonly src: string }
  | { readonly kind: 'diagram'; readonly id: string; readonly source: string };

/** Thông tin ở trang đầu và chân trang (FR-PUB-03). */
export interface PubMeta {
  readonly docId: string;
  readonly type: string;
  readonly title: string;
  readonly version: string;
  readonly status: DocumentStatus;
  readonly language: 'vi' | 'en';
  /** Mã commit nguồn, 12 ký tự. */
  readonly commit: string;
  /** Thời điểm xuất (RFC 3339). */
  readonly exportedAt: string;
  /** Tài liệu chưa ở Đã ký: nhãn "Bản nháp", tên tệp `-draft` (FR-PUB-04). */
  readonly draft: boolean;
}

export interface PubDoc {
  readonly meta: PubMeta;
  readonly blocks: readonly PubBlock[];
}

/** Bộ đọc Markdown dùng chung của trình xuất bản (GFM). */
export const markdown = unified().use(remarkParse).use(remarkGfm);

/** Phần thân sau khối YAML đầu tệp. */
export function bodyOf(source: string): string {
  const m = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/.exec(source);
  return m ? source.slice(m[0].length) : source;
}

type Format = Omit<Run, 'text'>;

function runsOf(nodes: readonly (PhrasingContent | Content)[], fmt: Format = {}): Run[] {
  const out: Run[] = [];
  for (const n of nodes) {
    switch (n.type) {
      case 'text':
        out.push({ ...fmt, text: n.value });
        break;
      case 'inlineCode':
        out.push({ ...fmt, code: true, text: n.value });
        break;
      case 'strong':
        out.push(...runsOf(n.children, { ...fmt, bold: true }));
        break;
      case 'emphasis':
        out.push(...runsOf(n.children, { ...fmt, italic: true }));
        break;
      case 'delete':
        out.push(...runsOf(n.children, fmt));
        break;
      case 'link':
        out.push(...runsOf(n.children, { ...fmt, href: n.url }));
        break;
      case 'break':
        out.push({ ...fmt, text: '\n' });
        break;
      case 'image':
        out.push({ ...fmt, text: n.alt ?? '' });
        break;
      case 'html':
        // Chú thích và chỉ thị `sdlc:` không xuất.
        break;
      default:
        if ('children' in n) out.push(...runsOf((n as Parent).children as PhrasingContent[], fmt));
        else if ('value' in n && typeof n.value === 'string') out.push({ ...fmt, text: n.value });
    }
  }
  // Gộp các đoạn liền nhau cùng định dạng.
  return out.reduce<Run[]>((acc, r) => {
    const last = acc.at(-1);
    if (
      last &&
      last.bold === r.bold &&
      last.italic === r.italic &&
      last.code === r.code &&
      last.href === r.href
    ) {
      acc[acc.length - 1] = { ...last, text: last.text + r.text };
    } else acc.push(r);
    return acc;
  }, []);
}

/** Chữ có định dạng của từng ô một dòng bảng. */
export const runsOfCells = (cells: readonly TableCell[]): Run[][] =>
  cells.map((c) => runsOf(c.children));

/** Chữ thuần của dãy `Run`. */
export const plainText = (runs: readonly Run[]): string => runs.map((r) => r.text).join('');

function listItems(
  node: Extract<RootContent, { type: 'list' }>,
  depth: number,
): { depth: number; runs: Run[] }[] {
  const out: { depth: number; runs: Run[] }[] = [];
  for (const item of node.children) {
    const runs: Run[] = [];
    const nested: { depth: number; runs: Run[] }[] = [];
    for (const child of item.children) {
      if (child.type === 'list') nested.push(...listItems(child, depth + 1));
      else if ('children' in child) runs.push(...runsOf(child.children as PhrasingContent[]));
    }
    const prefix: Run[] =
      item.checked === true ? [{ text: '☑ ' }] : item.checked === false ? [{ text: '☐ ' }] : [];
    out.push({ depth, runs: [...prefix, ...runs] }, ...nested);
  }
  return out;
}

function blocksOf(
  nodes: readonly RootContent[],
  docId: string,
  counter: { n: number },
): PubBlock[] {
  const out: PubBlock[] = [];
  for (const n of nodes) {
    switch (n.type) {
      case 'heading':
        out.push({ kind: 'heading', level: n.depth, runs: runsOf(n.children) });
        break;
      case 'paragraph': {
        // Đoạn chỉ có một ảnh: khối ảnh.
        const only = n.children.length === 1 ? n.children[0] : undefined;
        if (only?.type === 'image') out.push({ kind: 'image', alt: only.alt ?? '', src: only.url });
        else {
          const runs = runsOf(n.children);
          if (plainText(runs).trim() !== '') out.push({ kind: 'paragraph', runs });
        }
        break;
      }
      case 'blockquote':
        for (const c of n.children) {
          if ('children' in c)
            out.push({ kind: 'quote', runs: runsOf(c.children as PhrasingContent[]) });
        }
        break;
      case 'list':
        out.push({ kind: 'list', ordered: n.ordered === true, items: listItems(n, 0) });
        break;
      case 'table': {
        const [head, ...rest] = n.children;
        out.push({
          kind: 'table',
          header: (head?.children ?? []).map((c) => runsOf(c.children)),
          rows: rest.map((r) => r.children.map((c) => runsOf(c.children))),
        });
        // Ảnh trong ô (cột ảnh của bước UG): khối ảnh ngay sau bảng, theo thứ tự dòng (FR-S8-12).
        for (const r of rest)
          for (const c of r.children) {
            const img = c.children.find((x) => x.type === 'image');
            const text = plainText(runsOf(c.children)).trim().replace(/^`|`$/g, '');
            if (img?.type === 'image')
              out.push({ kind: 'image', alt: img.alt ?? '', src: img.url });
            else if (isPngPath(text)) out.push({ kind: 'image', alt: text, src: text });
          }
        break;
      }
      case 'code':
        if (n.lang === 'mermaid') {
          counter.n += 1;
          out.push({ kind: 'diagram', id: `${docId}#${counter.n}`, source: n.value });
        } else out.push({ kind: 'code', ...(n.lang ? { lang: n.lang } : {}), text: n.value });
        break;
      case 'thematicBreak':
      case 'html':
      case 'definition':
      case 'footnoteDefinition':
      case 'yaml':
        break;
      default:
        if ('children' in n)
          out.push(...blocksOf((n as Parent).children as RootContent[], docId, counter));
    }
  }
  return out;
}

/** Dựng `PubDoc` từ nội dung tệp nguồn và thông tin trang đầu. */
export function toPubDoc(
  source: string,
  meta: Pick<FrontMatter, 'id' | 'type' | 'title' | 'version'> & {
    readonly status: DocumentStatus;
    readonly language: 'vi' | 'en';
    readonly commit: string;
    readonly exportedAt: string;
  },
): PubDoc {
  const tree = markdown.parse(bodyOf(source)) as Root;
  return {
    meta: {
      docId: meta.id,
      type: meta.type,
      title: meta.title,
      version: meta.version,
      status: meta.status,
      language: meta.language,
      commit: meta.commit.slice(0, 12),
      exportedAt: meta.exportedAt,
      draft: meta.status !== 'signed',
    },
    blocks: blocksOf(tree.children, meta.id, { n: 0 }),
  };
}

/** Các sơ đồ của tài liệu, theo thứ tự (để vẽ qua CMP-19). */
export function diagramsOf(doc: PubDoc): { id: string; source: string }[] {
  return doc.blocks.flatMap((b) => (b.kind === 'diagram' ? [{ id: b.id, source: b.source }] : []));
}

/** Tên tệp bản xuất: `<docId>-<phiên bản>.<ngôn ngữ>[-draft].<đuôi>` (FR-PUB-04). */
export function exportFileName(meta: PubMeta, ext: string): string {
  return `${meta.docId}-${meta.version}.${meta.language}${meta.draft ? '-draft' : ''}.${ext}`;
}

/** Tiêu đề hiện ở trang đầu: `<mã>. <tên>`; tên đã bắt đầu bằng mã thì giữ nguyên. */
export function docTitle(meta: Pick<PubMeta, 'docId' | 'title'>): string {
  return meta.title.startsWith(meta.docId) ? meta.title : `${meta.docId}. ${meta.title}`;
}
