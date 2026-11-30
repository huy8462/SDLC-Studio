/**
 * Hiển thị Markdown của tài liệu (FR-DOC-02; TSK-023): cùng bộ unified, remark-gfm với lõi.
 * HTML thô trong Markdown không bao giờ được hiển thị (`skipHtml`; chỉ thị `<!-- sdlc:... -->` là
 * HTML nên bị bỏ); liên kết `javascript:` bị loại bởi bộ lọc địa chỉ mặc định. Bảng nằm trong vùng
 * cuộn ngang có thể dùng bàn phím; khối `mermaid` được vẽ thành sơ đồ.
 */
import type { Element as HastElement, Text as HastText } from 'hast';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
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

const components: Components = {
  table: Table,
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
