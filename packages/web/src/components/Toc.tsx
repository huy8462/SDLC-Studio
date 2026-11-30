/**
 * Mục lục của SCR-07 (TSK-023): mỗi mục một liên kết tới mỏ neo của mục; bấm thì cuộn tới mục và
 * địa chỉ trang mang mỏ neo. Mục có vi phạm truy vết có nhãn số vi phạm.
 */
import { useTranslation } from 'react-i18next';

import { anchorOf } from '../lib/doc-source.js';

export interface TocItem {
  readonly id: string;
  readonly title: string;
  readonly level: number;
}

export interface TocProps {
  readonly items: readonly TocItem[];
  readonly current?: string | undefined;
  readonly counts?: Readonly<Record<string, number>>;
  readonly onSelect: (id: string) => void;
}

export function Toc({ items, current, counts = {}, onSelect }: TocProps) {
  const { t } = useTranslation();
  return (
    <nav className="toc" aria-label={t('doc.toc')}>
      {items.map((s) => {
        const n = counts[s.id] ?? 0;
        return (
          <a
            key={s.id}
            href={`#${anchorOf(s.id)}`}
            className={s.level > 2 ? 'lv2' : undefined}
            aria-current={current === s.id ? 'true' : undefined}
            onClick={(e) => {
              e.preventDefault();
              onSelect(s.id);
            }}
          >
            <span>{s.title}</span>
            {n > 0 ? (
              <span className="badge t-red plain" aria-label={t('doc.sectionViolations', { n })}>
                {n}
              </span>
            ) : null}
          </a>
        );
      })}
    </nav>
  );
}
