/**
 * Hiển thị Markdown của tài liệu (FR-DOC-02; TSK-023): cùng bộ unified, remark-gfm với lõi.
 * HTML thô trong Markdown không bao giờ được hiển thị (`skipHtml`; chỉ thị `<!-- sdlc:... -->` là
 * HTML nên bị bỏ); liên kết `javascript:` bị loại bởi bộ lọc địa chỉ mặc định. Bảng nằm trong vùng
 * cuộn ngang có thể dùng bàn phím; khối `mermaid` được vẽ thành sơ đồ. Đoạn ghi "(đề xuất)" hoặc
 * "(chờ xác nhận, Open item n)" được gắn nhãn trạng thái riêng, điểm mở liên kết tới SCR-29 (FR-DOC-09,
 * DEF-P4-025).
 */
import type { Element as HastElement, Text as HastText } from 'hast';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useInRouterContext, useParams } from 'react-router';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { Mermaid } from './Mermaid.js';

function textOf(node: HastElement | HastText | undefined): string {
  if (!node) return '';
  if (node.type === 'text') return node.value;
  return node.children.map((c) => textOf(c as HastElement | HastText)).join('');
}

/** Khối `pre` chứa `code.language-mermaid` thì trả mã của sơ đồ. */
export function mermaidSource(node: HastElement | undefined): string | undefined {
  const code = node?.children.find(
    (c): c is HastElement => c.type === 'element' && c.tagName === 'code',
  );
  const cls = code?.properties['className'];
  const classes = Array.isArray(cls) ? cls.map(String) : [];
  return classes.includes('language-mermaid') ? textOf(code).replace(/\n$/, '') : undefined;
}

function Table(props: ComponentProps<'table'>) {
  const { t } = useTranslation();
  const rest = { ...props } as ComponentProps<'table'> & { node?: unknown };
  delete rest.node;
  return (
    <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('doc.tableRegion')}>
      <table className="tbl" {...rest} />
    </div>
  );
}

/** Trạng thái của một đoạn theo quy ước BR-COR (đề xuất, chờ xác nhận kèm số điểm mở). */
export type Claim =
  { readonly kind: 'proposed' } | { readonly kind: 'pending'; readonly items: readonly number[] };

const PROPOSED = /\((?:đề xuất|proposed)\)/iu;
const PENDING = /\((?:chờ xác nhận|to be confirmed|pending confirmation),\s*Open item\s+(\d+)\)/giu;

/** Nhận diện trạng thái của đoạn từ chữ của nó (DEF-P4-025); đoạn đã xác nhận trả undefined. */
export function claimOf(text: string): Claim | undefined {
  const items = [...text.matchAll(PENDING)].map((m) => Number(m[1]));
  if (items.length > 0) return { kind: 'pending', items };
  return PROPOSED.test(text) ? { kind: 'proposed' } : undefined;
}

function OpenItemLink({ children }: { readonly children: string }) {
  const { projectId = '' } = useParams();
  if (projectId === '') return <>{children}</>;
  return <Link to={`/p/${encodeURIComponent(projectId)}/stage/1/open-items`}>{children}</Link>;
}

function Paragraph(props: ComponentProps<'p'> & { node?: HastElement | undefined }) {
  const { t } = useTranslation();
  const inRouter = useInRouterContext();
  const { node, children, ...rest } = props;
  const claim = claimOf(textOf(node));
  if (!claim) return <p {...rest}>{children}</p>;
  return (
    <p {...rest} className={`claim claim-${claim.kind}`} data-claim={claim.kind}>
      {claim.kind === 'proposed' ? (
        <span className="badge t-violet">{t('doc.claimProposed')}</span>
      ) : (
        claim.items.map((n) => {
          const label = t('doc.claimPending', { n });
          return (
            <span key={n} className="badge t-yellow">
              {inRouter ? <OpenItemLink>{label}</OpenItemLink> : label}
            </span>
          );
        })
      )}{' '}
      {children}
    </p>
  );
}

const components: Components = {
  table: Table,
  p: Paragraph,
  pre: ({ node, children }) => {
    const mermaid = mermaidSource(node);
    if (mermaid !== undefined) return <Mermaid code={mermaid} />;
    return <pre className="src">{children}</pre>;
  },
};

export function Markdown({ markdown }: { readonly markdown: string }) {
  return (
    <div className="md">
      <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml components={components}>
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
