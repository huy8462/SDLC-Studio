/**
 * Sơ đồ mermaid vẽ phía trình duyệt với `securityLevel: 'strict'` (mục 5.16 của DDD-00). Việc vẽ
 * diễn ra trong khung ẩn `/mermaid-frame.html` (xem `src/mermaid-frame.ts`); SVG nhận về đi qua
 * `sanitizeSvg` trước khi gắn vào trang. Không vẽ được thì hiện mã nguồn của sơ đồ kèm ghi chú.
 */
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { renderMermaid } from '../lib/mermaid-client.js';
import { adoptCss, restoreInlineStyles, sanitizeSvg } from '../lib/svg-safe.js';

export function Mermaid({ code }: { readonly code: string }) {
  const { t } = useTranslation();
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let release: () => void = () => undefined;
    renderMermaid(code)
      .then(({ svg, css }) => {
        const el = host.current;
        if (cancelled || !el) return;
        const safe = sanitizeSvg(svg);
        if (!safe) throw new Error('svg');
        release = adoptCss(document, [css, safe.css].filter((c) => c.trim() !== '').join('\n'));
        safe.svg.setAttribute('role', 'img');
        safe.svg.setAttribute('aria-label', t('doc.diagram'));
        el.replaceChildren(document.importNode(safe.svg, true));
        restoreInlineStyles(el);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      release();
    };
  }, [code, t]);

  if (failed) {
    return (
      <figure className="diagram failed">
        <pre className="src">
          <code>{code}</code>
        </pre>
        <figcaption>{t('doc.diagramFailed')}</figcaption>
      </figure>
    );
  }
  return (
    <figure className="diagram">
      <div ref={host} className="diagram-host" data-testid="mermaid">
        <p className="dim">{t('doc.diagramLoading')}</p>
      </div>
    </figure>
  );
}
